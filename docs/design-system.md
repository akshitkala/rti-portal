# RTI One interface system

This document is the implementation reference for the public site and all role workspaces. Preserve the current Next.js routes, API contracts, authorization checks, and request workflow. Build reusable controls with the local shadcn-style components in `components/ui`. Aceternity effects are allowed only on `/`.

## Product direction

Make RTI One feel like a calm, considered public-information product: warm paper in light mode, a deep ink-blue workspace in dark mode, restrained cobalt actions, and small amber highlights. Use whitespace, clear hierarchy, and real application data. Avoid government-template green, generic gradient decoration, piles of cards, stock graphs, and content that exists only to fill space.

### Visual review method

The visual audit method for this pass was adapted from [unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), licensed CC BY 4.0. Keep one coherent visual voice, use product UI as evidence, and remove decorative effects that do not explain the service.

## Tokens

Use semantic shadcn CSS variables. Do not hard-code color values in UI components. The authoritative definitions live in `app/globals.css`; Tailwind maps them in `tailwind.config.js`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#FAF8F3` | `#0B1220` | Page canvas |
| `card` | `#FFFFFF` | `#131C2E` | Panels, forms, dialogs |
| `foreground` | `#172033` | `#EEF2F8` | Primary text |
| `muted-foreground` | `#545E70` | `#A7B1C2` | Supporting text |
| `primary` | `#1E4D8C` | `#8AB4F8` | Main action, link, data series |
| `primary-foreground` | `#FFFFFF` | `#0B1220` | Text on primary |
| `accent` | `#F2A93B` | `#F6BD60` | Highlights only; pair with `#172033` |
| `success` | `#1F7A4D` | `#6FCF97` | Completed/success states |
| `destructive` | `#B42318` | `#FF8A80` | Errors and dangerous actions |
| `border` | `#E6E1D6` | `#26324A` | Dividers and control outlines |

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

Keep sections in this order: (1) header with brand, How it works, FAQ, language, theme, Sign in, and File a request; (2) centered hero with “Ask for public information. Follow every step.”, File a request, a Track link into the dashboard, and the practice-only note; (3) Write section with a short too-broad vs clearer RTI request example; (4) Track section with one status timeline and 30-day / 48-hour notes; (5) appeal guidance for a missing or incomplete response; (6) two-column “Is RTI right for you?” guidance; (7) FAQ, final CTA, footer.

The hero can use up to four small floating status cards at desktop edges and one on mobile. Use shadcn components for controls and panels; Aceternity effects only here. Use the single synthetic sample `RTI-2026-00412` / “Street-light repair records” wherever an example is needed. Keep the practice banner, hero practice note, and submission notice. Avoid repeated “simulated” labels and duplicate timelines.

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
