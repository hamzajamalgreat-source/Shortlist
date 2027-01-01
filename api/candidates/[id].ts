import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { profileSchema } from '../../shared/types/schema';
import { scoreCandidate } from '../../shared/scoring/scoring';
import { z } from 'zod';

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
    if (!id) return res.status(400).json({ error: 'Candidate ID required' });

    const { supabase, userId } = await getAuth(req);

    if (req.method === 'PATCH') {
      const patchSchema = z.object({
        profile: profileSchema.optional(),
        review_status: z.enum(['Unreviewed', 'Reviewed', 'Excluded']).optional(),
      });

      const input = patchSchema.parse(req.body);
      const { data: candidate, error: fetchError } = await supabase
        .from('candidates')
        .select('*')
        .eq('id', id)
        .eq('owner_id', userId)
        .single();

      if (fetchError || !candidate) {
        return res.status(404).json({ error: 'Candidate not found' });
      }

      const changes: Record<string, unknown> = {};

      if (input.profile) {
        const { data: job } = await supabase
          .from('jobs')
          .select('criteria')
          .eq('id', candidate.job_id)
          .eq('owner_id', userId)
          .single();

        if (!job) return res.status(404).json({ error: 'Job not found' });

        const score = scoreCandidate(job.criteria, input.profile, candidate.created_at.slice(0, 7));
        Object.assign(changes, {
          profile: input.profile,
          score,
          eligibility: score.eligibility,
          status: 'Scored',
          error: null,
          review_status: 'Unreviewed',
        });
      }

      if (input.review_status) {
        changes.review_status = input.review_status;
      }

      const { data: updated, error: updateError } = await supabase
        .from('candidates')
        .update({ ...changes, updated_at: new Date().toISOString() })
        .eq('id', id)
        .eq('owner_id', userId)
        .select('*')
        .single();

      if (updateError || !updated) {
        return res.status(500).json({ error: 'Candidate could not be updated' });
      }

      return res.status(200).json(updated);
    }

    if (req.method === 'DELETE') {
      const { data: candidate } = await supabase
        .from('candidates')
        .select('storage_path')
        .eq('id', id)
        .eq('owner_id', userId)
        .single();

      if (candidate?.storage_path) {
        await supabase.storage.from('cvs').remove([candidate.storage_path]);
      }

      const { error } = await supabase
        .from('candidates')
        .delete()
        .eq('id', id)
        .eq('owner_id', userId);

      if (error) return res.status(500).json({ error: 'Candidate could not be deleted' });
      return res.status(200).json({ deleted: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Candidate error:', error);
    res.status(error instanceof Error && error.message === 'Unauthorized' ? 401 : 500).json({ error: 'Server error' });
  }
}
