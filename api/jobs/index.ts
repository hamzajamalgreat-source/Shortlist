import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { jobInputSchema } from '../../shared/types/schema';
import { randomUUID } from 'crypto';

async function getAuth(req: VercelRequest) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new Error('Unauthorized');
  }
  const token = authHeader.slice(7);
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase not configured');
  }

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
    if (req.method === 'POST') {
      const { supabase, userId } = await getAuth(req);
      const input = jobInputSchema.parse(req.body);
      
      const { data, error } = await supabase
        .from('jobs')
        .insert({ owner_id: userId, criteria: input })
        .select('*')
        .single();

      if (error || !data) {
        return res.status(500).json({ error: 'Job could not be saved' });
      }

      return res.status(201).json({
        ...data.criteria,
        id: data.id,
        owner_id: data.owner_id,
        created_at: data.created_at,
      });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Jobs error:', error);
    res.status(error instanceof Error && error.message === 'Unauthorized' ? 401 : 500).json({ error: 'Server error' });
  }
}
