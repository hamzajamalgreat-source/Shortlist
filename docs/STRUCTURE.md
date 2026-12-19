# Project Structure

The Shortlist project is organized with clear separation of concerns across frontend, backend, shared code, and tests.

## Directory Layout

```
shortlist/
├── client/                        # React frontend application
│   ├── public/                    # Static assets (favicon, etc.)
│   ├── src/
│   │   ├── components/            # Reusable React components
│   │   │   ├── App.tsx            # Main application container
│   │   │   ├── FAQButton.tsx      # Floating FAQ modal component
│   │   │   ├── JobDialog.tsx      # Job creation/parsing dialog
│   │   │   └── CandidateDialog.tsx # Candidate profile editor
│   │   ├── utils/                 # Utility functions and helpers
│   │   │   ├── api.ts             # API client and fetch wrapper
│   │   │   └── demo.ts            # Demo fixtures and sample data
│   │   ├── styles/                # CSS stylesheets
│   │   │   └── styles.css         # Main stylesheet with responsive design
│   │   ├── __tests__/             # Frontend unit and integration tests
│   │   │   └── frontend.test.ts   # Component and utility tests
│   │   └── main.tsx               # React app entry point
│   └── vite.config.ts             # Vite build configuration
│
├── server/                        # Express backend application
│   ├── src/
│   │   ├── app.ts                 # Express app factory and route setup
│   │   ├── config/                # Configuration and constants
│   │   │   └── config.ts          # Environment variables and settings
│   │   ├── utils/                 # Backend utilities
│   │   │   ├── extractor.ts       # CV text extraction and AI processing
│   │   │   └── parser.ts          # PDF/DOCX parsing logic
│   │   ├── data/                  # Data files
│   │   │   └── faq.json           # FAQ questions and answers
│   │   └── __tests__/             # Backend tests
│   │       └── backend.test.ts    # API endpoint and service tests
│   ├── index.ts                   # Server entry point
│   └── [middleware/]              # Reserved for future middleware organization
│
├── shared/                        # Shared code between client and server
│   ├── types/                     # TypeScript type definitions
│   │   ├── schema.ts              # Zod schemas for validation and types
│   │   └── index.ts               # Type exports
│   └── scoring/                   # Candidate scoring engine
│       ├── scoring.ts             # Scoring logic and algorithms
│       └── index.ts               # Score function exports
│
├── tests/                         # Integration and E2E tests
│   ├── scoring.test.ts            # Scoring contract tests
│   └── scoring-determinism.test.ts # 10-candidate determinism tests
│
├── docs/                          # Documentation
│   ├── STRUCTURE.md               # This file
│   ├── API.md                     # API endpoint documentation
│   └── SETUP.md                   # Setup and configuration guide
│
├── api/                           # Vercel serverless functions (optional)
│   └── [...path].ts               # API catch-all handler
│
├── package.json                   # Project dependencies and scripts
├── tsconfig.json                  # TypeScript configuration
├── .env.example                   # Environment variables template
└── README.md                      # Project overview

```

## Key Principles

### Separation of Concerns

- **Client**: React components, styling, client-side state management
- **Server**: Express routes, database access, file processing, API logic
- **Shared**: Type definitions, business logic (scoring), data schemas
- **Tests**: Colocated near source (`__tests__/`) or in central `tests/` for integration

### File Organization

- **Components** folder: Standalone React components with their own concerns (UI logic only)
- **Utils** folder: Reusable functions, helpers, and pure utilities
- **Styles** folder: CSS files, organized by feature if necessary
- **Config** folder: Environment variables, constants, and app configuration
- **Data** folder: Static data files (JSON, etc.) loaded at runtime
- **__tests__** folders: Unit and component tests colocated with source

### Naming Conventions

- **Components**: PascalCase (e.g., `FAQButton.tsx`, `JobDialog.tsx`)
- **Utilities**: camelCase (e.g., `api.ts`, `demo.ts`)
- **Tests**: `.test.ts` suffix (e.g., `frontend.test.ts`)
- **Types**: Descriptive plural or singular as needed (e.g., `schema.ts`)

## Import Paths

### Client Imports

From `client/src/components/App.tsx`:
- Shared types: `import { ... } from '../../../shared/types/schema'`
- Utils: `import { ... } from '../utils/api'`
- Siblings: `import { JobDialog } from './JobDialog'`

From `client/src/utils/api.ts`:
- Shared types: `import { ... } from '../../../shared/types/schema'`
- Main: `import App from './components/App'` (from main.tsx)

### Server Imports

From `server/src/app.ts`:
- Shared types: `import { ... } from '../../shared/types/schema'`
- Utils: `import { extractProfile } from './utils/extractor'`
- Config: `import { config } from './config/config'`

From `server/src/utils/extractor.ts`:
- Shared: `import { profileSchema } from '../../../shared/types/schema'`
- Config: `import { ApiError } from '../config/config'`

### Test Imports

From `client/src/__tests__/frontend.test.ts`:
- Utils: `import { ... } from '../utils/api'`
- Shared: `import { ... } from '../../../shared/types/schema'`

## Build Output

```
dist/
├── index.html                     # Main HTML file
└── assets/
    ├── index-*.css                # Compiled CSS
    └── index-*.js                 # Compiled JavaScript (client + vendor)
```

The backend compiles to the same Node.js environment and is served by the Express app, not through Vite.

## Development Workflow

1. **Frontend changes**: Edit files in `client/src/`, dev server refreshes automatically
2. **Backend changes**: Edit files in `server/src/`, restart dev server
3. **Shared changes**: Update types in `shared/types/` or logic in `shared/scoring/`
4. **Tests**: Run `npm test` to check all test files
5. **Build**: Run `npm run build` to compile TypeScript and bundle assets

## Adding New Features

### New Client Component
1. Create in `client/src/components/`
2. Import shared types as needed
3. Add unit tests to `client/src/__tests__/`

### New Backend Utility
1. Create in `server/src/utils/`
2. Use existing config patterns
3. Add tests to `server/src/__tests__/`

### New Shared Type or Logic
1. Add to `shared/types/schema.ts` (types) or `shared/scoring/scoring.ts` (logic)
2. Export from the index file if needed
3. Import in both client and server as needed

## Performance & Build Size

- Client bundle: ~618 KB (gzipped ~178 KB)
- Includes React, TypeScript, UI components, and utilities
- Main dependencies: React, Supabase, Lucide icons, Zod validation
- Large bundle warnings are expected due to external dependencies (Supabase SDK, PDF parser)
