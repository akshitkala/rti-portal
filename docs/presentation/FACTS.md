# FACTS — verified from the repository

## Product and routes
- App: Next.js 15 App Router, React 19, JavaScript, Tailwind, MongoDB/Mongoose. Source: `package.json`.
- Roles: citizen, officer/PIO, FAA, admin. Source: `lib/models.js` (`User` enum).
- Routes: `/`, `/track`, `/login`, `/register`, `/dashboard`, `/dashboard/citizen`, `/dashboard/officer`, `/dashboard/faa`, `/dashboard/admin`, `/dashboard/admin/authorities`, `/privacy`. API families: auth, applications, appeals, notifications, authorities, admin users/departments/audit/analytics/deadline check. Sources: `app/**`, `middleware.js`.
- Models (8): User, Application, AuditLog, Notification, Authority, Department, RateLimit, Appeal. Source: `lib/models.js`.
- Application status enum: submitted, assigned, under_review, additional_information_required, draft_ready, response_published, approved, closed. Appeal: filed, late_pending_admission, under_review, rejected_late, decided. Sources: `lib/models.js`.
- Seed has synthetic accounts and cases RTI-2026-900001 onward. `RTI-2026-041892` is embedded as a sample in landing/tracking UI and is not a seed record. Sources: `scripts/seed.mjs`, `app/page.jsx`, `app/track/page.jsx`.

## AI
- OpenAI SDK through OpenRouter endpoint; `OPENROUTER_MODEL` override, default `openai/gpt-4o-mini`, 25-second timeout. Sources: `lib/ai.js`.
- Routing: active DB departments only; JSON fields departmentId, confidence, reason; temperature .1, max_tokens 180; JSON response mode. Confidence below .7 leads manual review. No automatic legal decision.
- Citizen assist rewrite+routing: JSON; temperature .2, max_tokens 700. Draft response uses evidence documents and human approval workflow; source code in `lib/ai.js`.
- Local mock requires `RTI_AI_MOCK=1` and local Mongo URI; keyword rules, not an LLM. Embedding function returns `[]`; no functional embedding/RAG implementation. Sources: `lib/ai.js`.
- Exact prompts and code behavior: `lib/ai.js`. No fine-tuning code found.

## Security and operations
- Password bcryptjs; signed JWT HTTP-only cookie; role enforcement via `requireUser`, permission scopes and route checks. Sources: `lib/auth.js`, `lib/permissions.js`, API routes, `README.md`.
- Zod validation appears on mutations; rate limiter model with TTL index. Sources: `app/api/**`, `lib/models.js`, `lib/rate-limit.js`.
- Deadline constants: 30 days, transfer 5, APIO +5, life/liberty 48h, third party 40/5/10. `scripts/trigger-deadline-check.mjs` invokes admin deadline API; notifications are app/email logic in `lib/alerts.js`, `lib/email.js`, `app/api/admin/deadlines/check/route.js`.
- Mongo indexes: unique user email, app reference; scoped app indexes by citizen/department/authority/status/assignedOfficer and updatedAt; unique department per authority; unique appeal reference/application; audit and notification recency; TTL rate limit. Source: `lib/models.js`.
- Tests exist under `tests/` and `playwright/`; do not claim counts or latest pass without running. PERF.md and QA.md exist.

## Demo readiness caveats
- Do not use `RTI-2026-041892` for authenticated workflow; not in seed. Use seeded case after checking role and state, or present tracker as static sample.
- No demo flow was executed in this fact sheet. Build/golden path must be run before claiming verified.
- Synthetic accounts: `TEST_ACCOUNTS.md` (local/non-production only).
