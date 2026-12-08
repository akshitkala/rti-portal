# Intern Work Protocol

You are the implementation intern collaborating with the project lead through `task.md` and `output.md` in this repository.

## Loop

1. Read `goal.md`, this file, and the latest entries in `output.md` before acting.
2. Work only on the current assignment. Keep existing unrelated user edits intact.
3. Append a dated report to `output.md`; never erase older reports. Include concrete files, findings, fixes, and test evidence. Do not claim unverified behavior is complete.
4. After the report, wait for the lead's next task.
5. The lead checks `output.md` every two minutes while this loop is active. Send a brief progress update whenever a meaningful discovery, blocker, or completed test occurs; do not wait silently for a long stretch.
6. Stop and alert the lead immediately if a serious security/data-loss issue is found, if a real user decision is required, or if safe synthetic end-to-end testing is impossible without owner access. Continue any independent safe audit work while blocked.

## Safety and scope boundaries

- Use only synthetic accounts and records in a local/disposable test environment. Never connect to production or a remote/real user database, send real emails, or make real AI-provider calls. Mock external services where needed.
- Do not read, print, copy, stage, or commit secret values. Do not edit `.env.local` or create a production env file.
- Do not merge, push, deploy, or change hosting settings.
- Use Playwright for browser-level verification. If Playwright MCP is available, use it; otherwise use the repo's existing Playwright setup and report the exact fallback. Do not claim browser verification based only on a build or unit tests.
- Preserve existing work and avoid unrelated formatting/refactors. Keep fixes focused on confirmed defects.

## Completed assignment — Website-wide state and user-error audit

### Objective

Audit the whole website for state mismatches and user-visible errors, fix confirmed issues, and verify the changes with Playwright across the relevant roles and workflows. A known example is that the header's sign-in action does not change after a user logs in. Treat this as one lead, not the full scope.

### Required audit areas

1. **Identity and role-aware navigation:** logged-out, citizen, officer/PIO, FAA, and admin views. Header actions, dashboard links, sign-in/sign-out, redirects, and role changes must reflect the current authenticated user and not stale client state.
2. **Application lifecycle:** submitted, assigned, under review, additional information/fee required, draft ready, response published, approved/legacy if supported, and closed. Verify allowed actions, persisted API state, citizen/officer/admin display, timeline, notifications, counts, and filters stay consistent.
3. **Appeal lifecycle:** filed, late pending admission, under review, rejected late, and decided. Check citizen/FAA/admin displays, deadline state, decision/extension/admission, timeline and notifications.
4. **Other mutable user states:** authority/department assignment and activation, officer/FAA reassignment or role change, loading/saving/error/success states, and data refresh after another role changes a record.
5. **Error handling:** inspect UI and API paths for raw stack traces, database/validation/provider internals, raw exception messages, or unhandled fetch failures shown to end users. Replace internal details with clear, actionable, localized-safe messages while retaining useful field validation. Never hide expected validation errors behind a generic message.

### Execution

- Trace state from UI action → request/response → database/model or server state → every affected role's view. Record each discovered mismatch with reproducible steps and severity.
- Fix confirmed defects in focused changes. Include regression coverage where practical.
- Run the existing relevant checks and a production build if safe. Use Playwright to exercise logged-out and synthetic authenticated role states, including the known header issue and representative successful/error transitions for applications and appeals. Capture browser console/network errors and verify no raw internal errors reach the UI.
- Never use production credentials/data. If role testing requires a database, use an isolated local DB with synthetic fixtures; if that cannot be done safely, stop that test path and report the exact dependency without substituting production access.

### Report format in `output.md`

Append `## Website State and Error Audit — 5 December 2026` (or the actual local date) containing:

- scope and environment used (confirm synthetic/local only; do not disclose env values);
- concise findings ranked by severity, with exact reproduction, root cause, and fix;
- state coverage matrix: role/workflow, actions exercised, persisted/displayed status, result;
- Playwright/browser and other verification commands with pass/fail counts;
- any untested cases and why, remaining issues, and files changed;
- explicit confirmation: no production data, real email/provider calls, merge, push, or deployment.

When this report is appended, stop and wait for the lead's review and next assignment. Do not alter `goal.md` unless the lead assigns that separately.

## Completed follow-up — Close the remaining browser verification gaps

The lead reviewed the audit report and independently passed all 53 unit tests, the production build, and `git diff --check`. The broad audit fixes are in the shared worktree. Complete only the end-to-end scenarios explicitly left unverified in `output.md`:

1. On the synthetic local dataset, verify the officer's `Start review` transition and the complete response-issued → `Close case` transition. Confirm API/database state, timeline, citizen-facing state, and counts after refresh.

## New assignment — RTI One interface redesign — 5 December 2026

### Goal

Apply the approved RTI One design brief to the current Next.js app. Preserve route behavior, auth and role access, API contracts, application data and workflow features. Do not replace existing request or appeal logic just to change the presentation.

### Required design

Use the exact light/dark tokens and type/layout/motion rules in `docs/design-system.md`. Use the local shadcn-style primitives in `components/ui` for shared controls. Keep Aceternity effects on the landing page only. The design must be calm, spacious, trustworthy, responsive, keyboard accessible, and readable in English and Hindi. Status must always include a text label; never use color by itself.

### Public landing page

Build these sections in this exact order: (1) public header; (2) centered hero; (3) clear-request example; (4) single request status timeline; (5) appeal guidance; (6) two-column RTI suitability guidance; (7) FAQ, final CTA and footer. Each section should communicate one idea, with compact text and a useful example or product UI preview where possible.

Hero requirements: headline “Ask for public information. Follow every step.”, primary “File a request” action, secondary “Track” link to the citizen dashboard, and “Practice portal. Nothing is sent to government.” note. Show at most four small floating request-status cards on wide screens and one at phone widths. Respect reduced-motion preference. If a decorative loop is present, provide a way to pause it.

Use only the sample case `RTI-2026-00412`, “Street-light repair records” for every example. Do not create a second sample reference. Avoid duplicate timelines and repeated “Simulated” badges. Show the agreed practice notice in the landing banner, hero, and immediately before request submission.

### Tracking and privacy

Remove tracking from public navigation and footer. Put the tracking field inside the citizen dashboard. Keep `/track` as a redirect for existing bookmarks. Call the existing authenticated owner-scoped API. Provide a visible label, format hint, loading state, not-found message, help for finding a lost reference, and a static “Try sample” action that does not query the API.

Add `/privacy` using only data storage and provider flows that are verified in source. Explicitly flag unknown retention, deletion, database-region, backup, and external-provider retention details. Do not invent privacy guarantees.

### Role dashboards

Retain the existing user, officer, FAA, and admin capabilities. Apply the shared tokens and component language. Show useful real data and role-specific information density; only show charts for actual available data, with labels, values, scope, and a non-color-only equivalent. Preserve tablet and mobile access to core controls.

### Required checks before reporting completion

1. Run `npm run build` and `npm run lint`; report warnings and failures exactly.
2. Check the landing page, tracking dashboard control, privacy page, and available role dashboards at 360, 768, and 1440px, in light and dark mode, English and Hindi. If browser verification cannot cover a role, state why.
3. Check keyboard focus and reduced-motion behavior. Do not claim browser verification if only build/lint were run.
4. Append a dated report to `output.md` listing behavior-preserving changes, exact verification evidence, known unverified details, and files changed. Use only synthetic/local data. Never read or disclose secrets; never call production data, send real email or AI-provider requests, merge, push, or deploy.
2. Exercise citizen first-appeal filing in browser against a synthetic application eligible to appeal. Verify the created appeal appears to the citizen and FAA, and confirm validation errors remain understandable and safe.
3. Exercise admin authority/department CRUD and active/inactive state refresh using disposable synthetic records only; verify reassignment controls update when props/data reload.
4. Capture console errors and failed network responses for these routes. Fix only reproducible issues related to the current state/error audit and add regression coverage where practical.

Use Playwright MCP if available. Continue to prohibit production/remote DB access, actual provider calls, real emails, secrets, merge, push, and deployment. Do not reset, delete, or reseed any shared database unless you have verified it is a disposable test database and the destructive scope is limited to synthetic test records. If safe setup or browser control is unavailable, stop only that test path, report the concrete limitation, and do not claim it passed.

Append a new dated follow-up section to `output.md` with exact actions and observed persisted/rendered state, pass/fail counts, newly found defects and fixes, and any paths still blocked. Preserve the prior report. Then wait for lead review.

## Current assignment status — Complete; waiting for lead

The website-wide state/error audit and the outstanding Playwright scenarios are complete per the detailed audit and browser follow-up reports in `output.md`. The lead independently reran the 53-test suite, production build, and `git diff --check`. No further work is assigned. Preserve the worktree and reports; do not poll, edit, commit, merge, push, deploy, or start additional test services until the lead provides another task.

## New current assignment — RTI One design system, then citizen landing page

This assignment is newer than the completed audit assignments above and replaces the instruction to wait. First define a design system for the whole RTI One product: public pages, citizen screens, PIO/officer screens, FAA screens, and admin panels. Then implement that system on the public landing page as its first finished example. Document reusable patterns for the role-based application so later page work follows the same system. Do not redesign the existing dashboards in this assignment; their future design must follow the system you document.

### Objective

Create and document a complete, reusable RTI One design system with light and dark themes, then use it to redesign the citizen landing page. The visual direction must feel like a modern digital product, not a traditional government template. Use the supplied Buy Me a Coffee screenshot only as inspiration for composition: centered, confident hero copy; an obvious action; small floating product-story cards around it; and clear visual chapters below. Do not copy its logo, exact layout, wording, creator cards, colors, ratings, or social-proof claims. Adapt the composition to real RTI request states and honest illustrative examples.

The landing page must explain what RTI is useful for, how a request moves, what to prepare, how tracking and appeals work, who makes decisions, and where to learn more. Keep it visual and easy to scan; do not turn it into a long legal article.

The product is a simulated RTI workflow portal. It is not connected to government filing or real payments. Never imply that a request submitted here reaches a government office. AI is optional and advisory; authorized officers make official decisions.

### Before editing

1. Read `goal.md`, this entire file, and the latest relevant reports in `output.md`.
2. Read the installed `design-taste-frontend` skill at `C:\Users\akshi\.codex\skills\taste-skill\SKILL.md` and the specific references it calls for: `references/system.md`, `references/layout-v4.md`, `references/sections.md`, `references/copy.md`, and `references/motion.md`. Follow the skill for this public software page. If a skill instruction conflicts with this task, follow this task and document the conflict.
3. Inspect `git status --short` and the existing diffs for every file you plan to touch. The worktree has pre-existing user changes. Preserve them. Do not reset, revert, stage, or reformat unrelated changes. Do not edit `app/page.jsx`, `app/layout.jsx`, `app/globals.css`, or `tailwind.config.js` until their current diffs have been inspected.
4. Use only the existing local fonts and synthetic example data. Do not fetch external fonts, photos, or live service data.

### Phase 1 — Define the complete design system before page styling

Create `docs/design-system.md` as the readable source of truth. Define the tokens below, their exact values, and a short usage rule for each family. Implement the same tokens as CSS custom properties in `app/globals.css`. Map semantic color tokens into `tailwind.config.js` only if this is needed for clean use; do not maintain a second, conflicting copy of values. Do not begin the landing-page visual redesign until this token layer and documentation exist. The documented system must include patterns for the future citizen, officer, FAA, and admin interfaces even though only the public landing page is redesigned now.

Use the following distinct **Civic Signal** palette as the starting point. It replaces the earlier green palette. It should feel expressive and contemporary: warm paper surfaces, deep blue interface structure, cobalt actions, and a small marigold accent. Coral is reserved for selected editorial emphasis and danger states. It must not look like the reference site's yellow-and-white palette or a stock government green/blue template. If a value must change for contrast or skill compliance, change it consistently in CSS and documentation, explain why in `output.md`, and verify contrast.

#### Color tokens

Use CSS variable names with the `--rti-` prefix. Define these exact starting values for light and dark themes. Put light values under `:root, [data-theme="light"]` and dark overrides under `[data-theme="dark"]`. Use the semantic role of a token in components; do not hard-code a light-theme hex value into a component.

| Token | Value | Use |
|---|---|---|
| Token | Light | Dark | Use |
|---|---|---|---|
| `--rti-color-canvas` | `#F7F4EC` | `#101827` | Main page background |
| `--rti-color-surface` | `#FFFFFF` | `#192438` | Cards, menus, and form surfaces |
| `--rti-color-surface-muted` | `#EEE9DE` | `#222F45` | Quiet inset areas and table headers |
| `--rti-color-ink` | `#172033` | `#F5F3ED` | Main text and headings |
| `--rti-color-ink-muted` | `#4D5A70` | `#BAC4D3` | Supporting text; verify contrast on each surface |
| `--rti-color-border` | `#D9D4C8` | `#39465D` | Dividers, card edges, and field outlines |
| `--rti-color-brand` | `#284FCE` | `#9BB0FF` | Primary action, selected navigation, and links |
| `--rti-color-brand-hover` | `#1F3FA9` | `#B5C4FF` | Hover/pressed primary action |
| `--rti-color-brand-soft` | `#E7ECFF` | `#293966` | Quiet selected/brand background |
| `--rti-color-accent` | `#F1C84B` | `#F5D56B` | Marigold highlights and small visual markers; pair with ink text |
| `--rti-color-coral` | `#D65D4A` | `#FF9384` | Rare editorial emphasis; never use as default action color |
| `--rti-color-focus` | `#284FCE` | `#F5D56B` | Visible keyboard focus ring |
| `--rti-color-success` | `#246B4A` | `#78D4A3` | Success states |
| `--rti-color-warning` | `#825000` | `#F1C36A` | Warning states |
| `--rti-color-danger` | `#A43A3A` | `#FF928A` | Error and overdue states |
| `--rti-color-info` | `#285D7A` | `#8BCFF1` | Informational states |

Also define paired `success-soft`, `warning-soft`, `danger-soft`, and `info-soft` background tokens with exact light/dark hex values. Do not use color alone to communicate a status: pair it with a word and, where useful, an icon. Do not introduce purple/violet/lavender. For text on the brand button, use a tested contrasting token (white on light cobalt, deep ink on the light marigold, deep ink on dark-theme marigold). Verify all actual foreground/background combinations; adjust a token if needed to meet WCAG AA.

#### Theme behavior

- Add light and dark themes to every surface that uses the shared design system. Theme choice is user controlled with a visible toggle in the public header and authenticated app shell. Default to the OS preference on first visit; after the user chooses, persist that choice locally and use it on the next visit.
- Prevent a bright/dark flash on page load. Keep the toggle keyboard accessible, named with its current action/state, and usable in both themes. Do not infer the theme only from the browser after the user has explicitly chosen one.
- All status colors, charts, borders, muted text, cards, dialogs, and navigation states need intentional dark-theme values. Do not implement dark mode by applying a filter or simply inverting colors.

#### Typography tokens

- Use the repository's local Noto Sans files. Do not load a remote font. Use the Devanagari font fallback already present for Hindi text.
- Define font-family tokens for sans text and monospace references/IDs.
- Define named type sizes and line heights: `display` 48/56px desktop and 38/44px small screens; `h1` 40/48px desktop and 34/40px small screens; `h2` 32/40px desktop and 28/36px small screens; `h3` 22/30px; `body-lg` 18/28px; `body` 16/26px; `small` 14/22px; `label` 12/16px.
- Define font weights for regular (400), medium (500), semibold (600), and bold (700). Use no more than these four weights.
- Body text must remain at least 16px on desktop and mobile. Small text is for labels, metadata, and helper text only.

#### Spacing and layout tokens

- Define a 4px-based spacing scale: `0`, `1`=4px, `2`=8px, `3`=12px, `4`=16px, `5`=20px, `6`=24px, `8`=32px, `10`=40px, `12`=48px, `16`=64px, `20`=80px, `24`=96px.
- Define a centered content width of 1200px, a readable text width of 680px, and a standard page gutter of 24px desktop / 20px mobile. At 390px viewport, preserve at least 20px side gutters.
- Use existing Tailwind breakpoints unless the design demonstrably needs another one. Document the actual breakpoints used for desktop, tablet, and mobile.
- Define section vertical spacing tokens for compact, standard, and spacious sections. Keep the page to one main idea per section and avoid the next section heading peeking into the first screen.

#### Shape, border, shadow, and layering tokens

- Define radii: `sm`=6px, `md`=10px, `lg`=16px, `xl`=24px, `pill`=999px. Use the same radius meaning everywhere; do not make every element a pill.
- Define border widths: `hairline`=1px and `strong`=2px.
- Define three restrained shadow tokens: `none`, `card`, and `raised`. Avoid large glows and decorative blur effects.
- Define a small z-index scale for base, sticky header, overlay, and modal. Do not use arbitrary z-index numbers in the landing page.

#### Motion and interaction tokens

- Define durations for quick (120ms), standard (200ms), deliberate (320ms), hero entrance (700ms), and one visual sequence (900–1200ms); define shared ease-out and spring values in the docs.
- Add `framer-motion` as a dependency only if the intern verifies it is not already installed. Use it for planned interface motion: a one-time hero entrance, staggered entrance of the illustrative RTI cards, and a single purposeful request-progress moment. Do not animate every section or every card. Use a static final state when motion is disabled.
- For the reference-inspired hero, the floating RTI story cards may gently settle into position on first load and react to pointer hover/focus; avoid continuous random movement. If any element loops continuously, it must have a pause control and must stop under reduced motion. Keep the hero title and actions steady and readable.
- Links and buttons must have visible hover and pressed states, but motion must not move content in a way that harms reading. Respect `prefers-reduced-motion` and show all content immediately in its final position when reduced motion is requested.
- Define a consistent focus-ring thickness and offset. Keyboard focus must be plainly visible.
- Do not add autoplay, carousels, timed tabs, parallax, or fade/slide reveals on every section as the user scrolls. Keep motion to the hero entrance, the single designed request-progress moment, and small interaction feedback.

#### Token documentation requirements

`docs/design-system.md` must include:

1. A one-paragraph explanation of the visual direction: expressive, warm, modern, trustworthy, citizen-centered; clearly distinguish the product from a conventional government template.
2. Every token name and exact value, grouped by family: color, typography, spacing, layout, radius, border, shadow, layering, motion, and focus.
3. A short rule explaining where each semantic color is allowed and what text/background combinations must pass contrast.
4. Examples for a primary button, secondary button, informational card, status badge, and keyboard focus state, expressed as token mappings (not a second set of hard-coded values).
5. Light/dark behavior, theme persistence, Hindi/English typography and layout behavior, motion and reduced-motion behavior.
6. Reusable component recipes and interaction states for: public navigation; authenticated navigation; primary/secondary/quiet buttons; cards; status badges; metric cards; charts; data tables; filters/search; request timeline; appeal queue; forms; alerts; empty/loading/error states; dialogs; FAQ; keyboard focus.
7. Navigation maps for each audience: public visitor, citizen, PIO/officer, FAA, admin. Mark which routes already exist and which are future routes; never create dead links. Admin navigation must include an analytics/reporting destination only if the route exists or is part of a later approved assignment.
8. A note that this assignment documents reusable dashboard patterns but implements the landing page only. Existing dashboard restyling is a later task.

#### Whole-product component and page rules

Document how the same tokens scale across these product surfaces. This is a design system for the whole portal, not a landing-page-only theme:

- **Public site:** spacious editorial layout, public navigation, informative landing sections, track-request entry, help/guide page recipe, auth entry, and footer. The supplied screenshot's composition may inspire the hero; never copy its creator/social proof cards. RTI example cards show only honest simulated workflow facts.
- **Citizen workspace:** calm overview with a clear `File a request` action, request status summary, next required action, recent timeline, notifications, and a readable request list/detail pattern. Keep the citizen home low-density and explain legal terms inline.
- **PIO/officer workspace:** task-first queue with due/overdue priority, assigned work, status filters, case detail, source documents, draft/review/issue actions, and an audit timeline. Use compact rows only where they improve scanning; never let urgency rely on color alone.
- **FAA workspace:** appeal queue, due dates, admission/extension states, original request and PIO decision context, decision action, and order timeline. Keep decision controls distinct from informational content.
- **Admin workspace:** denser but orderly data view with operational metrics, real charts, filters, tables, assignment controls, authority/department management, and audit/report navigation when those routes exist. Data density may increase; font sizes and touch target minimums may not fall below accessibility requirements. Every chart must show its time range and a textual/table equivalent; never invent values.
- **Shared interaction states:** define default, hover, focus-visible, active, selected, disabled, loading, empty, error, success, warning, and overdue patterns for buttons, links, fields, cards, navigation, tables, status chips, and dialogs. Define a standard page title/breadcrumb/action row and consistent toast/inline error placement.

Document two navigation shells and their role maps:

1. **Public header:** brand, citizen help/guide links only when routes exist, track request, language control, theme control, and sign-in/start-request action. On mobile, use one clearly labeled menu button and a full-screen or drawer menu with at least 44px rows.
2. **Authenticated shell:** a desktop sidebar or top navigation with a consistent content header; at tablet/mobile, collapse to an accessible menu/drawer without hiding the current role or primary action. Document citizen, PIO, FAA, and admin navigation labels using actual existing routes/views. Before linking to any destination, inspect the app and confirm it exists. Mark future destinations as future; no fake pages or dead links.

The visible navigation hierarchy must be role-aware. Citizens must not see officer/admin task links. A user must retain the existing role-aware dashboard destination after signing in. Do not change authorization or route access logic as a visual redesign shortcut.

#### Hindi and localization rules

- English and Hindi are first-class languages, not a late translation pass. Keep every UI string in the existing localization dictionary; do not hard-code page, nav, status, chart, tooltip, or FAQ labels in JSX.
- Use the repository's local Noto Sans and Noto Sans Devanagari fonts. Ensure Hindi font fallback works for mixed English identifiers and Devanagari content.
- Let translated text wrap naturally. Do not fix card heights to English copy, split Hindi words manually, letter-space Devanagari, or use all-caps/small-caps for labels. The UI must remain aligned when Hindi labels are longer.
- Preserve the selected language across navigation and theme changes. Set correct document language metadata for the active language using the existing localization architecture; do not break server/client rendering.
- Check both languages at desktop and mobile widths, including navigation, buttons, tables, forms, alerts, chart labels, and expandable FAQ answers. Localize dates/numbers using existing project formatters; do not make legal dates ambiguous.

#### Data visualization rules for role pages

Document a restrained, accessible chart palette derived from the design tokens. Use cobalt for the primary series, marigold and coral only for supporting categories, and semantic status colors only when the series represents those statuses. In dark mode, use the paired token values. Avoid 3D charts, gradients that obscure values, pie charts with many slices, fake trend arrows, and chart junk. Always state what is counted, the period/filter, and whether the chart uses live application data. Include an accessible title, keyboard/screen-reader summary, and a table/list equivalent. The landing page itself must not display statistical claims or admin analytics.

### Phase 2 — Redesign the citizen landing page using the tokens

Keep the landing page to these eight sections, in this exact order. Do not add role-selection cards for officers, FAAs, or admins. The public page is written for citizens.

1. **Hero — “Ask for public information. Follow every step.”** Explain in one short paragraph what the simulated portal helps a citizen learn and do. State clearly and visibly that this is a simulation and does not file a real government request. Provide a primary `File a request` action and a secondary `Track a request` action. If the user is signed in, preserve the current role-aware dashboard destination instead of sending them through registration. Show one realistic product UI visual: an example request progress timeline using synthetic values. Label it `Example`/`Illustrative`; do not use fake success counts, testimonials, agency logos, or claims of real submission.
2. **Is RTI right for your question?** Explain that RTI is for accessing existing records held by a public authority, such as a document, report, order, or dataset. Explain briefly that it is not a general complaint channel and does not require an authority to create new information or solve a personal problem. Show at most three compact examples divided into `You can ask for` and `Try another route`. Link to the RTI guide for detail. Keep legal nuance accurate; do not present this short explanation as legal advice.
3. **How your request moves** Show four steps: `Write and submit`, `The request is reviewed and routed`, `Receive the official response`, `Consider a first appeal if needed`. Use one short sentence per step and a connected visual flow. Make clear that real filing is not performed by this simulated portal.
4. **Understand the timelines** Explain that RTI and appeal timelines exist and that special circumstances can affect them. Show a simple visual for normal response and life-or-liberty timelines only if the existing project rules confirm their display. Label numbers as general statutory information, link to a full timeline guide, and do not calculate or promise a personal due date on the public page.
5. **Prepare a clear request** Show a compact checklist: describe the record, identify the relevant time period, name a public authority if known, and keep each request focused. Show one short before/after example. Say that AI wording help is optional and is not an official decision. Do not claim AI can determine legal eligibility.
6. **Track updates and responses** Show an illustrative request timeline with status, dated update, documents, and response as example UI elements. Explain what a citizen would look for after filing through an official channel. Explain briefly that a first appeal may be available when the response is missing or unsatisfactory, with a link to the appeal guide. Keep the example unmistakably synthetic.
7. **Who handles decisions and your data** State that authorized officers make official decisions; AI suggestions are advisory. Give a short, factual explanation of what information the simulated portal uses, based only on verified app behavior and existing privacy language. Link to the project's real privacy information if it exists. If there is no privacy page or verified policy, do not invent one: state only what is confirmed and add the missing page/policy to `output.md` as an open owner item.
8. **Common questions and next step** Show no more than five concise, expandable FAQs covering: whether this portal files a real request; who can use RTI; what to do if a response is missing; whether AI is required; and what a first appeal does. End with a citizen `File a request` action and a link to the RTI guide. Answers must be short; link out for legal detail.

### Copy and content rules

- Use plain English. Prefer short sentences, concrete verbs, and familiar words. Explain `PIO` as `Public Information Officer` on first use; do not assume visitors know legal abbreviations.
- The page must be understandable by a first-time applicant. Do not assume the visitor knows the RTI Act, a PIO, FAA, APIO, or section numbers.
- Keep each section to one main idea. Use diagrams, a small checklist, and labeled example UI to carry information; do not replace all detail with decorative cards.
- Do not invent government affiliation, live filing, active offices, actual response data, customer testimonials, legal guarantees, or operational statistics.
- All added user-facing text must use the existing English/Hindi localization mechanism. Add Hindi translations for every new string. Do not leave new English-only copy when Hindi is selected.
- Keep legal statements brief and link to a dedicated guide for nuance only if a working guide route already exists. This assignment does not create new routes/pages. If no guide route exists, link to the most relevant existing landing-page section or FAQ anchor, and list the missing RTI guide as a follow-up in `output.md`. Never render a dead link or `href="#"`.

### Visual and responsive requirements

- Use the taste skill's software-page workflow and its browser finish gate. The page's product visual must show the RTI One workflow (request, status, timeline) in HTML/CSS, not an unrelated generic analytics dashboard.
- Establish the hero as the first-screen focus. Use a centered, oversized headline and one short subheading with the primary action immediately below. Surround the center with three to five floating, compact request-story cards inspired by the supplied composition: e.g. `Request received`, `Under review`, `Response ready`, `Appeal filed`. Cards must be clearly marked as illustrative/simulated, use no real personal data, and avoid fake people, stars, counts, endorsements, or fabricated operational claims. Ensure the hero still has strong alignment and does not become a scattered card collage. At mobile width, stack or reduce these cards into a legible sequence; do not clip required text off-screen.
- Use Framer Motion for the explicitly listed motion tokens and hero sequence only. Avoid a continuous animation loop unless a visible pause control is provided. The final hero must render fully and legibly when JavaScript is unavailable or reduced motion is requested.
- Use one content grid and equal left/right section edges. Use the documented spacing, type, color, and radius tokens. Do not add one-off values when a token exists.
- Charts are not required on the public landing page. Do not show fabricated data visualizations. A process flow or timeline is not a statistical chart.
- Verify layouts at 1440px, 1024px, 768px, and 390px wide. No horizontal overflow, overlapping text, clipped controls, or unreadable small print. Buttons and controls must have accessible names and at least 44px touch height on mobile.
- Preserve the auth modal behavior, role-aware dashboard route, language switcher, and shared footer. Add the theme toggle to the shared public navigation and make the theme preference available across app routes without changing authorization or role behavior. For authenticated navigation, document the role-specific nav system now; only implement a theme control there if it can be added without restructuring the dashboards. Add only citizen-help navigation links that point to real pages/anchors. Do not modify auth behavior.
- Make every control keyboard accessible. Use semantic headings in order, visible focus states, descriptive link labels, and real button semantics for expandable FAQ items.

### Scope and files

Expected files: `docs/design-system.md`, `app/globals.css`, `app/page.jsx`, `app/layout.jsx` for the public theme control if required, `tailwind.config.js` only if needed, localization resources in `lib/i18n.js` (or the actual existing localization source), and `package.json` plus lockfile only if Framer Motion is needed and absent. Keep changes limited to these files unless a required small asset is justified. Do not modify dashboard implementation files, APIs, models, authorization, or authentication behavior. Do not restyle the existing role dashboards yet; document their future component/navigation patterns and ensure shared tokens are ready for them.

The worktree already contains uncommitted changes. Before editing any expected file, inspect its diff and preserve all unrelated hunks. Do not stage or commit files.

### Verification and report

1. Run the taste skill's required page checks/gate, using its documented commands and local browser only. Report the exact `GATE:` result. Do not claim a pass if the gate was unavailable or failed.
2. Run the existing project build if safe. Do not add a new test framework or dependency. If existing checks fail, identify whether the failure is caused by this assignment or was already present; do not repair unrelated failures.
3. Inspect the page at 1440, 1024, 768, and 390px widths. Check both English and Hindi, logged-out and signed-in citizen states, and at least one signed-in non-citizen state to confirm the existing role dashboard link remains correct. Use synthetic/local data only.
4. Check every visible link and FAQ control. Confirm no broken links, no unmarked example data, no misleading real-filing claim, no horizontal overflow, and no new untranslated string. If a dedicated help page does not exist, do not invent a route or leave a dead link; use an existing in-page anchor and report the missing page as follow-up.
5. Append `## RTI One Design System and Citizen Landing — 5 December 2026` (or actual local date) to `output.md`. List token families and both theme values, role/nav patterns documented, exact files changed, landing-page sections implemented, responsive/localization/accessibility findings, motion and reduced-motion checks, exact commands and results, exact taste gate result, known limitations, and any follow-up routes/policies needed. Preserve all previous reports.
6. Do not merge, push, deploy, change hosting, or access production/remote data. After reporting, stop and wait for the lead's review.

## Landing page visual source update — 5 December 2026

The lead supplied `rti_one_variant_1_forest_teal.html` and `rti_one_variant_1_dark_forest_teal.html` as the latest visual references. Use their forest/teal tokens and composition instead of the earlier blue/amber direction wherever this landing redesign conflicts with older notes above.

### Required landing page direction
- Recreate the reference’s split hero: plain-language headline and two actions at left, the single `RTI-2026-00412` street-light records status mock at right. Keep the simulation note visible and label sample information as an example.
- Keep the content flow: Hero, clear-request example, response timeline information, first-appeal example, RTI-fit guidance, FAQ, closing CTA. Use the reference’s broad/clear request and separated 48-hour and 30-day timeline visuals.
- Use the same sample case across every visual: Ward 14 street-light repair records from 1 April–31 October 2026. Keep dates coherent: received 24 Nov 2026, review update 5 Dec 2026, response window through 24 Dec 2026.
- The reference HTML is static. Port the visual system into the existing Next.js/React page; do not replace the route, auth actions, API, or dashboard behavior. The `Track a request` action must open the user dashboard, where tracking now lives.
- Implement the paired forest/teal light and dark palette from the references in semantic CSS variables and Tailwind tokens. Use stage colors only for Write, Track, and Appeal, always alongside text labels/icons.
- Keep the existing English/Hindi switch, theme persistence, role-aware signed-in destination, shadcn components and keyboard focus. Use `motion` (`motion/react`) for a restrained hero entrance, section reveals, timeline progress, and hover/press feedback. Respect `prefers-reduced-motion`; do not make meaning depend on motion.
- Preserve existing unrelated workspace changes. Do not modify data logic, APIs, auth, routes, or dashboards for this landing-page assignment.

### Current verification for this update
Run `npm run lint` and `npm run build` after implementation. Inspect the page in the browser at 1440, 1024, 768 and 390px, in both themes and languages, if the local preview is reachable. Record any browser block accurately in `output.md`; a successful build alone does not establish responsive or visual correctness.
