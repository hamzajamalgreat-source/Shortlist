import { createApp } from './app.ts';
import { config } from './config.ts';

const app = createApp();
app.listen(config.port, () => {
  console.log(`Shortlist API ready at http://localhost:${config.port}`);
  if (!config.supabaseUrl || !config.supabaseKey) console.log('Supabase is not configured. The frontend demo remains available.');
});
