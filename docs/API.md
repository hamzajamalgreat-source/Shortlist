# API Endpoints

All API endpoints are prefixed with `/api`. Authentication is required for most endpoints using Bearer token auth (Supabase JWT).

## Health & Configuration

### GET `/api/health`

Returns server configuration status.

**Authentication**: Not required

**Response** (200):
```json
{
  "configured": true,
  "extractorConfigured": true
}
```

- `configured`: Supabase is properly set up (URL and key present)
- `extractorConfigured`: CV extraction service is available (Groq, OpenAI, or XAI API key configured)

## FAQ

### GET `/api/faq`

Returns frequently asked questions and answers.

**Authentication**: Not required (but recommended for rate limiting consistency)

**Response** (200):
```json
[
  {
    "id": "1",
    "question": "How is the fit score calculated?",
    "answer": "The fit score is a weighted combination of four categories: skills (35%), experience (30%), projects (25%), and education (10%)..."
  }
]
```

**Data**: Loaded from `server/src/data/faq.json` at server startup. Contains 4-5 essential questions and answers.

## Workspace

### GET `/api/workspace`

Returns all jobs and candidates for the authenticated user.

**Authentication**: Required (Bearer token)

**Response** (200):
```json
{
  "jobs": [
    {
      "id": "uuid",
      "owner_id": "user-uuid",
      "created_at": "2026-11-19T...",
      "title": "Senior Frontend Developer",
      "department": "Engineering",
      "location": "Remote",
      "employment": "Full-time",
      "description": "...",
      "requiredSkills": ["React", "TypeScript"],
      "preferredSkills": ["Next.js"],
      "minYears": 3,
      "educationRequirement": "Bachelor in CS",
      "technologies": ["React", "TypeScript"],
      "requiredTasks": ["Build UI components"],
      "preferredTasks": ["Maintain design system"],
      "weights": { "skills": 40, "experience": 25, "projects": 25, "education": 10 },
      "mandatory": [
        { "id": "uuid", "type": "skill", "value": "React" },
        { "id": "uuid", "type": "experience", "value": 3 }
      ]
    }
  ],
  "candidates": [
    {
      "id": "uuid",
      "owner_id": "user-uuid",
      "job_id": "uuid",
      "filename": "alice-smith.pdf",
      "storage_path": "user-id/job-id/file-id.pdf",
      "created_at": "2026-11-19T...",
      "updated_at": "2026-11-19T...",
      "status": "Scored",
      "source_text": "Alice Smith...",
      "profile": { "name": "Alice Smith", ... },
      "score": { "final": 95, "eligibility": "Eligible", ... },
      "eligibility": "Eligible",
      "review_status": "Unreviewed",
      "error": null,
      "rank": 1
    }
  ]
}
```

**Errors**:
- 401: User not authenticated
- 503: Supabase not configured on server
- 500: Database error

## Jobs

### POST `/api/jobs`

Create a new job opening.

**Authentication**: Required

**Request Body**:
```json
{
  "title": "Frontend Engineer",
  "department": "Engineering",
  "location": "Remote",
  "employment": "Full-time",
  "description": "...",
  "requiredSkills": ["React"],
  "preferredSkills": [],
  "minYears": 2,
  "educationRequirement": "Bachelor",
  "technologies": ["React", "TypeScript"],
  "requiredTasks": ["Build UI"],
  "preferredTasks": [],
  "weights": { "skills": 40, "experience": 25, "projects": 25, "education": 10 },
  "mandatory": []
}
```

**Response** (201): Job object (see workspace response)

**Errors**:
- 400: Invalid job data
- 401: Not authenticated
- 500: Database error

### DELETE `/api/jobs/:id`

Delete a job and all associated candidates' files.

**Authentication**: Required

**Response** (200):
```json
{
  "deleted": true
}
```

**Errors**:
- 404: Job not found or not owned by user
- 500: Database error

### POST `/api/jobs/parse-file`

Extract text from an uploaded job description file (PDF or DOCX).

**Authentication**: Not strictly required but rate-limited

**Request**: Form data with file field (single PDF/DOCX, max 4 MB)

**Response** (200):
```json
{
  "text": "Senior Frontend Engineer role..."
}
```

**Errors**:
- 400: No file provided or file too large
- 500: File parsing failed

### POST `/api/jobs/parse`

Parse job description text with AI to extract structured job criteria.

**Authentication**: Not strictly required

**Request Body**:
```json
{
  "text": "We are hiring a Senior Frontend Engineer..."
}
```

**Response** (200): Job criteria object (same structure as POST `/api/jobs`)

**Errors**:
- 400: Text too short (<20 chars) or too long (>20k chars)
- 422: AI response could not be parsed or validated
- 429: Parsing service rate limited
- 502: Parsing service unavailable
- 503: No extraction service configured

## Candidates

### POST `/api/jobs/:id/candidates`

Upload a candidate CV file (PDF or DOCX).

**Authentication**: Required

**Request**: Form data with single file field (max 4 MB)

**Response** (201):
```json
{
  "id": "uuid",
  "owner_id": "user-uuid",
  "job_id": "job-uuid",
  "filename": "alice-smith.pdf",
  "storage_path": "user-id/job-id/file-id.pdf",
  "created_at": "2026-11-19T...",
  "status": "Uploaded",
  "profile": null,
  "score": null,
  "eligibility": "Needs Review",
  "review_status": "Unreviewed",
  "error": null
}
```

**Errors**:
- 400: No file or invalid file type
- 404: Job not found
- 500: File storage or database error

### POST `/api/candidates/:id/process`

Extract profile from CV and calculate fit score.

**Authentication**: Required

**Rate Limiting**: 10 requests per minute per IP

**Response** (200): Candidate object with populated profile and score

**Process**:
1. Locks candidate as "Extracting" (prevents concurrent processing)
2. Downloads CV from storage
3. Extracts text from PDF/DOCX
4. Sends text to AI service for profile extraction
5. Validates evidence quotes exist in source text
6. Calculates fit score against job criteria
7. Saves result or error message

**Errors**:
- 409: Candidate already processing (wait 5 minutes to retry stalled process)
- 503: No extraction service configured
- 502: AI service unavailable
- 500: Processing error (candidate saved with error message)

### PATCH `/api/candidates/:id`

Update candidate profile or review status.

**Authentication**: Required

**Request Body** (at least one required):
```json
{
  "profile": {
    "schemaVersion": "1.0",
    "name": "Alice Smith",
    "skills": [{"name": "React", "evidence": "..."}],
    ...
  },
  "review_status": "Reviewed"
}
```

**Response** (200): Updated candidate object

**Errors**:
- 400: Invalid profile data or missing profile/review_status
- 409: Candidate still processing
- 500: Database error

### DELETE `/api/candidates/:id`

Delete a candidate and their uploaded CV file.

**Authentication**: Required

**Response** (200):
```json
{
  "deleted": true
}
```

**Errors**:
- 404: Candidate not found
- 500: Database error

### GET `/api/candidates/:id/file`

Get a temporary signed URL to download candidate's CV file.

**Authentication**: Required

**Response** (200):
```json
{
  "url": "https://..."
}
```

**URL Validity**: 60 seconds

**Errors**:
- 404: Candidate not found
- 500: Could not create signed URL

## Authentication

### Bearer Token Format

All authenticated endpoints expect an `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

Tokens are Supabase JWT tokens obtained through Supabase authentication. The token is validated on the server against Supabase's public key.

### Error Responses

Authentication errors return 401:
```json
{
  "error": "Sign in to access this workspace."
}
```

or

```json
{
  "error": "Your sign-in has expired. Sign in again."
}
```

## Rate Limiting

- Global: 100 requests per minute per IP
- Processing: 10 processing requests per minute per IP

Exceeding limits returns 429 with message: "Too many requests. Please wait a minute."

## Error Handling

All errors follow a consistent format:

```json
{
  "error": "Human-readable error message"
}
```

Common status codes:
- 200: Success
- 201: Resource created
- 400: Bad request (validation error)
- 401: Unauthorized (auth required or expired)
- 404: Resource not found
- 409: Conflict (e.g., resource already processing)
- 422: Unprocessable entity (validation failed after submission)
- 429: Too many requests (rate limited)
- 500: Internal server error
- 502: Bad gateway (external service error)
- 503: Service unavailable (not configured)
