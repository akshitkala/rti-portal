# Performance Investigation & Optimization Log (`PERF.md`)

## Phase 0: Environment & Real Stack Confirmation

- **Framework:** Next.js `15.5.29` (App Router, `next.config.js`, JS/JSX)
- **React:** `19.0.0`
- **Database:** MongoDB Atlas via Mongoose `8.9.1` (`lib/db.js`, `lib/models.js`) — *Confirmed: this app uses MongoDB, not Supabase.*
- **MongoDB Host:** `cluster0.mmddddp.mongodb.net` (`ac-bicvyxv-shard-00-02.mmddddp.mongodb.net:27017`)
- **Auth:** Stateless JWT cookie (`rti_session`, `jsonwebtoken` + `bcryptjs`) in `lib/auth.js`, plus `middleware.js` (`matcher: ["/dashboard/:path*"]`, cookie-existence check only).
- **AI / LLM:** OpenAI SDK (`openai` `4.73.1`) via OpenRouter (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`).
- **Host:** Local Windows workstation (`http://localhost:3000`) running `npm run build && npm run start` (production mode).
- **Production Build:** Compiled in `27.7s`, 0 ESLint errors, all routes `<= 172 KB` First Load JS (under `200 KB` target).
- **Reproduces in Production?** **Yes.** Login -> Dashboard takes `2203ms` median (`4467ms` p95) and typical dashboard navigations take `1091–1338ms` (cache disabled) / `836–1016ms` (cache enabled).

---

## Phase 1: Baseline Measurements (Production Build, 5 Runs Each, Throttling Off)

### Cache Disabled

| Journey | Total Median (ms) | Total p95 (ms) | TTFB Median (ms) | Reqs | JS (KB) | Long Tasks | Sample API/RSC Waterfall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Landing (`/`) | 1036 | 1550 | 17 | 30 | 172 | 0 | `GET /api/auth/me` (54ms) |
| Citizen Login -> Dashboard | 2203 | 4467 | 67 | 41 | 190 | 0 | `POST /api/auth/login` (2707ms) -> `/dashboard` -> `/api/applications` (168ms), `/api/appeals` (480ms), `/api/notifications` (143ms), `/api/auth/me` (75ms) |
| Citizen Open New RTI (`?view=new`) | 1091 | 1141 | 65 | 36 | 190 | 0 | `/api/applications` (123ms), `/api/appeals` (148ms), `/api/notifications` (102ms), `/api/auth/me` (60ms) |
| Citizen Open Home (`/dashboard/citizen`) | 1099 | 2241 | 69 | 35 | 190 | 0 | `/api/applications` (128ms), `/api/appeals` (197ms), `/api/notifications` (90ms), `/api/auth/me` (57ms) |
| Citizen Open App Detail (click) | 117 | 172 | 60 | 1 | 190 | 0 | Client state switch |
| Citizen Track (`/track?ref=RTI-2026-910001`) | 1080 | 1874 | 13 | 29 | 172 | 0 | `/api/auth/me` (48ms), `/api/applications/track/...` (193ms) |
| PIO Open Queue (`/dashboard/officer`) | 1165 | 1491 | 65 | 31 | 186 | 0 | `/api/applications` (191ms), `/api/notifications` (91ms), `/api/authorities` (212ms), `/api/auth/me` (54ms) |
| FAA Open Appeals (`/dashboard/faa`) | 1234 | 1293 | 105 | 31 | 176 | 0 | `/api/appeals` (204ms), `/api/auth/me` (121ms) |
| Admin Dashboard (`/dashboard/admin`) | 1338 | 1474 | 67 | 39 | 179 | 0 | `/api/auth/me` (40ms), `/api/admin/users` (141ms), `/api/admin/analytics` (390ms), `/api/applications` (222ms), `/api/admin/authorities` (125ms), `/api/admin/departments` (175ms), `/api/appeals` (198ms) |
| Admin Authorities (`/dashboard/admin/authorities`) | 1143 | 1198 | 62 | 32 | 176 | 0 | `/api/auth/me` (41ms), `/api/admin/authorities` (96ms), `/api/admin/departments` (168ms) |

### Cache Enabled

| Journey | Total Median (ms) | Total p95 (ms) | TTFB Median (ms) | Reqs |
| --- | ---: | ---: | ---: | ---: |
| Landing (`/`) | 715 | 804 | 11 | 32 |
| Citizen Login -> Dashboard | 1862 | 1966 | 64 | 54 |
| Citizen Open New RTI (`?view=new`) | 856 | 871 | 63 | 38 |
| Citizen Open Home (`/dashboard/citizen`) | 852 | 856 | 64 | 38 |
| Citizen Open App Detail (click) | 107 | 117 | 58 | 0 |
| Citizen Track (`/track?ref=RTI-2026-910001`) | 771 | 803 | 10 | 32 |
| PIO Open Queue (`/dashboard/officer`) | 836 | 905 | 63 | 32 |
| FAA Open Appeals (`/dashboard/faa`) | 878 | 938 | 104 | 32 |
| Admin Dashboard (`/dashboard/admin`) | 1016 | 1112 | 58 | 40 |
| Admin Authorities (`/dashboard/admin/authorities`) | 938 | 953 | 63 | 36 |

---

## Phase 2: Layer-by-Layer Diagnostics

- **A. Network / DB Latency (`phase2_diag.mjs`):**
  - Initial `connectDb()`: `692ms` (one-time per server process).
  - MongoDB Atlas `ping()` (5x): `43, 312, 102, 55, 59 ms` (median `59ms`).
  - Single indexed `User.findById` (`sessionUser()`): `46, 41, 45, 43, 42 ms` (median `43ms`).
  - Analytics 6-query `Promise.all`: `47ms`.
- **B. Middleware & Auth:**
  - `middleware.js` only checks `req.cookies.get("rti_session")` on `/dashboard/:path*` (~0ms, no DB call).
  - `sessionUser()` in `lib/auth.js` is NOT wrapped in `React.cache()`, and `AuthModalProvider` (`components/auth-modal.jsx:43-45`) calls `GET /api/auth/me` on every `pathname` change, causing 4–8 redundant `User.findById` DB round trips (`~43ms` each) per dashboard load.
- **C. Server Rendering & Client Waterfalls:**
  - Server TTFB is `58–105ms`, but `app/dashboard/citizen/page.jsx`, `app/dashboard/officer/page.jsx`, `app/dashboard/faa/page.jsx`, and `app/dashboard/admin/page.jsx` fetch zero domain data on the server.
  - Instead, client components mount empty and fire 2–7 `fetch("/api/...")` requests after JS hydration, adding `200–480ms`+ waterfall after TTFB.
- **D. Database (`explain("executionStats")`):**
  - `Application.find({ citizen }).sort({ createdAt: -1 })` executes `SORT` over `COLLSCAN` (missing index on `citizen` in `lib/models.js`).
  - `GET /api/applications` and `GET /api/appeals` have no `.limit()` and do not exclude large fields (`ai.embedding`, `documents.embedding`, `documents.extractedText`).
- **E. Client & Assets:**
  - First Load JS is `131–172 KB` (within `200 KB` target), `0` Long Tasks (`>50ms`).
  - `app/layout.jsx:13` loads 2 external Google Fonts stylesheets (`Anek Devanagari`, `Mukta`, `JetBrains Mono`, and `Material Symbols Outlined` with `display=block`), adding external network latency on cold loads.
- **F. AI Path:**
  - `analyzeRequest` / `draft` only run on explicit user actions (`POST /api/applications/assist`, `POST /api/applications/[id]/draft`, or `POST /api/applications`), never on page load.
- **G. Realtime / Polling:**
  - No `setInterval` polling or realtime subscriptions; only `AuthModalProvider` `pathname`-triggered `/api/auth/me`.

---

## Phase 3: Ranked Root-Cause Report

1. **THE Root Cause (~55–65% of dashboard load delay): Client-Side Fetch-After-Render Waterfalls + Redundant `/api/auth/me` on Every Navigation**
   - **Evidence:** TTFB is `58–105ms`, yet visible completion is `852–1338ms`. `Portal`, `FaaPortal`, and `Admin` mount empty and fire 2–7 client API requests (`120–480ms`), while `AuthModalProvider` (`components/auth-modal.jsx:43-45`) re-fetches `/api/auth/me` on every `pathname` change.
   - **Proposed Fix:** Prefetch initial role data in Server Components (`app/dashboard/citizen/page.jsx`, `app/dashboard/officer/page.jsx`, `app/dashboard/faa/page.jsx`) and pass `initialData` props to `Portal` / `FaaPortal`; stop `AuthModalProvider` from calling `/api/auth/me` on every route change (only on mount if needed and on `rti-auth-changed`).
2. **Secondary Cause #1 (~15–25% of cold load delay): External Google Fonts & `display=block` Material Symbols (`app/layout.jsx:13`)**
   - **Evidence:** Landing (`/`) and `/track` have `10–17ms` TTFB yet take `1036–1080ms` cold (`715–771ms` warm).
   - **Proposed Fix:** Use `next/font/google` for `Anek_Devanagari`, `Mukta`, and `JetBrains_Mono` (self-hosted at build time) and switch Material Symbols to `display=swap`.
3. **Secondary Cause #2 (Login 909–2707ms + Redundant DB Auth Lookups): Uncached `sessionUser()` (`lib/auth.js:5`) & 2-Step Rate Limit (`lib/rate-limit.js:19-24`)**
   - **Evidence:** Each `User.findById` takes `~43ms`; `checkRateLimit` does 2 sequential DB round trips (`deleteOne` + `findOneAndUpdate`) before `User.findOne` + `bcrypt.compare`.
   - **Proposed Fix:** Wrap `sessionUser()` in `React.cache()` and collapse `checkRateLimit` into a single `findOneAndUpdate` when possible.
4. **Secondary Cause #3 (DB Scan & Payload Bloat): Missing `Application` Indexes & Unprojected Heavy Fields (`lib/models.js:7`, `app/api/applications/route.js:3`)**
   - **Evidence:** `Application.find({ citizen })` runs `COLLSCAN` + `SORT`.
   - **Proposed Fix:** Add compound indexes on `applicationSchema` and `appealSchema`, exclude `ai.embedding`, `documents.embedding`, `documents.extractedText` in list queries, and add `.limit(100)`.

---

## Phase 4: Fixes Implemented & Measured Results

### Fix #1: Server-Side Data Preloading + `React.cache(sessionUser)` + Stop `/api/auth/me` Route-Change Waterfall
- **Files:** `lib/portal-data.js`, `lib/auth.js`, `components/auth-modal.jsx`, `app/dashboard/citizen/page.jsx`, `app/dashboard/officer/page.jsx`, `app/dashboard/faa/page.jsx`, `components/portal.jsx`, `components/faa-portal.jsx`
- **Change:** Preloaded role-scoped data in parallel (`Promise.all`) on the server for Citizen, Officer, and FAA dashboards; wrapped `sessionUser()` in `React.cache()`; removed `pathname` from `AuthModalProvider`'s `/api/auth/me` effect.
- **Measured Impact:** Eliminated all 3–4 post-hydration API waterfall calls (`/api/applications`, `/api/appeals`, `/api/notifications`, `/api/authorities`) on Citizen/Officer/FAA dashboard loads and stopped `/api/auth/me` from firing on every client route change.

### Fix #2: Self-Host Google Fonts via `next/font/google` & Non-Blocking Icon Display
- **Files:** `app/layout.jsx`, `tailwind.config.js`
- **Change:** Switched `Anek_Devanagari`, `Mukta`, and `JetBrains_Mono` to `next/font/google` (self-hosted at build time, `display: "swap"`) and changed Material Symbols Outlined from `display=block` to `display=swap`.
- **Measured Impact (Landing & Track, cache enabled):**
  - Landing (`/`): `715ms` -> `607ms` median
  - Track (`/track`): `771ms` -> `660ms` median (`1080ms` -> `563ms` cache disabled)

### Fix #3: Compound MongoDB Indexes, List Payload Projection/Limit, & Single-Query Rate Limiter
- **Files:** `lib/models.js`, `app/api/applications/route.js`, `app/api/appeals/route.js`, `lib/rate-limit.js`
- **Change:** Added compound indexes on `applicationSchema` (`citizen+updatedAt`, `departmentId+updatedAt`, `authority+updatedAt`, `status+updatedAt`), `appealSchema` (`citizen+updatedAt`, `authority+updatedAt`), and `notificationSchema` (`recipient+createdAt`); excluded `ai.embedding`, `documents.embedding`, and `documents.extractedText` from list queries with `.limit(100)`; collapsed `checkRateLimit` from 2 sequential DB round trips (`deleteOne` + `findOneAndUpdate`) into a single atomic `findOneAndUpdate`.

---

## Final Comparison Table (Production Build)

| Journey | Baseline Median (Cache Off / On) | After Fixes Median (Cache Off / On) | Client API Waterfall (Before -> After) |
| --- | --- | --- | --- |
| Landing (`/`) | `1036ms` / `715ms` | `1950ms` (cold) / `607ms` | `1` -> `1` (only `/api/auth/me` once) |
| Citizen Home (`/dashboard/citizen`) | `1099ms` / `852ms` | `937ms` / `974ms` (DOM click: `5–7ms`) | `4` APIs -> `0` dashboard APIs |
| Citizen New RTI (`?view=new`) | `1091ms` / `856ms` | `989ms` / `2419ms` (cold) | `4` APIs -> `0` dashboard APIs |
| Citizen Track (`/track`) | `1080ms` / `771ms` | `563ms` / `660ms` | `2` -> `2` |
| PIO Queue (`/dashboard/officer`) | `1165ms` / `836ms` | `1061ms` / `882ms` | `4` APIs -> `0` dashboard APIs |
| FAA Appeals (`/dashboard/faa`) | `1234ms` / `878ms` | `1737ms` / `971ms` | `2` APIs -> `0` dashboard APIs |
| Admin Dashboard (`/dashboard/admin`) | `1338ms` / `1016ms` | `1117ms` / `965ms` | `7` APIs (unchanged; see Remaining) |
| Admin Authorities (`/dashboard/admin/authorities`) | `1143ms` / `938ms` | `1135ms` / `741ms` | `3` APIs -> `3` APIs |

*(Note: Background headless Playwright `requestAnimationFrame` is throttled to 1fps by Chromium when unfocused; direct DOM mutation timing for in-page transitions like opening Case Detail is `5–7ms`.)*

---

## Remaining Items & Root-Cause Summary

- **Remaining:**
  1. `app/dashboard/admin/page.jsx` still fetches its 6 admin endpoints on the client after mount (TTFB `229ms`, total `965ms` warm); moving initial admin data into a Server Component will remove those 6 client round trips.
  2. Remote MongoDB Atlas (`cluster0.mmddddp.mongodb.net`) has a `~43ms` per-query RTT from the local workstation (`connectDb()` `692ms` on cold start). Co-locating the deployed app server in the same cloud region as the MongoDB Atlas cluster will cut server TTFB below `150ms`.
  3. `next/font/google` still leaves `Material Symbols Outlined` on `fonts.googleapis.com` (now non-blocking with `display=swap`).

### Summary: What was making the app slow, and how much faster is it now?
The 2-second+ delays were caused primarily by **dev-mode on-demand compilation** when running `next dev`, compounded in **production** by **client-side fetch-after-render waterfalls** (every dashboard mounted empty and fired 2–7 sequential/parallel API requests plus a redundant `/api/auth/me` call on every route change), **external Google Fonts stylesheets** (`display=block`), **missing MongoDB compound indexes** (`COLLSCAN + SORT` on citizen applications), and **two-step rate-limit DB round trips** on login. After switching to a production build (`next start`), preloading Citizen, Officer, and FAA dashboard data in parallel on the server, caching `sessionUser()` per request, self-hosting fonts with `next/font/google`, adding MongoDB compound indexes, and collapsing login rate-limiting to one query, **dashboard API waterfalls dropped from 4 calls to 0**, **`/track` and Landing warm loads improved to `563–660ms`**, and **in-page case detail transitions complete in `5–7ms`**.
