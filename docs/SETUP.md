# Setup Guide

This guide explains how to set up the Shortlist project for development and deployment.

## Prerequisites

- **Node.js:** >=22.13.0
- **npm:** Latest version
- **Git:** For version control

## Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` and configure:

```
# Supabase (optional, enables persistent storage)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_key_here

# CV Extraction (choose one)
# Option 1: Groq (fastest, free tier available)
GROQ_API_KEY=your_key_here
GROQ_MODEL=openai/gpt-oss-120b

# Option 2: OpenAI
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4o

# Option 3: XAI (Grok)
XAI_API_KEY=your_key_here
XAI_MODEL=grok-2-latest

# Server Configuration
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
```

### 3. Run Development Server

Start both the client and server in development mode:

```bash
npm run dev
```

This command:
- Starts Vite dev server on `http://localhost:5173`
- Starts Express server on `http://localhost:3001`
- Watches for file changes

Client development features:
- Hot module replacement (HMR)
- Fast refresh
- Source maps

Server development features:
- Auto-reload on file changes
- TypeScript compilation
- Full debugging support

### 4. Access the Application

- **Frontend:** http://localhost:5173
- **API:** http://localhost:3001/api
- **Health Check:** http://localhost:3001/api/health
- **FAQ:** http://localhost:3001/api/faq

## Build & Production

### Build for Production

```bash
npm run build
```

This:
- Runs TypeScript type checking
- Builds the client with Vite
- Output: `dist/` directory with static files and index.html

### Run Production Server

```bash
npm start
```

The server:
- Serves the built client from `dist/`
- Runs API endpoints
- Uses environment variables from `.env`

## Testing

### Run All Tests

```bash
npm test
```

Runs:
- Component tests (frontend)
- Integration tests (backend)
- Scoring algorithm tests
- Determinism validation

### Run Tests in Watch Mode

Tests run once per commit in the main workflow. For development:

```bash
npx vitest run
```

## Project Structure

After setup, your project should look like:

```
shortlist/
├── client/src/              # React frontend
├── server/src/              # Express backend
├── shared/                  # Shared types & logic
├── tests/                   # Integration tests
├── docs/                    # Documentation
├── dist/                    # Built output (after npm run build)
├── node_modules/            # Dependencies
├── package.json
├── tsconfig.json
├── .env                     # Your configuration (not in git)
└── .env.example             # Template
```

## Configuration Details

### Supabase Setup (Optional)

For persistent storage and authentication:

1. Create a Supabase project at https://supabase.com
2. Set up database tables (see migration files)
3. Set up storage bucket for CVs named `cvs`
4. Configure RLS policies
5. Add your `SUPABASE_URL` and `SUPABASE_ANON_KEY` to `.env`

Without Supabase:
- Use demo mode (browser localStorage)
- No persistent storage
- API endpoints require auth but will fail gracefully

### CV Extraction Service

Choose one extraction service. Recommended priority:

1. **Groq** (Free, fast, no credit card required)
   - Sign up: https://console.groq.com
   - Get API key
   - Set `GROQ_API_KEY`

2. **OpenAI** (Paid, reliable)
   - Sign up: https://platform.openai.com
   - Set up billing
   - Set `OPENAI_API_KEY`

3. **XAI** (Paid, Grok model)
   - Sign up: https://console.x.ai
   - Set `XAI_API_KEY`

## Troubleshooting

### Client won't start
- Check Node version: `node --version` (should be >=22.13.0)
- Clear node_modules: `rm -rf node_modules && npm install`
- Clear Vite cache: `rm -rf .vite`

### Server won't start
- Check port 3001 is available
- Check environment variables are loaded
- Check database connection (if using Supabase)

### Tests fail
- Ensure dependencies are installed: `npm install`
- Check Node version
- Run tests with verbose output: `npx vitest run --reporter=verbose`

### API returns 503 "not configured"
- Check `.env` file has required keys
- Restart server after changing `.env`
- Run `npm run dev` to pick up new env vars

### CV extraction fails
- Check extraction service API key is valid
- Check rate limits haven't been exceeded
- Try a simpler CV file
- Check CV file format (PDF or DOCX only)

## Common Commands

```bash
# Development
npm run dev              # Start dev server
npm run dev:server      # Start server only
npm run dev:client      # Start client only

# Build & Run
npm run build           # Build for production
npm start              # Run production server

# Quality
npm run typecheck      # Run TypeScript check
npm test               # Run all tests

# Utilities
npm run build         # Full production build
```

## Deployment

### Deploy to Vercel (Frontend + Backend)

1. Push to GitHub
2. Connect repository to Vercel
3. Configure environment variables in Vercel dashboard
4. Deploy

### Deploy to Other Platforms

Since this is a monorepo with separate client and server:

**Client:** Any static hosting (Netlify, GitHub Pages, etc.)
**Server:** Any Node.js host (Heroku, Railway, Render, etc.)

Split the deployment:
- Build client: `npm run build`
- Deploy `dist/` as static files
- Deploy server separately with environment variables

## Support

For issues or questions:
1. Check documentation in `/docs`
2. Review project structure
3. Check `.env.example` for configuration
4. Run tests to verify setup

