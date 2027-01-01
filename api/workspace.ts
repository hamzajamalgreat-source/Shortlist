import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { rankCandidates } from '../shared/scoring/scoring';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Extract bearer token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Sign in to access this workspace.' });
    }
    const token = authHeader.slice(7);

    // Check Supabase config
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      return res.status(503).json({ error: 'Supabase is not configured on the server.' });
    }

    // Create Supabase client with user's token
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    // Verify user exists
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) {
      return res.status(401).json({ error: 'Your sign-in has expired. Sign in again.' });
    }

    const userId = userData.user.id;

    // Fetch jobs and candidates
    const [jobsResult, candidatesResult] = await Promise.all([
      supabase.from('jobs').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
      supabase.from('candidates').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
    ]);

    if (jobsResult.error || candidatesResult.error) {
      console.error('Query errors:', jobsResult.error, candidatesResult.error);
      return res.status(500).json({ error: 'The workspace could not be loaded.' });
    }

    const jobs = jobsResult.data || [];
    const candidates = candidatesResult.data || [];

    // Rank candidates by job - wrap in try/catch to handle errors
    let rankedCandidates: any[] = [];
    try {
      rankedCandidates = jobs.flatMap((job) => {
        const jobCandidates = candidates.filter((candidate) => candidate.job_id === job.id);
        if (jobCandidates.length === 0) return [];
        try {
          return rankCandidates(jobCandidates);
        } catch (rankError) {
          console.error(`Failed to rank candidates for job ${job.id}:`, rankError);
          // Return unranked candidates if ranking fails
          return jobCandidates.map((c) => ({ ...c, rank: null }));
        }
      });
    } catch (error) {
      console.error('Ranking error:', error);
      rankedCandidates = candidates;
    }

    res.status(200).json({
      jobs: jobs.map((row) => ({
        ...row.criteria,
        id: row.id,
        owner_id: row.owner_id,
        created_at: row.created_at,
      })),
      candidates: rankedCandidates,
    });
  } catch (error) {
    console.error('Workspace error:', error);
    res.status(500).json({ error: `Internal server error: ${error instanceof Error ? error.message : String(error)}` });
  }
}
