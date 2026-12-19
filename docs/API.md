# API Documentation

This document describes all available API endpoints for the Shortlist application.

## Base URL

```
http://localhost:3001/api
```

## Authentication

Most endpoints (except `/health` and `/faq`) require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <SUPABASE_JWT_TOKEN>
```

## Public Endpoints

### GET /health
Check server configuration and feature availability.

**Response:**
```json
{
  "configured": true,
  "extractorConfigured": true
}
```

### GET /faq
Retrieve frequently asked questions.

**Response:**
```json
[
  {
    "id": "1",
    "question": "How is the fit score calculated?",
    "answer": "The fit score is a weighted combination..."
  }
]
```

## Authenticated Endpoints

### Workspace

#### GET /workspace
Get all jobs and candidates for the authenticated user.

**Response:**
```json
{
  "jobs": [
    {
      "id": "uuid",
      "owner_id": "user_id",
      "created_at": "2026-11-12T10:00:00Z",
      "title": "Senior Frontend Developer",
      "department": "Engineering",
      "location": "Remote",
      "employment": "Full-time",
      "description": "...",
      "requiredSkills": ["React", "TypeScript"],
      "preferredSkills": ["Next.js"],
      "minYears": 3,
      "educationRequirement": "Bachelor in CS",
      "technologies": ["React"],
      "requiredTasks": ["Build web interfaces"],
      "preferredTasks": ["Maintain design systems"],
      "weights": { "skills": 40, "experience": 25, "projects": 25, "education": 10 },
      "mandatory": []
    }
  ],
  "candidates": []
}
```

### Jobs

#### POST /jobs/parse
Parse a job description from plain text using AI.

**Request:**
```json
{
  "text": "Job description text..."
}
```

**Response:** Structured JobInput object

#### POST /jobs/parse-file
Parse a job description from PDF/DOCX.

**Request:** Multipart form with `file` field

**Response:**
```json
{
  "text": "Extracted text from document"
}
```

#### POST /jobs
Create a new job.

**Request:**
```json
{
  "title": "Senior Frontend Developer",
  "department": "Engineering",
  "location": "Remote",
  "employment": "Full-time",
  "description": "...",
  "requiredSkills": ["React"],
  "preferredSkills": [],
  "minYears": 3,
  "educationRequirement": "",
  "technologies": ["React"],
  "requiredTasks": [],
  "preferredTasks": [],
  "weights": { "skills": 40, "experience": 25, "projects": 25, "education": 10 },
  "mandatory": []
}
```

**Response:** Created Job object with id and created_at

#### DELETE /jobs/:id
Delete a job and all associated candidates.

**Response:**
```json
{
  "deleted": true
}
```

### Candidates

#### POST /jobs/:jobId/candidates
Upload a CV (PDF or DOCX).

**Request:** Multipart form with `file` field

**Response:** Created Candidate object

#### POST /candidates/:id/process
Extract candidate profile from uploaded CV and calculate fit score.

**Response:** Updated Candidate object with profile and score

#### PATCH /candidates/:id
Update candidate profile or review status.

**Request:**
```json
{
  "profile": {
    "schemaVersion": "1.0",
    "name": "John Doe",
    "headline": "Senior Developer",
    "skills": [
      {
        "name": "React",
        "evidence": "Led React development..."
      }
    ],
    "experience": [],
    "education": {
      "relation": "meets",
      "qualification": "BS Computer Science",
      "evidence": "..."
    },
    "projects": [],
    "warnings": []
  }
}
```

Or:

```json
{
  "review_status": "Reviewed"
}
```

**Response:** Updated Candidate object

#### DELETE /candidates/:id
Delete a candidate and their CV file.

**Response:**
```json
{
  "deleted": true
}
```

#### GET /candidates/:id/file
Get a signed download URL for a candidate's CV.

**Response:**
```json
{
  "url": "https://..."
}
```

## Error Responses

All errors follow this format:

```json
{
  "error": "Human-readable error message"
}
```

Common status codes:
- `400` - Bad request (validation error)
- `401` - Unauthorized (missing or invalid token)
- `404` - Not found
- `409` - Conflict (e.g., duplicate processing)
- `422` - Unprocessable entity (validation error)
- `429` - Rate limit exceeded
- `500` - Server error
- `503` - Service unavailable (dependency not configured)

## Rate Limiting

- **Global:** 100 requests per minute per IP
- **CV Processing:** 10 requests per minute per user
- **Job Parsing:** Subject to external API limits (Groq, OpenAI, XAI)

## File Upload Limits

- Maximum file size: 4 MB
- Supported formats: PDF, DOCX
- Maximum PDF pages: 30

