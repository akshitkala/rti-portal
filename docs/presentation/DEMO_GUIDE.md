# RTI One — 15-minute demo guide

**Audience:** faculty/evaluators. **Presenters:** Person A, Person B, Person C (replace with names). **Demo URL:** `http://localhost:5902`. **Research honesty:** desk research only; no PIO interviews, citizen survey, or pilot.

## Story choice and golden path

The landing page tells a Station Road story and shows reference `RTI-2026-041892`, but the tracker initializes this as a sample (`isSample: true`) and seed script does not create it. Do not claim this is a live request. For role workflows, use seeded synthetic cases. A direct single-case relay is not pre-seeded: use the independent golden path below and explain the handoff as the same kind of request, or keep the story anchored to the public sample and use separate seeded queues.

### Golden path (15 minutes; verify current DB contents first)

1. Browser opens `http://localhost:5902` (landing) and points to Station Road example. State clearly this public tracker card is sample UI.
2. Citizen login from `TEST_ACCOUNTS.md`; show existing request `RTI-2026-900001` (crop-insurance request, citizen-owned; assigned to Agriculture). Avoid creating data during the demo.
3. Officer login `pio.agri-ins@rtiportal.local`; open `/dashboard/officer`; find the seeded Agriculture request and demonstrate review/draft/decision controls. Do not submit a decision unless the team deliberately wants to mutate demo data.
4. FAA login `faa.agri@rtiportal.local`; open `/dashboard/faa`. Seeded filed appeal `APP-2026-900003` is late-pending-admission for Agriculture and offers an appeal screen, but it does not belong to request 900001. Explain the records are separate fixtures; do not imply this appeal arose from Meera's request.
5. Admin login `admin.demo@rtiportal.local`; open `/dashboard/admin`, show queues and audit; avoid mutations.

This is the safest no-new-data role tour. A true end-to-end lifecycle on one request is **not verified** because the seed does not provide that joined story. Do not seed against production. These routes and seeded records are confirmed in source, but only `/` HTTP 200 was checked live at 5902; login and role clicks still need rehearsal.

## Person A — citizen and the “why” (0:00–5:00)

| Time | Screen/URL | Exact action | Input | What to say | Term | Expected / fallback |
|---|---|---|---|---|---|---|
| 0:00–0:45 | `/` | Open landing page; point to Station Road story | None | “Imagine your street has been dug up for months. You’re not asking the government to guess what happened. You want the records: the work order, the bill, and who signed it. That’s the kind of question this story is about.” | RTI: a legal route to request existing public records | If slow: “While that loads, the important distinction is records, not a general complaint.” |
| 0:45–1:30 | `/` | Point to Act/deadline copy, don’t read paragraphs | None | “The Act gives a usual 30-day response period, with a 48-hour rule for life or liberty. The central application fee is usually ten rupees, with a BPL exemption under the central rules. State rules can differ. Our fee is a workflow simulation, not a payment.” | Statutory period: deadline set by law | Say sourced legal facts; fee details: [Act](https://www.indiacode.nic.in/handle/123456789/17520), [DoPT](https://dopt.gov.in/acts/right-information-act-2005) |
| 1:30–2:10 | `/track` | Open tracker; leave sample reference visible | `RTI-2026-041892` | “This tracking card is a sample built into the page. It helps tell the story, but it isn’t a database record. I want to be precise about that.” | Sample record: display fixture, not seeded case | If lookup replaces sample or errors, return to `/` and identify landing example as static. |
| 2:10–3:20 | `/login` then `/dashboard/citizen` | Sign in with citizen credentials from `TEST_ACCOUNTS.md`; open requests | No new input except provided credentials | “Here’s the real seeded workspace. This is synthetic demo data. We’re opening an existing request, so we won’t create or alter anything.” | Synthetic: generated for testing, not a real citizen | If login fails, skip to public tracker; never improvise credentials. |
| 3:20–4:20 | `/dashboard/citizen` | Show request `RTI-2026-900001` | None | “The seed case asks for crop-insurance disbursement records. The assist feature can help make wording clearer and suggest a department. A large language model, or LLM, predicts text from instructions called a prompt. We ask for structured output—fields the app can validate—and routing is limited to departments already in the database.” | Confidence is a model-supplied score, not a proven probability | Do not invoke AI if API state isn’t confirmed. Explain the local mock is keyword-based. |
| 4:20–5:00 | Citizen view | Point to tracking/status and handoff | None | “The request reference lets the citizen follow recorded steps. The next question is what happens when it reaches an officer. Sam, can you show the officer side?” | Handoff | Name Person B in final script. |

**Cheat sheet:** 30 days; 48 hours for life/liberty; five-day transfer; central fee Rs 10 (state variation); BPL exemption; no reason requirement; sample reference is static; real seed starts `900001`; LLM = text model; prompt = instruction; structured output = named fields; constrained routing = choose from active DB options; confidence isn’t calibrated; no pilot research. Likely questions: “Did you interview people?” “What’s new?” “Is it a grievance app?” “Is the sample real?” “Do you take payment?” “How does AI choose?” “What if it picks wrong?” “Does citizen need a reason?” “What counts as an RTI?” “What languages?”

## Person B — officer workflow (5:00–10:00)

| Time | Screen/URL | Exact action | Input | What to say | Term | Expected / fallback |
|---|---|---|---|---|---|---|
| 5:00–5:40 | `/login` | Sign in as `pio.agri-ins@rtiportal.local` | Password from `TEST_ACCOUNTS.md` | “The request now has an officer view. Notice that the routing is a suggestion; the officer remains responsible for checking the records and the law.” | Human-in-the-loop: a person reviews and decides | If account unavailable, describe source code and switch to admin read-only view. |
| 5:40–6:40 | `/dashboard/officer` | Select seeded crop-insurance case | `RTI-2026-900001` | “This fixture asks for crop insurance counts and totals. The officer workspace is where a draft can be reviewed. A model can help summarize, but it can’t know what the department actually holds unless records are supplied.” | Hallucination: plausible text unsupported by evidence | Avoid invoking draft generation unless configured and rehearsed. |
| 6:40–7:30 | Officer detail | Point to draft and decision controls | None | “The draft is preliminary. The code tells the model not to invent records and to flag exemption questions, but that instruction is not a guarantee. A human checks and edits before approval.” | Human approval | If no draft shown, say generation depends on OpenRouter configuration and skip. |
| 7:30–8:25 | Decision panel | Point to reasons/exemption and appeal information fields | None | “If a PIO refuses access, Section 7(8) calls for reasons and appeal details. Section 8 lists exemptions. The app stores these decision details; the officer, not the model, chooses the outcome.” | Reasoned reply: decision with grounds and appeal route | Avoid asserting UI blocks all invalid responses until verified. |
| 8:25–9:20 | Officer workflow | Show transfer/deadline panel if available; no submit | None | “If another public authority holds the records, Section 6(3) describes transfer, ordinarily within five days. Deadline logic handles the ordinary 30-day and life-or-liberty 48-hour cases. The demo’s scheduled check still depends on deployment configuration.” | Scheduled deadline job: a trigger that checks approaching/overdue work | If absent, cite `lib/deadlines.js` and `scripts/trigger-deadline-check.mjs`; don’t claim live email delivered. |
| 9:20–10:00 | Officer queue | Return to queue; conversational handoff | None | “We’ve seen assistance and review, with the decision staying human. If a reply is late or unsatisfactory, the next step is appeal. Jordan, can you take us there?” | Appeal | Replace with Person C’s name. |

**Cheat sheet:** officer role is `officer`; AI default model `openai/gpt-4o-mini` via OpenRouter; model can be overridden; 25-second client timeout; route confidence below .7 becomes manual review; draft temperature .2/max 1200; DB-constrained routing; no RAG; no measured accuracy; official response approval must remain human. Terms: PIO, exemption, severability, transfer, deadline engine, audit log, prompt injection, human-in-the-loop. Likely questions: “Who is liable?” “Can AI refuse?” “How do you prevent hallucination?” “What if API fails?” “Does the app send personal data?” “Are responses legally valid?” “Are notifications scheduled?” “What is the threshold?” “Can officer transfer?” “What’s the evidence source?”

## Person C — appeal, architecture, limits (10:00–15:00)

| Time | Screen/URL | Exact action | Input | What to say | Term | Expected / fallback |
|---|---|---|---|---|---|---|
| 10:00–10:50 | `/dashboard/faa` | Sign in as `faa.agri@rtiportal.local`; locate seeded appeal | Password from `TEST_ACCOUNTS.md` | “A first appeal asks a senior officer in the same authority to review a missed or unsatisfactory response. This seeded Agriculture appeal is a separate fixture, not the same citizen request we just showed.” | FAA: First Appellate Authority | If login fails, show route and explain fixture without claiming a completed decision. |
| 10:50–11:35 | FAA detail | Show grounds, queue and decision controls | None | “The Act generally gives 30 days to file a first appeal; the FAA ordinarily decides within 30 days, extendable to 45 for recorded reasons. The app’s first-appeal workflow does not extend to a Second Appeal or Commission filing.” | First vs second appeal | Cite [RTI Act](https://www.indiacode.nic.in/handle/123456789/17520). |
| 11:35–12:20 | `/dashboard/admin` | Login admin; show summary and audit list | Password from `TEST_ACCOUNTS.md` | “Admin can see operational queues and audit events. The log is a database record; we don’t claim it is tamper-proof archival storage.” | Audit log: record of application actions | If empty, mention the seeded database state varies. |
| 12:20–13:15 | Architecture diagram (this guide/KB) | Point through browser → Next routes → Mongo → OpenRouter | None | “The browser talks to Next.js pages and route handlers. MongoDB stores the workflow. AI calls go through OpenRouter. Eight models cover users, requests, appeals, authorities, departments, audit, notifications, and rate limits.” | API: server endpoint; model: stored record shape | Don’t open source during timed demo unless rehearsed. |
| 13:15–14:05 | Security/QA summary | Explain sessions, role scope, tests | None | “Passwords are bcrypt-hashed. Sessions use an HTTP-only signed cookie. Routes check roles and case scope. We have unit and browser test files, but our fresh production build currently fails during page data collection, so we’re not claiming a clean build today.” | IDOR: accessing another person’s record by changing an ID | QA references are historical; no new test count claims. |
| 14:05–15:00 | Closing | Close with future step | None | “Our research is grounded in the law and public decisions; field validation is the next step. Next we’d test with citizens and PIOs, publish a labelled evaluation of AI suggestions, and only then pursue official integrations and stronger privacy controls. Thanks—we’re ready for your questions.” | Evaluation: compare system output against labelled examples | Move to Q&A. |

**Cheat sheet:** FAA first appeal 30 days; disposal 30/45; second appeal 90 days to Commission (not implemented); complaint under Section 18 differs; eight models; four roles; no RAG; no measured accuracy; build failure disclosed. Terms: MongoDB, JWT, RBAC, IDOR, audit log, RAG, fine-tuning, DPDP. Likely questions: “Why MongoDB?” “How tested?” “How scalable?” “What’s your accuracy?” “What data leaves the app?” “DPDP compliance?” “Why no second appeal?” “What if wrong department?” “Why use this vs portals?” “What would you build next?”

## Alternate opening and close

**Opening A:** “Imagine your street has been dug up for months, and nobody can tell you where the money went.”  **Opening B:** “You don’t need a legal dictionary to ask for a work order. You need a clear path to the record.”

**Closing A:** “We’ve built a working workflow prototype. The next proof has to come from real citizens and officers.”  **Closing B:** “The product is a start, not a pilot result. We’d like to validate it with the people who would actually use it.”

## Pre-demo checklist (30 minutes before)

- Use `http://localhost:5902`; production server currently serves existing `.rti-next-build`. Fresh `npm run build` failed in page-data collection during this task; don’t imply otherwise.
- Confirm `/` loads; sign in once per role in separate browser profiles; logout between roles. Keep notification sounds off and zoom at 100%.
- Confirm DB seed exists and expected synthetic accounts are available. Read `TEST_ACCOUNTS.md`; never reuse local demo credentials in production.
- Check actual AI behavior with a harmless request before doors open. Confirm whether this uses OpenRouter or local mock. Mock activation is local-only: `RTI_AI_MOCK=1` plus `MONGODB_URI` containing localhost/127.0.0.1; restart server after env change. Mock uses keyword rules and templates.
- Internet fallback: do the read-only role tour without AI; say AI is unavailable in the demo environment.
- Keep screenshots/recording available as backup; do not seed or mutate production data.

## Live-demo risks and recovery

| Risk | Detect | Recovery line/action |
|---|---|---|
| Slow AI | spinner exceeds 8–10 seconds | “While that loads, the key safeguard is that the officer still decides.” Skip after 25-second API timeout. |
| Login redirect | returns to `/login` | Retry once in clean profile; confirm role account; switch to public sample. |
| Empty data | queue blank | “This environment’s seed isn’t present; I’ll show the workflow screen and explain the fixture.” Use `QA.md` screenshot only if available. |
| Wrong role session | unexpected dashboard | logout, open correct isolated profile, sign in once |
| Network drop | page/API error | use screenshots/recording; narrate prototype boundaries; do not claim action succeeded |
| Demo reference lookup | sample ref appears as static card | Say “This is the page’s built-in example, not a live seeded record.” |
| Build/runtime inconsistency | page errors despite server readiness | stop interactions; use static route diagram and disclose existing build artifact |

## Q&A and rehearsal

Route legal questions to A; AI/security to B; database, testing, deployment and scope to C. Handoff naturally: “I can speak to the workflow; Priya can explain how the model is constrained.” For unknowns: “That isn’t implemented or measured in this version. We’d verify it by [specific next step].” Never guess accuracy, latency, scale or pilot outcomes.

Three-minute rehearsal: (1) one read-aloud pass, cut stiff phrases; (2) time the handoffs and login changes; (3) if over, cut admin details, second alternate phrasing, then extended architecture explanation—in that order. Keep the limits and research honesty.

## 60-second and 3-minute future scope

**60 seconds:** “Next we’d validate the workflow with citizens and PIOs, build a labelled evaluation from public decisions, and publish measured results. Then we’d add jurisdiction-specific fees and accessible multilingual support. Official filing, payment and e-signature need permission and integration work. Longer term we’d build second appeal and Commission workflows, privacy controls, a cited legal retrieval system, on-prem options and security testing. None of those are built today.”

**Three minutes:** Start with field validation and a labelled public-case evaluation; explain that this is how accuracy claims become evidence. Next, configure central/state rules and languages with accessibility review. Pursue official filing/payment/e-signature only where permitted. Add second appeal/Commission, Section 4 disclosures, section-level staff workflow and workload visibility. Finally, build citation-backed retrieval, calibrated confidence, bias/error monitoring, government data-residency options, retention/erasure, penetration testing and approved hosting. Each is future scope, not a current feature.
