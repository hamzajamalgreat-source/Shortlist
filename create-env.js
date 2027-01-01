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

// Build .env.local with Supabase credentials from environment
// (either from .env file above, or from Vercel environment variables)
const url = process.env.VITE_SUPABASE_URL || '';
const key = process.env.VITE_SUPABASE_ANON_KEY || '';

if (url && key) {
  console.log('✓ Found Supabase credentials, injecting into build');
} else {
  console.log('⚠ Supabase credentials not found in environment');
}

const envLocal = `VITE_SUPABASE_URL=${url}
VITE_SUPABASE_ANON_KEY=${key}
`;

fs.writeFileSync('.env.local', envLocal);
console.log('Created .env.local');

