// ─────────────────────────────────────────────────────────
// IMPORTS
// What it is: Express, middleware, database, file handling, and schema dependencies
// What it does: Import routing, security, rate limiting, storage, Zod validation, and business logic
// ─────────────────────────────────────────────────────────
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { extname, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { z } from 'zod';
import { jobInputSchema, profileSchema, type Candidate, type Job, type JobInput } from '../shared/schema.ts';
import { rankCandidates, scoreCandidate } from '../shared/scoring.ts';
import { ApiError, BUCKET, MAX_FILE_BYTES, config, type Config } from './config.ts';
import { documentFilename, parseDocument, validateDocument } from './parser.ts';
import { extractProfile, validateEvidence } from './extractor.ts';

// ─────────────────────────────────────────────────────────
// TYPES AND HELPERS
// What it is: Request state interface, database row converters, schema validators
// What it does: Define authenticated request context, map database rows to types, validate patch operations
// ─────────────────────────────────────────────────────────
type LocalState = { db: SupabaseClient; userId: string };
type JobRow = { id: string; owner_id: string; created_at: string; criteria: JobInput };
const uuid = z.uuid();
const toJob = (row: JobRow): Job => ({ ...row.criteria, id: row.id, owner_id: row.owner_id, created_at: row.created_at });
const patchSchema = z.object({ profile: profileSchema.optional(), review_status: z.enum(['Unreviewed', 'Reviewed', 'Excluded']).optional() }).strict().refine(value => Object.keys(value).length > 0, 'Provide a profile or review status.');
const asyncRoute = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => { Promise.resolve(fn(req, res, next)).catch(next); };

// ─────────────────────────────────────────────────────────
// APP FACTORY INTERFACE
// What it is: Configuration options for Express app creation
// What it does: Accept custom settings, database factory, extraction function for testing
// ─────────────────────────────────────────────────────────
export interface AppOptions {
  settings?: Config;
  clientFactory?: (url: string, key: string, options: Parameters<typeof createClient>[2]) => SupabaseClient;
  extract?: typeof extractProfile;
}

// ─────────────────────────────────────────────────────────
// EXPRESS APP FACTORY
// What it is: Main app initialization and middleware setup
// What it does: Configure security, CORS, logging, rate limiting, error handling
// ─────────────────────────────────────────────────────────
export function createApp(options: AppOptions = {}) {
  const settings = options.settings || config;
  const clientFactory = options.clientFactory || createClient;
  const extract = options.extract || extractProfile;
  const app = express();
  app.disable('x-powered-by');
  // ─────────────────────────────────────────────────────────
  // MIDDLEWARE - SECURITY AND LOGGING
  // What it is: Helmet CSP, CORS, JSON parsing, request logging
  // What it does: Enable cross-origin requests, limit JSON size, log incoming requests
  // ─────────────────────────────────────────────────────────
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:', 'blob:'], connectSrc: ["'self'", ...(settings.supabaseUrl ? [settings.supabaseUrl, settings.supabaseUrl.replace('https:', 'wss:')] : [])] } } }));
  app.use(cors({ origin: settings.clientOrigin, credentials: false }));
  app.use(express.json({ limit: '300kb' }));
  app.use((req, _res, next) => { console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`); next(); });
  // ─────────────────────────────────────────────────────────
  // ROUTE - HEALTH CHECK
  // What it is: Configuration status endpoint
  // What it does: Return whether Supabase and CV extraction services are configured
  // ─────────────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => res.json({ configured: Boolean(settings.supabaseUrl && settings.supabaseKey), extractorConfigured: Boolean(settings.groqKey || settings.openaiKey || settings.xaiKey) }));

  // ─────────────────────────────────────────────────────────
  // ROUTE - FAQ
  // What it is: Frequently asked questions endpoint
  // What it does: Return a static list of FAQ objects with questions and answers
  // ─────────────────────────────────────────────────────────
  const faqs = [
    { id: '1', question: 'What is the purpose of CV screening?', answer: 'CV screening helps you review candidates systematically by extracting key information from CVs and scoring them against your job criteria. This saves time and ensures consistent evaluation based on the requirements that matter most.' },
    { id: '2', question: 'How do I create a new job opening?', answer: 'Click "New job" in the workspace. You can either fill in the job details manually or upload a job description PDF/DOCX file for the system to extract and suggest values. Set your required skills, experience level, and scoring weights.' },
    { id: '3', question: 'What file formats do you support?', answer: 'We support text-readable PDF and DOCX files up to 4 MB each. Scanned PDFs or image-only documents are not supported as they require OCR. Make sure your CV files have selectable text.' },
    { id: '4', question: 'How is the fit score calculated?', answer: 'The fit score is a weighted combination of four categories: skills, experience, projects, and education. Each category scores from 0 to 100. The weights you set determine the final score. For example, if skills is 35%, that category contributes up to 35 points to the final score.' },
    { id: '5', question: 'What are mandatory requirements?', answer: 'Mandatory requirements are criteria that candidates must meet to be shortlisted. For example, you might require "5 years relevant experience" or "Python skill". Missing mandatory requirements flag candidates for review and prevent them from being automatically shortlisted.' },
    { id: '6', question: 'How do I upload and process candidate CVs?', answer: 'Click "Upload CVs" and select your PDF or DOCX files (up to 10 at a time, 4 MB each). The system will upload and automatically process them, extracting profile information and calculating fit scores. You can review the extracted data and make corrections.' },
    { id: '7', question: 'Can I edit extracted CV information?', answer: 'Yes. Open any candidate\'s profile and click "Correct profile". You can edit the structured data (skills, experience, education, projects). Any evidence quotes you provide must exist in the original CV text. Corrections recalculate the fit score automatically.' },
    { id: '8', question: 'What does the review status mean?', answer: 'Review status tracks your inspection of a candidate. Options are: Unreviewed (not yet assessed), Reviewed (you have made a decision), and Excluded (removed from consideration). Your review status is independent of the fit score or eligibility.' },
    { id: '9', question: 'How do I shortlist candidates?', answer: 'The "Shortlist" view shows candidates who have a "Shortlist ready" status (they scored eligible and you haven\'t excluded them). You can filter, search, and export these candidates as CSV. Use the review status to mark which candidates you\'ve assessed.' },
    { id: '10', question: 'Can I export candidate data?', answer: 'Yes. When you have eligible candidates shortlisted, you\'ll see an "Export shortlist" button. This downloads a CSV file with candidate names, scores, component breakdowns, and review statuses. You can use this data in your hiring workflow.' },
    { id: '11', question: 'What if CV processing fails?', answer: 'If processing fails, the candidate will show a "Failed" status with an error message. Common reasons include unreadable PDF, corrupted file, or service timeouts. You can retry processing, and the CV file remains saved. If it fails repeatedly, try uploading again.' },
    { id: '12', question: 'How is my candidate data protected?', answer: 'Your workspace is private to your account. All CVs are stored securely in Supabase storage. When processing, CV text is sent to your configured AI service (Grok, OpenAI, or XAI) for extraction. No data is shared beyond your configured services.' },
  ];

  app.get('/api/faq', (_req, res) => res.json(faqs));
  // ─────────────────────────────────────────────────────────
  // MIDDLEWARE - RATE LIMITING AND AUTHENTICATION
  // What it is: Global request throttling and Bearer token verification
  // What it does: Limit 100 requests/min per IP, verify Supabase auth token, attach user context
  // ─────────────────────────────────────────────────────────
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please wait a minute.' } }));
  app.use('/api', asyncRoute(async (req, res, next) => {
    const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
    if (!match) throw new ApiError(401, 'Sign in to access this workspace.');
    if (!settings.supabaseUrl || !settings.supabaseKey) throw new ApiError(503, 'Supabase is not configured on the server. Follow the setup guide.');
    const db = clientFactory(settings.supabaseUrl, settings.supabaseKey, { global: { headers: { Authorization: `Bearer ${match[1]}` } }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data, error } = await db.auth.getUser(match[1]);
    if (error || !data.user) throw new ApiError(401, 'Your sign-in has expired. Sign in again.');
    res.locals.db = db;
    res.locals.userId = data.user.id;
    next();
  }));

  // ─────────────────────────────────────────────────────────
  // HELPER - OWNERSHIP VERIFICATION
  // What it is: Verify job and candidate record ownership before access
  // What it does: Check UUID format and owner_id match, throw 404 if not found
  // ─────────────────────────────────────────────────────────
  async function ownJob(res: Response, id: unknown): Promise<Job> {
    const parsedId = uuid.safeParse(id);
    if (!parsedId.success) throw new ApiError(400, 'Invalid job identifier.');
    const { db, userId } = res.locals as LocalState;
    const { data, error } = await db.from('jobs').select('*').eq('id', parsedId.data).eq('owner_id', userId).maybeSingle();
    if (error) throw new ApiError(500, 'The job could not be loaded. Check the database setup and retry.');
    if (!data) throw new ApiError(404, 'Job not found.');
    return toJob(data as JobRow);
  }
  async function ownCandidate(res: Response, id: unknown): Promise<Candidate> {
    const parsedId = uuid.safeParse(id);
    if (!parsedId.success) throw new ApiError(400, 'Invalid candidate identifier.');
    const { db, userId } = res.locals as LocalState;
    const { data, error } = await db.from('candidates').select('*').eq('id', parsedId.data).eq('owner_id', userId).maybeSingle();
    if (error) throw new ApiError(500, 'The candidate could not be loaded. Check the database setup and retry.');
    if (!data) throw new ApiError(404, 'Candidate not found.');
    return data as Candidate;
  }
  // ─────────────────────────────────────────────────────────
  // HELPER - CANDIDATE DATABASE SAVE
  // What it is: Update candidate record with new values
  // What it does: Save changes to database with updated_at timestamp, return refreshed record
  // ─────────────────────────────────────────────────────────
  async function saveCandidate(res: Response, id: string, values: Record<string, unknown>): Promise<Candidate> {
    const { db, userId } = res.locals as LocalState;
    const { data, error } = await db.from('candidates').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id).eq('owner_id', userId).select('*').single();
    if (error || !data) throw new ApiError(500, 'The candidate update could not be saved. Retry after checking your connection.');
    return data as Candidate;
  }

  app.get('/api/workspace', asyncRoute(async (_req, res) => {
    const { db, userId } = res.locals as LocalState;
    const [jobs, candidates] = await Promise.all([
      db.from('jobs').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
      db.from('candidates').select('*').eq('owner_id', userId).order('created_at', { ascending: false }),
    ]);
    if (jobs.error || candidates.error) throw new ApiError(500, 'The workspace could not be loaded. Check the database migration and retry.');
    const allCandidates = (candidates.data || []) as Candidate[];
    const ranked = (jobs.data || []).flatMap(row => rankCandidates(allCandidates.filter(candidate => candidate.job_id === row.id)));
    res.json({ jobs: (jobs.data || []).map(row => toJob(row as JobRow)), candidates: ranked });
  }));
  // Extract plain text from an uploaded PDF/DOCX job description file
  const uploadJd = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 0, parts: 1 } });
  app.post('/api/jobs/parse-file', uploadJd.single('file'), asyncRoute(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Choose a PDF or DOCX file.');
    const text = await parseDocument(req.file.buffer, req.file.originalname, req.file.mimetype);
    res.json({ text });
  }));

  app.post('/api/jobs/parse', asyncRoute(async (req, res) => {
    const { text } = z.object({ text: z.string().trim().min(20).max(20000) }).parse(req.body);
    if (!settings.groqKey && !settings.openaiKey && !settings.xaiKey) throw new ApiError(503, 'Job parsing is not configured. Add an extraction API key on the server.');
    const isGroq   = Boolean(settings.groqKey);
    const apiUrl   = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' : settings.openaiKey ? 'https://api.openai.com/v1/chat/completions' : 'https://api.x.ai/v1/chat/completions';
    const apiKey   = isGroq ? settings.groqKey : settings.openaiKey || settings.xaiKey;
    const model    = isGroq ? settings.groqModel : settings.openaiKey ? settings.openaiModel : settings.xaiModel;
    const prompt = `Extract a structured job description from the text below. Return ONLY valid JSON matching this exact structure � no markdown, no code fences:
{
  "title": "job title (string)",
  "department": "department name (string, empty if unknown)",
  "location": "location (string, empty if unknown)",
  "employment": "Full-time|Part-time|Contract|Internship",
  "description": "2-4 sentence role summary (string)",
  "requiredSkills": ["skill1","skill2"],
  "preferredSkills": ["skill1","skill2"],
  "minYears": 0,
  "educationRequirement": "degree requirement or empty string",
  "technologies": ["tech1","tech2"],
  "requiredTasks": ["task1","task2"],
  "preferredTasks": ["task1","task2"],
  "weights": {"skills":35,"experience":30,"projects":25,"education":10},
  "mandatory": []
}
Rules: employment must be exactly one of Full-time/Part-time/Contract/Internship. weights must be 4 integers summing to 100. requiredSkills/preferredSkills/technologies/requiredTasks/preferredTasks are arrays of short strings. mandatory is always empty array � the user will set it. minYears is a number. Do not invent information not present in the text.`;
    let response: globalThis.Response;
    try {
      response = await fetch(apiUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ model, temperature: 0, max_tokens: 2000, messages: [{ role: 'system', content: prompt }, { role: 'user', content: text }], response_format: { type: 'json_object' } }),
      });
    } catch { throw new ApiError(502, 'The parsing service timed out. Check your connection and retry.'); }
    if (!response.ok) {
      if (response.status === 429) throw new ApiError(429, 'Parsing service rate limit hit. Wait a moment and retry.');
      throw new ApiError(502, 'The parsing service failed. Retry or fill the form manually.');
    }
    let parsed: unknown;
    try { const body = await response.json() as { choices?: { message?: { content?: string } }[] }; parsed = JSON.parse(body.choices?.[0]?.message?.content || ''); }
    catch { throw new ApiError(422, 'Could not read the parsing result. Retry or fill the form manually.'); }
    const validated = jobInputSchema.safeParse(parsed);
    if (!validated.success) throw new ApiError(422, 'The parsed job did not match the required format. Retry or fill the form manually.');
    res.json(validated.data);
  }));

  app.post('/api/jobs', asyncRoute(async (req, res) => {
    const input = jobInputSchema.parse(req.body);
    const { db, userId } = res.locals as LocalState;
    const { data, error } = await db.from('jobs').insert({ owner_id: userId, criteria: input }).select('*').single();
    if (error || !data) throw new ApiError(500, 'The job could not be saved. Check the database migration and retry.');
    res.status(201).json(toJob(data as JobRow));
  }));
  app.delete('/api/jobs/:id', asyncRoute(async (req, res) => {
    const job = await ownJob(res, req.params.id);
    const { db, userId } = res.locals as LocalState;
    // Delete candidate storage files first
    const { data: cands } = await db.from('candidates').select('storage_path').eq('job_id', job.id).eq('owner_id', userId);
    if (cands?.length) await db.storage.from(BUCKET).remove(cands.map(c => c.storage_path));
    const { error } = await db.from('jobs').delete().eq('id', job.id).eq('owner_id', userId);
    if (error) throw new ApiError(500, 'The job could not be deleted. Retry.');
    res.json({ deleted: true });
  }));

  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 0, parts: 1 } });
  app.post('/api/jobs/:id/candidates', asyncRoute(async (req, res, next) => {
    await ownJob(res, req.params.id);
    next();
  }), upload.single('file'), asyncRoute(async (req, res) => {
    if (!req.file) throw new ApiError(400, 'Choose a PDF or DOCX file to upload.');
    const kind = validateDocument(req.file.buffer, req.file.originalname, req.file.mimetype);
    const { db, userId } = res.locals as LocalState;
    const id = randomUUID();
    const jobId = String(req.params.id);
    const path = `${userId}/${jobId}/${id}.${kind}`;
    const contentType = kind === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const stored = await db.storage.from(BUCKET).upload(path, req.file.buffer, { contentType, upsert: false });
    if (stored.error) throw new ApiError(500, 'The private file could not be saved. Check Storage policies and retry.');
    const filename = documentFilename(req.file.originalname, kind);
    const inserted = await db.from('candidates').insert({ id, owner_id: userId, job_id: jobId, filename, storage_path: path }).select('*').single();
    if (inserted.error || !inserted.data) {
      const removed = await db.storage.from(BUCKET).remove([path]);
      if (removed.error) throw new ApiError(500, 'The candidate record could not be saved, and its private upload could not be removed. Contact the project administrator to remove the orphaned upload.');
      throw new ApiError(500, 'The candidate record could not be saved. The incomplete upload was removed; retry.');
    }
    res.status(201).json(inserted.data);
  }));

  const processingLimit = rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Processing limit reached. Wait a minute before trying again.' } });
  app.post('/api/candidates/:id/process', processingLimit, asyncRoute(async (req, res) => {
    const candidate = await ownCandidate(res, req.params.id);
    const job = await ownJob(res, candidate.job_id);
    if (!settings.groqKey && !settings.openaiKey && !settings.xaiKey) throw new ApiError(503, 'CV extraction is not configured. Add GROQ_API_KEY, OPENAI_API_KEY or XAI_API_KEY on the server, then retry.');
    const { db, userId } = res.locals as LocalState;
    // Claim in PostgreSQL so concurrent API processes cannot both start paid extraction.
    // A crashed worker can be retried after five minutes.
    const staleBefore = new Date(Date.now() - 5 * 60_000).toISOString();
    const claimed = await db.from('candidates').update({ status: 'Extracting', error: null, profile: null, score: null, eligibility: 'Needs Review', review_status: 'Unreviewed', updated_at: new Date().toISOString() }).eq('id', candidate.id).eq('owner_id', userId).or(`status.in.(Uploaded,Failed,Scored),updated_at.lt.${staleBefore}`).select('id').maybeSingle();
    if (claimed.error) throw new ApiError(500, 'The processing request could not be saved. Retry.');
    if (!claimed.data) throw new ApiError(409, 'This file is already processing. Refresh shortly; a stalled process can be retried after five minutes.');
    try {
      const downloaded = await db.storage.from(BUCKET).download(candidate.storage_path);
      if (downloaded.error || !downloaded.data) throw new ApiError(502, 'The saved CV could not be downloaded. Check your connection and retry.');
      const mime = extname(candidate.storage_path).toLowerCase() === '.pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const source = await parseDocument(Buffer.from(await downloaded.data.arrayBuffer()), candidate.filename, mime);
      await saveCandidate(res, candidate.id, { status: 'Checking', source_text: source });
      const profile = await extract(source, job, settings);
      validateEvidence(profile, source);
      const score = scoreCandidate(job, profile, candidate.created_at.slice(0, 7));
      const result = await saveCandidate(res, candidate.id, { status: 'Scored', source_text: source, profile, score, eligibility: score.eligibility, error: null, review_status: 'Unreviewed' });
      res.json(result);
    } catch (error) {
      const safe = error instanceof ApiError ? error : new ApiError(500, 'Processing failed. Your file is saved; retry processing.');
      await saveCandidate(res, candidate.id, { status: 'Failed', eligibility: 'Needs Review', score: null, error: safe.message });
      throw safe;
    }
  }));
  app.patch('/api/candidates/:id', asyncRoute(async (req, res) => {
    const input = patchSchema.parse(req.body);
    const candidate = await ownCandidate(res, req.params.id);
    if (candidate.status === 'Extracting' || candidate.status === 'Checking') throw new ApiError(409, 'Wait for processing to finish before editing this candidate.');
    const changes: Record<string, unknown> = {};
    if (input.profile) {
      if (!candidate.source_text) throw new ApiError(409, 'Process this CV before correcting its extracted profile.');
      validateEvidence(input.profile, candidate.source_text);
      const job = await ownJob(res, candidate.job_id);
      const score = scoreCandidate(job, input.profile, candidate.created_at.slice(0, 7));
      Object.assign(changes, { profile: input.profile, score, eligibility: score.eligibility, status: 'Scored', error: null, review_status: 'Unreviewed' });
    }
    if (input.review_status) changes.review_status = input.review_status;
    res.json(await saveCandidate(res, candidate.id, changes));
  }));
  app.delete('/api/candidates/:id', asyncRoute(async (req, res) => {
    const candidate = await ownCandidate(res, req.params.id);
    const { db, userId } = res.locals as LocalState;
    // Delete candidate storage file
    if (candidate.storage_path) await db.storage.from(BUCKET).remove([candidate.storage_path]);
    const { error } = await db.from('candidates').delete().eq('id', candidate.id).eq('owner_id', userId);
    if (error) throw new ApiError(500, 'The candidate could not be deleted. Retry.');
    res.json({ deleted: true });
  }));
  app.get('/api/candidates/:id/file', asyncRoute(async (req, res) => {
    const candidate = await ownCandidate(res, req.params.id);
    const { db } = res.locals as LocalState;
    const { data, error } = await db.storage.from(BUCKET).createSignedUrl(candidate.storage_path, 60, { download: candidate.filename });
    if (error || !data) throw new ApiError(500, 'A private download link could not be created. Retry.');
    res.json({ url: data.signedUrl });
  }));

  app.use('/api', (_req, _res, next) => next(new ApiError(404, 'API route not found.')));
  const dist = resolve(process.cwd(), 'dist');
  if (existsSync(resolve(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('/{*path}', (_req, res) => res.sendFile(resolve(dist, 'index.html')));
  }
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof z.ZodError) { res.status(400).json({ error: error.issues.map(issue => `${issue.path.join('.') || 'Input'}: ${issue.message}`).join('; ') }); return; }
    if (error instanceof multer.MulterError) { res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'The CV exceeds the 4 MB upload limit.' : 'Upload exactly one PDF or DOCX using the file field.' }); return; }
    if (error instanceof ApiError) { res.status(error.status).json({ error: error.message }); return; }
    if (error instanceof SyntaxError) { res.status(400).json({ error: 'The request body is not valid JSON.' }); return; }
    const status = typeof error === 'object' && error && 'status' in error ? Number(error.status) : 500;
    res.status(status === 413 ? 413 : 500).json({ error: status === 413 ? 'This request is too large.' : 'The request failed. Please retry; no sensitive error details are exposed.' });
  });
  return app;
}
