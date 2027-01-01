import type { VercelRequest, VercelResponse } from '@vercel/node';

export default function handler(req: VercelRequest, res: VercelResponse) {
  const configured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);
  const extractorConfigured = Boolean(
    process.env.GROQ_API_KEY || 
    process.env.OPENAI_API_KEY || 
    process.env.XAI_API_KEY
  );
  
  res.status(200).json({ configured, extractorConfigured });
}
