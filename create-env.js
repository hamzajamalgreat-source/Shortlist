#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env file if it exists (local development)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      const value = valueParts.join('=');
      if (key && value) {
        process.env[key] = value;
      }
    }
  });
}

// Build .env.local with Supabase credentials AND API keys from environment
// (either from .env file above, or from Vercel environment variables)
const url = process.env.VITE_SUPABASE_URL || '';
const key = process.env.VITE_SUPABASE_ANON_KEY || '';
const groqKey = process.env.GROQ_API_KEY || '';
const groqModel = process.env.GROQ_MODEL || '';
const openaiKey = process.env.OPENAI_API_KEY || '';
const openaiModel = process.env.OPENAI_MODEL || '';
const xaiKey = process.env.XAI_API_KEY || '';
const xaiModel = process.env.XAI_MODEL || '';

if (url && key) {
  console.log('✓ Found Supabase credentials');
} else {
  console.log('⚠ Supabase credentials not found');
}

if (groqKey || openaiKey || xaiKey) {
  console.log('✓ Found API keys for extraction/scoring');
} else {
  console.log('⚠ No API keys found - CV processing will not work');
}

const envLocal = `VITE_SUPABASE_URL=${url}
VITE_SUPABASE_ANON_KEY=${key}
GROQ_API_KEY=${groqKey}
GROQ_MODEL=${groqModel}
OPENAI_API_KEY=${openaiKey}
OPENAI_MODEL=${openaiModel}
XAI_API_KEY=${xaiKey}
XAI_MODEL=${xaiModel}
`;

fs.writeFileSync('.env.local', envLocal);
console.log('✓ Created .env.local with all credentials');

