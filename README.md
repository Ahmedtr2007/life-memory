# LIFE MEMORY

Personal memory platform. This repository is an npm workspaces monorepo:

```
LM/
├── backend/   Express REST API (routes → controllers → services)
├── frontend/  React + Vite client (Tailwind CSS, React Router, Axios, Lucide React)
└── shared/    Zod validation schemas imported by BOTH sides
```

## Prerequisites

- Node.js >= 20, npm >= 10
- PostgreSQL + pgvector (Epic 02)

## Setup

```bash
npm install                       # installs all workspaces from the root
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# fill in the real values in both .env files — never commit them
```

## Run

```bash
npm run dev        # backend on :4000, frontend on :5173
npm run build      # production frontend bundle
npm run start      # production backend
```

Backend health check: `GET http://localhost:4000/api/health`

## Environment strategy (LM-214)

- Backend secrets/DB config live in `backend/.env`, loaded and validated by `backend/src/config/env.js` with Zod. The app refuses to start with a malformed environment, and requires `JWT_SECRET` in production.
- Frontend config lives in `frontend/.env`; only variables prefixed with `VITE_` are exposed to the browser. Never put a secret there.
- `.env` files are ignored by Git; only `.env.example` templates are committed.

## Shared validation (LM-215)

Import the same schemas on both sides so client and server agree on the contract:

```js
import { registerSchema, createMemorySchema } from '@life-memory/shared';
```

- Server: `router.post('/path', validate(registerSchema), controller)` (`backend/src/middleware/validate.js`).
- Client: `registerSchema.safeParse(formValues)` before submitting.

## Git workflow

See [CONTRIBUTING.md](./CONTRIBUTING.md) for branching conventions and commit rules.

## Jira mapping (Sprint 1, items owned by Oussama Bouali)

| Jira | Work |
|------|------|
| LM-211 | Node.js + Express backend project, routes/controllers/services pattern |
| LM-212 | React + Vite frontend project |
| LM-213 | Tailwind CSS, React Router, Axios, Lucide React configured |
| LM-214 | `.env` strategy, validated backend env, no secrets in client |
| LM-215 | Shared Zod schemas used from both workspaces |
| LM-216 | Git repository, branch protection conventions and structure |
