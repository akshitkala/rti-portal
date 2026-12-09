# RTI One — Evaluator Knowledge Base

## At a glance

**Plain language.** RTI One is a teaching/demo portal for a citizen request, officer review, and first appeal. It helps a citizen shape a request, routes it against configured departments, tracks work and deadlines, and keeps an officer responsible for the legal decision. Some actions are simulated and the seeded identities/cases are synthetic.

**Technical view.** Next.js App Router, React, Tailwind, Mongoose/MongoDB, JWT cookie sessions, Zod validation, and OpenRouter via the OpenAI SDK. Four roles are citizen, officer/PIO, FAA, and admin. Eight Mongoose models back request, appeal, identity, authority, notification, audit and rate-limit data. Sources: `package.json`, `lib/models.js`, `lib/auth.js`, `app/api/**`.

| Built in code | Simulated, partial, or absent |
|---|---|
| Citizen submission and tracking, officer review and response workflow, first appeal and FAA decision, admin queues and reassignment | No official government filing integration or production payment gateway; fee is recorded/represented in workflow, not collected from a government gateway |
| AI request assistance, department routing, preliminary response drafting | AI is advisory; model/provider availability and quality are not independently validated; local mock is keyword-based |
| Deadline calculation and alert workflows | Scheduled invocation depends on deployment/cron configuration; not a guaranteed government notification service |
| English/Hindi UI strings | Not broad multilingual coverage or a formal accessibility certification |
| Embedding fields exist in schemas | `createEmbedding()` returns `[]`; no working embedding/RAG search |

Sources: `app/api/**`, `lib/ai.js`, `lib/deadlines.js`, `lib/alerts.js`, `scripts/trigger-deadline-check.mjs`, `lib/models.js`, `lib/i18n.js`.

## Why the project exists and research basis

The project explores whether one workspace can make request wording, routing, deadlines, recorded reasons, and appeal steps easier to follow. Our research was desk research: the Act, rules/guidance, public decisions and existing portals, plus team assumptions. We did **not** interview a PIO or run a user survey. The next step is field validation with citizens and PIOs.

The legal basis is the Right to Information Act, 2005, whose stated purpose is practical access to information under public authorities and transparency/accountability. The Supreme Court has described the right to know as flowing from Article 19(1)(a). [India Code Act](https://www.indiacode.nic.in/handle/123456789/17520), [Supreme Court judgment (2019)](https://api.sci.gov.in/pdfdate/index1.php?dno=159682018&dt=2019-02-15&filename=supremecourt%2F2018%2F15968%2F15968_2018_Judgement_15-Feb-2019.pdf)

| Evidence / source | Design consequence in this product |
|---|---|
| RTI Act, Sections 6, 7, 19 and 20 (India Code link above) | Request, deadline, first appeal and decision data are separate workflow concepts; an officer decision records reasons and appeal particulars (`lib/models.js`, `app/api/applications/[id]/route.js`) |
| RTI Act, Sections 8–10 | AI flags possible exemption considerations; it does not automatically refuse; decision remains with officer (`lib/ai.js`, `components/officer-workspace.jsx`) |
| RTI Act, Section 6(3) | Transfer workflow and recipient receipt fields exist (`lib/models.js`, officer API) |
| RTI Act, Section 7(1) and 7(2) | Deadline state and deemed-refusal/alert path exist (`lib/deadlines.js`, `lib/alerts.js`) |
| Existing Central RTI Online portal | Official channel for Central public authorities; RTI One does not replace or submit into it. [Portal](https://rtionline.gov.in/) |
| CPGRAMS | Grievance redress platform, not the statutory RTI application route. App provides general request drafting/routing; no verified automated CPGRAMS classifier found (`lib/ai.js`) |

History detail (grassroots movement/MKSS, early state laws, FOI Act 2002, enactment and commencement dates) is **verify before presenting** against primary official history: the reviewed source set does not establish every requested historical date. Avoid unsourced statistics about rejection, delay, or portal use.

## RTI foundations: why the workflow has these rules

The Act grants citizens access to information held by or under the control of public authorities, subject to exemptions. It includes inspection, notes/extracts/certified copies, samples, and electronic access where held electronically. Requests seek existing recorded information; officials are not generally required to create explanations or answer speculative “why” questions. See Act Sections 2(f), 2(j), 3, 6, 8–10 [India Code](https://www.indiacode.nic.in/handle/123456789/17520).

1. **Ask for records:** submit a request to a public authority (Sections 3, 6). App: request form, authority/department routing (`app/api/applications/route.js`).
2. **No reason required:** Section 6(2) says the applicant need not give reasons or personal details beyond contact needed to communicate. App: basic registration/contact is stored; it does not claim anonymous filing.
3. **Get a timely decision:** generally 30 days under Section 7(1); life or liberty information within 48 hours under Section 7(1). App calculates dates; a PIO must decide whether a life/liberty request qualifies (`lib/deadlines.js`, Application model).
4. **Transfer when appropriate:** Section 6(3) requires transfer as soon as practicable and within five days where the authority lacks the information and another authority holds it. App records transfer metadata; check exact UI/API behavior before demo.
5. **Fee and BPL:** Central rules prescribe a Rs 10 application fee; BPL applicants are exempt on proof. Copying/inspection charges are separate and depend on applicable rules. States may have distinct rules. The app’s fee behavior is a configurable workflow simulation, not universal legal advice. [Central RTI Fee Rules, DoPT](https://dopt.gov.in/acts/right-information-act-2005)
6. **Reasons and appeal information:** Section 7(8) requires reasons for rejection, the period for appeal, and particulars of the appellate authority. App has structured decision fields; do not claim every UI path blocks every invalid decision unless retested.
7. **First appeal:** Section 19(1), ordinarily within 30 days, to an officer senior in rank to the PIO in the same public authority. FAA decision is ordinarily within 30 days, extendable to 45 days for recorded reasons. App models appeal, reasons, extension and FAA outcome (`lib/models.js`, `app/api/appeals/**`).
8. **Second appeal and complaint:** Section 19(3) second appeal to the relevant Information Commission within 90 days. Section 18 complaint is a distinct Commission complaint route. No second appeal/Commission workflow is implemented in this app.
9. **Penalty:** Section 20 empowers the Commission to impose a daily penalty on a PIO in specified circumstances, subject to statutory limits and hearing. RTI One records workflow/audit; it does not adjudicate or impose penalties.
10. **Exemptions:** Sections 8 and 9 set limits; Section 10 supports severability. This is not a complete list. RTI is about recorded information, not a general grievance-resolution or advisory channel.

```mermaid
flowchart LR
  A[Citizen submits RTI] --> B[PIO / public authority receives]
  B -->|Within 5 days if Section 6(3) applies| C[Transfer to other authority]
  B --> D{Decision within applicable period?}
  C --> D
  D -->|Disclosure / refusal / partial| E[Reasoned response and appeal details]
  D -->|No decision / dissatisfied| F[First appeal to FAA]
  E -->|Dissatisfied| F
  F --> G{FAA decision}
  G -->|Dissatisfied| H[Second appeal to Information Commission]
```

App scope is a simulation of portions of this flow. It implements a first appeal; it does not implement filing with public authorities or the Information Commission.

## Decisions log

| Decision | Problem and alternatives | Current choice / trade-off |
|---|---|---|
| RTI-focused scope | Blend grievances, complaints and information requests vs keep statutory workflow clear | RTI request workflow; no confirmed automated CPGRAMS classification (`lib/ai.js`) |
| Human decision | Automate legal disposition vs assist officers | AI drafts/flags; officer makes and approves final decision (`lib/ai.js`, application route) |
| Prepare, track, simulate | Official portals integration vs standalone demo | Standalone workflow; no filing integration |
| DB-constrained routing | Free-text department generation vs active DB catalog | Select active department IDs only; confidence under .7 triggers manual review (`lib/ai.js`) |
| Fee representation | Live payment vs record fee states | No live gateway (`lib/models.js`) |
| Four roles | Single shared dashboard vs separate permissions | citizen/officer/FAA/admin (`lib/models.js`, `lib/permissions.js`) |
| Hindi/English | One language vs two | UI translations in `lib/i18n.js`; coverage and translation quality need human review |
| MongoDB | Relational DB vs document model | Mongoose documents fit nested workflow/timeline fields; trade-offs include relational reporting complexity |
| Server preloading | Client-only fetch vs server data loading | Used on dashboards; inspect route files for scope and caching claims |

## Architecture and security

```mermaid
flowchart TB
  Browser --> Next[Next.js pages and components]
  Next --> API[Route handlers]
  API --> Auth[JWT session / role checks]
  API --> DB[(MongoDB / Mongoose models)]
  API --> AI[OpenRouter chat completions]
  API --> Mail[Resend when configured]
  API --> Audit[AuditLog and Notification]
```

Stack: Next.js/React for server and client UI; Tailwind for styling; MongoDB/Mongoose for persisted workflow; OpenAI SDK configured for OpenRouter; Zod at request boundaries; bcryptjs and signed JWT cookie sessions. Sources: `package.json`, `lib/db.js`, `lib/auth.js`, `lib/models.js`, API route files.

Route authorization uses `requireUser(roles)` and scope helpers; officer queries are restricted by assigned authority/department and citizen views by ownership (`lib/auth.js`, `lib/permissions.js`, `app/api/applications/**`, `app/api/appeals/**`). Passwords are bcrypt-hashed; session cookie is HTTP-only, SameSite Lax, eight-hour expiry. Rate limits are persisted with TTL (`lib/rate-limit.js`, `lib/models.js`). Never expose `.env` values. Request content and selected supporting text are sent to the configured LLM endpoint for AI features; deployers must review provider terms, residency, retention and consent before real personal data. DPDP Act 2023 obligations require legal/privacy review; this project is not a compliance certification.

## Database map

All models use Mongoose timestamps unless stated otherwise. Fields below summarize meaningful fields; see `lib/models.js` for full schema.

| Collection/model | Key fields and links | Indexes / purpose |
|---|---|---|
| User | name, unique email, mobile, passwordHash, role, authority, departmentId | email unique; authority/department/createdAt |
| Application | unique reference; citizen, authority, departmentId, assignedOfficer; body/status; decision, transfer, deadlines, documents, AI, timeline | citizen/department/authority/status/officer + updatedAt; queues and ownership |
| Appeal | unique reference and application; citizen, authority, assignedFaa, grounds, status, decision, timeline | one appeal per application; scoped and recency indexes |
| Authority | unique name, address, tags, active | unique authority name |
| Department | authority, name, description, active | unique authority+name |
| AuditLog | actor, action, entityType/entityId, metadata | createdAt and actor+createdAt |
| Notification | recipient, application, title/message/readAt | recipient and recipient+createdAt |
| RateLimit | unique key, count, resetAt | TTL expiry on resetAt |

Relations are ObjectId references; timelines/documents/deadline alerts are embedded subdocuments. Status enums are listed in `FACTS.md`; not every theoretical transition is a legal state machine. Audit entries are separate documents; do not imply tamper-proof/WORM storage.

## AI deep dive

| Feature | Actual behavior |
|---|---|
| Citizen assist | Prompt asks for clear request wording without inventing facts and a department suggestion. JSON response includes suggestedSubject, suggestedBody, departmentId, confidence, reason. OpenRouter default `openai/gpt-4o-mini`; temperature .2, max_tokens 700. `lib/ai.js`. |
| Routing | Active department catalog is supplied; strict JSON with departmentId/confidence/reason; temperature .1, max_tokens 180, JSON response mode. Invalid/non-catalog ID becomes unclassified/manual. `<0.7` marks manual review. |
| Officer draft | Uses application and selected evidence text; system prompt says preliminary, no invented facts, identify exemption/severability considerations but never auto-refuse. temperature .2, max_tokens 1200. Officer edits and approves through workflow. |
| Analysis/similar cases | Fields exist for summary, keywords, similarCases, sources; no evidence of functional vector retrieval. `createEmbedding()` returns empty list. |
| Mock | Only enabled with `RTI_AI_MOCK=1` and local Mongo URI; deterministic keyword routing and templated draft, not an LLM (`lib/ai.js`). |

No training or fine-tuning code was found; describe it as calls to a hosted pretrained model, not “our trained AI.” The app makes no measured accuracy, latency or cost claim. The numeric confidence is model-provided, not calibrated probability. Prompt instructions and DB-constrained identifiers reduce some error modes but do not prevent hallucination or prompt injection. No documented retry/fallback-to-mock on API error; mock mode is an explicit local setting. The exact prompts are in `lib/ai.js`.

**Terms:** LLM is a text-generating model; prompt is its instruction/input; structured output is data-shaped response; temperature controls sampling variability; token is a model text unit; embedding is a numeric representation for similarity; RAG retrieves source material before generation; fine-tuning further trains a model; hallucination is unsupported generated content; confidence score here is an uncalibrated model field; human-in-the-loop means a person reviews/decides.

## Performance and quality

`PERF.md` and `QA.md` contain prior reports, but claims must be checked against their run date and environment. The current build was attempted during this task: compilation succeeded with warnings, then page-data collection failed (`Invariant: no direct app page entry found for /_not-found`). The running server on port 5902 returns HTTP 200 from `/`, using the existing `.rti-next-build` artifact; that does not establish a clean fresh build or full workflow. No new test counts or performance numbers are asserted here.

## Feature inventory (route-level)

| Screen | Status |
|---|---|
| Landing, login/register, public tracker, privacy | Built; tracker demo ref is static example |
| Citizen dashboard: requests, detail, documents, appeal | Built; live official filing/payment absent |
| Officer: queue, analysis/draft, decision, transfer, evidence | Built; final decision remains human |
| FAA: queue, appeal review, decision | Built for first appeal only |
| Admin: overview, reassignment, accounts, authorities/departments, audit | Built; no second appeal workflow |
| Second appeal, CIC/State Commission, Section 4 disclosure repository | Not built |

Sources: `app/**`, `components/**`, `lib/**`; details in `QA.md` (historical test report; verify freshness).

## Honest limitations and answers

- “Is this live government filing?” No. It is a standalone portal demo; official integration is future work.
- “What accuracy?” We have no published labelled evaluation; do not give a percentage.
- “Is routing guaranteed?” No. It uses AI and a department catalog; ambiguous/low confidence is sent to manual review, and humans must verify.
- “Does AI decide exemptions?” No. It can raise considerations; an officer decides and must verify the law and record.
- “Is there RAG?” No functional retrieval pipeline is confirmed; embedding returns an empty array.
- “Is this field validated?” No interviews or survey were done; that is the next step.
- “Is the audit log immutable?” No; it is an application-level database log, not tamper-proof archival storage.
- “Does it meet DPDP/WCAG/GIGW?” No compliance certification is claimed.

## Comparison

RTI Online is an official Central Government channel; RTI One is a demo/prototype and does not replace it. State authorities may have separate channels/rules. CPGRAMS handles grievances, while RTI seeks recorded information. Generic ChatGPT can draft text but does not provide this application’s role-scoped queues, persisted case workflow, deadline states, or audit records; conversely, this app has no proven AI accuracy advantage. Sources: [RTI Online](https://rtionline.gov.in/), [CPGRAMS](https://pgportal.gov.in/).

## Future scope (not built today)

| Horizon | Item and code gap | Effort / dependency |
|---|---|---|
| 1–3 months | **NOT built today:** moderated citizen/PIO pilot and labelled public CIC-case evaluation with published accuracy; no field validation/evaluation harness | L; ethics, partners, dataset/legal review |
| 1–3 months | **NOT built today:** multilingual, voice, SMS/WhatsApp, accessibility audit against WCAG/GIGW 3.0 | M/L; language and accessibility review |
| 1–3 months | **NOT built today:** configurable jurisdiction rules/fees and explicit payment state | M; jurisdiction counsel and gateway |
| 3–9 months | **NOT built today:** officially permitted RTI Online/state portal integrations, real payments and e-signature | L; official APIs/permission, gateway, PKI |
| 3–9 months | **NOT built today:** Second appeal/Commission flow, Section 4 proactive disclosures, privacy-safe public reply repository | L; Commission and privacy requirements |
| 3–9 months | **NOT built today:** clerk/section workflow, escalation and workload analytics | M; field validation and role model |
| 3–9 months | **NOT built today:** RAG over Act/CIC decisions with citations, confidence calibration, bias/error monitoring | L; curated corpus and evaluation |
| 9+ months | **NOT built today:** on-prem/open models, full DPDP retention/erasure controls, penetration testing, government-approved cloud, transparency dashboards | L; security, procurement, legal and infrastructure partners |

## Quick facts card

1. RTI Act: 2005. 2. App name: RTI One. 3. Framework: Next.js 15. 4. UI: React 19. 5. Data: MongoDB/Mongoose. 6. AI gateway: OpenRouter. 7. Default model: `openai/gpt-4o-mini`. 8. AI roles: assist, route, preliminary draft. 9. Routing threshold: .7. 10. Four roles. 11. Eight models. 12. General statutory response period: 30 days. 13. Life/liberty: 48 hours. 14. Transfer: five days. 15. APIO adds five days. 16. First appeal: 30 days ordinarily. 17. FAA decision: 30, extendable to 45 with reasons. 18. Second appeal: 90 days. 19. Central application fee: Rs 10, subject to applicable rules. 20. BPL exemption with proof under central rules. 21. Section 7(8): reasons and appeal particulars for refusal. 22. Section 8: exemptions. 23. Section 19: appeals. 24. Seeded references start `RTI-2026-900001`. 25. Landing sample `RTI-2026-041892` is not seeded.

## Verify before presenting

- Refresh legal fee/copying charge details against current Central Rules and each relevant State rule.
- Validate history dates/cases from primary sources if you plan to mention them.
- Confirm exact AI model override, API key health, provider privacy terms and whether demo uses real AI or local mock.
- Confirm MongoDB seed state/accounts; seeded credentials are synthetic and local only (`TEST_ACCOUNTS.md`).
- Run full golden path against port 5902. The server returns HTTP 200, but no end-to-end run has been confirmed.
- Check current `QA.md`/`PERF.md` run date before quoting their test or performance results.
- Check if transfer, notifications/email and rejection guard behave in the exact chosen cases.
