# RTI One Design Change Audit

**Review date:** 8 December 2026  
**Scope:** Uncommitted worktree changes (including untracked files) in `rti-portal-main`  
**Disposition:** **Do not approve for production release yet.** This is a code/content review, not a security certification or complete end-to-end validation.

## Summary

The current product brief (`goal.md`) explicitly defines RTI One as a simulation: it does not file with government and has no real payments. The newly designed screens also repeatedly label it a practice portal. Therefore, this change set cannot deliver a live RTI service as currently specified. If the release goal has changed to a live government-facing product, the product scope, integrations, operational ownership, and legal/privacy review need to be updated before the UI can truthfully claim that capability.

Within the intended simulation scope, the design introduces visible synthetic data and unfinished verification. The login page prepopulates a shared practice credential, tracking initially displays a fabricated record that does not match the landing-page sample, and the authenticated navigation presents fixed sample identities and queue counts. Several controls/views and localization paths need a functional pass. Prior notes in `output.md` also say the browser review could not complete and authenticated citizen/FAA rendering was not verified.

## Findings

### P1 — Login pre-fills a shared sample account and password

**Evidence:** [`app/(auth)/login/page.jsx`](<E:/vs code/projects/rti-portal-main/app/(auth)/login/page.jsx:9>) defines public sample identities; lines 20–21 initialize the email and password to `meera.sharma@civic.in` and `practice-2026`; lines 209–230 expose role quick-fill buttons.

**Impact:** A real user can mistake this for their own credentials, while a deployed environment may expose or encourage a shared account. The role switcher also suggests the sample staff identities are usable accounts. This is unsuitable for a production login surface unless the deployment is intentionally a clearly isolated demo with explicitly disposable accounts.

**Action:** Remove credential defaults and role quick-fill from production builds. If retained for a demo, gate them behind an explicit demo mode and explain that accounts/data are synthetic.

### P1 — Tracker starts on a fabricated, unrelated reference and can show stale-looking data

**Evidence:** [`app/track/page.jsx`](<E:/vs code/projects/rti-portal-main/app/track/page.jsx:11>) initializes `SAMPLE_CASE` as `RTI-2026-041892`, preloads the input and record with it (lines 31–32), and falls back to rendering it if lookup fails for that same reference (lines 57–60). Its dates are computed relative to the current date (lines 17–18). The landing example is a different case, `RTI-2026-00412`, in [`lib/demo-case.js`](<E:/vs code/projects/rti-portal-main/lib/demo-case.js:1>).

**Impact:** Visitors see a case before asking to see an example; a failed lookup can be presented as if that reference exists. The live relative dates drift, and the tracker contradicts the approved single-sample-case requirement in `task.md`.

**Action:** Start with an empty state. Put sample data behind a clearly labeled “View example” action, use the one approved fixture, and never show it as the result of a failed live lookup.

### P1 — Shared authenticated shell displays hardcoded names and queue counts

**Evidence:** [`components/workspace-shell.jsx`](<E:/vs code/projects/rti-portal-main/components/workspace-shell.jsx:9>) hardcodes badge counts (`1`, `8`, `2`, `1`, `3`, `14`, `4`); lines 91–101 substitute sample names and titles when profile data is missing.

**Impact:** Counts can disagree with the actual API data, and fallback identities can be mistaken for signed-in staff/citizens. This is false operational information in a real product. It also undermines the design brief's rule against fabricated operational statistics.

**Action:** Derive badges from the already loaded role data or omit them; do not invent a person's identity. Show a neutral loading/unknown label when the profile is unavailable.

### P1 — Requested live-product behavior conflicts with the declared simulation scope

**Evidence:** [`goal.md`](<E:/vs code/projects/rti-portal-main/goal.md:8>) says this version is a simulation with no government filing or real payments. The landing page, registration, and dashboard also label the experience as practice/simulated.

**Impact:** The implementation cannot be described as production-ready for real filing. Design polish does not connect submissions, payments, or appeals to public authorities. Removing the simulation notice without implementing and validating those integrations would materially mislead citizens.

**Action:** Confirm the release target. For a simulation release, retain prominent disclosure and label every sample. For a real service, treat the missing service integrations and operational/legal readiness as a separate product delivery scope; do not present this design change as completing it.

### P2 — Navigation advertises sample values and some routes/views have not been demonstrated

**Evidence:** Fixed queue badges and sample role labels are in `components/workspace-shell.jsx`. It links to officer scope filters and citizen views, whose rendering is handled by `components/portal.jsx`; admin assignment/staff anchors exist in `app/dashboard/admin/page.jsx`.

**Impact:** Some filter links are wired, but the review did not verify that each role/view returns correct records, empty/error states, and authorization after navigation. The fixed badges remain wrong even where the destination filter works.

**Action:** Validate each role's route/query destination against real synthetic database fixtures and remove non-data-driven labels/counts.

### P2 — English-only user-facing copy remains in redesigned and dashboard screens

**Evidence:** New copy appears directly in JSX, for example the landing hero and sections in [`app/page.jsx`](<E:/vs code/projects/rti-portal-main/app/page.jsx:133>) and fixed headings/questions in `app/dashboard/admin/page.jsx`; the login page also mixes dictionary-based language controls with hardcoded English labels and errors.

**Impact:** Selecting Hindi does not consistently translate the changed experience. That is a functional and accessibility defect for an advertised English/Hindi product, and conflicts with the localization requirement in `task.md`.

**Action:** Route all new visible strings, including errors, navigation labels, status text, and sample disclosure, through `lib/i18n.js`; verify Hindi screens in all roles.

### P2 — The change set is not fully verified for release

**Evidence:** `output.md` records that browser inspection timed out and that authenticated citizen/FAA rendering was not verified. The present audit did not run builds/tests or browser journeys; this review request did not authorize a production connection, and no such connection was used.

**Impact:** Visual responsiveness, theme persistence, mobile navigation, real route behavior, and end-to-end role workflows remain unproven for this change set. A successful earlier build/lint report is not proof of the current full worktree.

**Action:** Before release, run local build/lint and the existing test suite, then complete synthetic end-to-end journeys for citizen, PIO, FAA, and admin at desktop/mobile, both languages and themes. Record actual results, including failures.

### P3 — Generated/unreviewed artifacts are present in the worktree

**Evidence:** `git status --short` includes untracked `.playwright-mcp/` logs/screens, `graphify-out/`, and new assets/spec files.

**Impact:** Generated inspection output may be accidentally included in a delivery, and the audit cannot infer which untracked artifacts are intentional product assets.

**Action:** Review each untracked path and include only source assets/specifications intentionally required for the release; keep browser logs and generated graph output out of the product change unless explicitly needed.

## Review coverage and limitations

- Inspected the full changed-file list, diffs for core public/auth/tracking/admin/portal paths, project goal/task/report context, sample/demo markers, and `git diff --check` (no whitespace errors reported).
- No implementation edits were made; this report is the only audit artifact added.
- Tests, lint, build, browser interaction, accessibility tooling, security testing, and external/legal fact checking were not run in this audit.
- Existing `output.md` reports contain earlier passing build/lint claims for narrower tasks, alongside explicit browser verification gaps. Treat those as historical evidence only.

## Release gate

1. Decide whether the shipped product is a simulation or a real filing service; align the brief, UI copy, and actual capabilities.
2. Remove or safely isolate the shared sample login and fabricated navigation values.
3. Make the tracker example opt-in and consistent with the one approved synthetic fixture.
4. Complete localization and role-based route checks.
5. Run current automated checks and synthetic end-to-end/browser verification; review security, privacy, data retention, and deployment configuration before any real-user launch.
