# RTI One interface system

This document is the implementation reference for the public site and all role workspaces. Preserve the current Next.js routes, API contracts, authorization checks, and request workflow. Build reusable controls with the local shadcn-style components in `components/ui`. Aceternity effects are allowed only on `/`.

## Product direction

Use the Figma file as the visual source of truth: warm paper canvas, near-black ink, cobalt actions, restrained lime status accents, and coral for urgent or declined states. Dark mode uses charcoal surfaces and softened variants of the same accents. Use whitespace, clear hierarchy, and real application data. Avoid generic gradient decoration, piles of cards, stock graphs, and content that exists only to fill space.

### Visual review method

The visual audit method for this pass was adapted from [unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), licensed CC BY 4.0. Keep one coherent visual voice, use product UI as evidence, and remove decorative effects that do not explain the service.

## Tokens

Use semantic shadcn CSS variables. Do not hard-code color values in UI components. The authoritative definitions live in `app/globals.css`; Tailwind maps them in `tailwind.config.js`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#F7F6F1` | `#17181C` | Page canvas |
| `card` | `#FFFFFF` | `#202126` | Panels, forms, dialogs |
| `foreground` | `#171817` | `#F0F0EB` | Primary text |
| `muted-foreground` | `#62635E` | `#B2B2AC` | Supporting text |
| `primary` | `#2936D6` | `#8990FF` | Main action and links |
| `primary-foreground` | `#FFFFFF` | `#151625` | Text on primary |
| `accent` | `#D9F36A` | `#D9F36A` | Lime emphasis; use dark text |
| `success` | `#487A35` | `#A6D28B` | Completed/success states |
| `destructive` | `#B42318` | `#FF8A80` | Errors and dangerous actions |
| `border` | `#DEDDD6` | `#3B3C41` | Dividers and control outlines |

### Landing stage colors

Use these only to distinguish the three stages in the public request explainer. Keep a visible text label and icon beside every stage color.

| Stage | Light tint / ink | Dark tint / ink |
|---|---|---|
| Write | `#ECEEFF` / `#2936D6` | `#292A43` / `#A7ACFF` |
| Track | `#F5EBD6` / `#8B6423` | `#3D3424` / `#E6C27D` |
| Appeal | `#EAF1DF` / `#487A35` | `#29372B` / `#A6D28B` |
| Final callout | `#191A1E` with white text | `#101115` with white text |

### Contrast and status

- Meet WCAG AA for text and controls in both themes. Check the actual pair after any color or opacity change.
- Never communicate status with color alone. Show a readable localized label; add an icon when it clarifies meaning.
- Amber is decorative/emphasis only. Use dark foreground text on it.
- Chart marks need labels and values. Add a text/list equivalent and state the scope of the data. Never fabricate trends.

## Type, layout, shape

- Load the local `Noto Sans` and `Noto Sans Devanagari` files. Keep language switching reflected in `<html lang>` and allow Hindi content to wrap naturally.
- H1: `clamp(2.5rem, 6vw, 4.5rem)`. H2: `clamp(2rem, 4vw, 3rem)`. Body: `17px` with generous line height.
- Main content width: `1120px`; keep long reading copy narrower.
- Section rhythm: `96px` desktop, `56px` mobile. Use one clear idea per section/screen.
- Main panels: `28px` radius; cards and controls: `16px`; use soft, low-contrast shadows.
- Keep mobile controls at least `44px` high, visible focus rings, and no horizontal overflow at 360px.

## Motion

Use `motion` from `motion/react` for page motion. Use `0.15s` hover, `0.25s` UI, and `0.5s` section reveal with `[0.22, 1, 0.36, 1]`. Reveals enter from opacity 0/y 20, once, at viewport amount 0.3; stagger by 0.08s. Hero status cards may float 6px over a 6s loop with staggered delays and a pause control. Buttons lift 1px on hover and scale to .98 on press; cards lift 3px. Draw the timeline line once as it enters. FAQ uses the shadcn accordion. Page transitions fade for .2s.

Respect `prefers-reduced-motion`: remove movement and continuous loops. Text, status, and meaning must remain fully available without animation. Do not use parallax, scroll hijacking, typewriter effects, or bouncing.

## Public pages

### Landing `/`

Use the Figma sequence: (1) photographic dark hero with brand/navigation, language and theme controls, Sign in, and File a request; (2) four compact example cards that preview drafting, an in-review request, an appeal, and the case line; (3) paired “can” and “cannot” RTI guidance; (4) FAQ; (5) final CTA and footer. Sign in and File a request open the existing auth popups; the Figma Sign In and Register frames are their visual references, not standalone routes.

Use the local city image asset as the hero background and keep its copy legible over the photo. Use the single synthetic sample `RTI-2026-00412` / “Street-light repair records” in examples. Keep the practice-only note visible. Avoid repeated practice labels and duplicate timelines.

### Request tracking

Tracking lives inside the citizen dashboard. Keep `/track` as a compatibility redirect to `/dashboard#track-request`; do not place tracking in the public nav/footer. The lookup must continue using the authenticated, owner-scoped application API. Provide a labelled reference field, format hint, loading and not-found states, “Try sample” (static example only), and help for a lost reference.

### Privacy `/privacy`

Describe only data flows visible in source code. Current known categories include account details, request/appeal data, uploaded documents and extracted PDF text, optional AI request context sent through configured OpenRouter, configured deadline email via Resend, and an eight-hour HTTP-only session cookie. State unknowns plainly: retention/deletion period, production database region, backup retention, and provider retention terms. Re-check code before adding claims.

## Role workspaces

Keep the current route and role access rules. Build on existing data; do not add invented metrics.

- **Citizen:** greeting, status totals, in-dashboard reference lookup, clear primary request action, request list/detail, timeline, reply downloads, notifications, and first appeal when applicable.
- **PIO/officer:** assigned work queue, urgency/deadline cues, filters, request context, records, advisory AI tools, decision/response controls, and activity timeline.
- **FAA:** appeal queue with age/deadline context, original request and PIO response, late filing/admission controls, extension, reasoned order, and appeal history.
- **Admin:** real workload totals, labeled status/department charts, role and authority assignment, staff creation, case reassignment, authority/department management, and deadline tools.

Across role views, use semantic status labels, clear empty/loading/error/success states, responsive tables/cards, consistent panel and field styles, and translated English/Hindi UI. Keep existing business logic and API calls intact while presenting it more clearly.

## Component rules and finish check

- Use `components/ui` (shadcn-style Button, Card, Input, Textarea, Badge, Accordion, Dialog, Select, Table) for UI primitives. Do not add a second component system.
- Keep API errors actionable and localized where existing translation support permits. Do not expose stack traces or internal provider/database messages.
- Check public and role pages at 360, 768, and 1440px in light and dark mode, English and Hindi. Verify keyboard focus, reduced motion, and no clipped/wrapped controls.
- Run `npm run build` and `npm run lint`. Report anything that could not be checked; do not describe build/lint as browser verification.
