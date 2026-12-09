# Presentation pack

Files:

- `FACTS.md` — implementation fact sheet and source pointers.
- `KNOWLEDGE_BASE.md` — legal/product background, architecture, AI, database, security, limitations, and Q&A foundations.
- `DEMO_GUIDE.md` — timed three-presenter script and demo runbook for `http://localhost:5902`.

Assumptions: presenters are labelled Person A/B/C because names were not supplied. The demo is 15 minutes followed by Q&A. The user asked for Markdown first; no PDF/DOCX export was made.

Manual checks before presenting:

1. Verify each synthetic role account and current seed state in `TEST_ACCOUNTS.md` and the demo database.
2. Confirm whether the AI uses OpenRouter or local mock, and confirm API health/privacy configuration.
3. Rehearse logins and role screens on port 5902. Only the landing page HTTP 200 was checked live; a fresh production build failed during page data collection, and role workflows remain unverified.

No application code or demo data was changed. Research was desk research only; no interviews, survey or pilot are claimed. No PDF/DOCX tools were used because the requested first deliverables were Markdown and no export was necessary to complete that request.
