# Vercel-Only Deployment with Supabase

This document describes the complete Vercel-only deployment of Shortlist with no separate backend server needed.

## Architecture

### Frontend
- **Location**: `client/` directory
- **Build Tool**: Vite with React
- **Deployment**: Vercel (automatic from GitHub)
- **Output**: Static files in `dist/`

### Backend
- **Type**: Vercel Serverless Functions
- **Location**: `api/` directory  
- **Language**: TypeScript (compiled to Node.js)
- **Deployment**: Automatic with Vercel
- **No permanent file system**: Files stored in Supabase Storage

### Database & Auth
- **Provider**: Supabase
- **Auth**: Supabase Auth (email/password)
- **Storage**: PostgreSQL database
- **File Storage**: Supabase Storage bucket (cvs)
- **Credentials**: Environment variables in Vercel

## API Endpoints

All endpoints require Bearer token authentication in `Authorization` header.

### Jobs
- `GET /api/workspace` - List user's jobs and candidates
- `POST /api/jobs` - Create new job
- `DELETE /api/jobs/[id]` - Delete job and associated candidates

### Candidates
- `POST /api/jobs/[id]/candidates` - Upload CV file (multipart form-data)
- `POST /api/candidates/[id]/process` - Extract and score CV
- `PATCH /api/candidates/[id]` - Update candidate profile or review status
- `DELETE /api/candidates/[id]` - Delete candidate

### Other
- `GET /api/health` - Check Supabase and AI extraction service configuration
- `GET /api/faq` - Get FAQ data

## Environment Variables (Vercel)

Required in Vercel project settings:

```
VITE_SUPABASE_URL=https://appdhtkjajgigpitaatv.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_ZdUoGJboNCzzcqihgu0LAw_fDNBgssW
```

Optional (for CV extraction):
```
GROQ_API_KEY=gsk_...
GROQ_MODEL=mixtral-8x7b-32768

OR

OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o

OR

XAI_API_KEY=...
XAI_MODEL=grok-2
```

## How It Works

### Authentication Flow
1. User signs up via `/auth` (frontend)
2. Supabase Auth creates user and returns session
3. Frontend stores session token
4. All API calls include `Authorization: Bearer <token>`
5. API functions verify token with Supabase Auth
6. Invalid tokens get 401 response

### File Upload Flow
1. User uploads CV file via multipart form-data
2. API handler extracts filename and binary data
3. Validates file size and extension
4. Uploads to Supabase Storage at `{userId}/{jobId}/{candidateId}.pdf`
5. Creates database record with status="Uploaded"
6. Returns candidate object to frontend

### CV Processing Flow
1. User clicks "Process all" or automatic processing starts
2. Frontend calls `POST /api/candidates/[id]/process`
3. API handler:
   - Downloads file from Supabase Storage
   - Parses PDF or DOCX to plain text
   - Calls AI extraction service (Groq/OpenAI/xAI)
   - Gets structured profile (skills, experience, education, projects)
   - Scores candidate against job criteria
   - Stores results in database (status="Scored")
4. Frontend updates UI with results

### Data Storage
- **Jobs**: PostgreSQL table `jobs` (user's criteria)
- **Candidates**: PostgreSQL table `candidates` (CV metadata + extracted profile)
- **File Storage**: Supabase Storage bucket `cvs`

## Testing the Deployment

### 1. Sign Up & Login
```
1. Go to: https://shortlist-hamza-51c8.vercel.app
2. Click "Create an account"
3. Enter email and password
4. Should see workspace overview
```

### 2. Create a Job
```
1. Click "New job" button
2. Fill in job details (title, department, location, etc.)
3. Set scoring weights
4. Click "Create job"
5. Should see job in sidebar
```

### 3. Upload and Process CV
```
1. Click "Upload CVs" button
2. Select a PDF or DOCX file
3. File should upload (see "Uploaded" status)
4. Click "Process all" or automatic processing starts
5. Wait for extraction (1-2 minutes depending on service)
6. Should see candidate profile with scores
```

### 4. Verify Logout Works
```
1. Click logout button (bottom sidebar)
2. Should immediately see login/signup screen
3. Should NOT see workspace anymore
```

### 5. Verify Data Persists
```
1. Log back in with same email/password
2. Jobs and candidates should still be there
3. Scores should not change
```

## Troubleshooting

### "Something interrupted the workspace" error
**Cause**: API endpoint failed to return data
**Fix**:
- Check browser console for error details
- Verify Supabase credentials are set in Vercel
- Check API handler logs in Vercel dashboard

### File upload fails
**Cause**: Storage permission or multipart parsing issue
**Fix**:
- Verify file is PDF or DOCX
- Check file size < 4 MB
- Check Supabase Storage bucket permissions

### CV processing never completes
**Cause**: AI extraction service down or no API key configured
**Fix**:
- Check `/api/health` endpoint response
- Verify GROQ_API_KEY or OPENAI_API_KEY set in Vercel
- Check Vercel function logs for timeout errors

### Logout not working
**Cause**: Session state not cleared properly
**Fix**:
- Hard refresh browser (Ctrl+F5)
- Clear browser localStorage for domain
- Try in private/incognito window

## Deployment Status

- ✅ Frontend: Deployed on Vercel
- ✅ API Functions: Deployed on Vercel
- ✅ Database: Supabase (PostgreSQL)
- ✅ Authentication: Supabase Auth
- ✅ File Storage: Supabase Storage
- ✅ Environment Variables: Set in Vercel
- ✅ TypeScript Compilation: Passing
- ✅ Latest Deployment: READY

## No Backend Server Needed

This deployment requires **NO separate backend server**:
- ❌ NOT needed: Heroku, Railway, Render, DigitalOcean
- ❌ NOT needed: Docker container
- ❌ NOT needed: Persistent file system
- ✅ Everything runs on: Vercel Functions (serverless)

All data is stored in Supabase (database + file storage). The frontend talks directly to Supabase Auth and Vercel Functions. The functions use Supabase client to access data.

## Next Steps

If you need to make changes:

1. **API changes**: Edit files in `api/` directory
2. **Frontend changes**: Edit files in `client/src/` directory
3. **Database schema changes**: Use Supabase dashboard or migrations
4. **Deployment**: Push to GitHub main branch, Vercel deploys automatically

All changes are tested locally with `npm run build && npm run typecheck` before pushing.
