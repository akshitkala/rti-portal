# RTI One — Browser Agent Test Plan (ChatGPT Agent Mode Handoff)

This guide is a plain-language, step-by-step browser test script for verifying all 45 screens and 8 end-to-end workflows of **RTI One** without needing any code knowledge.

## Setup & Credentials
- **Base URL:** `http://localhost:3105` (when running locally via `npm run build && npm start` or `node scripts/start-test-server.mjs`)
- **Demo Accounts:** See the local gitignored file `TEST_ACCOUNTS.md` for the exact email and password for each role:
  - **Citizen:** `citizen.demo@rtiportal.local` (plus `citizen.test2@rtiportal.local` and `citizen.test3@rtiportal.local`)
  - **Officer (PIO):** `pio.fin-tax@rtiportal.local` (Finance — Direct Taxes & CBDT), `pio.edu-high@rtiportal.local`, `pio.hlth-pub@rtiportal.local`, etc.
  - **First Appellate Authority (FAA):** `faa.fin@rtiportal.local` (Finance FAA)
  - **Admin:** `admin.demo@rtiportal.local`

> **How to use this plan:** Work through the sections in order. For each screen, follow the steps, check the expected result, and fill in the **Results Template** at the bottom. When finished, paste the filled-in results back to the engineering agent.

---

## Part A: Screen-by-Screen Checks (45 Screens)

### Public & Auth (Screens 1–9)
1. **Landing Page (`/`):** Open `/`. Verify hero heading, "How it works", and FAQ accordion. Click the 2nd FAQ item to expand it. Toggle language (`EN / हिन्दी`) and verify text updates. Resize to mobile width (~390px) and open the mobile navigation drawer. **Expected:** No layout overflow, no console errors.
2. **Privacy & AI Notice (`/privacy`):** Click "Privacy" in footer or navigate to `/privacy`. **Expected:** Clear AI advisory & not-legal-advice notice is visible.
3. **Public Tracking (`/track` — valid lookup):** Go to `/track`. Enter `RTI-2026-900001` and click Look up. **Expected:** Shows status, department, and days left. Must NOT show applicant name, email, phone number, or private draft.
4. **Public Tracking (`/track` — invalid lookup):** On `/track`, enter `RTI-2026-000000` and submit. **Expected:** Displays a safe "Application not found" message without crashing.
5. **Standalone Login (`/login`):** Go to `/login`. Submit an invalid password first -> **Expected:** Error banner appears. Then sign in with a valid account -> **Expected:** Redirects to that role's dashboard.
6. **Standalone Register (`/register`):** Go to `/register`. Submit with empty fields -> **Expected:** Browser/form validation blocks submission. Enter a valid name, new email, 10-digit mobile (`9876501234`), and >=10-character password -> **Expected:** Account created and redirected to `/dashboard/citizen`.
7. **Login Modal (`/?auth=login`):** Go to `/?auth=login`. **Expected:** Sign-in dialog opens over the landing page and can be closed or submitted.
8. **Register Modal (`/?auth=register`):** Go to `/?auth=register`. **Expected:** Registration dialog opens over the landing page.
9. **Dashboard Dispatcher (`/dashboard`):** When signed out, visit `/dashboard` -> **Expected:** Redirects to `/login`. When signed in as each role, visit `/dashboard` -> **Expected:** Redirects to `/dashboard/citizen`, `/dashboard/officer`, `/dashboard/faa`, or `/dashboard/admin`.

### Citizen Portal (Screens 10–19)
*(Sign in as Citizen from `TEST_ACCOUNTS.md`)*
10. **Citizen Overview (`/dashboard/citizen`):** Check active request card, 30-day countdown, notifications, and quick track box. **Expected:** Only Demo Citizen's cases appear (never `RTI-2026-900006`).
11. **New RTI Request (`/dashboard/citizen?view=new`):** Click "New Request". Fill subject, body, optional mobile, BPL checkbox + card number, or Life-or-Liberty checkbox + reason. **Expected:** All fields accept input cleanly.
12. **AI Assist & Routing (`?view=new`):** Enter a tax-related subject/body and click "AI Assist". **Expected:** Advisory notice appears with a suggested rewrite and department; you can Accept or Ignore it.
13. **Form Validation & Grievance Guidance (`?view=new`):** Try submitting empty or <30-char body. **Expected:** Validation blocks empty submit; grievance-style guidance is visible.
14. **All Requests Archive (`/dashboard/citizen?view=list`):** Visit `?view=list`. Click filter tabs (All, Active, Replied, Closed). **Expected:** Table updates per filter.
15. **Citizen Appeals Hub (`/dashboard/citizen?view=appeals`):** Visit `?view=appeals`. **Expected:** Lists appealable cases and filed appeals with their statuses.
16. **Citizen Documents Vault (`/dashboard/citizen?view=documents`):** Visit `?view=documents`. **Expected:** Lists uploaded citizen documents and officer-included reply attachments.
17. **Application Detail (`/dashboard/citizen?view=detail&id=...`):** Open `RTI-2026-900003` from the list. **Expected:** Timeline, SLA days, and supporting document upload appear.
18. **File First Appeal (`?view=detail`):** Open an eligible replied or >30-day overdue case (e.g., `RTI-2026-900009`). Enter appeal grounds and submit. **Expected:** Appeal `APP-YYYY-XXXXXX` is created and routed to the authority's FAA.
19. **Official Response & PDF (`?view=detail`):** On `RTI-2026-900003`, read the official response and click Download PDF. **Expected:** PDF downloads cleanly (`200 OK`).

### Officer / PIO Portal (Screens 20–30)
*(Sign in as Finance Direct Taxes PIO `pio.fin-tax@rtiportal.local` from `TEST_ACCOUNTS.md`)*
20. **PIO Decision Desk (`/dashboard/officer`):** Open `/dashboard/officer`. **Expected:** Only Finance Direct Taxes cases appear (`RTI-2026-900006`, `RTI-2026-900033`, etc.), never Agriculture (`RTI-2026-900001`).
21. **Urgent Scope (`?scope=urgent`):** Click "Urgent" in sidebar. **Expected:** Prioritizes 48h Life-or-Liberty and overdue cases.
22. **Paused Scope (`?scope=paused`):** Click "Paused". **Expected:** Shows fee-paused cases (`RTI-2026-900006`).
23. **Transferred Scope (`?scope=transferred`):** Click "Transferred". **Expected:** Shows Section 6(3) transferred cases.
24. **Closed Scope (`?scope=closed`):** Click "Closed". **Expected:** Shows `response_published` and `closed` cases.
25. **AI Analysis & Draft Reply:** Select `RTI-2026-900033`. Click "Generate AI Draft". **Expected:** Advisory draft populates the response box for PIO editing.
26. **PIO Decision & Approval:** Select outcome (`Full disclosure`, `Partial disclosure`, or `Refusal`), fill Supporting Facts (>=10 chars) and Decision Reasons (>=15 chars). Try Refusal without reasons/exemption -> **Expected:** Blocked. With complete fields -> **Expected:** Response published.
27. **Life or Liberty (48h) & BPL / APIO:** Open Procedural tools on an active case. **Expected:** APIO +5d, BPL verification, and 48h Life-or-Liberty approve/reject controls work.
28. **Fee Pause & Section 11 Consultation:** Open Procedural tools. **Expected:** Issue fee notice, record fee payment, and issue/record Section 11 third-party consultation controls work.
29. **Section 6(3) Transfer:** In Procedural tools, choose another authority & department, enter reason, and submit Transfer. **Expected:** Case moves to new department and applicant receives a notification.
30. **Officer Document Upload & Close Case:** Upload an evidence file, optionally check "Include in reply", and after publishing a reply click "Close case". **Expected:** Status becomes `closed`.

### First Appellate Authority (FAA) Portal (Screens 31–35)
*(Sign in as Finance FAA `faa.fin@rtiportal.local` from `TEST_ACCOUNTS.md`)*
31. **FAA Queue (`/dashboard/faa`):** Open `/dashboard/faa`. **Expected:** Shows Finance appeal `APP-2026-900001`; hides other authorities' appeals.
32. **Appellate Hearings (`/dashboard/faa?view=hearings`):** Click "Hearings". **Expected:** Shows appeals under review.
33. **Issued Orders (`/dashboard/faa?view=orders`):** Click "Issued orders". **Expected:** Shows decided and rejected-late appeals.
34. **Late Admission & 45-Day Extension:** Select a late or active appeal, test condonation of delay / 45-day extension with written reason. **Expected:** Updates appeal timeline and deadline.
35. **Appellate Order / Decision:** Select an open appeal, pick outcome (`upheld`, `modified`, `remanded`, `dismissed`), write order text (>=20 chars), and submit. **Expected:** Appeal status becomes `decided`.

### Admin Portal & Global Shell (Screens 36–45)
*(Sign in as Admin `admin.demo@rtiportal.local` from `TEST_ACCOUNTS.md`)*
36. **Admin Overview (`/dashboard/admin`):** Check KPIs (total, overdue, fee-paused, active appeals), overdue queue, and manual triage queue. **Expected:** All counts and queues render accurately.
37. **Manual Triage & Overdue Reassignment (`/dashboard/admin`):** Assign a department/officer to an unclassified (`RTI-2026-900002`) or overdue (`RTI-2026-900009`) case. **Expected:** Persists after page reload.
38. **Manual Deadline Check (`/dashboard/admin`):** Click the deadline check button. **Expected:** Summary shows checked applications and generated alerts.
39. **User Provisioning (`/dashboard/admin`):** Create a new Officer (PIO) with authority and department. **Expected:** New officer appears in staff list.
40. **User Management (`/dashboard/admin`):** Update/reassign an officer's department or role. **Expected:** Staff row updates and persists.
41. **Audit Log (`/dashboard/admin`):** Inspect the Audit Log section. **Expected:** Shows actor, action, entity, and timestamps.
42. **Admin Appeals Overview (`/dashboard/admin`):** Inspect First Appeals overview table. **Expected:** Shows appeals across authorities.
43. **Authorities Manager (`/dashboard/admin/authorities`):** Open `/dashboard/admin/authorities`. Create a new authority and toggle active/inactive. **Expected:** Persists after refresh.
44. **Departments Manager (`/dashboard/admin/authorities`):** Select an authority, create a department, and toggle active/inactive. **Expected:** Persists after refresh.
45. **Global Shell (1280px, 768px, 390px, EN/HI, Theme, Sign out):** Test language toggle, light/dark theme toggle, mobile drawer at 390px, tablet layout at 768px, and Sign out. **Expected:** Clean layout, no overlap, Sign out clears session.

---

## Part B: 8 End-to-End Workflow Scenarios

1. **Workflow 1 (Citizen Filing + AI Assist):** Sign in as Citizen -> File new RTI -> Click AI Assist -> Accept suggested department -> Submit -> Verify `RTI-YYYY-XXXXXX` tracking number appears.
2. **Workflow 2 (PIO Draft & Reply):** Sign in as that department's PIO -> Open the new case -> Generate AI draft -> Edit reply -> Fill Supporting Facts & Decision Reasons -> Approve & Issue -> Sign in as Citizen and verify reply and status update.
3. **Workflow 3 (Transfer & Manual Triage):** Sign in as Citizen -> File an ambiguous multi-agency RTI -> Verify Admin sees it in Manual Triage. Also as PIO, transfer a wrong-department case under Sec 6(3) -> Verify Citizen receives transfer notification and new department sees it.
4. **Workflow 4 (Section 8 Refusal Guard):** As PIO, select Refusal with Section 8(1)(j) -> Try approving with empty reasons/public-interest -> Verify blocked -> Fill full Sec 7(8) reasons & public interest -> Verify approval succeeds.
5. **Workflow 5 (Deadlines & Overdue Queue):** Sign in as Admin -> Run Deadline Check -> Verify >30-day case (`RTI-2026-900009`) is marked overdue/deemed refusal, 48h case (`RTI-2026-900012`) is prioritized, and Admin can reassign overdue cases.
6. **Workflow 6 (First Appeal Lifecycle):** Sign in as Citizen -> File First Appeal on a replied/overdue case -> Sign in as that authority's FAA -> Hear & decide appeal (`modified`) -> Sign in as Citizen and verify appellate order is visible.
7. **Workflow 7 (Admin Staff Lifecycle & Audit):** Sign in as Admin -> Create a new PIO with authority & department -> Reassign a case -> Check Audit Log reflects all actions.
8. **Workflow 8 (Public Tracking Privacy):** Sign out -> Visit `/track` -> Look up `RTI-2026-900010` -> Verify only safe status & department appear (zero applicant name, email, mobile, or raw body).

---

## Part C: Results Template (Fill & Paste Back)

```markdown
### Browser Agent Test Results
- **Tested URL:** 
- **Date / Browser:** 

| Screen # / Workflow # | Pass / Fail | What I Saw | Console Errors | Screenshot Description | Steps to Reproduce Failure |
|---|---|---|---|---|---|
| Screen 1 (/) | | | | | |
| ... | | | | | |
| Workflow 1 | | | | | |
```
