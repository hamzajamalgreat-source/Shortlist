# Requirements Document

## Introduction

Shortlist's backend API is fully implemented in TypeScript but currently runs only in demo mode because no live credentials are configured. This feature covers obtaining the three external API credentials needed (Supabase project, xAI/Grok, and GitHub), wiring them into the project's `.env` file, running the Supabase SQL migration, and verifying that the full live workflow operates end-to-end. It also includes connecting the project repository to GitHub so the codebase is version-controlled remotely.

## Glossary

| Term | Definition |
|---|---|
| **Shortlist** | The CV-screening application described in this repository |
| **Supabase URL** | The HTTPS project URL shown in Supabase → Project Settings → API (e.g. `https://xxxx.supabase.co`) |
| **Supabase Anon Key** | The `anon` / publishable key shown in Supabase → Project Settings → API; safe to include in browser code |
| **xAI API Key** | A secret bearer token obtained from console.x.ai; used server-side only to call Grok |
| **Grok Model** | An xAI model identifier that supports `json_schema` structured output (e.g. `grok-3`) |
| **GitHub PAT** | A Personal Access Token or SSH key used to authenticate `git push` to a GitHub remote |
| **`.env` file** | The root-level environment file (copied from `.env.example`) that supplies credentials to both the Node API and the Vite dev server |
| **SQL migration** | The file `supabase/001_initial.sql` that creates tables, RLS policies, indexes, and the private `cvs` storage bucket |
| **Demo mode** | The credential-free state where the app runs with fictional local data and no network calls |
| **Live mode** | The credential-active state where the app authenticates via Supabase, processes real CVs through Grok, and stores data in PostgreSQL |
| **RLS** | Row-Level Security — the Supabase/PostgreSQL mechanism that isolates each recruiter's data |
| **Health endpoint** | `GET /api/health` — returns `{ configured: boolean, extractorConfigured: boolean }` |

## Requirements

### Requirement 1: Supabase Project Setup

**User Story:** As a recruiter, I want a Supabase project configured with the correct schema so that the backend can authenticate my account and store jobs, candidates, and CV files securely.

#### Acceptance Criteria

1.1 WHEN the recruiter opens Supabase → Project Settings → API, THE system (Supabase dashboard) SHALL display a project URL matching the pattern `https://<project-ref>.supabase.co` and an `anon` key.

1.2 WHEN the recruiter runs `supabase/001_initial.sql` in the Supabase SQL editor, THE system SHALL create the `jobs` table, `candidates` table, `cvs` storage bucket, all indexes, foreign-key constraints, and RLS policies without error.

1.3 WHEN RLS setup is complete, THE system SHALL enforce that a signed-in recruiter can only read and write rows where `owner_id` matches their own authenticated user ID.

1.4 WHEN the recruiter enables the email/password provider in Supabase Authentication, THE system SHALL allow new account creation and sign-in from `http://localhost:5173`.

1.5 IF the SQL migration is run more than once against the same database, THEN THE system SHALL return an error rather than silently duplicating or overwriting schema objects.

---

### Requirement 2: Environment Variable Configuration

**User Story:** As a recruiter, I want to configure environment variables in a single `.env` file so that both the Node API and Vite dev server switch from demo mode to live mode on the next startup.

#### Acceptance Criteria

2.1 WHEN the recruiter copies `.env.example` to `.env` and fills in all six credential fields (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `XAI_API_KEY`, `XAI_MODEL`), THE system SHALL start in live mode on the next `npm run dev`.

2.2 WHEN `npm run dev` starts with valid `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set, THE frontend SHALL present the sign-in screen instead of the demo workspace.

2.3 WHEN `GET /api/health` is called after the server starts with all variables set, THE system SHALL return `{ "configured": true, "extractorConfigured": true }`.

2.4 IF `XAI_API_KEY` or `XAI_MODEL` is absent from `.env`, THEN THE system SHALL return `{ "extractorConfigured": false }` from `GET /api/health` and SHALL return a `503` error when the recruiter attempts to process a CV.

2.5 IF only some of the four Supabase variables are set, THEN THE system SHALL refuse to start live mode and SHALL surface a configuration error in the browser console describing which variable is missing.

2.6 THE `.env` file SHALL never be committed to Git; the `.gitignore` entry for `.env` SHALL prevent it from being staged.

---

### Requirement 3: xAI / Grok API Key

**User Story:** As a recruiter, I want to supply a valid xAI API key and model name so that the server can extract structured profile data from uploaded CVs.

#### Acceptance Criteria

3.1 WHEN the recruiter opens `console.x.ai`, creates an API key, and copies it into `XAI_API_KEY` in `.env`, THE system SHALL accept the key on the next server restart without further code changes.

3.2 WHEN the recruiter sets `XAI_MODEL` to a model identifier that supports `json_schema` structured output (e.g. `grok-3`), THE system SHALL use that model for all extraction requests.

3.3 WHEN a CV is processed and extraction succeeds, THE system SHALL return a `Scored` candidate with a populated `profile` and `score` field.

3.4 IF the xAI key is invalid or the model does not support structured output, THEN THE system SHALL set the candidate status to `Failed` and SHALL store a human-readable error message in the candidate's `error` field.

3.5 THE `XAI_API_KEY` value SHALL only be read by the Node API process; it SHALL never be assigned a `VITE_` prefix and SHALL never be included in the compiled browser bundle.

---

### Requirement 4: GitHub Repository Connection

**User Story:** As a recruiter, I want the project pushed to a GitHub remote so that the codebase is version-controlled and accessible for collaboration or future deployment.

#### Acceptance Criteria

4.1 WHEN the recruiter creates a new empty GitHub repository and runs `git remote add origin <url>`, THE system (local git) SHALL record the remote without error.

4.2 WHEN the recruiter runs `git push -u origin main` (or `master`) with a valid GitHub PAT or SSH key, THE system SHALL upload all committed source files to GitHub.

4.3 WHEN the push completes, THE GitHub repository SHALL contain all source files and SHALL not contain `.env`, `node_modules`, or any CV files, as enforced by `.gitignore`.

4.4 IF the GitHub repository already has commits that differ from the local branch, THEN THE system SHALL reject the push and SHALL require the recruiter to pull and resolve conflicts before retrying.

4.5 WHERE the recruiter prefers HTTPS authentication, THE system SHALL accept a GitHub Personal Access Token (classic or fine-grained with `Contents: write` scope) in place of a password.

4.6 WHERE the recruiter prefers SSH authentication, THE system SHALL accept an SSH key pair registered in GitHub → Settings → SSH and GPG keys.

---

### Requirement 5: End-to-End Live Workflow Verification

**User Story:** As a recruiter, I want to run a complete job-creation-to-shortlist cycle after all credentials are set so that I can confirm every integration point works correctly.

#### Acceptance Criteria

5.1 WHEN the recruiter signs in, creates a job with valid criteria (weights summing to 100), uploads a readable PDF or DOCX CV ≤ 4 MB, and triggers processing, THE system SHALL transition the candidate through `Uploaded → Extracting → Checking → Scored` and SHALL display a final score and eligibility result.

5.2 WHEN two separate recruiter accounts each upload CVs for their own jobs, THE system SHALL ensure that neither account can read, download, or score the other account's candidates or files.

5.3 WHEN the recruiter corrects an extracted profile field and saves it, THE system SHALL recalculate the score and SHALL update the candidate's eligibility without requiring a re-upload.

5.4 WHEN the recruiter marks candidates as Reviewed or Excluded and exports the shortlist to CSV, THE system SHALL include only Eligible, non-excluded, Scored candidates in the exported file.

5.5 IF a CV processing step fails (e.g. network error, model rejection), THEN THE system SHALL set the candidate to `Failed`, SHALL store the error message, and SHALL allow the recruiter to retry processing the already-uploaded file without re-uploading it.
