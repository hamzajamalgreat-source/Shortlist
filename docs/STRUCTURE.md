# Project Structure

This document describes the organization of the Shortlist codebase.

## Directory Overview

```
project/
├── client/src/              # Frontend React application
├── server/src/              # Backend Express API
├── shared/                  # Shared types and utilities
├── tests/                   # Integration tests
├── docs/                    # Documentation
└── config/                  # Configuration files
```

## Client Structure (`client/src/`)

### Components
- **App.tsx** - Main application component and router
- **FAQButton.tsx** - FAQ floating button component
- **JobDialog.tsx** - Job creation/editing dialog

### Utilities
- **api.ts** - Supabase client and API helpers
- **demo.ts** - Demo data and localStorage management

### Styles
- **styles.css** - Global and component styles

### Tests
- **__tests__/frontend.test.ts** - Component and integration tests

### Entry Point
- **main.tsx** - React application bootstrap

## Server Structure (`server/src/`)

### Routes
API endpoints organized by domain:
- **health.ts** - Health check endpoint
- **faq.ts** - FAQ endpoint
- **jobs.ts** - Job CRUD and parsing endpoints
- **candidates.ts** - Candidate upload and processing endpoints
- **auth.ts** - Authentication middleware

### Configuration
- **config/config.ts** - Environment variables and configuration

### Utilities
- **utils/parser.ts** - PDF/DOCX document parsing
- **utils/extractor.ts** - CV profile extraction logic

### Data
- **data/faq.json** - FAQ questions and answers

### Entry Points
- **index.ts** (server/) - Application bootstrap
- **app.ts** (server/) - Express app factory

## Shared Structure (`shared/`)

### Types
- **types/schema.ts** - Zod schemas and TypeScript types for Job, Candidate, Profile

### Scoring
- **scoring/scoring.ts** - Candidate scoring and ranking algorithms

## Tests Structure (`tests/`)

- **scoring.test.ts** - Scoring algorithm tests
- **scoring-determinism.test.ts** - Determinism validation tests

## Configuration Files (root level)

- **package.json** - Dependencies and scripts
- **tsconfig.json** - TypeScript configuration
- **.env** - Environment variables (not committed)
- **.env.example** - Example environment variables

## Key Principles

### Separation of Concerns
- **Components** - Only UI logic
- **Utils** - Reusable functions (API calls, parsing, extraction)
- **Routes** - API endpoints and business logic orchestration
- **Shared** - Domain-agnostic types and algorithms

### Import Paths
- Client imports: `'./components/'`, `'./utils/'`, `'../../shared/'`
- Server imports: `'../config/'`, `'../utils/'`, `'../../shared/'`
- Cross-package imports use explicit relative paths

### Configuration Management
All environment variables are centralized in `server/src/config/config.ts`. This provides a single source of truth for all server configuration.

## Build Output

- **dist/** - Built client application (output of Vite)
- Served as static files after `npm run build`

## Development

- Run `npm run dev` to start both client (Vite) and server (tsx watch)
- Run `npm run build` to build the client
- Run `npm test` to run all tests
- Run `npm start` to start the production server

