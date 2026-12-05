# RTI One Design System

## 1. Visual Direction

RTI One uses the **Civic Signal** visual system: an expressive, warm, modern, trustworthy, and citizen-centered digital product aesthetic that deliberately avoids conventional government templates and dark SaaS clichés. Warm paper surfaces (`#F7F4EC`) and crisp white cards (`#FFFFFF`) anchor long-form readability in light mode, while deep slate-navy surfaces (`#101827` and `#192438`) provide calm contrast in dark mode. Deep ink (`#172033`), cobalt primary actions (`#284FCE`), and small marigold highlights (`#F1C84B`) establish clear hierarchy, while coral (`#D65D4A`) is reserved strictly for rare editorial emphasis and danger states—never as a default action color and never using purple, violet, or lavender.

> **Implementation scope:** This document is the source of truth for the entire RTI One product (public pages, citizen workspace, PIO/officer workspace, FAA workspace, and admin panels). **In the current assignment, only the token layer, public theme toggle, and the public citizen landing page (`app/page.jsx`) are implemented.** Existing role dashboards (`/dashboard/citizen`, `/dashboard/officer`, `/dashboard/faa`, `/dashboard/admin`, `/dashboard/admin/authorities`) are documented here for future alignment and are not restyled in this assignment.

---

## 2. Design Tokens

All tokens use the `--rti-` prefix and are defined once in `app/globals.css` under `:root, [data-theme="light"]` with dark-mode overrides under `[data-theme="dark"]`. Components must reference semantic CSS custom properties rather than hard-coding theme hex values.

### 2.1 Color Tokens

| Token | Light | Dark | Allowed Usage |
|---|---|---|---|
| `--rti-color-canvas` | `#F7F4EC` | `#101827` | Main page background |
| `--rti-color-surface` | `#FFFFFF` | `#192438` | Cards, menus, dialogs, and form surfaces |
| `--rti-color-surface-muted` | `#EEE9DE` | `#222F45` | Quiet inset areas, alternating bands, table headers |
| `--rti-color-ink` | `#172033` | `#F5F3ED` | Main text, headings, primary labels |
| `--rti-color-ink-muted` | `#4D5A70` | `#BAC4D3` | Supporting copy, metadata, timestamps |
| `--rti-color-border` | `#D9D4C8` | `#39465D` | Hairline dividers, card edges, field outlines |
| `--rti-color-brand` | `#284FCE` | `#9BB0FF` | Primary actions, selected navigation, links |
| `--rti-color-brand-hover` | `#1F3FA9` | `#B5C4FF` | Hover/pressed state for primary actions |
| `--rti-color-brand-soft` | `#E7ECFF` | `#293966` | Quiet selected/brand background tint |
| `--rti-color-brand-ink` | `#FFFFFF` | `#101827` | Text/icon color placed on `--rti-color-brand` |
| `--rti-color-accent` | `#F1C84B` | `#F5D56B` | Marigold highlights and small visual markers |
| `--rti-color-accent-ink` | `#172033` | `#101827` | Deep ink text/icons paired on `--rti-color-accent` |
| `--rti-color-coral` | `#D65D4A` | `#FF9384` | Rare editorial emphasis; never default action color |
| `--rti-color-focus` | `#284FCE` | `#F5D56B` | Visible keyboard `:focus-visible` ring |
| `--rti-color-success` | `#246B4A` | `#78D4A3` | Success, completed, or valid states |
| `--rti-color-success-soft` | `#E5F3EC` | `#173326` | Soft background tint for success badges/alerts |
| `--rti-color-warning` | `#825000` | `#F1C36A` | Warning, approaching deadline, or 48h urgency |
| `--rti-color-warning-soft` | `#FDF3DF` | `#382A14` | Soft background tint for warning badges/alerts |
| `--rti-color-danger` | `#A43A3A` | `#FF928A` | Error, rejected, and overdue states |
| `--rti-color-danger-soft` | `#FCEAEA` | `#3B1D22` | Soft background tint for danger badges/alerts |
| `--rti-color-info` | `#285D7A` | `#8BCFF1` | Informational states and illustrative markers |
| `--rti-color-info-soft` | `#E7F2F7` | `#182E3E` | Soft background tint for info badges/alerts |

#### Semantic Color & Contrast Rules
- **WCAG 2.1 AA minimum:** All body and small text (`>= 14px`) must achieve at least `4.5:1` contrast against its background; large headings (`>= 24px`) must achieve at least `3:1`.
  - `--rti-color-ink` on `--rti-color-canvas` and `--rti-color-surface`: `> 12:1` (light) and `> 11:1` (dark).
  - `--rti-color-ink-muted` on `--rti-color-canvas`, `--rti-color-surface`, and `--rti-color-surface-muted`: `>= 5.7:1` (light) and `>= 6.9:1` (dark).
  - `--rti-color-brand-ink` on `--rti-color-brand`: `6.9:1` (`#FFFFFF` on `#284FCE` in light) and `8.9:1` (`#101827` on `#9BB0FF` in dark).
  - `--rti-color-accent-ink` on `--rti-color-accent`: `> 10:1` in both themes. Never place white text on marigold.
  - All semantic foregrounds (`success`, `warning`, `danger`, `info`) on their paired `*-soft` backgrounds exceed `4.5:1` in both themes.
- **No color-only status:** Every status badge, deadline marker, or alert pairs its color with a text label and, where helpful, an icon.
- **No purple/violet/lavender:** Excluded across all surfaces, badges, charts, and decorative elements.

### 2.2 Typography Tokens

Uses the repository's local Noto Sans and Noto Sans Devanagari fonts without external font requests.

| Token | Value |
|---|---|
| `--rti-font-sans` | `"Noto Sans", "Noto Sans Devanagari", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` |
| `--rti-font-mono` | `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` |

| Role | Token | Desktop (Size / Line Height) | Small Screens (Size / Line Height) | Allowed Weights |
|---|---|---|---|---|
| Display | `--rti-text-display-*` | `48px / 56px` (`3rem / 1.167`) | `38px / 44px` (`2.375rem / 1.158`) | `700` |
| H1 | `--rti-text-h1-*` | `40px / 48px` (`2.5rem / 1.2`) | `34px / 40px` (`2.125rem / 1.176`) | `700` |
| H2 | `--rti-text-h2-*` | `32px / 40px` (`2rem / 1.25`) | `28px / 36px` (`1.75rem / 1.286`) | `700` |
| H3 | `--rti-text-h3-*` | `22px / 30px` (`1.375rem / 1.364`) | `22px / 30px` | `600` |
| Body Large | `--rti-text-body-lg-*` | `18px / 28px` (`1.125rem / 1.556`) | `18px / 28px` | `400`, `500` |
| Body | `--rti-text-body-*` | `16px / 26px` (`1rem / 1.625`) | `16px / 26px` | `400`, `500` |
| Small | `--rti-text-small-*` | `14px / 22px` (`0.875rem / 1.571`) | `14px / 22px` | `400`, `500`, `600` |
| Label | `--rti-text-label-*` | `12px / 16px` (`0.75rem / 1.333`) | `12px / 16px` | `500`, `600`, `700` |

- **Weights:** Strictly `400` (regular), `500` (medium), `600` (semibold), `700` (bold).
- **Minimum readable body:** Body copy is always `>= 16px` on desktop and mobile. `14px` and `12px` are reserved for labels, metadata, and helper text.

### 2.3 Spacing & Layout Tokens

| Token | Value | Use |
|---|---|---|
| `--rti-space-0` .. `--rti-space-24` | `0`, `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `40px`, `48px`, `64px`, `80px`, `96px` | 4px-based spacing scale (`--rti-space-1` = `0.25rem`, etc.) |
| `--rti-container-max` | `1200px` | Centered page container width |
| `--rti-measure-max` | `680px` | Readable long-form text column width |
| `--rti-gutter` | `24px` desktop / `20px` mobile | Side gutters (`20px` minimum at `390px` viewport) |
| `--rti-section-py-compact` | `56px` desktop / `40px` mobile | Compact section vertical padding |
| `--rti-section-py` | `72px` desktop / `48px` mobile | Standard section vertical padding |
| `--rti-section-py-spacious` | `96px` desktop / `64px` mobile | Spacious section vertical padding |

**Breakpoints (Tailwind defaults):**
- Mobile: `< 640px` (verified at `390px`)
- Tablet: `640px – 1023px` (`sm` `640px`, `md` `768px`)
- Desktop: `>= 1024px` (`lg` `1024px`, `xl` `1280px`, verified at `1024px` and `1440px`)

### 2.4 Shape, Border, Shadow, Layering, Motion & Focus Tokens

| Family | Token | Light / Shared Value | Dark Override |
|---|---|---|---|
| Radii | `--rti-radius-sm` | `6px` | — |
| | `--rti-radius-md` | `10px` | — |
| | `--rti-radius-lg` | `16px` | — |
| | `--rti-radius-xl` | `24px` | — |
| | `--rti-radius-pill` | `999px` | — |
| Borders | `--rti-border-hairline` | `1px` | — |
| | `--rti-border-strong` | `2px` | — |
| Shadows | `--rti-shadow-none` | `none` | `none` |
| | `--rti-shadow-card` | `0 2px 8px -2px rgba(23, 32, 51, 0.06)` | `0 2px 10px -2px rgba(0, 0, 0, 0.35)` |
| | `--rti-shadow-raised` | `0 14px 32px -12px rgba(23, 32, 51, 0.14)` | `0 16px 36px -12px rgba(0, 0, 0, 0.55)` |
| Z-index | `--rti-z-base` | `0` | — |
| | `--rti-z-sticky` | `20` (sticky header) | — |
| | `--rti-z-overlay` | `40` (mobile drawer / backdrop) | — |
| | `--rti-z-modal` | `50` (auth / confirmation dialogs) | — |
| Motion | `--rti-duration-quick` | `120ms` | — |
| | `--rti-duration-standard` | `200ms` | — |
| | `--rti-duration-deliberate` | `320ms` | — |
| | `--rti-duration-hero` | `700ms` | — |
| | `--rti-duration-sequence` | `1000ms` (900–1200ms window) | — |
| | `--rti-ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | — |
| | Spring (Framer Motion) | `stiffness: 260, damping: 26, mass: 0.9` | — |
| Focus | `--rti-focus-width` | `2px` | — |
| | `--rti-focus-offset` | `2px` | — |

---

## 3. Token-Mapped Component Examples

- **Primary Button (`.rti-btn-primary`):** `background-color: var(--rti-color-brand)`, `color: var(--rti-color-brand-ink)`, `border-radius: var(--rti-radius-md)`, `min-height: 44px`, `padding: var(--rti-space-3) var(--rti-space-5)`, hover `background-color: var(--rti-color-brand-hover)`, active `transform: translateY(1px)`.
- **Secondary Button (`.rti-btn-secondary`):** `background-color: var(--rti-color-surface)`, `color: var(--rti-color-ink)`, `border: var(--rti-border-hairline) solid var(--rti-color-border)`, `border-radius: var(--rti-radius-md)`, `min-height: 44px`, hover `border-color: var(--rti-color-brand)` + `background-color: var(--rti-color-brand-soft)`.
- **Informational Card (`.rti-card`):** `background-color: var(--rti-color-surface)`, `border: var(--rti-border-hairline) solid var(--rti-color-border)`, `border-radius: var(--rti-radius-lg)`, `box-shadow: var(--rti-shadow-card)`, `padding: var(--rti-space-6)`.
- **Status Badge (`.rti-badge`):** `border-radius: var(--rti-radius-pill)`, `font-size: var(--rti-text-label-size)`, `font-weight: 600`, e.g., `background-color: var(--rti-color-info-soft)`, `color: var(--rti-color-info)` paired with text and icon.
- **Keyboard Focus State:** `:focus-visible { outline: var(--rti-focus-width) solid var(--rti-color-focus); outline-offset: var(--rti-focus-offset); }`.

---

## 4. Theme, Localization & Motion Behavior

### 4.1 Light & Dark Theme Persistence
- On first visit (no saved preference), the theme follows `(prefers-color-scheme: dark)`.
- An inline blocking script in `app/layout.jsx` reads `localStorage.getItem("rti_theme")` (validating `"light"` or `"dark"`) or falls back to `matchMedia("(prefers-color-scheme: dark)")` and sets `document.documentElement.dataset.theme` and `colorScheme` before first paint to prevent a bright/dark flash.
- Toggling the theme updates `data-theme`, persists `"light"` or `"dark"` in `localStorage` (`rti_theme`), and overrides OS inference for subsequent visits.
- The toggle is a `<button type="button">` with `aria-pressed` and an explicit localized `aria-label` describing the action/current state, usable in both themes and at `>= 44px` touch target on mobile.

### 4.2 English & Hindi Localization
- English (`en`) and Hindi (`hi`) are first-class languages backed by `lib/i18n.js` (`MESSAGES`, `statusLabel`, `outcomeLabel`, `slaLabelLocale`, `formatDateLocale`, `translateApiMessage`, `translateTimelineMessage`).
- No user-facing string is hard-coded in JSX.
- Devanagari text uses the local `Noto Sans Devanagari` fallback; mixed English IDs (e.g., `RTI-2026-00412`) use `--rti-font-mono` or `--rti-font-sans` cleanly.
- Never apply `letter-spacing` to Devanagari, never use all-caps/small-caps for labels, and never fix card heights to English copy—cards and navigation must wrap cleanly when Hindi phrases are longer.

### 4.3 Motion & Reduced Motion
- Framer Motion is used for: (1) one-time hero entrance (`700ms`), (2) staggered entrance of the illustrative RTI story cards (`~1000ms` sequence), and (3) a single purposeful request-progress sequence.
- Under `@media (prefers-reduced-motion: reduce)` and Framer Motion `useReducedMotion()`, all elements render immediately in their final resting positions with zero motion.
- No scroll-reveal animations on every section, no continuous unpausable loops, no carousels, no timed tabs, and no parallax.

---

## 5. Whole-Product Surface & Component Recipes

### 5.1 Product Surfaces
- **Public Site (`/`, `/track`, `/login`, `/register`):** Spacious editorial rhythm (`--rti-section-py-spacious` / `--rti-section-py`), clear simulation notice, plain-language RTI explanations, and `Example` / `Illustrative` synthetic workflow previews.
- **Citizen Workspace (`/dashboard/citizen` — future restyle):** Low-density overview with a prominent `File a request` primary action, status summary cards, next-action callout, inline plain-language legal explanations, readable request list/detail, timeline, notifications, and first-appeal entry.
- **PIO / Officer Workspace (`/dashboard/officer` — future restyle):** Task-first queue prioritizing due/overdue cases (never by color alone—paired with `Overdue` / `Due in 24h` badges and icons), status filters, source document attachments, advisory AI draft panel, manual response composer, statutory decision record, and audit timeline.
- **FAA Workspace (`/dashboard/faa` — future restyle):** Appeal queue with statutory 30/45-day deadline indicators, late-filing admission/rejection controls, original request + PIO decision context pane, and reasoned order controls visually separated from read-only context.
- **Admin Workspace (`/dashboard/admin`, `/dashboard/admin/authorities` — future restyle):** Denser operational layout with metric cards, assignment controls, authority/department CRUD tables, and future reporting views. Minimum font size (`14px` table cells, `16px` body) and `44px` mobile touch targets remain mandatory.

### 5.2 Shared Component Recipes & Interaction States
All interactive components must define `default`, `hover`, `focus-visible`, `active`, `selected`, `disabled`, `loading`, `empty`, `error`, `success`, `warning`, and `overdue` states using `--rti-*` tokens:
- **Buttons (`primary`, `secondary`, `quiet`):** `44px` min height; `disabled` at `opacity: 0.55` with `cursor: not-allowed`; `loading` shows inline spinner + disabled state.
- **Forms & Inputs:** `1px solid var(--rti-color-border)` on `--rti-color-surface`; `16px` input text to prevent mobile zoom; visible `<label>` above every control; field-level error text in `--rti-color-danger` below the field with `aria-invalid="true"`.
- **Metric Cards & Data Tables:** Surface background, hairline border, `16px` padding; table headers use `--rti-color-surface-muted` with `14px` semibold labels; rows wrap into cards or horizontal-safe containers on mobile without clipping.
- **Filters & Search:** Inline bar using `--rti-radius-md` controls; active filter chips use `--rti-color-brand-soft` + `--rti-color-brand`.
- **Request Timeline & Appeal Queue:** Vertical connected track with `1px` `--rti-color-border` rail and semantic status nodes (`success`, `info`, `warning`, `danger`); each item shows date/time, actor/role, and localized event text.
- **Alerts, Empty, Loading & Error States:** Paired `*-soft` surface + `1px` border + semantic icon + clear action/retry; never display raw stack traces or database errors.
- **Dialogs & Modals:** Rendered at `--rti-z-modal` (`50`) on `--rti-color-surface` with `--rti-shadow-raised`, `Escape` to close, visible close button (`44x44px`), and backdrop click dismiss.
- **FAQ Disclosures:** Native `<button type="button" aria-expanded aria-controls>` rows inside `.rti-card` with `>= 44px` hit area and clear focus ring.

### 5.3 Data Visualization Rules (Role Dashboards)
- **Palette:** Use `--rti-color-brand` (cobalt) for the primary data series, `--rti-color-accent` (marigold) and `--rti-color-coral` (coral) only for supporting comparison categories, and semantic tokens (`success`, `warning`, `danger`, `info`) strictly when representing those exact statuses.
- **Dark mode:** Charts must switch dynamically to the `[data-theme="dark"]` token values.
- **Constraints:** No 3D charts, no obscuring gradients, no multi-slice pie charts, no fake trend arrows, and no decorative chart junk. Always label what is counted, the time range/filter, whether data is live or simulated, an accessible title/summary, and a paired table/list equivalent. The public landing page must not show fabricated analytics.

---

## 6. Navigation Shells & Role Maps

### 6.1 Public Header & Footer
- **Desktop:** Brand mark + `RTI One`, `Track request` (`/track`), `How it works` (`/#how-it-works`), `Language` (`EN` / `हिन्दी`), `Theme` toggle (`Light` / `Dark`), and `Sign in` / `File a request` (or `Dashboard` + `Sign out` when signed in).
- **Mobile (`< 640px`):** Brand mark, compact theme/language controls, and a single clearly labeled menu button (`>= 44px`) opening an accessible drawer (`--rti-z-overlay`) with `>= 44px` navigation rows.

### 6.2 Authenticated Shell
- Desktop top bar / sidebar with role badge (`Citizen`, `PIO`, `FAA`, `Admin`), primary workspace links, language toggle, theme toggle, and `Sign out`.
- On tablet/mobile, collapses into an accessible menu drawer while keeping the current role label and primary action visible. Citizens never see officer, FAA, or admin navigation links.

### 6.3 Route & Audience Map

| Audience | Existing Routes | Future Routes (Do Not Link Yet) |
|---|---|---|
| **Public Visitor** | `/` (Landing), `/track` (Track application), `/login`, `/register` | `/guide` (RTI guide), `/privacy` (Privacy policy) |
| **Citizen** | `/dashboard/citizen`, `/track` | `/guide`, `/privacy` |
| **PIO / Officer** | `/dashboard/officer` | `/dashboard/officer/archive` (Future) |
| **FAA** | `/dashboard/faa` | `/dashboard/faa/orders` (Future) |
| **Admin** | `/dashboard/admin`, `/dashboard/admin/authorities` | `/dashboard/admin/analytics` (Future reporting/analytics) |
