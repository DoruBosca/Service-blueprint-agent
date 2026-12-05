# Bluegrid — AI Enterprise Service Blueprint Studio

Bluegrid is a structured **Blueprint-as-Data** web application for designing, governing, linting, diffing, and exporting executive **AI Enterprise Service Blueprints** aligned with **NIST AI RMF**, **ISO/IEC 42001**, **EU AI Act risk tiering**, and **ITIL 4**.

Instead of relying on static freehand whiteboard diagrams, Bluegrid stores every blueprint as a normalized JSON document rendered as a crisp 5×5 executive matrix with progressive-disclosure inspection, automated compliance linting, adversarial AI red-teaming, and deterministic multi-format exports.

<img width="1382" height="848" alt="image" src="https://github.com/user-attachments/assets/749dbafb-3193-46df-882d-a08cbd3ea1fb" />

---

## Key Features

### 1. Structured 5×5 Service Blueprint Matrix
- **Executive Header & Service Promise**: Inline-editable title, service pattern, lifecycle state (`Draft` → `Architecture Review` → `Risk & Gate Sign-Off` → `Approved for Production` → `Retired`), EU AI Act risk tier (`Minimal`, `Limited`, `Medium Consequential`, `High Risk`), and Service Promise statement.
- **Five-Stage Spine**: `01 Scope & find`, `02 Ask & authenticate`, `03 Resolve with AI` (with bounded agent loop indicator), `04 Review & act`, and `05 Learn & improve`.
- **Five Swimlanes**: `USER / CUSTOMER`, `VISIBLE EXPERIENCE`, `BACKSTAGE SERVICE`, `SYSTEMS & DATA`, and `TRUST & CONTROL`.
- **Toggleable Architectural Lines**: Explicitly render or hide the **Line of Interaction**, **Line of Visibility**, and **Line of Autonomy** across the grid.
- **Integrated Governance Footer**: Editable **Ownership & Decision Rights** (Business Owner, Product & Ops, AI Platform, Risk & Security), interactive **Launch Gates** sign-off workflow, and a 4-dimension **Success Scorecard** (Outcome, Service, Trust, Economics) tracking Baseline, Target, Alert Threshold, and Current Actuals.

### 2. Visual Lenses (Analytical Overlays)
Switch between four lenses over the same underlying blueprint data:
- **Executive**: Concise 1–2 line summaries optimized for leadership review.
- **Risk & Compliance**: Highlights PII touchpoints, System-of-Record write actions, bound policy control counts, and active linter blockers.
- **Human-in-the-Loop**: Color-codes and explicitly labels every cell by autonomy mode (`Human-Gated`, `AI-Assisted`, `AI-Bounded`, `Fully Automated`).
- **Failure & Fallback**: Surfaces degradation thresholds, safe-refusal rules, human escalation targets, and cells missing documented fallback paths.

### 3. Architect Cell Inspector (Progressive Disclosure)
Clicking any of the 25 matrix cells opens a side-drawer inspector to edit:
- Concise canvas summary, autonomy mode, PII flag, and System-of-Record write flag
- Inputs, outputs, latency budget, and cost budget
- Failure modes, fallback/safe-refusal rules, and escalation targets
- Enforceable policy controls mapped to NIST AI RMF, OWASP LLM, ISO/IEC 42001, EU AI Act, and ITIL 4
- Enterprise catalog systems (SSO, Model Gateway, ACL-aware Vector DB, ITSM/CMDB, HRIS, ERP, MCP Tool Registry, OPA, Observability)
- Linked artifacts (`Policy`, `Model Card`, `API / MCP Spec`, `Runbook`, `Eval Suite`, `CMDB Record`) and audit evidence
- Inline cell-level governance findings with one-click remediation

### 4. Reference Pattern Library & JSON Import
Includes four complete enterprise blueprint templates ready to load and customize:
1. **Employee-Facing Service Copilot** (Workplace IT & HR)
2. **Customer-Facing Support & Triage Agent**
3. **Autonomous Back-Office Workflow** (AP Invoice & Claims)
4. **High-Risk Decision Support** (Commercial Credit Underwriting Co-Analyst)

Also includes a validated Blueprint-as-Data JSON importer.

### 5. Governance Linter & AI Blueprint Co-Pilot
- **Deterministic Architectural Linter (`src/lib/linter.ts`)**: Live 10-rule engine checking Stage 04 write rollback/least-privilege scope, Stage 02 PII minimization & data residency, Stage 03 grounding/prompt-injection/provenance guardrails, EU AI Act High-Risk human-gated oversight, continuous drift evaluation gates, launch gate approvals, ownership completeness, and scorecard threshold triplets.
- **AI Blueprint Co-Pilot (`server.ts`)**:
  - **Draft from Prompt or SOP (`POST /api/ai/draft`)**: Paste a BRD, SOP, or service brief to generate a complete structured 25-cell blueprint with ownership, controls, fallbacks, and scorecard metrics.
  - **AI Red-Team Audit (`POST /api/ai/redteam`)**: Runs an adversarial architectural and security critique on the active blueprint and merges actionable findings into the Governance view and Risk & Compliance lens.

### 6. Version History & Visual Diff
- Save timestamped snapshots at any point (and automatically before switching templates or applying AI drafts).
- Compare any baseline snapshot against the current working draft or another snapshot, viewing added, modified, and removed changes across metadata, cells, policy controls, fallbacks, launch gates, ownership, and scorecard thresholds.

### 7. Multi-Format Export
- **Executive Poster (Vector SVG & Landscape Print PDF)**: Deterministic 1600×1170 vector SVG poster generator with safe XML escaping, plus landscape print styling for clean PDF export.
- **Engineering Handoff (Markdown)**: Structured Markdown specification suitable for Confluence, GitHub, or Backstage.
- **Blueprint-as-Data (JSON)**: Normalized JSON schema download and clipboard copy.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide icons
- **Backend**: Express (`server.ts`) serving Vite middleware in development and static assets in production, with server-side `@google/genai` SDK routes
- **Persistence**: Client-side `localStorage` for active blueprints and snapshot history, plus full JSON export/import
- **Testing**: Node's built-in test runner (`node:test` + `node:assert/strict`) executed via `tsx`

---

## Project Structure

```text
├── server.ts                         # Express server, Vite middleware, and /api/ai/* routes
├── index.html                        # App entry point & typography imports
├── src/
│   ├── App.tsx                       # Root state, persistence, tabs, modals, and drawers
│   ├── index.css                     # Tailwind v4 theme tokens and landscape print rules
│   ├── types/
│   │   └── blueprint.ts              # Blueprint-as-Data schema, controls, and catalog lists
│   ├── data/
│   │   └── templates.ts              # 4 enterprise blueprint templates & baseline snapshot
│   ├── lib/
│   │   ├── linter.ts                 # Deterministic 10-rule governance linting engine
│   │   ├── linter.test.ts            # Unit tests for governance rules
│   │   ├── diff.ts                   # Structural blueprint version diff engine
│   │   ├── diff.test.ts              # Unit tests for version diffing
│   │   ├── exporters.ts              # SVG poster, Markdown handoff, and JSON parser
│   │   └── exporters.test.ts         # Unit tests for exports and JSON validation
│   └── components/
│       ├── TopNav.tsx                # Primary navigation bar & AI Co-Pilot trigger
│       ├── BlueprintMatrix.tsx       # 5x5 interactive grid, lenses, lines, and footer
│       ├── CellInspectorDrawer.tsx   # Side-drawer cell inspector & inline remediation
│       ├── TemplateLibraryView.tsx   # Reference templates & JSON blueprint importer
│       ├── GovernanceView.tsx        # Readiness KPIs, findings list, & control matrix
│       ├── VersionDiffView.tsx       # Snapshot history & side-by-side structural diff
│       ├── AiCopilotModal.tsx        # SOP-to-Blueprint drafting & Red-Team audit UI
│       └── ExportModal.tsx           # Vector SVG preview, PDF print, Markdown, & JSON
```

---

## Getting Started

### Prerequisites
- Node.js 22+
- A Gemini API key (`GEMINI_API_KEY`) for the optional AI Co-Pilot features (the matrix editor, lenses, templates, deterministic linter, version diff, and all exports work without an API key).

### Environment Variables
Copy `.env.example` to `.env` and configure:

```bash
GEMINI_API_KEY="your-gemini-api-key"
PORT=3000
```

### Install & Run

```bash
# Install dependencies
npm install

# Start development server (Express + Vite on http://localhost:3000)
npm run dev

# Build for production
npm run build

# Run production server
NODE_ENV=production npm start
```

### Type-Check & Unit Tests

```bash
# TypeScript type-check
npm run lint

# Run pure-logic unit tests (linter, diff engine, exporters)
npx --yes tsx --test src/lib/linter.test.ts src/lib/diff.test.ts src/lib/exporters.test.ts
```

---

## Server API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check returning `{ "ok": true }`. |
| `/api/ai/draft` | `POST` | Accepts `{ prompt: string, patternHint?: string }` and returns a structured 25-cell blueprint draft generated server-side. |
| `/api/ai/redteam` | `POST` | Accepts `{ blueprint: Blueprint }` and returns an executive risk summary plus structured adversarial findings mapped to stages and swimlanes. |

All AI API credentials remain strictly on the server via `process.env.GEMINI_API_KEY` and are never exposed to the browser.
