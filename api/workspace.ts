import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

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

    // Fetch jobs and candidates - return empty array if no data
    const [jobsResult, candidatesResult] = await Promise.all([
      supabase.from('jobs').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
      supabase.from('candidates').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
    ]);

    // Handle errors gracefully
    const jobs = jobsResult.data || [];
    const candidates = candidatesResult.data || [];

    // Return workspace data without ranking (frontend will handle ranking if needed)
    res.status(200).json({
      jobs: jobs.map((row: any) => ({
        ...row.criteria,
        id: row.id,
        owner_id: row.owner_id,
        created_at: row.created_at,
      })),
      candidates: candidates,
    });
  } catch (error) {
    console.error('Workspace error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ error: `Server error: ${message}` });
  }
}

