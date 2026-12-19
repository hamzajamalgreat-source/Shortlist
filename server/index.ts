import { createApp } from './src/app.ts';
import { config } from './src/config/config.ts';

const app = createApp();
app.listen(config.port, '127.0.0.1', () => {
  console.log(`Shortlist API ready at http://127.0.0.1:${config.port}`);
  if (!config.supabaseUrl || !config.supabaseKey) console.log('Supabase is not configured. The frontend demo remains available.');
  if (!config.openaiKey && !config.xaiKey) console.log('No extraction key configured. Set OPENAI_API_KEY or XAI_API_KEY in .env');
});
