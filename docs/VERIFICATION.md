# Shortlist Verification Record

Verified locally on 18 November 2026 using Node.js 24.11.0. This record separates implemented behavior from live service validation. No deployment, paid extraction, account creation or SQL execution was performed.

## Verified

| Check | Result |
| --- | --- |
| `npm test` | 39 tests passed across 3 files |
| `npm run typecheck` | Passed; also runs inside the build command |
| `npm run build` | Passed; Vite production output generated in `dist` |
| `npm start` smoke test | Built UI returned HTTP 200, health reported missing credentials accurately, and unauthenticated workspace returned HTTP 401 |
| Runtime dependency audit | `npm audit --omit=dev --json` reported zero vulnerabilities at the time checked |
| Full dependency audit | Five high-severity development/build dependency entries; see details below |
| Independent review | Scoring, API ownership, file validation, RLS definitions and frontend session boundaries reviewed; blocking findings corrected |

The test suite covers weight validation and formulas, technology aliases and false matches, overlapping/ongoing employment, incomplete experience, mandatory eligibility, project boundaries, repeatability, per-job ranking and ties. Backend tests cover missing/invalid authentication, ownership filters before file access, invalid job inputs, real parsing of generated PDF/DOCX files, malformed uploads, bounded DOCX expansion, evidence checks, full isolated processing and prevention of duplicate processing. Frontend tests cover fictional demo contracts and CSV escaping, formula-injection prevention and shortlist gates.

Supabase queries and Grok extraction are mocked in API integration tests. Real parser libraries execute against generated files. These tests do not prove that a remote database is configured correctly or that an external model returns correct facts.

## Browser walkthrough

The local demo was opened in the in-app browser and the following outcomes were observed:

- The eight fictional candidate records render with scores, ranks and flagged statuses.
- Job creation works; a 99 percent weight total disables creation, and 100 percent permits it.
- A new job opens with a correct empty state.
- Search narrows results to the entered candidate name.
- The Needs Review filter shows the two flagged sample records.
- Candidate details show component scores, mandatory evidence, source quotations and editable profile JSON.
- Marking a flagged record Reviewed preserves its mandatory review flag. Saving a profile correction resets the review status.
- CSV download contains exactly the five eligible sample candidates, even when the Needs Review table filter is active. The downloaded file was inspected.
- Sample reset restores the original workspace.
- Laptop and smaller responsive layouts were inspected; no page-width overflow was observed at the checked sizes. Responsive navigation opens and closes.
- No browser warning/error log entries were returned during the walkthrough.

The supplied preview image shows the verified demo. It contains fictional data only.

## Known dependency advisories

The full online npm audit reported five high-severity entries involving `picomatch` and dependent development tools `fdir`, `tinyglobby`, `vite` and `vitest`. The underlying advisory is [GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf), concerning repeated extglob patterns causing excessive regular-expression work. The registry exposed picomatch releases only through 4.0.7 when checked; no patched newer version was available. No forced downgrade or unverified patch was applied.

The production-only dependency audit reported zero advisories. This distinction does not erase the build-tool issue: keep the development server local, avoid feeding untrusted glob patterns into tooling, and review supported patched releases before a public release. Offline npm audit results were not used as security evidence.

The production build emits harmless upstream Zod annotation warnings; Rollup removes the comments and finishes successfully. They did not fail typechecking or tests.

## Not tested

- Execution of `supabase/001_initial.sql` against a real Supabase project.
- Actual two-recruiter row and private-file isolation in Supabase.
- Real signup, email confirmation and signed-in browser workflows.
- Actual xAI credentials, enabled model, billing/quota, structured output or semantic extraction accuracy.
- Real cloud upload failure/retry under unstable network conditions.
- Vercel or any other remote deployment and serverless duration limits.
- Load, prolonged reliability, accessibility certification, deliberate hostile-file fuzzing or fairness/predictive validity.

Run the live acceptance steps in the setup guide before using real applicant data. This deliverable is locally verified academic software, not a production-readiness certification.

## Assumed and inferred

**Assumed:** a small recruiter-owned academic workspace; exact scoring rules from the proposal; create a new role when changing criteria; authorized external processing of CVs is the recruiter's responsibility.

**Inferred:** the source implements the proposed Supabase isolation boundary because policies, ownership checks and relationships are present. Only a real two-account test can verify the deployed configuration.
