# Setup Guide

This guide walks through setting up the Shortlist project locally and in production.

## Prerequisites

- Node.js 18+ 
- npm 9+ or yarn
- Git
- (Optional) Supabase account for database and auth
- (Optional) API key for CV extraction (Groq, OpenAI, or XAI)

## Local Development

### 1. Clone and Install

```bash
git clone <repository>
cd shortlist
npm install
```

### 2. Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Edit `.env` and configure:

```env
# Supabase (optional for demo mode, required for production)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key

# CV Extraction Service (choose one)
GROQ_API_KEY=your-groq-key
GROQ_MODEL=openai/gpt-oss-120b

# or

OPENAI_API_KEY=your-openai-key
OPENAI_MODEL=gpt-4o

# or

XAI_API_KEY=your-xai-key
XAI_MODEL=grok-2-latest

# Optional
CLIENT_ORIGIN=http://localhost:5173
PORT=3001
```

**Note**: If `SUPABASE_URL` and `SUPABASE_ANON_KEY` are not set, the app runs in demo mode (in-browser storage, no authentication).

### 3. Run Dev Server

```bash
npm run dev
```

This starts:
- **Frontend**: Vite dev server on http://localhost:5173
- **Backend**: Express server on http://localhost:3001

The frontend auto-reloads on file changes. The backend requires a restart for code changes.

### 4. Run Tests

```bash
# All tests
npm test

# Watch mode (re-run on file changes)
npm run test:watch

# Specific test file
npm test -- scoring.test.ts
```

**Test Files**:
- `client/src/__tests__/frontend.test.ts` — CSV export, demo fixtures
- `server/src/__tests__/backend.test.ts` — API endpoints, auth, file uploads
- `tests/scoring.test.ts` — Scoring algorithm contract tests
- `tests/scoring-determinism.test.ts` — 10-candidate determinism benchmark

All 52 tests should pass: `npm test` → "52 passed (52)"

### 5. Build for Production

```bash
npm run build
```

Outputs:
- `dist/` — Compiled client assets (HTML, CSS, JavaScript)
- Server TypeScript compiles in-place to Node.js compatible code

Verify build:
```bash
npm run build:check  # Type check only
```

## Supabase Setup (Optional but Recommended)

### Create Project

1. Go to [supabase.com](https://supabase.com) and sign up
2. Create a new project
3. Copy the project URL and anon key into `.env`

### Initialize Database

Run migrations to create tables:

```bash
# Using Supabase CLI (if installed)
npx supabase db push

# Or manually run SQL in Supabase dashboard (SQL Editor):
-- See schema at the bottom of this guide
```

### Create Authentication User

```bash
# In Supabase dashboard:
# 1. Go to Authentication > Users
# 2. Click "Add user" (or "Create new user")
# 3. Set email and password
# 4. Copy the user ID
```

Then in your app, sign in with that email/password.

## Deployment

### Vercel (Recommended for Full-Stack)

1. Push to GitHub
2. Connect repo to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy (automatic on push)

The `/api/[...path].ts` file routes API requests to the Express app.

### Docker

```bash
docker build -t shortlist .
docker run -p 3001:3001 --env-file .env shortlist
```

Dockerfile should:
1. Install Node.js
2. Copy project
3. Run `npm install`
4. Run `npm run build`
5. Expose port 3001
6. Start with `node server/index.ts`

### Environment Variables (Production)

Always set:
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`
- One of: `GROQ_API_KEY`, `OPENAI_API_KEY`, or `XAI_API_KEY`
- `CLIENT_ORIGIN` to your frontend domain
- `PORT` (default 3001)

Do NOT commit `.env` to git. Use your platform's secret management (Vercel Secrets, etc.).

## Troubleshooting

### "Supabase is not configured"

The backend is running but Supabase credentials are missing.

**Fix**: Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to `.env` and restart dev server.

### "No extraction key configured"

CV extraction service is not set up.

**Fix**: Add one of `GROQ_API_KEY`, `OPENAI_API_KEY`, or `XAI_API_KEY` and restart.

### Tests fail with "Cannot find module"

Import paths may be broken after file reorganization.

**Fix**:
```bash
# Clear cache and reinstall
rm -rf node_modules .vite dist
npm install
npm test
```

### Build fails with "Cannot find module"

TypeScript compilation error.

**Fix**:
```bash
npm run build:check  # See specific errors
# Check import paths in the error file
# Verify file exists at the import path
```

### "Port 3001 already in use"

Another process is using port 3001.

**Fix**:
```bash
# Find and kill the process (Linux/Mac)
lsof -i :3001
kill <PID>

# Or change port
PORT=3002 npm run dev
```

### CORS errors in browser

Frontend cannot reach backend API.

**Fix**:
1. Check `CLIENT_ORIGIN` env var matches your frontend URL
2. Verify backend is running on configured port
3. Check browser DevTools Network tab for actual error response

## Project Scripts

```bash
npm run dev              # Start dev server
npm run build            # Compile TypeScript and bundle assets
npm run build:check      # Type check only
npm test                 # Run all tests once
npm run test:watch       # Run tests in watch mode
npm run format           # Format code (if configured)
npm run lint             # Lint code (if configured)
```

## File Structure Quick Reference

```
shortlist/
├── client/src/              # React app (dev: :5173)
├── server/src/              # Express API (dev: :3001)
├── shared/                  # Shared types and scoring logic
├── tests/                   # Integration tests
├── dist/                    # Build output (after npm run build)
├── docs/                    # This documentation
├── package.json             # Dependencies and scripts
└── .env                     # Local environment variables (git-ignored)
```

## Database Schema

Shortlist uses three main tables in Supabase:

### jobs
```sql
CREATE TABLE jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMP DEFAULT now(),
  criteria JSONB NOT NULL
  -- criteria contains: title, department, location, employment, description,
  --   requiredSkills, preferredSkills, minYears, educationRequirement,
  --   technologies, requiredTasks, preferredTasks, weights, mandatory
);
```

### candidates
```sql
CREATE TABLE candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id),
  job_id UUID NOT NULL REFERENCES jobs(id),
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  status TEXT DEFAULT 'Uploaded',
  -- status: Uploaded, Extracting, Checking, Scored, Failed
  source_text TEXT,
  profile JSONB,
  score JSONB,
  eligibility TEXT,
  review_status TEXT DEFAULT 'Unreviewed',
  error TEXT
);
```

### storage
```
bucket: "pdfs"
permissions: authenticated users can access their own files
path format: {user_id}/{job_id}/{file_id}.pdf or .docx
```

## Common Development Tasks

### Add a new API endpoint

1. Add route in `server/src/app.ts`
2. Create function/handler as needed
3. Update types in `shared/types/schema.ts` if needed
4. Add tests in `server/src/__tests__/backend.test.ts`
5. Test: `npm test`

### Add a new React component

1. Create in `client/src/components/`
2. Import shared types as needed
3. Add unit tests to `client/src/__tests__/`
4. Import and use in other components
5. Test: `npm test` and dev server

### Update scoring algorithm

1. Edit `shared/scoring/scoring.ts`
2. Update tests in `tests/scoring.test.ts` or `tests/scoring-determinism.test.ts`
3. Test: `npm test`
4. Verify determinism: `npm test -- determinism`

### Update types

1. Edit `shared/types/schema.ts`
2. Update validators and interfaces
3. Run TypeScript check: `npm run build:check`
4. Update relevant client and server code using old types

## Performance Tips

- **Large files**: CVs over 2 MB take longer to process. 4 MB is the max.
- **API calls**: The `/api/workspace` endpoint returns all data. Consider pagination if many candidates.
- **Build size**: The client bundle is ~618 KB. Consider code splitting if adding heavy dependencies.
- **Dev mode**: React Fast Refresh makes changes instant. Backend changes require restart.

## Need Help?

- Check existing tests for examples of how to use APIs
- Read `docs/STRUCTURE.md` for file organization
- Read `docs/API.md` for endpoint documentation
- Check error messages in browser console and server logs
