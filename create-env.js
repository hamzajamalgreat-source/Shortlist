#!/usr/bin/env node
import fs from 'fs';

const envLocal = `VITE_SUPABASE_URL=${process.env.VITE_SUPABASE_URL}
VITE_SUPABASE_ANON_KEY=${process.env.VITE_SUPABASE_ANON_KEY}
`;

fs.writeFileSync('.env.local', envLocal);
console.log('Created .env.local with Supabase credentials');

