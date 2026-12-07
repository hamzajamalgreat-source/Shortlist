import 'dotenv/config';

export interface Config {
  supabaseUrl: string;
  supabaseKey: string;
  xaiKey: string;
  xaiModel: string;
  openaiKey: string;
  openaiModel: string;
  clientOrigin: string;
  port: number;
}

export const config: Config = {
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseKey: process.env.SUPABASE_ANON_KEY || '',
  xaiKey: process.env.XAI_API_KEY || '',
  xaiModel: process.env.XAI_MODEL || '',
  openaiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  port: Number(process.env.PORT || 3001),
};

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_TEXT_CHARS = 100_000;
export const BUCKET = 'cvs';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
