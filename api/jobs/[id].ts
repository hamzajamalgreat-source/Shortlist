import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const { id } = req.query;
    if (!id) return res.status(400).json({ error: 'Job ID required' });

    const { supabase, userId } = await getAuth(req);

    if (req.method === 'DELETE') {
      // Delete associated candidates and their storage
      const { data: cands } = await supabase
        .from('candidates')
        .select('storage_path')
        .eq('job_id', id)
        .eq('owner_id', userId);

      if (cands?.length) {
        const paths = cands.filter(c => c.storage_path).map(c => c.storage_path);
        if (paths.length) {
          await supabase.storage.from('cvs').remove(paths);
        }
      }

      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', id)
        .eq('owner_id', userId);

      if (error) return res.status(500).json({ error: 'Job could not be deleted' });
      return res.status(200).json({ deleted: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Job error:', error);
    res.status(error instanceof Error && error.message === 'Unauthorized' ? 401 : 500).json({ error: 'Server error' });
  }
}
