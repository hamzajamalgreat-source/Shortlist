# Shortlist Project Guide

Shortlist helps a recruiter compare CV evidence against the requirements of one job at a time. It implements the attached proposal as a local-first academic application with an interactive sample workspace and a separate credential-dependent live mode. A recruiter remains responsible for evidence review and every hiring decision.

## 1 Scope and product decisions

The application includes recruiter email/password authentication, immutable job criteria, selectable-text PDF/DOCX upload, private storage, structured Grok extraction, validated evidence, repeatable scoring, eligibility flags, ranking, profile correction, review/exclusion, retry and shortlist CSV export.

The interface uses an ivory workspace, dark green navigation, restrained green accents, generous spacing and candidate detail panels. Information density supports comparing candidates without hiding evidence behind a single score.

**Assumptions:** this is a small academic recruiter workspace, not a commercial applicant tracking system. Job criteria are immutable after creation so existing analyses cannot silently change meaning. Create a new job for different criteria. The UI is responsive, but there is no separate mobile app.

**Out of scope:** OCR, automatic hiring/rejection, interviews, bulk email, ATS integrations, custom model training, candidate self-service, password recovery, comprehensive audit history, automated retention and production infrastructure. An eligibility result does not contact or reject an applicant.

## 2 Architecture

```mermaid
flowchart LR
  UI[React and TypeScript] --> Auth[Supabase Auth]
  UI -->|Bearer token| API[Node Express API]
  API -->|User scoped client and RLS| DB[(Supabase PostgreSQL)]
  API --> Store[Private Supabase CV storage]
  Store --> Parse[pdf-parse or Mammoth]
  Parse --> Extract[Grok extraction]
  Extract --> Validate[Zod and evidence checks]
  Validate --> Rules[TypeScript scoring and ranking]
  Rules --> DB
  DB --> API
  API --> UI
```

React manages the interface and sign-in session. Every protected API request carries a bearer token. The API verifies the token through Supabase `getUser`, then queries using that user's token and explicit ownership filters. RLS provides a separate tenant boundary in PostgreSQL and Storage. No service-role key is required.

The API reads a stored CV, extracts text, asks Grok for factual fields and validates the result with Zod. It also requires evidence to occur in the source text after whitespace normalization. TypeScript alone computes scores, eligibility and ranks. Grok never returns those decisions.

Processing is synchronous in this version. Each file progresses through Uploaded, Extracting, Checking and Scored, or Failed. The frontend queues files and displays progress/errors. Atomic database status updates prevent simultaneous processing of the same record. A stalled process can be reclaimed after five minutes. This is not a durable background-job system; long or hostile files need worker isolation before a wider release.

## 3 Source layout

| Path | Responsibility |
| --- | --- |
| `client/src` | React views, demo fixtures, session/API client and styling |
| `client/vite.config.ts` | Local proxy and frontend production build |
| `shared/schema.ts` | Job/profile validation and shared TypeScript contracts |
| `shared/scoring.ts` | Versioned aliases, scoring, eligibility and stable per-job ranking |
| `server/app.ts` | Express API, authentication, ownership, upload, processing and correction |
| `server/parser.ts` | File signature checks, DOCX archive limits and text extraction |
| `server/extractor.ts` | xAI request, structured-output validation and source quote checks |
| `server/config.ts` | Environment settings and limits |
| `server/index.ts` | Node listener and local startup |
| `api/[...path].ts` | Optional serverless adapter; hosting configuration still requires review |
| `supabase/001_initial.sql` | Initial tables, constraints, indexes, RLS and private storage |
| `tests` and `server/*.test.ts` | Scoring and isolated backend regression checks |
| `docs` | Setup, architecture and verification documentation |

## 4 Data model

`jobs` stores `id`, `owner_id`, creation time and validated criteria in JSONB. Criteria include title, department, location, employment type, description, skills, experience, education, technologies, tasks, weights and mandatory requirements.

`candidates` stores the owning job/recruiter, original filename, private storage path, processing status, eligibility, review status, parsed source text, extracted profile JSON, score JSON, errors and timestamps. A composite foreign key ensures the job and candidate share the same owner. Storage paths use `owner_id/job_id/candidate_id.pdf` or `.docx`.

The proposal's analysis and score concepts are embedded in each candidate as JSONB in this smallest complete implementation. They are not separate analysis-history tables. Each profile includes schema version `1.0`; scores store rule version `1.0.0`, alias version `1.0.0` and the analysis month. Reprocessing replaces the previous result. No historical snapshots or reviewer audit trail are claimed.

Only signed-in owners can see their records. Recruiters can update their own candidate records directly through Supabase because the backend uses their permissions. RLS isolates tenants; it does not make scores tamper-proof certifications.

## 5 Scoring rules

The four integer weights must total exactly 100. The final score is:

```text
(skills × skillsWeight + experience × experienceWeight
 + projects × projectsWeight + education × educationWeight) / 100
```

Component and final scores are stored to two decimal places.

| Component | Rule |
| --- | --- |
| Skills | Distinct required skills with evidence divided by distinct required skills, multiplied by 100. No required skills yields 100 with an explanation. Preferred skills affect ties only. |
| Experience | Non-overlapping relevant elapsed months divided by 12, then divided by required years, capped at 100. No minimum yields 100. |
| Education | Meets 100, related 70, not stated 50, below 0. No requirement yields 100. The qualification relation is an extracted interpretation requiring recruiter verification. |
| Projects | Average of usable projects. Each is technology relevance 50%, task relevance 30% and evidence/context 20%. No usable project yields 0. |

Project technology relevance is matched listed job technologies divided by listed job technologies, multiplied by 100. No job technology list yields 0 and an explanation. Required task evidence gives 100 for task relevance; preferred-only evidence gives 50; otherwise 0. A supported personal role contributes 50 to the evidence subscore, and a concrete result or implementation detail contributes another 50.

Skill names use exact normalized matching with a narrow, saved equivalence list, such as React.js to React and Node.js to Node. Java and JavaScript are distinct. Required skills and technologies are deduplicated before computing ratios.

Experience uses elapsed month intervals `[start, end)`. Current employment ends at the frozen candidate creation month; re-scoring does not accumulate additional months as the clock advances. Overlapping roles count once. Undated work is not guessed. When extraction warnings exist and the evidenced experience is below a mandatory threshold, the candidate needs review instead of receiving a conclusive failure. This conservative rule can also flag unrelated warnings; the tradeoff is deliberate.

## 6 Eligibility and ranks

Mandatory skills are met only with supported evidence. An absent skill produces an unknown result, not proof of failure. Mandatory experience is met when dated relevant periods reach the threshold; clearly insufficient evidenced periods fail unless extraction uncertainty requires review. Mandatory education needs an evidenced `meets` relation; an unstated qualification is unknown.

- **Eligible:** every mandatory requirement is met.
- **Needs Review:** no conclusive failure, but at least one mandatory requirement is unknown.
- **Not Eligible:** at least one mandatory requirement conclusively fails under the saved rules.

Only Scored, Eligible, non-excluded candidates receive ranks. Each job ranks independently. Order is final score descending, preferred-skill matches descending, project score descending, experience score descending, then stable candidate ID ascending. Tie breaks set display order and do not establish that one person is better overall.

Review status is separate: Unreviewed, Reviewed or Excluded. Marking a record Reviewed does not override an unresolved mandatory requirement. Correct the extracted profile using CV evidence to resolve an extraction error, or exclude it. The application does not invent evidence to clear a flag.

## 7 API contract

Responses are JSON directly, without a `data` wrapper. Errors use `{ "error": "actionable message" }` and an appropriate HTTP status. All routes except health require a verified bearer token.

| Method | Route | Result |
| --- | --- | --- |
| GET | `/api/health` | Configuration-presence flags; no credential validation |
| GET | `/api/workspace` | Owned jobs and candidates, with per-job ranks |
| POST | `/api/jobs` | Validate and create job; returns Job |
| POST | `/api/jobs/:id/candidates` | Multipart `file`; store private PDF/DOCX and create Uploaded candidate |
| POST | `/api/candidates/:id/process` | Download saved CV, parse, extract, validate, score and persist |
| PATCH | `/api/candidates/:id` | Correct `profile` and/or set `review_status`; corrections recalculate scores |
| GET | `/api/candidates/:id/file` | Owner-only signed download URL valid for 60 seconds |

Each route validates ownership before accessing data or files. The general API limit is 100 requests per minute per IP; processing is limited to 10 per minute per IP. These local process limits do not provide shared distributed quotas.

## 8 Privacy and boundaries

CV files are private, and short-lived download URLs are issued only after authentication and ownership checks. Files are limited to 4 MB and PDFs to 30 pages. DOCX validation checks the archive directory, up to 2,000 entries and 16 MB expanded data, including bounded decompression checks; extracted text is limited to 100,000 characters. The API avoids logging full CV text, contact details, keys or upstream model responses.

Live processing sends CV text and job criteria to xAI. Secure storage does not remove the need to obtain authorization for processing, explain external data transfer and define a retention policy. This version has no automated deletion/retention feature; project administrators must implement an appropriate lifecycle before wider use.

Evidence checking verifies source membership and explicit skill/technology support. It does not prove that job relevance, qualifications, dates or candidate claims are true. Treat extracted text and model output as untrusted. Source quotes help review; they do not establish factual or semantic accuracy.

Scoring excludes protected characteristics. This does not establish fairness, legal compliance or predictive validity. No real candidate decisions should rely solely on the score. Deliberately hostile files, parsing CPU/memory limits, distributed abuse prevention, account recovery, audit history, consent and retention require further work for a public release.

## 9 Extension plan

1. Complete the two-account live RLS and Storage acceptance checks with your own test project.
2. Exercise readable PDF/DOCX, invalid files, service failures, retries and profile corrections against the selected Grok model.
3. Add durable background workers, parser isolation, hard resource deadlines and shared quotas before increasing volume.
4. Add consent/retention controls, deletion and reviewer audit history before processing larger real applicant datasets.
5. Add a reviewed hosting configuration and monitor errors without collecting CV contents.

No commit, push, database execution or deployment is part of the supplied deliverable.
