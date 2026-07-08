# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

HCMS-Automation automates permit and LDR (Land Development Review) application submissions to Hamilton City's online permit management system. Users build a queue of applications in a React UI; the backend orchestrates a single shared Chromium browser (via Playwright) to fill and submit each form, handling MFA mid-session.

## Development Commands

### Start Everything (Windows)
```batch
start.bat
```
Installs deps, launches backend (port 3001), frontend dev server (port 5173), and opens Chromium.

### Manual Startup
```bash
# Backend (port 3001)
cd backend && node server.js

# Frontend (port 5173, in a separate terminal)
cd frontend && npm install && npm run dev
```

### Frontend Build & Lint
```bash
cd frontend
npm run build    # Production build → dist/
npm run preview  # Serve production build locally
npm run lint     # ESLint (TypeScript strict + React Hooks rules)
```

### Playwright
Playwright is configured in `backend/playwright.config.ts` but is not actively used for test suites — the automation runs directly via `node server.js`. To reinstall the browser:
```bash
cd backend && npx playwright install chromium
```

To debug automation visually, set `headless: false` in [backend/runRecipe.js](backend/runRecipe.js) at the Chromium launch call.

## Architecture

### Request Flow

```
React UI (port 5173)
  → Vite proxy → backend HTTP server (port 3001)
  → runRecipe.js (loads module sequence from tree.json)
  → modules/*.js (Playwright steps on shared browser page)
  → SSE stream back to TerminalPanel.tsx
```

### Key Files

| File | Purpose |
|------|---------|
| [backend/server.js](backend/server.js) | HTTP server, queue orchestration, SSE streaming, contact CRUD |
| [backend/runRecipe.js](backend/runRecipe.js) | Browser lifecycle, dynamic module loading, sequential execution |
| [backend/tree.json](backend/tree.json) | Decision tree: `Site → FileType → SubType → Status → [module list]` |
| [backend/Automationstate.js](backend/Automationstate.js) | Singleton for MFA pause/resume (promise-based) |
| [backend/modules/](backend/modules/) | Individual automation steps (one async function per file) |
| [frontend/src/App.tsx](frontend/src/App.tsx) | 4-step form, queue state, SSE terminal output |
| [frontend/src/components/Mfamodal.tsx](frontend/src/components/Mfamodal.tsx) | MFA code entry dialog |

### Recipe System

`tree.json` maps a 4-level path (`Site|FileType|SubType|Status`) to an ordered array of module names. `lookupRecipe.js` walks this tree and returns the module list. `runRecipe.js` dynamically `require()`s each module and calls it sequentially:

```js
async (page, record, contacts, lastResult) => { ... }
```

`lastResult` carries return values between modules (e.g., an app number extracted by `grabAppNumber.js` that the next module may need).

**To add a new permit type**: add a path in `tree.json` and create any needed modules in `backend/modules/`.

### MFA Handling

`Publicloadsite.js` detects the MFA prompt and calls `automationState.setStatus('WAITING_FOR_CODE')`, which resolves a promise only when the user submits a code via the frontend's MFA modal (`POST /api/submit-code`). The browser tab stays open throughout, so the SSO session survives.

### Contact Resolution

Contacts are persisted in `backend/contacts.json` (gitignored). Four types exist:

- `test` — the applicant/submitter (has password for login)
- `rpo` — Registered Property Owner
- `tenant` — Tenant
- `agent` — Authorized Agent

Each module receives the full `contacts` object and a `record.Contacts` flags object (`RPOIsADiffPerson`, `TenantIsADiffPerson`, `TenantIsRPO`, `AuthAgentIsSet`) to decide which contact data to use.

### Frontend State

The 4-step form in `App.tsx` collects: Creation Method → File Type → SubType/Status → Contact Relationships. Items are added to a `QueueItem[]` array. On "Process Queue", the entire array is POSTed to `/api/process`, which streams SSE events back and populates `TerminalPanel`.

### API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/contact-status` | Which contact types are configured |
| GET | `/api/contacts` | All contact data |
| POST | `/api/contacts/:type` | Save/update one contact type |
| POST | `/api/process` | Start queue; streams SSE |
| GET | `/api/automation-status` | Check if waiting for MFA |
| POST | `/api/submit-code` | Provide MFA code to unblock automation |

## Frontend Tech Notes

- **Vite proxy** (`frontend/vite.config.ts`) forwards `/api/*` to `localhost:3001` in dev
- **Tailwind CSS v4** (import-based, no `tailwind.config.js`)
- **Radix UI** primitives for accessible modals and form controls
- **Path alias**: `@/*` maps to `frontend/src/*` (configured in both `tsconfig.app.json` and `vite.config.ts`)
- TypeScript strict mode is on; ESLint enforces React Hooks rules

## Backend Tech Notes

- Pure Node.js `http` module — no Express
- CommonJS (`require`/`module.exports`) throughout backend
- Logs written to `backend/logs/created_files_<timestamp>.txt` (gitignored)
- `contacts.json` and `.env` are gitignored; they must be created locally
