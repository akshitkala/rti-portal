# RTI One Full Application Audit

Started 8 December 2026. This is a living audit of the current worktree, including the design migration. **Status key:** Not audited, Broken, Fixed, Verified. A passing helper test alone does not mark a route/workflow verified.

## Baseline

| Check | Result |
|---|---|
| Stack | Next.js App Router 15 / React 19 / JavaScript / Tailwind; MongoDB via Mongoose; OpenRouter via OpenAI SDK; Resend email (optional). Not Supabase/Postgres/Auth/RLS. |
| Install | `npm install --offline --ignore-scripts --no-audit --no-fund` succeeded. Warning: `eslint-visitor-keys@5.0.1` expects Node `^20.19.0 || ^22.13.0 || >=24`; host is Node `22.12.0`. |
| Typecheck | `npm run typecheck` unavailable: no `typecheck` script and project is JavaScript. |
| Lint | `npm run lint` exit 0. Warnings: deprecated `next lint`; missing hook dependencies in admin authorities, admin, auth modal, FAA, and citizen portal; custom Google font tags in app layout; `<img>` in landing page. |
| Tests | `node --test`: 53 passed, 0 failed. Node emits `MODULE_TYPELESS_PACKAGE_JSON` warnings for ES module `.js` files because package.json does not declare `type: module`. |
| Build | `npm run build` exit 0; all 28 routes generated. Node `punycode` deprecation warnings emitted. |
| Database schema/policies | Mongoose schemas in `lib/models.js`; no SQL/Prisma migrations or RLS policies found. MongoDB indexes are Mongoose-declared; inspect runtime indexes before production. |
| Environment | Variable names in `.env.example`: MONGODB_URI, JWT_SECRET, AUTH_SECRET, OPENROUTER_API_KEY, OPENROUTER_MODEL, NEXT_PUBLIC_APP_URL, RESEND_API_KEY, EMAIL_FROM, CRON_SECRET, APP_URL. Values were not inspected. |

## Routes and pages

| Route | Surface | Status |
|---|---|---|
| `/` | Public landing / request entry | Not audited |
| `/login` | Login | Not audited |
| `/register` | Citizen registration | Not audited |
| `/track` | Public reference tracker | Not audited |
| `/privacy` | Privacy information | Not audited |
| `/dashboard` | Role redirect/dashboard entry | Not audited |
| `/dashboard/citizen` | Citizen requests, draft, submit, appeals | Not audited |
| `/dashboard/officer` | PIO queue and case work | Not audited |
| `/dashboard/faa` | FAA appeals | Not audited |
| `/dashboard/admin` | Admin overview, staff, assignments, metrics | Not audited |
| `/dashboard/admin/authorities` | Authority/department management | Not audited |
| `not-found` | 404 UI | Not audited |

## API routes

| Route / methods | Feature | Status |
|---|---|---|
| `/api/health` GET | DB health | Not audited |
| `/api/auth/register` POST | Registration/rate limit | Not audited |
| `/api/auth/login` POST | Login/rate limit/session | Not audited |
| `/api/auth/logout` POST | Session clear | Not audited |
| `/api/auth/me` GET | Current session/user | Not audited |
| `/api/authorities` GET | Active routing choices | Not audited |
| `/api/applications` GET, POST | Scoped list / citizen create and routing | Not audited |
| `/api/applications/assist` POST | AI quality/rewrite/routing assist | Not audited |
| `/api/applications/track/[referenceNumber]` GET | Reference lookup | Not audited |
| `/api/applications/[id]` GET, PATCH | Case access and workflow mutations | Not audited |
| `/api/applications/[id]/draft` POST | AI officer draft | Not audited |
| `/api/applications/[id]/documents` POST | Upload | Not audited |
| `/api/applications/[id]/documents/[docId]` GET | Download | Not audited |
| `/api/applications/[id]/response/pdf` GET | Issued response PDF | Not audited |
| `/api/appeals` GET, POST | Appeal list/file | Not audited |
| `/api/appeals/[id]` GET, PATCH | Appeal detail/admission/decision | Not audited |
| `/api/appeals/[id]/documents/[docId]` GET | Appeal attachment download | Not audited |
| `/api/notifications` GET | User notifications | Not audited |
| `/api/admin/users` GET, POST, PATCH | Staff management/access | Not audited |
| `/api/admin/analytics` GET | Admin metrics | Not audited |
| `/api/admin/authorities` GET, POST, PATCH | Authority management | Not audited |
| `/api/admin/departments` GET, POST, PATCH | Department management | Not audited |
| `/api/admin/deadlines/check` POST | Protected deadline alert job | Not audited |

No server actions found; Next config enables serverActions but route inventory is API handlers.

## Data models (MongoDB collections)

| Model / collection | Purpose | Status |
|---|---|---|
| `User` | Citizen/staff roles, authority/department, password hash | Not audited |
| `Application` | RTI request, workflow, deadline, decisions, documents, AI state | Not audited |
| `Appeal` | First appeal, FAA assignment/decision/deadline | Not audited |
| `Authority` | Active public authority registry | Not audited |
| `Department` | Authority-linked department registry | Not audited |
| `AuditLog` | Significant action records | Not audited |
| `Notification` | In-app user alerts | Not audited |
| `RateLimit` | Login/registration request throttling, TTL | Not audited |

## Policies, scheduled work, external calls

- **Access control:** No RLS. Server-side enforcement in `lib/auth.js`, `lib/permissions.js`, route handlers; each handler still requires audit.
- **Scheduled job:** `scripts/trigger-deadline-check.mjs` calls protected `/api/admin/deadlines/check`; actual hosting scheduler is outside the repo and not verified.
- **Email:** `lib/alerts.js` and `lib/email.js` send optional deadline notifications through Resend; no live provider call made during audit.
- **AI:** `lib/ai.js` has request analysis/classification, rewrite/assist, and officer reply drafting calls via OpenRouter. Prompts, schemas, and data handling pending review. No live AI call made.
- **Uploads:** GridFS adapter in `lib/gridfs.js`; document validation/access in `lib/documents.js` and API routes. Persistent production configuration pending review.

## Role workflows

| Role / capability | Status |
|---|---|
| Citizen: register/login/session/logout | Not audited |
| Citizen: draft/AI assist/submit/route | Not audited |
| Citizen: requests/status/documents/response | Not audited |
| Citizen: file and follow first appeal | Not audited |
| PIO: assigned queue and case scope | Not audited |
| PIO: review AI analysis, add evidence, generate/edit/approve reply | Not audited |
| PIO: transfer/APIO/life-liberty/fee/BPL/third-party workflows | Not audited |
| FAA: appeal queue, late admission, extension, decision/order | Not audited |
| Admin: analytics, users, assignment, authority/departments, deadline job | Not audited |
| Cross-role authorization, audit log completeness, notification paths | Not audited |
| Public content, tracker, privacy, responsive/theme/localization | Not audited |

## Audit log

### 8 December 2026 — Baseline

- Confirmed actual stack and enumerated routes, APIs, models, external triggers above.
- Install succeeded offline; 53 tests passed; lint exited 0 with warnings; no typecheck script exists.
- Build passed with 28 generated routes. No feature has yet been marked verified from the broad workflow perspective.
- Both `.env.local` and `.env.production` are configured for remote MongoDB hosts (hostnames/values withheld). Browser/UI checks will remain read-only until the test database is confirmed isolated; no connection or credential use has occurred.
- Next audit order: auth/roles, citizen submission, AI, PIO, deadlines/tracking, notifications, appeals/FAA, admin, public/misc.

### 8 December 2026 — Stitch review, safe baseline, and first fixes

- Inspected Stitch project `932002856480524688`: 10 screen references (public landing, sign-in/register, citizen home, PIO desk, FAA bench, admin overview, new request, request detail, and mobile tracking) plus its `RTI One — Civic Editorial` design system. Core tokens are warm paper `#F7F6F2`, charcoal `#141417`, cobalt `#2635D4`, lime `#E3EED6`, coral `#FDF0EC`, Anek Devanagari/Mukta/JetBrains Mono, 4px default corners, flat surfaces, and a case line.
- Current working tree had pre-existing edits before this pass; those changes were preserved. No production, configured remote database, live AI, email, or payment provider was contacted.
- Fresh checks: `npm run lint` exited 0 with nine warnings across six locations: two admin, one FAA, and two portal missing hook dependencies; three `app/layout.jsx` Google-font warnings; and one landing `<img>` warning. `next lint` also printed its deprecation notice.
- `node --test`: 53 passed, 0 failed. Node emitted `MODULE_TYPELESS_PACKAGE_JSON` warnings for ES module `.js` test imports.
- `npm run build`: exited 0 and generated all 28 routes. Next lint repeated the warnings above; Node emitted `punycode` deprecation warnings.
- Typecheck remains unavailable: no configured typecheck script and the app is JavaScript.
- A local preview was started with `MONGODB_URI` set to unreachable `127.0.0.1:27099`, and OpenRouter/Resend keys disabled. The in-app browser could not reach it: `http://localhost:5901` returned `net::ERR_CONNECTION_TIMED_OUT`; retrying `http://172.21.64.1:5901` timed out during `Page.navigate`. No browser verification is claimed.
- Defect fixed: `components/workspace-shell.jsx` displayed fabricated role names and static queue counts, and offered an FAA compliance view with no matching filter. It now derives identity from the signed-in user, removes static counts, and removes the dead FAA link. No API counts or additional capabilities were invented.
- Design-token reconciliation started in `app/globals.css` and shared UI controls: dark theme values, legacy card/button shape and shadows, language selector, and privacy header now follow the Stitch system more closely. The dark photographic landing hero and sample journey also appear in Stitch's actual landing screen HTML, so they are part of the reference; browser comparison could not be completed.
- Post-edit `npm run build` compiled successfully but failed during static page generation twice with missing files under `.next` (`vendor-chunks/next.js`, then generated App Router page/route modules). These errors did not identify an application source exception. The pre-edit baseline build had passed; a reliable post-edit production build is currently unverified.
- Updated shared UI: `Card` defaults, `Button` shapes, and the bilingual toggle now use square-edged Stitch styling with no default shadow. The privacy page's explicit rounded-card overrides were removed.
- Workflow statuses remain **Not audited** until the end-to-end path is exercised. Existing unit tests cover helpers but not authenticated API/DB flows. The configured database is remote and no isolated test database or synthetic test accounts were supplied, so auth, filing, role workspaces, persistence, uploads, and notifications cannot yet be exercised safely.
