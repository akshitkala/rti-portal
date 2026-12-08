# RTI One — Comprehensive QA Matrix & Verification Log

**Target build:** Production (`npm run build && npm start`)
**Test database:** Local `MongoMemoryServer` (synthetic data via `scripts/seed.mjs`; never production)
**AI mode:** Deterministic mock (`RTI_AI_MOCK=1`, strictly guarded to local DB only) + 1x real OpenRouter key check

---

## 1. Screen & Feature Matrix (45 Screens / Views)

| # | Route / View | Role(s) Allowed | Purpose | Key Actions | Status | Evidence | Notes |
|---|---|---|---|---|---|---|---|
| 1 | `/` | Public / Anonymous | Landing page (desktop & mobile) | Hero CTA, "How it works", FAQ accordion, mobile drawer, theme/language toggle, login/register modal triggers | Fixed | `screens-public-auth.spec.mjs`, `01-landing-{1280,390}.png` | Fixed WCAG 2.5.3 `label-content-name-mismatch` on language toggle; zero console/axe errors |
| 2 | `/privacy` | Public / Anonymous | Privacy & AI disclosure notice | Read privacy policy, AI advisory & not-legal-advice notice, navigate back | Pass | `screens-public-auth.spec.mjs`, `02-privacy-{1280,390}.png` | Zero console/axe errors |
| 3 | `/track` | Public / Anonymous | Public tracking lookup | Enter reference (e.g. `RTI-2026-900001`), view safe non-private status & timeline | Fixed | `screens-public-auth.spec.mjs`, `03-track-found-{1280,390}.png` | Fixed `/api/applications/track/[ref]` to allow public safe-status lookup without PII |
| 4 | `/track` (error/empty) | Public / Anonymous | Invalid / not-found tracking state | Submit invalid or non-existent reference, verify safe error state | Pass | `screens-public-auth.spec.mjs`, `04-track-not-found-{1280,390}.png` | Returns 404 safe message |
| 5 | `/login` | Public / Anonymous | Standalone sign-in page | Email + password login, quick-fill sample credentials, switch to register, redirect if already signed in | Pass | `screens-public-auth.spec.mjs`, `05-login-{1280,390}.png` | Verified valid + invalid login |
| 6 | `/register` | Public / Anonymous | Standalone citizen registration | Name, email, 10-digit mobile, password (>=10 chars), validation errors, creates citizen & redirects | Pass | `screens-public-auth.spec.mjs`, `06-register-{1280,390}.png` | Creates citizen & redirects to `/dashboard/citizen` |
| 7 | `/?auth=login` | Public / Anonymous | Sign-in modal dialog | Open via header/CTA, submit valid/invalid credentials, close dialog | Pass | `screens-public-auth.spec.mjs`, `07-auth-modal-login-{1280,390}.png` | Verified dialog renders cleanly |
| 8 | `/?auth=register` | Public / Anonymous | Registration modal dialog | Open via header/CTA, submit valid/invalid registration, switch to login | Pass | `screens-public-auth.spec.mjs`, `08-auth-modal-register-{1280,390}.png` | Verified dialog renders cleanly |
| 9 | `/dashboard` | Authenticated (all) | Role-based dashboard dispatcher | Redirects Citizen -> `/dashboard/citizen`, Officer -> `/dashboard/officer`, FAA -> `/dashboard/faa`, Admin -> `/dashboard/admin`, Anon -> `/login` | Pass | `screens-public-auth.spec.mjs` | All 4 roles + anonymous verified |
| 10 | `/dashboard/citizen` | Citizen | Citizen Journey / Overview | View active request hero, 30-day clock, notifications, quick track, recent requests, logout | Pass | `screens-citizen.spec.mjs`, `10-citizen-journey-{1280,390}.png` | Scoped to own citizen; no Citizen 2 leak; zero console/axe errors |
| 11 | `/dashboard/citizen?view=new` | Citizen | File new RTI request | Subject, body, mobile, BPL claim + card number, Life or Liberty request + reason, AI Assist & routing | Pass | `screens-citizen.spec.mjs`, `11-citizen-new-{1280,390}.png` | Created new RTI with `RTI-YYYY-XXXXXX` |
| 12 | `/dashboard/citizen?view=new` (AI Assist) | Citizen | AI quality check, rewrite & routing | Click AI Assist, review advisory notice, accept/ignore department suggestion, handle AI failure gracefully | Pass | `screens-citizen.spec.mjs`, `12-citizen-ai-assist-{1280,390}.png` | Tested both mock AI assist & `[SIMULATE_AI_FAILURE]` fallback |
| 13 | `/dashboard/citizen?view=new` (Grievance/Validation) | Citizen | Form validation & grievance guidance | Submit empty/short/invalid mobile, double-submit guard, grievance-style prompt guidance | Pass | `screens-citizen.spec.mjs` | Client/server validation & guidance verified |
| 14 | `/dashboard/citizen?view=list` | Citizen | Citizen all-requests archive | Filter tabs (All, Active, Replied, Closed), search, sort/open application detail | Pass | `screens-citizen.spec.mjs`, `14-citizen-list-{1280,390}.png` | Filter tabs & table verified |
| 15 | `/dashboard/citizen?view=appeals` | Citizen | Citizen First Appeals hub | View appealable applications (replied or deemed refusal), view filed appeals & outcomes | Pass | `screens-citizen.spec.mjs`, `15-citizen-appeals-{1280,390}.png` | Zero console/axe errors |
| 16 | `/dashboard/citizen?view=documents` | Citizen | Citizen Documents vault | View uploaded citizen docs & included officer reply docs, download attachments | Pass | `screens-citizen.spec.mjs`, `16-citizen-documents-{1280,390}.png` | Zero console/axe errors |
| 17 | `/dashboard/citizen?view=detail&id=...` | Citizen (owner only) | Application detail & timeline | View status, SLA days left, official response, download PDF/attachments, upload supporting doc | Pass | `screens-citizen.spec.mjs`, `17-citizen-detail-{1280,390}.png` | Verified detail, IDOR protection, cross-role redirect |
| 18 | `/dashboard/citizen?view=detail&id=...` (File Appeal) | Citizen (owner only) | File First Appeal (Sec 19(1)) | Enter grounds (plus late cause if >30d), submit appeal, verify status & FAA routing | Pass | `workflows.spec.mjs` (Workflow 6) | Covered in detail & Workflow 6 |
| 19 | `/dashboard/citizen?view=detail&id=...` (Replied/PDF) | Citizen (owner only) | Official response & PDF export | View PIO decision, Sec 8/10 details, appeal particulars, download official response PDF | Pass | `screens-citizen.spec.mjs` | `/response/pdf` returned `200 application/pdf` |
| 20 | `/dashboard/officer` | Officer (PIO) | PIO Decision Desk (Queue) | View department-scoped queue, search, filter, select application, inspect SLA & AI analysis | Pass | `screens-officer.spec.mjs`, `20-officer-desk-{1280,390}.png` | Dept-scoped; zero console/axe errors |
| 21 | `/dashboard/officer?scope=urgent` | Officer (PIO) | Urgent / 48h / Overdue queue | View Life-or-Liberty & overdue cases prioritized | Pass | `screens-officer.spec.mjs`, `21-officer-urgent-{1280,390}.png` | Zero console/axe errors |
| 22 | `/dashboard/officer?scope=paused` | Officer (PIO) | Fee-paused cases queue | View `additional_information_required` / fee-paused cases | Pass | `screens-officer.spec.mjs`, `22-officer-paused-{1280,390}.png` | Zero console/axe errors |
| 23 | `/dashboard/officer?scope=transferred` | Officer (PIO) | Transferred cases queue | View Sec 6(3) transferred cases | Pass | `screens-officer.spec.mjs`, `23-officer-transferred-{1280,390}.png` | Zero console/axe errors |
| 24 | `/dashboard/officer?scope=closed` | Officer (PIO) | Replied & closed cases archive | View `response_published` & `closed` cases | Pass | `screens-officer.spec.mjs`, `24-officer-closed-{1280,390}.png` | Zero console/axe errors |
| 25 | `/dashboard/officer` (AI Analysis & Draft) | Officer (PIO) | AI analysis panel & draft reply | View summary/records/exemption risk/days left, generate/regenerate AI draft, edit draft | Pass | `screens-officer.spec.mjs`, `25-officer-ai-draft-{1280,390}.png`, `workflows.spec.mjs` | Draft generated & edited |
| 26 | `/dashboard/officer` (PIO Decision & Approval) | Officer (PIO) | Approve & publish official response | Select outcome (full/partial/refusal), Sec 8 exemptions, public interest, severability, appeal particulars | Pass | `workflows.spec.mjs` (Workflows 2, 4) | Sec 8 validation & approval verified |
| 27 | `/dashboard/officer` (Life or Liberty & BPL) | Officer (PIO) | Life-or-Liberty (48h) & BPL verification | Approve/reject 48h Life-or-Liberty, verify/reject BPL fee exemption, mark APIO +5d | Pass | `screens-officer.spec.mjs`, `tests/db-integration.test.mjs` | Controls & API verified |
| 28 | `/dashboard/officer` (Fee Pause & Sec 11) | Officer (PIO) | Fee notice/payment & 3rd-party consultation | Issue fee pause notice, record fee payment, issue/record Sec 11 third-party consultation | Pass | `screens-officer.spec.mjs`, `tests/deadlines.test.mjs` | Controls & deadline pauses verified |
| 29 | `/dashboard/officer` (Sec 6(3) Transfer) | Officer (PIO) | Transfer to another authority/dept | Select target authority & department, enter reason, submit transfer, verify applicant notified | Pass | `workflows.spec.mjs` (Workflow 3) | Transfer & citizen notification verified |
| 30 | `/dashboard/officer` (Documents & Close) | Officer (PIO) | Officer document upload & case closure | Upload officer evidence PDF/file, mark `includeInReply`, close case after reply | Pass | `screens-officer.spec.mjs`, `tests/documents.test.mjs` | Cross-role access blocked |
| 31 | `/dashboard/faa` | FAA | First Appellate Authority Queue | View authority-scoped appeals, search/filter, select appeal, view original RTI & PIO order | Pass | `screens-faa.spec.mjs`, `31-faa-queue-{1280,390}.png` | Authority-scoped; zero console/axe errors |
| 32 | `/dashboard/faa?view=hearings` | FAA | Appellate Hearings view | Filter active appeals under review / hearing | Pass | `screens-faa.spec.mjs`, `32-faa-hearings-{1280,390}.png` | Zero console/axe errors |
| 33 | `/dashboard/faa?view=orders` | FAA | Issued Orders archive | View decided & rejected-late appeals | Pass | `screens-faa.spec.mjs`, `33-faa-orders-{1280,390}.png` | Zero console/axe errors |
| 34 | `/dashboard/faa` (Late Admission & Extension) | FAA | Condonation of delay & 45-day extension | Admit/reject late appeal with reason, extend deadline to 45 days with written reason | Pass | `screens-faa.spec.mjs`, `tests/appeals.test.mjs` | Late admission & 45d rules verified |
| 35 | `/dashboard/faa` (Appellate Decision) | FAA | Hear & decide First Appeal | Select outcome (`upheld`, `modified`, `remanded`, `dismissed`), write order text, publish order | Pass | `workflows.spec.mjs` (Workflow 6) | End-to-end decision & citizen visibility verified |
| 36 | `/dashboard/admin` | Admin | Admin Operations Overview | KPIs (total, overdue, fee-paused, active appeals), overdue queue, manual triage queue | Pass | `screens-admin.spec.mjs`, `36-admin-overview-{1280,390}.png` | Zero console/axe errors |
| 37 | `/dashboard/admin` (Triage & Reassign) | Admin | Manual triage & overdue reassignment | Assign authority/department/officer to unclassified or overdue apps | Pass | `workflows.spec.mjs` (Workflows 3, 5, 7) | Verified end-to-end |
| 38 | `/dashboard/admin` (Deadline Check Trigger) | Admin | Manual deadline engine trigger | Click run deadline check, verify overdue/deemed-refusal flags & alerts generated | Pass | `screens-admin.spec.mjs` | Triggered & verified status |
| 39 | `/dashboard/admin` (User Provisioning) | Admin | Create Officer (PIO) or FAA | Create user with role, authority, department, designation; validation checks | Pass | `workflows.spec.mjs` (Workflow 7) | Provisioned officer verified |
| 40 | `/dashboard/admin` (User Management) | Admin | Deactivate/reactivate & reassign staff | Deactivate/reassign officer's pending applications, inspect staff table | Pass | `workflows.spec.mjs` (Workflow 7) | Reassignment & deactivation verified |
| 41 | `/dashboard/admin` (Audit Log) | Admin | System Audit Log | Inspect audit trail (actor, action, entity, AI suggestion vs final human decision) | Pass | `screens-admin.spec.mjs`, `workflows.spec.mjs` | `/api/admin/audit` 200 & actions logged |
| 42 | `/dashboard/admin` (Appeals Overview) | Admin | Admin First Appeals overview | View all appeals across authorities | Pass | `screens-admin.spec.mjs` | Zero console/axe errors |
| 43 | `/dashboard/admin/authorities` | Admin | Authorities & Departments manager | List authorities & departments, create authority, toggle active/inactive | Pass | `screens-admin.spec.mjs`, `43-admin-authorities-{1280,390}.png` | Zero console/axe errors |
| 44 | `/dashboard/admin/authorities` (Departments) | Admin | Department CRUD under authority | Select authority, create department, toggle department active/inactive | Pass | `screens-admin.spec.mjs` | Zero console/axe errors |
| 45 | Global Shell (Header, Nav, Theme, i18n) | All | Responsive nav, EN/HI switch, Dark/Light | Mobile 390px drawer, tablet 768px, desktop 1280px, EN/HI translation switch, logout | Pass | `screens-admin.spec.mjs`, `45-admin-768.png` | 1280px, 768px, 390px, EN/HI verified |

---

## 2. API Routes, Background Jobs & Notification Triggers

### API Routes
| Endpoint | Methods | Roles | Used By Screen(s) |
|---|---|---|---|
| `/api/health` | `GET` | Public | Health check / E2E server readiness |
| `/api/auth/login` | `POST` | Public | `/login`, `/?auth=login` (#5, #7) |
| `/api/auth/register` | `POST` | Public | `/register`, `/?auth=register` (#6, #8) |
| `/api/auth/logout` | `POST` | Authenticated | Global Shell / Dashboards (#10, #20, #31, #36, #45) |
| `/api/auth/me` | `GET` | Public/Auth | AuthModalProvider / Header state (#1, #10-#45) |
| `/api/authorities` | `GET` | Public/Auth | Citizen new request, Officer transfer (#11, #29) |
| `/api/applications` | `GET`, `POST` | Citizen, Officer, Admin | Citizen list/journey/new, Officer queue, Admin overview (#10-#14, #20-#24, #36) |
| `/api/applications/assist` | `POST` | Citizen | Citizen AI Assist (#12) |
| `/api/applications/track/[referenceNumber]` | `GET` | Public | Public tracking page (`/track`) (#3, #4) |
| `/api/applications/[id]` | `GET`, `PATCH` | Citizen (owner), Officer (dept), Admin | Detail, Officer actions, Admin triage/reassign (#17, #25-#30, #37) |
| `/api/applications/[id]/draft` | `POST` | Officer (dept), Admin | Officer AI draft generation (#25) |
| `/api/applications/[id]/documents` | `POST` | Citizen (owner), Officer (dept), Admin | Document upload (#17, #30) |
| `/api/applications/[id]/documents/[docId]` | `GET` | Citizen (owner, citizen/included), Officer, Admin | Document download (#16, #17, #30) |
| `/api/applications/[id]/response/pdf` | `GET` | Citizen (owner), Officer (dept), Admin | Official response PDF export (#19) |
| `/api/appeals` | `GET`, `POST` | Citizen, FAA, Admin | Citizen appeals, Detail appeal filing, FAA queue, Admin (#15, #18, #31-#33, #42) |
| `/api/appeals/[id]` | `GET`, `PATCH` | Citizen (owner), FAA (authority), Admin | FAA late admission, 45d extension, appellate order (#34, #35) |
| `/api/appeals/[id]/documents/[docId]` | `GET` | Citizen (owner), FAA (authority), Admin | FAA appeal document download (#31) |
| `/api/notifications` | `GET`, `PATCH` | Authenticated | Citizen journey notifications (#10) |
| `/api/admin/analytics` | `GET` | Admin | Admin KPIs & analytics (#36) |
| `/api/admin/audit` | `GET` | Admin | Admin Audit Log (#41) |
| `/api/admin/authorities` | `GET`, `POST`, `PATCH` | Admin | Admin Authorities manager (#43) |
| `/api/admin/departments` | `GET`, `POST`, `PATCH` | Admin | Admin Departments manager (#44) |
| `/api/admin/users` | `GET`, `POST`, `PATCH` | Admin | Admin User provisioning & deactivation (#39, #40) |
| `/api/admin/deadlines/check` | `POST` | Admin / Cron (`x-cron-secret`) | Admin Deadline Check Trigger (#38) & Cron job |

### Background Jobs & Notification/Email Triggers
- **Deadline Engine (`scripts/trigger-deadline-check.mjs` -> `POST /api/admin/deadlines/check` -> `lib/alerts.js` & `lib/deadlines.js`):** Checks active applications for 5-day warning, 24h warning, 48h life-or-liberty warning, and overdue/deemed-refusal (>30 days or >48h approved); creates duplicate-safe `Notification` records for citizen & assigned officer and dispatches minimal-metadata email via `lib/email.js` (Resend) when configured.
- **Event Notifications:** Official response published (`Notification` to citizen), Section 6(3) transfer (`Notification` to citizen / timeline update), First Appeal filed (routed to authority FAA).

---

## 3. End-to-End Workflows

| # | Workflow | Status | Evidence | Notes |
|---|---|---|---|---|
| 1 | Citizen registers/logs in -> files RTI -> AI quality check & rewrite -> AI routing -> tracking number | Pass | `workflows.spec.mjs` | Citizen files with AI Assist + Accept routing -> `RTI-YYYY-XXXXXX` |
| 2 | PIO sees in queue -> AI analysis panel -> AI draft reply -> edits -> approves -> citizen sees reply & status | Pass | `workflows.spec.mjs` | PIO generates draft, edits, fills Sec 7(8) facts/reasons, approves; citizen sees reply |
| 3 | Wrong-department transfer -> applicant notified -> new dept sees it; low-confidence routing -> manual triage | Fixed | `workflows.spec.mjs` | Fixed `PATCH /api/applications/[id]` to create `Notification` on Sec 6(3) transfer |
| 4 | Rejection with Sec 8 ground -> blocked without reasons & appeal details (Sec 7(8)) | Pass | `workflows.spec.mjs` | Verified 400 without reasons, 200 with full Sec 8(1)(j) & Sec 7(8) record |
| 5 | Deadline: >30d overdue/deemed refusal; 48h life-or-liberty prioritized; admin overdue queue & reassign | Pass | `workflows.spec.mjs` | Deadline check + overdue/48h flags + admin reassignment verified |
| 6 | Citizen files first appeal -> FAA hears and decides -> citizen sees outcome | Pass | `workflows.spec.mjs` | Citizen files appeal -> Finance FAA decides -> citizen sees `modified` outcome |
| 7 | Admin creates officer with dept & designation, deactivates & reassigns pending apps; audit log tracks AI vs human | Pass | `workflows.spec.mjs` | Officer provisioning + `/api/admin/audit` verified |
| 8 | Public tracking page: look up tracking number, only safe non-private status shown | Fixed | `workflows.spec.mjs` | Fixed `/api/applications/track/[ref]` for public safe-status lookup without PII |

---

## 4. Questions for Owner

- *(None yet — will log any ambiguous product decisions here and take the safest assumption.)*
