import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { scoreCandidate } from '../../shared/scoring/scoring';
import * as pdfParse from 'pdf-parse/legacy/index.js';
import * as mammoth from 'mammoth';
import fetch from 'node-fetch';

async function getAuth(req: VercelRequest) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) throw new Error('Unauthorized');
  const token = authHeader.slice(7);
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) throw new Error('Supabase not configured');

  const supabase = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: user, error } = await supabase.auth.getUser(token);
  if (error || !user.user) throw new Error('Invalid token');
  return { supabase, userId: user.user.id };
}

async function parseDocument(buffer: Buffer, filename: string): Promise<string> {
  const ext = filename.toLowerCase().endsWith('.pdf') ? 'pdf' : 'docx';

  if (ext === 'pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  } else {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
}

async function extractProfile(text: string, jobCriteria: any) {
  const apiUrl =
    process.env.GROQ_API_KEY
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : process.env.OPENAI_API_KEY
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.x.ai/v1/chat/completions';

  const apiKey =
    process.env.GROQ_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.XAI_API_KEY;

  const model = process.env.GROQ_API_KEY
    ? process.env.GROQ_MODEL || 'mixtral-8x7b-32768'
    : process.env.OPENAI_API_KEY
      ? process.env.OPENAI_MODEL || 'gpt-4o'
      : process.env.XAI_MODEL || 'grok-2';

  if (!apiKey) {
    throw new Error('No extraction API key configured');
  }

  const systemPrompt = `Extract CV facts into JSON matching this structure:
{
  "schemaVersion": "1.0",
  "name": "Full name",
  "headline": "Current role",
  "skills": [{ "name": "skill", "evidence": "CV quote" }],
  "experience": [{ "company": "name", "start": "YYYY-MM", "end": "YYYY-MM or null", "relevant": true/false, "evidence": "quote" }],
  "education": { "relation": "meets|related|not_stated|below", "qualification": "degree", "evidence": "quote" },
  "projects": [{ "name": "project", "technologies": ["tech"], "technologyEvidence": "quote", "requiredTaskEvidence": "quote", "preferredTaskEvidence": "quote", "roleEvidence": "quote", "detailEvidence": "quote" }]
}`;

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 4000,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Extract from this CV:\n\n${text}` },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`Extraction service failed: ${response.statusText}`);
  }

  const data = (await response.json()) as any;
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('No extraction result');

  return JSON.parse(content);
}

export const config = { maxDuration: 300 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { supabase, userId } = await getAuth(req);
    const { candidateId } = req.body;

    if (!candidateId) {
      return res.status(400).json({ error: 'Candidate ID required' });
    }

    // Fetch candidate
    const { data: candidate, error: fetchError } = await supabase
      .from('candidates')
      .select('*')
      .eq('id', candidateId)
      .eq('owner_id', userId)
      .single();

    if (fetchError || !candidate) {
      return res.status(404).json({ error: 'Candidate not found' });
    }

    // Fetch job
    const { data: job } = await supabase
      .from('jobs')
      .select('criteria')
      .eq('id', candidate.job_id)
      .eq('owner_id', userId)
      .single();

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Update status to Extracting
    await supabase
      .from('candidates')
      .update({
        status: 'Extracting',
        error: null,
        profile: null,
        score: null,
        eligibility: 'Needs Review',
        review_status: 'Unreviewed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', candidateId);

    // Download CV
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('cvs')
      .download(candidate.storage_path);

    if (downloadError || !fileData) {
      throw new Error('CV could not be downloaded');
    }

    // Parse document
    const buffer = Buffer.from(await fileData.arrayBuffer());
    const text = await parseDocument(buffer, candidate.filename);

    // Update with source text
    await supabase
      .from('candidates')
      .update({
        status: 'Checking',
        source_text: text,
        updated_at: new Date().toISOString(),
      })
      .eq('id', candidateId);

    // Extract profile
    const profile = await extractProfile(text, job.criteria);

    // Score candidate
    const score = scoreCandidate(job.criteria, profile, candidate.created_at.slice(0, 7));

    // Update with results
    const { data: updated, error: updateError } = await supabase
      .from('candidates')
      .update({
        status: 'Scored',
        source_text: text,
        profile,
        score,
        eligibility: score.eligibility,
        error: null,
        review_status: 'Unreviewed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', candidateId)
      .select('*')
      .single();

    if (updateError || !updated) {
      throw new Error('Result could not be saved');
    }

    res.status(200).json(updated);
  } catch (error) {
    console.error('Process error:', error);
    const message = error instanceof Error ? error.message : 'Processing failed';

    // Update candidate with error
    const { candidateId } = req.body;
    if (candidateId) {
      await createClient(
        process.env.VITE_SUPABASE_URL!,
        process.env.VITE_SUPABASE_ANON_KEY!,
        {
          global: {
            headers: {
              Authorization: req.headers.authorization || '',
            },
          },
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        }
      )
        .from('candidates')
        .update({
          status: 'Failed',
          error: message,
          eligibility: 'Needs Review',
          score: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', candidateId);
    }

    res.status(500).json({ error: message });
  }
}
