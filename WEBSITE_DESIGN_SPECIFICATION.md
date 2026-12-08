# Website Design Specification

> **Evidence and limits.** Source audit of App Router pages, JSX, app/globals.css, Tailwind config, localization and public assets. CSS values/behavior are source-exact where specified; dynamic states are labeled. Rendered comparison could not be completed: Obscura is unavailable to this session, the exposed in-app browser saw an unrelated 404 process on port 3000 and timed out against the local preview at port 3001. No pixel bounds are claimed as measured. Database fixtures were not exercised.

## 1. Project Overview

RTI One is a bilingual practice portal for citizens filing/tracking RTI requests and officers/admins processing requests and appeals. Next.js 15 App Router, React 19, Tailwind 3, Radix Dialog/Select/Accordion, Lucide icons, Motion on the landing page. Shared shell is app/layout.jsx. English default, Hindi selectable. Theme initializes from saved preference or OS setting. Local fonts are Noto Sans and Noto Sans Devanagari.

## 2. Website Route Inventory

| Screen | Route | Purpose / entry and exit |
|---|---|---|
| SCR-001 | / | Public landing, guide, FAQ and CTAs. Links to auth, role dashboard, privacy and anchors. |
| SCR-002 | /privacy | Plain-language privacy page, back to /. |
| SCR-003 | /dashboard | Role dispatcher only: admin/officer/FAA/citizen to respective dashboard; guest to /login. |
| SCR-004 | /dashboard/citizen | Tracker, new request, requests, details, attachments and appeal. ?view=new selects creation. |
| SCR-005 | /dashboard/officer | PIO case queue, procedures, draft and response. |
| SCR-006 | /dashboard/faa | First appeal queue and decision order. |
| SCR-007 | /dashboard/admin | Metrics, staff provisioning, user/case assignment. |
| SCR-008 | /dashboard/admin/authorities | Authority and department administration. |
| SCR-009 | /login | Redirect to /?auth=login. |
| SCR-010 | /register | Redirect to /?auth=register. |
| SCR-011 | /track | Redirect to /dashboard#track-request; protected. |
| API | /api/** | Non-screen JSON, file, PDF endpoints. |

API routes: /api/health, /api/notifications, /api/authorities, /api/auth/{login,logout,me,register}, /api/applications, /api/applications/assist, /api/applications/track/[referenceNumber], /api/applications/[id], /api/applications/[id]/draft, /api/applications/[id]/documents, /api/applications/[id]/documents/[docId], /api/applications/[id]/response/pdf, /api/appeals, /api/appeals/[id], /api/appeals/[id]/documents/[docId], /api/admin/{analytics,authorities,departments,users}, /api/admin/deadlines/check.

## 3. Global Design System

### 3.1 Exact CSS colors

| Token | Light | Dark | Use |
|---|---|---|---|
| background/canvas | #F9FAF9 | #0B120F | Page |
| foreground/ink | #141C18 | #EDF3F0 | Text |
| card/surface/popover | #FFFFFF | #16231D | Surfaces |
| primary/brand | #0F5C45 | #6EE7B7 | Main actions |
| primary foreground | #FFFFFF | #0B120F | On brand |
| secondary/muted | #EFF3F1 | #121D18 | Quiet surfaces |
| muted foreground | #4B5A53 | #9DB0A6 | Supporting text |
| accent | #FDE68A | #FCD34D | Highlight |
| accent foreground | #422006 | #35270A | Highlight text |
| success | #15803D | #86EFAC | Success |
| destructive | #B42318 | #FF8A80 | Errors |
| border/input | #D6E0DB | #283B32 | Outlines |
| ring/focus | #0F5C45 | #6EE7B7 | Focus |
| chart 1–4 | #0F5C45, #0E7490, #B45309, #B42318 | #6EE7B7, #67E8F9, #FCD34D, #FF8A80 | Charts |
| write/tint | #0E7490 / #ECFEFF | #67E8F9 / #0B2B33 | Draft stage |
| track/tint | #B45309 / #FEF3C7 | #FCD34D / #35270A | Deadline stage |
| appeal/tint | #15803D / #DCFCE7 | #86EFAC / #0F2E1D | Appeal stage |
| CTA | #0B4232 | #0B4232 | Closing panel |
| brand hover/soft | #0B4232 / #E8F2ED | #A7C6FB / #19382C | Hover/tint |
| success soft | #E9F3ED | #173528 | Notice |
| warning/soft | #8A540B / #FFF3DE | #F6BD60 / #392D19 | Warning |
| danger soft | #FCECEA | #3A2026 | Error |
| info/soft | #0E7490 / #ECFEFF | #67E8F9 / #0B2B33 | Info |
| coral | #B42318 | destructive | Emphasis |

Dashboard also uses Tailwind slate/emerald/teal/red/indigo utility classes and theme compatibility overrides.

### 3.2 Type and geometry

- Font stack: "Noto Sans", "Noto Sans Devanagari", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif. Mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace. Font files under public/fonts; normal style, weight 100–900, swap.
- Body 17px/1.625. Display/H1 clamp(40px,6vw,72px), line height 1.167–1.2. H2 clamp(32px,4vw,48px)/1.25. H3 22px/1.364. Large body18px/1.556; small14px/1.571; label12px/1.333. Landing H1 overrides to clamp(40px,5.2vw,72px), 1.08, 700, tracking -.045em.
- 4px spacing base; scale 0,4,8,12,16,20,24,32,40,48,64,80,96. Container max1120px, measure680px, gutter clamp(20px,2vw,24px). Section y padding compact clamp(40px,4vw,56px), normal clamp(56px,6.7vw,96px), spacious clamp(64px,6.5vw,96px).
- Tailwind breakpoints: sm640, md768, lg1024, xl1280, 2xl1536px. Radii 6/10/16/24px, pill999; base16, panel28. Border 1px/2px.
- Card shadow 0 2px 8px -2px rgba(20,28,24,.06); dark 0 2px 10px -2px rgba(0,0,0,.35). Raised 0 14px 32px -12px rgba(20,28,24,.14); dark 0 16px 36px -12px rgba(0,0,0,.55). Legacy soft 0 16px 42px -28px rgba(23,32,51,.32); dark 0 18px 46px -28px rgba(0,0,0,.7).
- Z layers base0/sticky20/overlay40/modal50. Motion 120/200/320/700/1000ms; ease cubic-bezier(.22,1,.36,1). Focus2px, offset2px; accordion open250ms/close200ms.

### 3.3 Reusable components

| ID | Component | Specification |
|---|---|---|
| CMP-001 | Header | Sticky top, z40, background/90, backdrop blur, bottom border. Inner max1120px, px20/32 from sm, py12. Mark36. Desktop links hidden below md; action group below sm; menu shown below sm. |
| CMP-002 | Footer | Card fill, top border, py32, max1120; stack gap16 on mobile, row from sm. Brand, notice, privacy. |
| CMP-003 | Button | Inline-flex center, gap8, nowrap, radius12, 14px semibold, focus ring; disabled pointer-off/opacity .5. Default h44 px20; sm h36 radius8 px12; lg h48 px28 and16px; icon44×44. Variants default/secondary/outline/ghost/destructive. |
| CMP-004 | Input | h48, full width, radius12, 1px input border, card fill, px16, 16px, muted placeholder, focus ring2, disabled cursor/opacity. |
| CMP-005 | Textarea | Full width, min112px, radius12, border/card, px16/py12, 16px; page overrides min-height. |
| CMP-006 | Select | Radix trigger h48/full, radius12, border/card, px16, chevron16. Disabled .5 opacity. Portal z50, max384, min128, radius12, border/popover/shadow. Items min44, 16px; focus muted; check16. |
| CMP-007 | Card | Card fill/foreground, rounded-2xl (16px), border, shadow-sm; pages override padding/radius. |
| CMP-008 | Badge | Inline pill, 12px semibold, px12/py4; default, secondary, destructive, outline. |
| CMP-009 | Dialog | Radix centered, width calc(100%-2rem), max512, max-height90vh, scroll, radius28, p24/sm32, border/card/shadow-2xl. Close X44×44 top/right16. Escape/outside closes; body scroll lock. |
| CMP-010 | Accordion | Trigger min64, 16px semibold, ChevronDown20 rotates180; item border-bottom; content 16px muted, pt4/pb20, animated. |
| CMP-011 | Language group | Pill min44, border/card/p4, 12px semibold; EN/हिन्दी each min36; active primary/white, inactive muted; persists rti_lang. |
| CMP-012 | Theme toggle | Min44×44, rounded12 border/card; Moon/Sun17; label from lg; persists rti_theme and aria-pressed. |
| CMP-013 | Mobile drawer | Menu/X44×44 icons20; fixed x0 top69, overlay, border-bottom/card/p20/raised shadow. Link min44; Escape and selection close. |
| CMP-014 | Legacy field/buttons | .field full-width, mt4, radius12, border/card, px16/py12, 16px focus. .btn min44, gap8, radius12, px20/py10, 14px semibold, active scale .98, disabled .6. Primary bg/fg hover brightness95%; secondary border/card hover secondary. |
| CMP-015 | Status pill | Pill px12/py4, 12px bold capitalize; color by state. |
| CMP-016 | Reveal/illustration | SectionReveal around landing sections. SVG records-request 480×320 declared, responsive full width/auto height, decorative. |

Do not invent states not specified in source. Global focus ring applies to buttons, links, inputs, textarea, select. Native invalid style is browser-defined; no universal red border.

## 4. Global Component Element Inventory

- **EL-001 logo home:** /; RTI One text, One primary; mark36×36 decorative/empty alt.
- **LNK-001 Track a request:** /dashboard; hidden below md; muted→primary hover.
- **LNK-002 How it works:** /#how-it-works; hidden below md.
- **LNK-003 FAQ:** /#faq; hidden below md.
- **BTN-001 EN**, **BTN-002 हिन्दी:** update language, no route.
- **BTN-003 Theme:** Moon/Sun17, persisted light/dark.
- **BTN-004 Sign in:** open login dialog.
- **BTN-005 File a request:** open register dialog returnTo /dashboard/citizen?view=new.
- Signed in: **LNK-004 Dashboard** role route, **BTN-006 Sign out** POST logout then home.
- **BTN-007 Mobile menu:** Menu/X20; opens drawer. Drawer repeats track, guide, FAQ, privacy and auth actions as distinct controls and closes upon selecting link.
- Footer: **LNK-005 RTI One**, **TXT-001** localized simulated-workspace notice, **LNK-006 Privacy**.

## 5. Screen-by-Screen Documentation

### Screen 001 — Landing (/)

Purpose: describe portal and give request/tracking/guidance routes. Public entry; exits via auth, dashboard/request, anchors, privacy. CMP-001/002 shell.

#### SCR-001-SEC-001 Hero and sample case
First section. Outer max1120, px20/sm32, pt32/lg48, pb56/lg96, vertical gap56/lg96. Hero is two-column from lg, gap56; stacked below, gap40. Dot-grid decorative background uses #D6E0DB (dark #283B32), 24px grid, radial mask, opacity60%.
Copy: H1 max12ch, split on first period/danda, second phrase primary; 40–72px, 1.08, bold700, tracking -.045em. Body max-xl, 18/32 muted. Action row wraps gap12, pt4; info note icon16, text14.
- **BTN-101 Start a request:** guest opens registration; citizen→/dashboard/citizen?view=new; other roles→their dashboard. ArrowRight18 trailing. Primary min48, radius12, px24, semibold; hover brightness95% and lift1px; pressed scale.98, suppressed for reduced motion.
- **LNK-101 Track a request:** secondary 48px styled link, ArrowRight18; /dashboard role dispatch.
- **CARD-101 Sample tracking card:** decorative primary/10 blurred glow; border/card, radius28, soft shadow, flex column gap20, p20/sm28; hover lift3px. Header reference mono12 + sample badge, subject20 semibold, meta14/24, track pill with Clock3 15. Three timeline rows: Check/Clock3/Circle, title semibold, date12, detail14/24, gap20. Data from lib/demo-case; static.
#### SCR-001-SEC-002 Writing example (#how-it-works)
Panel radius28 secondary, p24/sm36/lg48, columns .8/1.2 at lg gap48, otherwise stacked. Left eyebrow14, H2 clamp32–48, body16/28, SVG 480×320 mt24 responsive no crop. Right two example cards gap16, radius16, p20/sm24, border/card/shadow; first muted border, second strong2 primary/60. Labels, Draft1/2, localized example copy, Check/FileText16; Info note below. Hover lift2; no controls.
#### SCR-001-SEC-003 Deadline timeline
Space-y32; header max672, eyebrow/H2/description18/28. Grid12-col at md, urgent span4 and timeline span8, gap20; stacked below. Urgent card track tint, border/radius16,p24/md32, Clock3 14, title24/body16/28 and legal footnote. Timeline card card/border/radius16/shadow p24/md32, mono ref12, day pill, H3 24, body max672; progress8 high with animated fill37% over800ms; three labels; info note divider. Static.
#### SCR-001-SEC-004 Appeal guidance
Appeal tint panel radius28 p24/sm36/lg48; grid .85/1.15 at lg, gap32/48. Intro, Info16 caveat; sample appeal card p24/sm32 border/card/radius16/shadow; metadata 2 cols from sm, practice note/action footer; hover lift3.
- **BTN-104 Dashboard:** secondary, ArrowRight16; /dashboard role dispatch.
#### SCR-001-SEC-005 Fit comparison
Two cards from md, stack below; gap20. radius16, card/border, p20/sm24, shadow; positive border2 primary/60; localized title/body/status icon; hover lift2; static.
#### SCR-001-SEC-006 FAQ
Intro + five-item accordion at lg (.8/1.2), otherwise stack. Keys lpFaq1Q/A..5. Each item border-bottom, trigger min64, 16px semibold, ChevronDown20; open rotates180; content16 muted, pt4/pb20. 
- **BTN-105..109 FAQ item 1..5:** individual localized question label; each toggles its answer without route change, Radix keyboard behavior.
#### SCR-001-SEC-007 CTA
#0B4232 panel radius28, centered white, px24/py40, sm px40/py56; actions wrap gap12 mt28.
- **BTN-110 Start a request:** same routing as BTN-101; guest white/green, signed-in secondary style.
- **LNK-107 Privacy:** white text, white/40 border, transparent, hover white/10; /privacy.

### Screen 002 — Privacy (/privacy)
#### SCR-002-SEC-001 Main
Max1024, px20/sm32, py56/lg80. **LNK-201 Back to RTI One:** ArrowLeft16, 14 semibold primary, underline hover, /.
Header mt32/max768: brand14; H1 36/sm48 semibold tight; intro18/32 muted. Six cards, 2 columns from md else 1, gap16, mt40, p24. Icon tile40 radius12 primary/10, icon19; title18 semibold mt16; body14/24 mt8. Topics/icons: account/UserRound, request/FileText, files/Database, AI/Sparkles, email/Mail, session/Shield. Last accent card mt16 p24. Static.
### Screen 003 — Dashboard dispatcher (/dashboard)
No visual route. sessionUser redirects per route table; middleware redirects guest dashboard to /login.
### Screen 004 — Citizen workspace (/dashboard/citizen)
Role guarded; components/portal.jsx; ?view=new creation mode; shared shell.
#### SCR-004-SEC-001 Header/status
User/role header, **LNK-401 Dashboard**, **BTN-401 Sign out**. Status card mb24 p20/sm24. “Applications by status” localized; responsive 1/2-from-sm/4-from-lg. Status label/count and 8px bar. Empty “No applications yet”.
#### SCR-004-SEC-002 Tracker
**CARD-401** id track-request, mb28, radius24, shadow, p20/sm28. Eyebrow uppercase tracked12 primary, description14, hint badge. Form stack then row from sm gap12.
- **IN-401 Reference:** CMP-004, placeholder RTI-YYYY-123456, autocomplete off, required, uppercase as typed; sr-only localized label, helper.
- **BTN-402 Track request:** primary Search16; GET encoded reference; disabled/loading label; error role alert or success result.
- **BTN-403 Try sample:** outline; fills sample and result immediately, clears error.
Result muted/40 panel radius16 p20; mono reference12, subject, badge, status/submitted/updated info (3 cols sm), Clock3 15, response/no response.
#### SCR-004-SEC-003 New request form
Responsive stacked source-defined form. Distinct fields:
- **IN-402 Subject**, **SEL-401 authority/department**, **TA-401 Request body**, **IN-403+ contact/address fields** where rendered.
- **CHK-401 Life-or-liberty** reveals rationale; deadline effect.
- **CHK-402 BPL claim** reveals card/proof; officer verification pending.
- **IN-404 file input** accepts .pdf,image/png,image/jpeg; visible Upload16 label; individual doc links and source-rendered remove actions.
- **BTN-404 Save draft** posts draft endpoint; busy/error/success feedback.
- **BTN-405 AI suggestions** posts assist; output panels appear when available.
- **BTN-406 Use rewrite** replaces subject/body. **BTN-407 Keep original** dismisses rewrite without changing fields.
- **BTN-408 Accept department**, **BTN-409 Ignore department** set routing state; selected primary, unselected secondary; no route.
- **BTN-410 Submit request** validates/persists then shows reference/list detail.
Rewrite card has suggested subject/body and separate actions; routing card has department/reason plus actions or no-match. Practice notice follows. Required fields and action errors are inline.
#### SCR-004-SEC-004 Request list/detail/appeal
Rows/cards show reference, subject, status, dates/deadline; selection updates detail locally. Detail includes body, timeline, deadline and conditional APIO/fee/transfer/BPL/third-party metadata, response/decision, documents/source badges.
- **LNK-411 Download response PDF:** /api/applications/{id}/response/pdf?lang={lang}.
- **LNK-412 Download document:** each row /api/applications/{id}/documents/{docId}.
- **BTN-411 Add supporting document:** visible label opens hidden PDF/PNG/JPEG input; upload feedback.
- Eligible case without appeal shows grounds textarea required min15 and optional late cause; **BTN-412 Submit first appeal**; success shows appeal ref/status/deadline/order/timeline; existing appeal read-only.
### Screen 005 — Officer (/dashboard/officer)
Role guarded shared portal/workspace. Data-driven cases.
#### SCR-005-SEC-001 Queue
Header user/role, **LNK-501 Dashboard**, **BTN-501 Sign out**. Queue record reference, request summary, status, due date; source filters where rendered. Select record to update detail region. Empty/loading/error depend on fetch; mobile groups wrap/scroll.
#### SCR-005-SEC-002 Case details and PIO controls
Card shows subject/reference/status/SLA/due/completion/pause/APIO/life-liberty/transfer/fee/BPL/third-party data when present, body, files and timeline. Each file row has citizen/officer badge, optional included badge and distinct download link. **BTN-502 Upload officer record:** Upload16, hidden file input accepts PDF/PNG/JPEG.
When officer and deadline incomplete:
- **BTN-503 Start review** if assigned; patches under_review.
- **BTN-504 Mark APIO received / Clear APIO** toggles state/label.
- **BTN-505 Verify BPL**, **BTN-506 Reject BPL** if claimed/unverified; reject note “Proof insufficient”.
- No notice: **IN-501 Third-party name**, **IN-502 Section 11 notice reason** min5, **BTN-507 Send 5-day notice**. Notice/no response: **BTN-508 Record actual receipt**, **IN-503 Representation** min5, **CHK-501 Third party consented**, **BTN-509 Record response**. After response controls replaced by Consented/Objected text.
- Pending life/liberty: **IN-504 Decision reason** min5; **BTN-510 Approve 48h**, **BTN-511 Reject**.
- Fee: **IN-505 Rs.** number min1, **IN-506 Fee notice note**; no open pause→**BTN-512 Issue fee notice**, pause→**BTN-513 Record fee payment**.
- Transfer: **SEL-501 Target authority**, **SEL-502 Department (optional)** disabled until authority, reset when authority changes; **IN-507 Transfer reason** min5; **BTN-514 Transfer**; after transfer until received **BTN-515 Confirm recipient receipt**.
Buttons legacy .btn primary/secondary text-xs, min44, label12px. Fields .field text-xs; class may inherit legacy padding/height. Groups wrap.
#### SCR-005-SEC-003 Draft/decision
Card p24, Sparkles19 and description14.
- No draft: **BTN-516 Generate draft**, **BTN-517 Write response manually**.
- **TA-501 Official PIO response**, min-h208, guidance min30.
- **SEL-503 Outcome** full, partial Section10, refusal Sections8/9. Partial/refusal reveals one **CHK-502+[clause]** per exemption.
- **IN-508 Supporting facts** min10; **TA-502 Decision reasons** min15; **IN-509 Public-interest analysis**; **IN-510 Severability note**.
- Existing third-party notice: **CHK-503 Section11 window considered**. Existing officer files: one **CHK-504+[docId] Include in reply** each.
- **BTN-518 Approve and issue**, **BTN-519 Regenerate**; after issue and while open **BTN-520 Close case**.
Published response includes body, outcome, exemptions, reasoning, officer, appeal rights/date and **LNK-520 Download PDF**; timeline below.
### Screen 006 — FAA (/dashboard/faa)
Role guarded, authority details from server.
#### SCR-006-SEC-001 Queue
Header authority/role, **BTN-601 Sign out**, dashboard link if source renders. Rows show appeal ref, linked RTI ref, status, due date, grounds and case summary. Source search/filter controls each separate; selection reveals detail. Empty/loading/error depend on fetch; narrow list wraps/scrolls.
#### SCR-006-SEC-002 Appeal detail/order
Cards show grounds, RTI/PIO response, timeline/deadline. **SEL-601 Outcome**: upheld/modified/remanded/dismissed; **TA-601 Order text** with validation; late admission/cause/reasons when relevant; attachment chooser and rows if rendered. **BTN-602 Decide / issue order:** busy/disabled during submit; success changes status and adds order/timeline; error inline. **BTN-603 Upload appeal document** where source renders; file types from JSX. No automatic AI decision.
### Screen 007 — Admin (/dashboard/admin)
Header title, **LNK-701 Dashboard**, **LNK-702 Manage authorities** (/dashboard/admin/authorities), **BTN-701 Sign out**. Header wraps. Alert red role=alert, success green role=status. Metrics grid 1, 2 from sm, 4 lg; status bars, department charts/empty message, paused-fee/appeal totals. **BTN-702 Run deadline check** posts admin check and shows busy/result.
#### SCR-007-SEC-002 Staff/user allocation
At lg 380px form plus flexible table; stack below, gap28. Form: **IN-701 Name** required2–100; **IN-702 Email** required email; **SEL-701 Role**; **SEL-702 Authority**; **SEL-703 Department** dependent; **IN-703 Password** required min10; **BTN-703 Create staff** full width, disabled busy; inline errors.
Table horizontally scrolls, columns User/Role/Authority/Department/Save; header12 uppercase, cell p16/text14. Each row **SEL-704+[userId] Role**, **SEL-705 Authority**, **SEL-706 Department**, **BTN-704+[userId] Save**. aria labels identify user. Row save updates assignment and notices.
#### SCR-007-SEC-003 Reassign cases
Card mt28, header border/p20, table x-scroll, columns Case/AI recommendation/Department/PIO/Assign.
- **BTN-705 Needs assignment (count)** sets review scope; selected primary.
- **BTN-706 All open cases (count)** sets open scope; selected primary.
- Per case unique department select, officer select dependent on department, **BTN-707+[caseId] Assign**; row save/error. No confirmation modal.
### Screen 008 — Authorities (/dashboard/admin/authorities)
Header **LNK-801 Back to admin**, **BTN-801 Sign out**; alert/success notices. Create forms are two columns at lg, stack below, gap28.
#### SCR-008-SEC-002 Create forms
Authority: **IN-801 Name** required min2; **IN-802 Address**; **IN-803 Subject tags**, placeholder taxation, customs, gst; **BTN-802 Create authority**. Department: **SEL-801 Parent authority**, **IN-804 Name** required min2, **IN-805 Description**, **BTN-803 Create department**.
#### SCR-008-SEC-003 Authority edits
Each runtime authority row **IN-806+[id] Name**, **IN-807 Address**, **IN-808 Tags**, **BTN-804 Save authority**, **BTN-805 Activate/Deactivate**. Inputs use rounded border p-2 (8px).
#### SCR-008-SEC-004 Department edits
Each row **IN-809+[id] Name**, **IN-810 Description**, **BTN-806 Save department**, **BTN-807 Activate/Deactivate department**. Changes affect option availability.
### Screen 009 — Login dialog (/?auth=login)
Overlay SCR-001 CMP-009. Secure kicker, title/subtitle, form, alert, submit, mode switch. **IN-901 Email** required email; **IN-902 Password** required. **BTN-901 Sign in** POST auth/login; busy disabled label; inline failure; success closes/routes role and refreshes. **BTN-902 Create account** switches mode retaining returnTo. **BTN-903 Close** X/Escape/outside closes.
### Screen 010 — Registration dialog (/?auth=register)
Same overlay. **IN-1001 Name** required min2; **IN-1002 Email** required email; **IN-1003 Mobile** required pattern [6-9][0-9]{9}, max10, numeric input; **IN-1004 Password** required min10, hint below. **BTN-1001 Create account** POST auth/register, busy disabled, inline error; success routes safe citizen return or fallback. **BTN-1002 Sign in instead** mode switch retaining destination. **BTN-1003 Close** same close states.

## 6. Complete Button Inventory

Every static action is separately identified above; dynamic repeated controls have unique keyed instances, not one shared Figma item:
- Global: BTN-001 EN; BTN-002 हिन्दी; BTN-003 theme; BTN-004 Sign in; BTN-005 File a request; BTN-006 Sign out; BTN-007 menu. Drawer links/auth actions are separate duplicates.
- Landing: BTN-101 Start; LNK-101 Track; BTN-104 Dashboard; BTN-105..109 FAQ1..5; BTN-110 CTA Start. Copy keys lpHeroStart, lpHeroTrack, dashboardNav, lpFaq[n]Q.
- Citizen: BTN-402 Track; BTN-403 sample; BTN-404 draft; BTN-405 AI; BTN-406 Use rewrite; BTN-407 Keep original; BTN-408 accept routing; BTN-409 ignore; BTN-410 Submit; BTN-411 upload; BTN-412 appeal; each row download/remove distinct.
- Officer: BTN-503 Start review; 504 APIO toggle; 505 verify BPL; 506 reject BPL; 507 send notice; 508 receipt; 509 record response; 510 approve 48h; 511 reject; 512 issue fee; 513 payment; 514 transfer; 515 confirm recipient; 516 generate; 517 manual; 518 approve/issue; 519 regenerate; 520 close; file actions separate.
- FAA: BTN-601 sign out; 602 decide; 603 upload where shown.
- Admin: BTN-701 sign out; 702 deadline check; 703 create staff; 704 per-user save; 705 needs assignment; 706 all open; 707 per-case assign.
- Authorities: BTN-801 sign out; 802 create authority; 803 create dept; 804 save authority; 805 authority active toggle; 806 save dept; 807 dept active toggle.
- Auth: BTN-901 sign in; 902 switch to register; 903 close; 1001 register; 1002 switch to sign in; 1003 close.
Select options are menuitems, not buttons; each is still its own interactive UI child. No controls on static sample cards/charts.

## 7. Complete Input Inventory

Auth: IN-901/902 login; IN-1001..1004 registration (constraints Screen009/010).
Citizen: IN-401 reference; IN-402 subject; SEL-401 authority/dept; TA-401 body; IN-403+ contact/address; CHK-401 life/liberty and conditional reason; CHK-402 BPL and card/proof; IN-404 file; appeal grounds min15 and late-cause.
Officer: IN-501 third party, IN-502 notice reason, IN-503 representation, CHK-501 consent, IN-504 life/liberty reason, IN-505 fee amount min1, IN-506 fee note, SEL-501 authority, SEL-502 department, IN-507 transfer reason, TA-501 response, SEL-503 outcome, IN-508 facts, TA-502 reasons, IN-509 public-interest, IN-510 severability, CHK-502+[clause] exemptions, CHK-503 third-party considered, CHK-504+[docId] include file, upload chooser.
Admin: IN-701 name, IN-702 email, SEL-701 role, SEL-702 authority, SEL-703 dept, IN-703 password; per-user SEL-704/705/706; per-case department/officer selects.
Authority: IN-801 name, IN-802 address, IN-803 tags, SEL-801 parent authority, IN-804 department name, IN-805 description, IN-806/807/808 edit authority, IN-809/810 edit dept.
FAA: SEL-601 outcome, TA-601 order, conditional admission/cause/reason and file chooser.
Use CMP-004/005/006 unless explicit override. Native checkboxes labels left/gap8. Global focus ring. HTML limits listed above. No universal invalid style. Errors role alert. File input is hidden and activated by visible label.

## 8. Navigation and Link Inventory

| ID | Label | Destination |
|---|---|---|
| LNK-001 | Header logo RTI One | / |
| LNK-002 | Track a request | /dashboard |
| LNK-003 | How it works | /#how-it-works |
| LNK-004 | FAQ | /#faq |
| LNK-005 | Signed-in Dashboard | role route |
| LNK-006 | Footer RTI One | / |
| LNK-007 | Privacy | /privacy |
| LNK-101 | Hero Track | /dashboard |
| LNK-107 | CTA Privacy | /privacy |
| LNK-201 | Back to RTI One | / |
| LNK-401/LNK-501 | Dashboard | /dashboard |
| LNK-411/LNK-520 | Download PDF | response PDF endpoint with lang |
| LNK-412 | Download document | /api/applications/{id}/documents/{docId} |
| LNK-701 | Admin dashboard | /dashboard |
| LNK-702 | Manage authorities | /dashboard/admin/authorities |
| LNK-801 | Back to admin | /dashboard/admin |
| Dynamic file link | Download | document endpoint |

## 9. Complete Icon and Asset Inventory

Assets: public/brand/rti-one-mark.svg 36×36; public/illustrations/records-request.svg 480×320 declared, 3:2, width full/height auto/no crop; fonts under public/fonts. No raster photos in public.
Lucide icons: ArrowRight18 hero/CTA,16 small; ArrowUpRight15 header register; ArrowLeft16 privacy; Menu/X20; Moon/Sun17; LayoutDashboard/LogOut15; Info16; Check/Circle/Clock3 14–16 (tracker clock15); FileText/Gavel ~16; Search16; Upload16; Sparkles19; privacy UserRound/Database/Mail/Shield19; ChevronDown20 accordion/16 select; ChevronUp16 select scroll; Check16 select indicator. Outline strokes. Icon-only controls have aria labels as described. Progress/badges are CSS.

## 10. Interactive States and Behavior

1. Theme: saved value or OS preference; updates data-theme/colorScheme and persists.
2. Language: context + localStorage + cookie + html lang; updates copy without route, form state remains.
3. Auth: opens from nav/CTA/query. Escape/X/outside close and lock body scroll. Submit posts endpoint, busy label/disabled, inline alert; success sets user/dispatches auth event/routes/refreshes. Logout posts and returns home even on error.
4. Mobile menu toggles drawer; Escape and link selection close.
5. Landing: hero fade/y18 over550ms, sample x20 over650ms delayed120ms, card hover, progress to37% over800ms; reduced motion suppresses movement.
6. FAQ opens answer and rotates arrow with height transition.
7. Tracker uppercase required reference; submit clears old result, GET; error localized; success record. Sample injects data without request.
8. Request assist optionally offers rewrite and department; Use rewrite copies; Keep original dismisses; accept/ignore changes routing state; draft persists; submit validates; upload reports result.
9. Request selection changes local detail. Appeal only if response/deemed refusal; grounds min15; success shows appeal timeline.
10. Officer operations patch case; APIO toggle; BPL only claimed/unverified; third party notice→receipt/representation/consent→read-only outcome; pending life/liberty only; fee notice/payment alternate; transfer dept depends authority, recipient receipt follows transfer. Outcome partial/refusal reveals exemption/reason fields; per-file include toggles; issue, regenerate, close. No confirmation dialog defined.
11. FAA selected appeal drives conditional late admission/decision fields; submission issues order, status/timeline; inline feedback.
12. Admin deadline check updates notice/stats; create staff validates; user changes require row Save; scope filters cases; department controls officers; per-case assignment saves; authority/department CRUD and active toggles update choices/notices.
13. Empty/loading/error/success are source-specific. Do not add generic skeleton or state absent from source.

## 11. Responsive Design

| Area | Desktop | Tablet | Mobile |
|---|---|---|---|
| Header | full nav md+; actions sm+; max1120 | links at768 | menu below640; language/theme remain; theme text hidden below lg |
| Landing hero | 2 cols at1024, gap56 | stacked below1024 | stack gap40, actions wrap |
| Landing sections | 96px vertical at lg; deadline grid starts md | cards multi-column at md | one column, px20, compact card padding |
| FAQ | 2 cols at lg | stacked until1024 | stacked, trigger min64 |
| Footer/CTA | row from640; centered CTA | same | footer stack; CTA actions wrap |
| Privacy | 2 cols from768 | 2 cols | one column px20/py56 |
| Tracker | form row/result 3 cols from640 | same | stacked |
| Dashboards | stats 4 lg/2 sm; admin staff 380px + table | wrap | one column, buttons wrap, tables horizontal scroll |
| Officer form | two cols from sm for paired selects/checks | wrap | stack, button min44 |
| Dialog | max512, p32 sm, max90vh | same | width calc(100%-32), p24, scroll |

Tailwind text sizes are mostly fixed on dashboards; Hindi copy may wrap and increase height. No other mobile-only dashboard interactions are specified.

## 12. User Flows

1. Guest landing CTA → register → citizen new request → optional assist/files → submit → reference/list/detail.
2. Guest Sign in → role dispatch.
3. Public guide/FAQ anchors or privacy page → back home.
4. Citizen tracker reference/sample → status/response → eligible first appeal → grounds/late cause → appeal order/timeline.
5. PIO queue → review → relevant APIO/BPL/third party/fee/transfer steps → file upload → draft/manual → outcome/reasons/exemptions → include files → issue response → PDF → close.
6. Citizen appeal → FAA queue → decision order → status/timeline.
7. Admin create staff/assign roles and authority → filter queue → assign department/officer.
8. Admin create/edit/activate authorities/departments; updates routing/transfer/assignment options.
9. Language/theme persist globally; sign out returns home.

## 13. Final Completeness Audit

- [x] App routes and redirects enumerated; APIs separated.
- [x] Global tokens, primitives, navigation, assets/icons, behavior and responsive rules recorded.
- [x] Landing broken down in source order, with separate CTA and FAQ controls.
- [x] Privacy and auth dialog states documented.
- [x] Citizen, officer, FAA, admin and authority screens documented with conditional controls, fields and flows.
- [ ] Rendered screenshots, exact bounding boxes and all viewport comparisons not completed: Obscura unavailable; in-app browser cannot reach preview. Port3000 belonged to unknown process; port3001 timed out.
- [ ] Database-driven variants not observed; derived from conditional JSX/handlers, not live records.
- [ ] Some labels are runtime localized/data-driven. Follow t() keys in corresponding JSX and lib/i18n.js. CSS rules are not measured bounding boxes; content and element heights vary.

**Confidence:** high for source-defined global system and public structure; medium for conditional dashboards; low for pixel-exact placement and populated-data states until browser access and representative fixture accounts are available.
