# Shortlist Setup Guide

This guide takes you from the supplied source code to a local CV screening workspace. Start with the credential-free demo to inspect the interface. Configure Supabase and Grok when you are ready to process real, authorized CVs.

## 1 Prerequisites

- Windows, macOS or Linux with Node.js 22.13 or later. Node 24 is recommended and was used for verification.
- A terminal and a current browser.
- Internet access for npm installation and live Supabase and xAI requests.
- For live mode, a Supabase project and an xAI account with access to a Grok model that supports structured outputs. Any service usage is billed under your accounts.

The supplied archive excludes `node_modules`, secrets and runtime CV data. Extract it before running commands. The folder containing `package.json` is the project root.

## 2 Run the demo first

In PowerShell, open the extracted project folder:

```powershell
cd "C:\path\to\shortlist"
npm ci
npm run dev
```

`npm ci` installs the exact versions in `package-lock.json`. `npm run dev` starts the Node API on port 3001 and the Vite React server on port 5173 in the same terminal. Open **http://localhost:5173**. Keep this terminal open while using the app. Press **Ctrl+C** to stop both processes.

Leave the environment variables unset for demo mode. Fictional candidate profiles exercise the real scoring engine; local changes are saved in this browser's localStorage. The demo can create jobs, inspect candidates, correct profiles, mark reviews, exclude candidates and export the shortlist. Demo mode does not send files to Supabase or Grok. Use the reset control to restore sample data.

If PowerShell blocks `npm.ps1`, use `npm.cmd ci` and `npm.cmd run dev`; do not relax your machine's execution policy just for this project.

## 3 Create the Supabase database and private bucket

Use a **new Supabase project**. Open its SQL editor, paste the complete contents of `supabase/001_initial.sql`, and run it once. This creates:

- `public.jobs` and `public.candidates`, with indexes, checks and ownership relationships.
- Row-level security policies for authenticated recruiter access.
- The private `cvs` storage bucket with a 4 MB file limit.
- Private storage access rules scoped to the recruiter's ID and job.

The migration is an initial schema, not an idempotent upgrade script. Do not rerun it against an existing installation or use it to overwrite an unrelated database. It creates no real users or CV records. Confirm RLS is enabled on both tables and `cvs` is private.

In the Supabase project settings, obtain the project URL and the **publishable key or legacy anon key**. These public keys belong in the browser and server environment below. **Do not use a secret or service-role key.** Requests run with the authenticated recruiter's token so Supabase can enforce RLS.

## 4 Configure sign-in

Enable the email/password provider in Supabase Authentication. Set the local Site URL to `http://localhost:5173` and add your local application URL to allowed redirect URLs. If you use `127.0.0.1`, add that exact origin too.

Email confirmation may be required by your project's settings. Create an account in Shortlist, open the confirmation email, confirm the address, then sign in. Use a dedicated test email while validating the project. This app does not bypass confirmation requirements or provide a password reset flow.

## 5 Set environment variables

From the project root:

```powershell
Copy-Item .env.example .env
```

Edit `.env` with your own values:

```dotenv
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY
XAI_API_KEY=YOUR_XAI_KEY
XAI_MODEL=YOUR_ENABLED_STRUCTURED_OUTPUT_MODEL
```

Use the same project URL and public key for the two Supabase pairs. `VITE_` values are included in the compiled website and must contain only public configuration. `XAI_API_KEY` must stay on the server and must never have a `VITE_` prefix. The model is deliberately configurable: select a currently enabled model in your xAI account that supports `json_schema` structured output. Do not paste an unverified model identifier.

The root `.env` is ignored by Git. Do not send it in the project archive, screenshots or public repositories. Restart `npm run dev` after changing `.env`. Missing browser Supabase values select demo mode; placeholder values select live mode but cannot authenticate.

The public `/api/health` endpoint reports only `configured` and `extractorConfigured` booleans. A `true` value means the variables exist; it does **not** prove credentials, model access, SQL or policies work.

## 6 Verify the live workflow

1. Sign in and create a job. Enter required/preferred skills, experience, education, tasks and technologies. Make the four integer weights total exactly 100.
2. Mark relevant requirements mandatory. Mandatory education must match the configured education criterion.
3. Upload a small readable PDF or DOCX CV, at most 4 MB. PDFs may contain at most 30 pages. Scanned/image-only CVs are unsupported. Only upload CVs you are authorized to process; extraction sends their text to xAI.
4. Wait for upload and extraction. The server stores the file privately before processing it. Inspect the candidate's score, missing skills, mandatory checks, evidence and source text.
5. If extraction is wrong, correct the profile using exact source evidence and save it. Scores are recalculated. Mark the review complete or exclude the candidate as appropriate.
6. Retry a failed saved file without uploading it again. Retrying extraction calls the external model again and may incur usage.
7. Sign in with a second test account and verify that the first account's jobs, results and files are inaccessible.

These are necessary live acceptance checks. They were not performed against your accounts because no credentials were supplied.

## 7 Commands and ports

| Command | What it runs | Address | Terminal |
| --- | --- | --- | --- |
| `npm ci` | Reproducible dependency installation | npm registry | Exits when done |
| `npm run dev` | API and React development servers | 3001 and 5173 | Keep open; Ctrl+C stops both |
| `npm run dev:server` | Only the Node API | http://localhost:3001 | Keep open |
| `npm run dev:client` | Only the Vite UI and API proxy | http://localhost:5173 | Keep open; requires API separately for live mode |
| `npm run typecheck` | Strict TypeScript checks | None | Exits |
| `npm test` | Unit and isolated API tests | Temporary loopback ports | Exits |
| `npm run build` | Typecheck and production UI build into `dist` | None | Exits |
| `npm start` | Node API and existing `dist` UI | http://localhost:3001 | Keep open; Ctrl+C stops it |

Run every command from the project root. For a local production-style run, stop development servers, run `npm run build`, then `npm start`. The server requires `tsx` at runtime, so install this project's full dependencies. Do not use `npm ci --omit=dev` with the current start command. For remote hosting, use HTTPS and a reviewed server runtime; no deployment has been performed.

## 8 Troubleshooting

| Symptom | Check |
| --- | --- |
| Port 5173 already used | Stop the previous instance you started. Vite uses a strict port so the documented URL remains stable. |
| UI still shows demo | Both `VITE_SUPABASE_` values must be set before starting Vite. Restart after editing; rebuild for `npm start`. |
| Authentication fails | Verify URL/key pair, email provider, confirmed email, allowed redirect URLs and network access. |
| Workspace or upload fails | Verify the initial SQL succeeded, both tables exist, the bucket is named `cvs`, and RLS/Storage policies exist. |
| Extraction not configured | Add server-only `XAI_API_KEY` and `XAI_MODEL`, then restart the API. |
| Credentials or model rejected | Check the xAI key, balance/quota and structured-output model access. Never paste keys into the browser. |
| No usable text found | Open the file and confirm text can be selected. Convert scanned files with an OCR tool before using this version. |
| Evidence rejected | Use a contiguous quotation from the extracted source text. Normalized whitespace is accepted; invented or paraphrased quotes are not. |
| Already processing | Refresh. A crashed extraction can be retried after five minutes. |
| Weights rejected | Use whole numbers between 0 and 100, totaling exactly 100. |
| No shortlist | Inspect flagged candidates. Missing mandatory evidence requires correction/review; marking Reviewed alone does not override eligibility. |

## 9 Official references

- [Supabase JavaScript authentication](https://supabase.com/docs/reference/javascript/auth)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Supabase signed download URLs](https://supabase.com/docs/reference/javascript/storage-from-createsignedurl)
- [xAI structured outputs](https://docs.x.ai/developers/model-capabilities/text/structured-outputs)
- [pdf-parse API](https://www.npmjs.com/package/pdf-parse)
