import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import { extname } from 'path';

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

export const config = { api: { bodyParser: { sizeLimit: '4mb' } } };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { supabase, userId } = await getAuth(req);
    const { jobId, filename, fileData } = req.body;

    if (!jobId || !filename || !fileData) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Verify job ownership
    const { data: job } = await supabase
      .from('jobs')
      .select('id')
      .eq('id', jobId)
      .eq('owner_id', userId)
      .single();

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const candidateId = randomUUID();
    const ext = extname(filename).toLowerCase();
    const storagePath = `${userId}/${jobId}/${candidateId}${ext}`;

    // Decode base64 file data
    const buffer = Buffer.from(fileData, 'base64');

    // Upload to storage
    const { error: uploadError } = await supabase.storage
      .from('cvs')
      .upload(storagePath, buffer, {
        contentType: ext === '.pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        upsert: false,
      });

    if (uploadError) {
      return res.status(500).json({ error: 'File could not be saved' });
    }

    // Create candidate record
    const { data: candidate, error: insertError } = await supabase
      .from('candidates')
      .insert({
        id: candidateId,
        owner_id: userId,
        job_id: jobId,
        filename,
        storage_path: storagePath,
        status: 'Uploaded',
      })
      .select('*')
      .single();

    if (insertError || !candidate) {
      await supabase.storage.from('cvs').remove([storagePath]);
      return res.status(500).json({ error: 'Candidate record could not be saved' });
    }

    res.status(201).json(candidate);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(error instanceof Error && error.message === 'Unauthorized' ? 401 : 500).json({ error: 'Server error' });
  }
}
