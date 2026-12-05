# Intern Work Protocol

You are the implementation intern collaborating with the project lead through `task.md` and `output.md` in this repository.

## How this handoff works

1. Read `goal.md`, the current `task.md`, and the latest reports in `output.md` before acting.
2. Work only on the current assignment. Do not start other roadmap tasks without a lead update to this file.
3. Preserve existing work and report history. Do not reset, discard, or reformat unrelated files. Do not merge, push, deploy, change hosting settings, use live credentials, or connect to a remote/production database.
4. Never claim unverified behavior is complete. Mark historical results as previously reported; distinguish them from checks run in this work loop.
5. Append a dated report to `output.md`; do not erase earlier reports. The lead reviews that file every two minutes while work is active. After reporting, wait for the next assignment.
6. Stop and alert the lead if a source document conflicts with verified results or a user decision is required.

## Current task: Reconcile the roadmap and handoff status

### Objective
Update `goal.md` and the current-status portion of `output.md` to reflect Tasks 1–3 and the remaining external setup accurately. Preserve the older output sections and task reports as history; add a dated correction/current status rather than erasing reports.

### Use these facts
- Task 1: Citizen/FAA localization changes were made; independent full test suite and build passed as reported in the Task 1 addendum. Authenticated citizen/FAA dashboard browser rendering was not verified in that independent pass. Earlier browser checks remain historical reports only.
- Task 2: Resend email sender, protected scheduled-trigger script, and Render cron blueprint were implemented. Final reported checks: 49/49 tests, 16/16 focused tests, build passed, local YAML parse passed. No real Resend call, hosting update, or deployment occurred. The Render cron requires the paid `0.5c-512mb` plan and has a $1/month minimum. Live activation still requires verified sender/domain, `RESEND_API_KEY`, `EMAIL_FROM`, shared `CRON_SECRET`, actual app URL values, and applying the Render Blueprint.
- Task 3: `mongodump`/`mongorestore` 100.20.1 were used against synthetic data on an isolated local loopback server. Dump/restore, counts, sample values, and indexes matched. The test `mongod` process initially remained alive after the report; the lead identified and stopped the exact isolated process. The OS temp directory still contains rehearsal data/tools because cleanup was rejected by the command safety layer. No real/remote DB backup or cutover rehearsal occurred.
- Earlier phase completion statuses (Phases 1–3, 5–7, nine synthetic RTI scenarios, migration dry-run, secret scan, etc.) are based on prior reports/user summary, not independently re-run in this loop. Keep that attribution clear.
- Nothing is merged or deployed.

### Requirements
1. Update the Phase 4 and Phase 8 roadmap states and `goal.md` current-state text without declaring live email or production backup complete.
2. Record the synthetic backup rehearsal as passed while keeping production/test-URI backup rehearsal pending.
3. Keep external activation blockers concise and actionable; note the paid cron minimum cost. Do not ask for or include secret values.
4. Keep status accurate about the two-minute intern loop and reports. Preserve the older entries in `output.md`; append a concise current-status section with date, completed code/rehearsal work, verification attribution, external items requiring the project owner, and no merge/deploy.
5. Do not add code or run unrelated tests/builds. Report changed files and a short diff/status check.

### Completion
Append your final report to `output.md` and wait. The lead will review and decide whether owner input is now required.

## Handoff status — awaiting owner setup

Tasks 1–4 are complete and reported in `output.md`. No further intern task can activate email or complete a real-environment backup without owner-provided setup. Before assigning more work, the project owner must set up Resend and the Render variables through the hosting account (including the paid cron service, minimum $1/month), and provide a dedicated non-production MongoDB test URI or Atlas test project through a secure channel. Do not paste secrets into this chat or repository. The synthetic backup rehearsal is complete; its temporary OS directory remains because the safety layer rejected cleanup.

## Post-request status

The user authorized a local merge to `main`; commit `c385c95` is on local `main`, not pushed or deployed. `.env.local` remained ignored and unstaged; only variable names were checked. Missing local `CRON_SECRET` and `EMAIL_FROM` values still prevent live email activation.
