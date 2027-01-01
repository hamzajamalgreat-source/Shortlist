import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readFileSync } from 'fs';
import { resolve } from 'path';

export default function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const faqPath = resolve(process.cwd(), 'server/src/data/faq.json');
    const faqContent = readFileSync(faqPath, 'utf-8');
    const faqs = JSON.parse(faqContent);
    res.status(200).json(faqs);
  } catch (error) {
    console.error('FAQ error:', error);
    res.status(200).json([]);
  }
}
