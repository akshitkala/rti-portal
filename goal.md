# RTI Portal: Migration Plan and End Goal

Status as of 5 December 2026. Main repository: `akshitkala/rti-portal`.

Phase statuses below reflect prior project reports plus the Task 1–3 verification addenda recorded in `output.md`; they are not a fresh end-to-end code review. Earlier phase and scenario results remain prior reports unless explicitly attributed to a later check. Items marked **Confirm** must be checked against the code before use.

## 1. End goal

An AI-assisted portal that replaces the paper and manual RTI workflow with one traceable online process. Citizens prepare better requests, officers handle them against legal deadlines, appellate authorities decide appeals, and admins run the system. The law and the officers' decision-making are not replaced.

This version is a **simulation**: simulated authorities, officers and records, no government filing and no real payments.

### 1.1 What each role can do at v1

| Role | Capabilities |
|---|---|
| Citizen | Get AI drafting help, submit, track status and dates, read and download replies, file a first appeal |
| PIO | Work an assigned queue, review AI analysis, collect records, transfer, consult third parties, decide and issue replies |
| FAA | Review first appeals with the original request and decision, issue reasoned orders |
| Admin | Manage authorities, departments and officers, reassign cases, view dashboards and audit logs |

### 1.2 Principles

- AI suggests; officers decide. AI never refuses a request or invents facts or records.
- AI never blocks a citizen from submitting.
- AI routes only to active authorities and departments in the database.
- Only officer-supplied records count as evidence for a reply.
- Every significant action is audited.
- Issued replies cannot be altered.

### 1.3 v1 is done when

- A request runs from drafting to closure with correct access at every step.
- Transfer, deemed refusal, first appeal, partial disclosure, third-party notice, additional fee, BPL and life-or-liberty scenarios pass.
- Deadline calculations have automated tests.
- Files survive redeployment.
- All four roles work on phone and desktop.
- Core screens are available in English and Hindi.

### 1.4 Outside v1

Government integration, real payments, SMS, second-appeal filing (guidance only), automatic redaction, similar-case search and Punjabi.

## 2. Technology

| Area | Choice |
|---|---|
| App | Next.js, React, JavaScript |
| Database | MongoDB with Mongoose |
| AI | OpenRouter |
| UI | Tailwind 3, shadcn/ui, `lucide-react` |
| Landing page | Aceternity UI, free components, limited effects |
| Design reference | UX4G (not installed, no compliance claim) |
| File storage | MongoDB GridFS (implemented; Phase 3 completion reported, not independently code-reviewed) |

## 3. Current state

| Item | State |
|---|---|
| `main` | Local merge complete at `c385c95`; not pushed or deployed |
| `phase-1-clean` | Phase 1 built and reported tested; head `b4d7ad9`; secret scan reported clean; not pushed; not independently code-reviewed |
| `phase-2-foundation` | Built from `phase-1-clean`; same merge commit `c385c95` as local `main`; not independently code-reviewed |
| Credentials | Replacement and local start with a test database reported done |
| Phase 1–2 verification | Behaviour tests reported passed in prior project reports; not independently re-run or code-reviewed in this work loop |

### Current delivery status (5 December 2026)

Tasks 1–3 in the intern handoff are reported complete. Citizen/FAA localization source changes were made; the independent Task 1 addendum reports the full unit suite and production build passed, but authenticated citizen and FAA dashboard browser rendering was not verified in that pass. Deadline email sender, protected scheduled trigger, and Render cron source configuration are implemented; the final Task 2 addendum reports 49/49 full tests, 16/16 focused tests, a successful production build, and local YAML parsing. Email has not been activated: sender/domain verification, provider and shared cron secrets, production URLs, and applying the Render Blueprint remain owner setup tasks. The cron requires the paid `0.5c-512mb` plan with a $1/month minimum. A synthetic dump/restore rehearsal passed on an isolated loopback MongoDB instance; a real/test-URI rehearsal and cutover plan remain pending. The rehearsal process was stopped by the project lead after it was found still running, and its OS temporary artifacts remain for manual cleanup. Changes are merged into local `main` at `c385c95`; they have not been pushed or deployed.

Earlier completion claims for Phases 1–3 and 5–7, sample RTI scenarios, migration dry-run, and secret scan come from prior reports/user summary and were not re-run in this work loop. The intern handoff used `task.md` and `output.md` with two-minute progress checks; the current assignment is complete and awaits the project lead's review.

## 4. What changes

| Area | Original (`main`) | After Phase 2 |
|---|---|---|
| Departments | Hardcoded list and free text | Database records linked to authorities |
| Roles | citizen, officer, admin | Adds `faa`; officer acts as PIO |
| Officers | Department name only | Authority and department references |
| Cases | Department name only | Authority and department references |
| Access | Included AI-recommended department | Assigned officer, or unassigned case in own authority and department |
| Low-confidence routing | Could be auto-assigned | Manual admin review |
| Status | Any change allowed | Enforced transitions |
| Sessions | Role trusted from token | Role read from database |
| Response PDF | Showed only the first line | Multi-page with Hindi fonts |
| Login and registration | No rate limit | Rate limited in MongoDB |

### 4.1 Status flow

| From | Allowed next |
|---|---|
| submitted | assigned |
| assigned | submitted, under_review, draft_ready |
| under_review | assigned, additional_information_required, draft_ready, response_published |
| additional_information_required | under_review |
| draft_ready | under_review, additional_information_required, response_published |
| response_published, approved | closed |
| closed | none |

`response_published` happens only when an officer issues a reply.

## 5. Production migration

Rehearse every step on a copy of the live data first. Do not run it on the live database until section 7 passes.

### 5.1 Prepare

1. Announce a maintenance window and stop writes to the live app.
2. Back up the database: `mongodump --uri="$MONGODB_URI" --out=backup-YYYY-MM-DD`.
3. Restore the backup into a test database and confirm it opens.
4. Save any files still in `uploads/`. Files on ephemeral hosting may already be gone.
5. Record counts of users by role, applications by status, and departments.
6. Confirm replaced credentials are set in hosting settings and old ones are revoked.

### 5.2 Check database indexes

The original schema made department `name` unique on its own. Phase 2 makes the pair `{ authority, name }` unique. Mongoose does not remove old indexes by itself.

1. Inspect: `db.departments.getIndexes()`.
2. If a unique index on `name` alone exists, drop it, usually `db.departments.dropIndex("name_1")`.
3. Confirm the `{ authority, name }` unique index and the rate-limit expiry index exist.

### 5.3 Migrate data

1. Deploy the new code while the app remains closed to users.
2. Create the authorities and departments in the admin screens. The seed script is for demo data and refuses to run in production.
3. Link any old department records to an authority, or deactivate them. **Confirm** the admin screen supports this.
4. Dry run: `node scripts/migrate-departments.mjs --dry-run`. **Confirm** how the script selects the database.
5. Review every match and unmatched record.
6. Apply the migration. **Confirm** the apply command in the script.
7. Run the dry run again; it should show no unexpected changes.
8. Assign an authority and department to every PIO, and an authority to every FAA. **Confirm** whether the script migrates users.
9. Resolve unmatched cases in manual review.

### 5.4 Verify

- User and application counts match those recorded earlier.
- Every active PIO has an authority and department.
- Every open case is assigned correctly or is in manual review.
- Old issued and closed replies are still visible to their citizens.
- A reply PDF downloads on the deployed site.
- Health check and AI routing work.

### 5.5 Roll back

If verification fails, keep the app closed, redeploy the previous release, and restore the backup: `mongorestore --uri="$MONGODB_URI" --drop backup-YYYY-MM-DD`. `--drop` replaces the collections being restored, so check the target first. Collections created after the backup must be reviewed separately. Restore the old indexes if they were not recovered. Never restore the old exposed credentials.

## 6. Roadmap

| Phase | Scope | State | Done when |
|---|---|---|---|
| 0 | Repository, branches, seed data | Built | Demo accounts work |
| 1 | Fixes, access, status rules, security | Built; tests reported passed, not independently reviewed | Tests 1–5 and rate limit pass |
| 2 | Authorities, PIO and FAA roles, routing, admin, UI base | Built; tests/build reported passed, not independently reviewed | Tests 6–12 pass |
| 2B | Citizen AI check, rewrite and routing suggestion | Complete | Citizen can accept, edit or ignore suggestions; form works without AI |
| 3 | Officer records, download, GridFS, separate citizen files | Complete | Files survive redeploys |
| 4 | Deadlines, APIO, life or liberty, transfer, email alerts | Implemented; live email activation pending | Due dates pass tests |
| 5 | First appeals and FAA workflow | Complete | Appeal runs end to end |
| 6 | Officer AI panel, tasks, exemptions, partial disclosure, third parties, fees, BPL | Complete | Decisions record reasons and appeal rights |
| 7 | Admin reassignment and dashboards, full UI pass, landing page | Complete | All roles usable on phone and desktop |
| 8 | Hindi, sample RTI evaluation, release, demo | Partial (localization source changes and checks reported; authenticated citizen/FAA browser rendering and release/demo pending) | Section 1.3 is met |

The earlier eight-week estimate assumed one developer and did not include Phase 2B. No deadline is confirmed.

## 7. Tests required before merging

Use a test database. Results below are prior reports unless explicitly noted in the current delivery status above; they were not all re-run in the Task 1–3 work loop. In particular, the listed Playwright result is historical and was not independently verified in the Task 1 addendum.

| # | Test | Result |
|---|---|---|
| 1 | Submit, assign, draft, issue, download, close; citizen still sees reply | Pass |
| 2 | Officer from another department or authority cannot access the case, by screen or API | Pass |
| 3 | Demoted or deleted signed-in officer loses access | Pass |
| 4 | Repeated failed logins are blocked, then work after 15 minutes | Pass |
| 5 | Hindi conjuncts read correctly in the PDF | Pass |
| 6 | Live AI routing picks only active entries; failures go to manual review | Pass |
| 7 | Admin management works, is audited, and blocks deactivation with open cases | Pass |
| 8 | Admin can assign a manual-review case | Pass |
| 9 | Moved or demoted PIO loses access to held cases, which can be reassigned | Pass |
| 10 | FAA cannot read or edit cases through any API | Pass |
| 11 | Existing officers without authority can be handled | Pass |
| 12 | New and old screens work on mobile | Pass (Playwright Chromium 390×844 & 1280×800 across all 8 routes) |

Merge Phases 1 and 2 together after all pass: push `phase-2-foundation`, check a preview deployment connected to a test database, then merge by pull request. Check whether merging deploys automatically; if so, time the merge with the maintenance window.

## 8. Legal rules for later phases

Verify each against the current Act, Rules and official guidance before coding.

| Rule | Working value |
|---|---|
| Normal reply | 30 days from receipt |
| Life or liberty | 48 hours |
| Received through APIO | 5 additional days |
| Transfer, Sec 6(3) | Within 5 days; reply clock after transfer needs verification |
| Additional fee | Time between intimation and payment is excluded |
| Third party, Sec 11 | Notice in 5 days, 10 days to respond, decision by day 40 |
| First appeal | Within 30 days |
| FAA decision | 30 days, extendable to 45 with reasons |
| Second appeal | Within 90 days |
| Personal information, Sec 8(1)(j) | Amended text in force from 13 November 2025; under Supreme Court challenge, so keep configurable |
| Exempt agencies, Sec 24 | Corruption and human rights exceptions need separate handling |

## 9. Merge and push rules

Every major change is merged into `main` and pushed once it passes the checks below. A major change is a completed phase, a database schema or migration change, a change to access, security or legal rules, or a new user-facing feature.

1. Work on a separate branch, never directly on `main`.
2. Use small commits with clear messages.
3. Run the build and the tests for the change. All must pass.
4. Scan the branch for secrets. If any are found, do not push; replace the credential and clean the history.
5. Push the branch and open a pull request listing changes, test results and anything unverified.
6. Check the preview deployment using a test database.
7. Review the diff, with extra care for access, status and deadline logic.
8. For database changes, take a backup and follow section 5 before merging.
9. Merge into `main` through the pull request and confirm it is pushed to GitHub.
10. Check the deployed app. If it fails, revert the merge, and restore data if needed.
11. Update this document's status, roadmap and test results.
12. Start the next branch from the updated `main`.

No force push to `main`. A change that fails any check stays unmerged. Phase 2B may start from `phase-2-foundation`; incorporate any fixes needed after review of the reported Phase 1 and 2 results before merging.

## 10. Open items

- Project deadline and team size.
- Whether Hindi can be cut if time runs short.
- Remaining package alerts needing major upgrades (`next` bundled `postcss`, `zod` and `openai`).
- Data retention rules for applicant information and uploaded files.
