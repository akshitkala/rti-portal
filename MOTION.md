# RTI One motion system

## Principles

- Motion explains interaction state and preserves the existing warm-paper, ink, cobalt, lime, and coral theme.
- Keep the citizen and staff workspaces immediate. Dense queues, forms, AI output, and error states remain static unless their existing workflow already supplies a state change.
- Use CSS and the existing design tokens. Do not add an animation dependency or turn server pages into client components.
- Effects only use transform and opacity. Content starts visible; scroll reveal only moves a section after it is already visible.
- Reduced motion removes movement, loops, and transitions. Focus styles, semantics, and behavior remain unchanged.

## Tokens and primitives

Use the installed `motion` package through `motion/react`, with `LazyMotion` + `domAnimation` in `components/motion-provider.jsx`. Shared timings live in `lib/motion-tokens.js`: `120ms` for control feedback and `320ms` for data bars. `MotionConfig reducedMotion="user"` follows the OS setting.

- Landing headline: brief fade and rise; it remains visible during the entrance.
- Shared UI button: 0.97 scale while pressed.
- Shared UI input: 1.005 scale while focused, with the existing focus ring.
- Case timelines, citizen status bars, and admin workload/chart bars: grow from zero with `scaleX`; milestone markers, values, and labels remain in place.
- Existing skeleton and accordion styles remain in place.

## Screen plan (Playwright inventory #1–#45)

| # | Screen/state | Motion |
|---:|---|---|
| 1 | Landing | Restrained control feedback; reveal primitive reserved for a few public sections. No parallax or autoplay. |
| 2 | Privacy | Standard links and controls only. |
| 3 | Tracking empty | Static form; focus remains visible. |
| 4 | Tracking not found | Static, clear error. |
| 5 | Login | Button press and input focus only. |
| 6 | Registration | Button press and input focus only. |
| 7 | Login modal | Existing dialog focus behavior; no exit animation. |
| 8 | Registration modal | Existing dialog focus behavior; no exit animation. |
| 9 | Dashboard dispatcher | No motion; redirects stay immediate. |
| 10 | Citizen journey | Case timeline and status bars grow once; labels and markers stay in place. |
| 11 | New RTI draft | No field or AI text animation. |
| 12 | Request validation | Static inline errors. |
| 13 | Request submission | Existing confirmation only; no delayed success state. |
| 14 | Citizen request list | No row entrance or reorder animation. |
| 15 | Citizen appeals | No row entrance or reorder animation. |
| 16 | Citizen documents | No row entrance. |
| 17 | Citizen request detail | Case timeline fill grows once; no detail transition delays reading. |
| 18 | Official response PDF | No motion. |
| 19 | Citizen privacy/IDOR state | No motion. |
| 20 | Officer decision desk | No queue-row entrance; control feedback only. |
| 21 | Officer urgent scope | No row entrance or reorder animation. |
| 22 | Officer paused scope | No row entrance or reorder animation. |
| 23 | Officer transferred scope | No row entrance or reorder animation. |
| 24 | Officer closed scope | No row entrance or reorder animation. |
| 25 | AI draft review | No typing or streaming; draft remains immediately readable. |
| 26 | Decision validation | Static validation feedback. |
| 27 | APIO action | Control feedback only. |
| 28 | BPL action | Control feedback only. |
| 29 | Transfer action | Control feedback only. |
| 30 | Close action | Control feedback only. |
| 31 | FAA queue | No row entrance; selected case timeline fill grows once. |
| 32 | FAA hearings | No row entrance or schedule animation. |
| 33 | FAA issued orders | No row entrance. |
| 34 | FAA authority scoping | No motion. |
| 35 | FAA responsive and accessibility state | No motion. |
| 36 | Admin overview | No count-up; values stay available on first paint. |
| 37 | Admin overdue overview | Static deadline status. |
| 38 | Admin deadline check | Existing result state; no looping attention cue. |
| 39 | Admin triage | No row entrance or reorder animation. |
| 40 | Admin users | No table-row animation. |
| 41 | Admin audit | No row animation. |
| 42 | Admin appeals overview | No row animation. |
| 43 | Admin authorities | Control feedback only. |
| 44 | Admin departments | Control feedback only. |
| 45 | Global shell, responsive navigation, language and theme | Existing drawer transition and focus ring; reduced-motion rules apply. |

## Measurement record

Baseline reference: `PERF.md` records previous production JS totals per journey. The current numbers below are Next's production `First Load JS` report, so treat deltas as indicative rather than a byte-for-byte baseline. Motion was already installed; no new package was added.

| Route | Prior JS total in `PERF.md` | Current First Load JS | Indicative delta |
|---|---:|---:|---:|
| `/` | 172 KB | 177 KB | +5 KB |
| `/track` | 172 KB | 182 KB | +10 KB |
| `/login`, `/register` | — | 172 KB | — |
| `/privacy` | — | 139 KB | — |
| `/dashboard/citizen` | 190 KB | 190 KB | 0 KB |
| `/dashboard/officer` | 186 KB | 190 KB | +4 KB |
| `/dashboard/faa` | 176 KB | 179 KB | +3 KB |
| `/dashboard/admin` | 179 KB | 137 KB | −42 KB |
| `/dashboard/admin/authorities` | 176 KB | 134 KB | −42 KB |

The production build reports `103 KB` shared First Load JS; the largest indicative increase is `10 KB`, below the brief's ~15 KB ceiling. The existing perf guard passed warm production checks: `/` TTFB 5ms / DOM interactive 27ms; `/track` 4ms / 30ms; citizen 895ms; officer 837ms; FAA 876ms. A first cold citizen request took 12.2s while MongoDB connected, then the warm run passed. The guard does not collect LCP, CLS, or INP, and `PERF.md` has no prior values for them, so those remain unmeasured.

Verification: production build passed in `.rti-next-build`; lint passed with existing hook/font/image warnings. The reduced-motion interaction test passed, including a check that the case-line bar is at its final value without animation. After the broader motion update, the prior Playwright run was 30/32: all role and workflow screens passed; two separate error/loading-state tests failed because one `getByRole("alert")` matched the route announcer as well, and the admin skeleton expectation was not found. Those tests are in-progress workspace changes and were left untouched.

## Skipped effects and reason

- Route progress bar, count-up cards, deadline rings, queue row motion, and AI typing are skipped to keep task screens immediate and prevent layout movement.
- Parallax and auto-play loops are skipped to keep the portal calm and honor reduced motion.

## Questions for owner

None. The safest option for the unspecified interaction details is restrained control feedback and static work content.
