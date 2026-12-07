# Shortlist

A recruiter workspace for evidence-based CV screening, built with React, TypeScript, Node.js and Supabase. The interface uses warm ivory, forest green, editorial typography and clear candidate scorecards.

## Start in two minutes

Install Node.js 22.13 or newer (Node 24 recommended), open a terminal in this folder, then run:

```powershell
npm ci
npm run dev
```

Open **http://localhost:5173**. Without environment variables the app opens a clearly labeled, interactive demo with fictional candidates. Demo data stays in your browser; it does not upload or process real CV files.

Keep the terminal open. Press **Ctrl+C** to stop both servers. The React development server uses port 5173; the Node API uses port 3001.

## Guides

- [Setup guide](docs/SETUP_GUIDE.md): installation, Supabase SQL, sign-in, Grok configuration, startup commands and troubleshooting.
- [Project guide](docs/PROJECT_GUIDE.md): features, architecture, schemas, scoring rules, privacy, API contracts and limitations.
- [Verification record](docs/VERIFICATION.md): checks performed and the live checks still required.

## Included

Job criteria and weight validation; mandatory requirements; PDF/DOCX intake; private CV storage; Grok extraction with Zod validation; deterministic scoring and ranking; evidence review and profile correction; review/exclusion controls; retries; search, status filters and CSV export.

Live mode needs your own Supabase URL/public key and server-only xAI credentials. No accounts were created and no paid extraction or deployment was performed. Recruiters make final decisions. Scores are summaries of declared criteria, not predictions of job performance.

```powershell
npm test
npm run build
```

After a build, `npm start` serves the built UI and API together at **http://localhost:3001**. Run it from this folder. Restart after changing server environment variables; rebuild after changing `VITE_` variables.
