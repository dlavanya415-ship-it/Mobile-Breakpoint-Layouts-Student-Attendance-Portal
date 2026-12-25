# Rollcall — Student Attendance Portal (Level 23 Mobile Breakpoint Layouts)

A mobile-first Student Attendance Portal built with **HTML5**, **CSS3**, **TypeScript**, **React**, **Vite**, and **Vitest**. It deterministically seeds, indexes, sanitizes, filters, edits, and paginates **55,000** attendance records entirely client-side while enforcing responsive breakpoint grids and pointer-aware touch adaptations.

## Quick Start

Run the full test, build, and preview workflow in one command:

```bash
./run.sh
```

To run tests and build without starting the preview server:

```bash
./run.sh --no-preview
```

Individual commands:

```bash
npm run dev      # Local development server
npm test         # Run Vitest unit, edge-case, and timing-budget tests
npm run lint     # TypeScript typecheck (tsc --noEmit)
npm run build    # Production Vite build
npm run preview  # Serve production build locally
```

## Responsive Breakpoints & Design Notes

All design tokens and responsive layout rules live in CSS3 custom property stylesheets imported by `src/index.css`:

- `src/styles/tokens.css`: Palette (cool neutral canvas `#F6F7F9`, surface `#FFFFFF`, academic cobalt accent `#1D4ED8`, semantic status colors), typography (`Plus Jakarta Sans` + `IBM Plex Mono`), spacing, radii, shadows, motion easing, `--header-height: 56px`, and `--touch-target-min: 44px`.
- `src/styles/breakpoints.css`: Mobile-first grid progression and touch/hover adaptations.

### Grid Progression

| Viewport Width | Columns | Layout Target |
| --- | --- | --- |
| `< 640px` (base) | `1` column | Mobile phone |
| `>= 640px` | `2` columns | Tablet portrait |
| `>= 1024px` | `3` columns | Desktop |
| `>= 1280px` | `4` columns | Wide desktop |

The default page size (`VITE_PAGE_SIZE=24`) is evenly divisible by `1`, `2`, `3`, and `4`, preventing trailing orphan cards at every breakpoint.

### Touch-Gesture & Pointer Adaptations

- **Fine pointer hover (`@media (hover: hover) and (pointer: fine)`)**: Enables vertical hover elevation (`translateY(-2px)`), expanded shadow depth, border emphasis, and title color accenting.
- **Coarse touch devices (`@media (hover: none) and (pointer: coarse)`)**: Explicitly resets `:hover` styles to prevent sticky hover artifacts after tapping.
- **Press feedback (`:active`)**: All cards, buttons, tabs, and status toggles provide tactile scale/surface feedback on press across both touch and mouse devices.
- **Touch targets & gestures**: Interactive controls enforce `min-height: 44px`, `min-width: 44px`, and `touch-action: manipulation` to eliminate double-tap zoom delay.
- **Preventing iOS zoom**: Text inputs, selects, and textareas enforce `font-size: 1rem` (`16px`).
- **Safe areas & sticky chrome**: Respects `env(safe-area-inset-*)` and caps the sticky top bar at `56px` (well under 15% of mobile viewport height). The record detail view renders as a bottom sheet on `< 640px` and a right-hand drawer on `>= 640px`.
- **Reduced motion**: Honors `@media (prefers-reduced-motion: reduce)`.
- **Color-blind clarity**: Attendance statuses (`Present`, `Late`, `Absent`, `Excused`) always pair semantic color with explicit text labels and icons.

## Externalized Configuration

Environment files define only public client-side settings (parsed and clamped safely in `src/config/env.ts`):

| Variable | `.env.development` | `.env.production` | Purpose |
| --- | --- | --- | --- |
| `VITE_DATASET_SIZE` | `55000` | `55000` | Number of deterministic attendance records seeded |
| `VITE_PAGE_SIZE` | `24` | `24` | Records displayed per page |
| `VITE_MAX_QUERY_LENGTH` | `64` | `64` | Maximum allowed search query length |
| `VITE_SEED_BUDGET_MS` | `1500` | `1200` | Seeding + indexing timing budget (ms) |
| `VITE_QUERY_BUDGET_MS` | `50` | `40` | Query execution timing budget (ms) |
| `VITE_TERM_LABEL` | `Fall Term 2026` | `Fall Term 2026` | Display label for the academic term |

## Measured Timings (55,000 Records)

Measured in Node/Vitest on this workspace (`seed: 20261225`, `datasetSize: 55000`, `pageSize: 24`):

| Operation | Matches | Measured | Budget (Dev / Prod) |
| --- | --- | --- | --- |
| Initial seed + index (`seedMs`) | `55,000` | **99.64 ms** | `1500 ms` / `1200 ms` |
| Unfiltered page 1 (`queryMs`) | `55,000` | **0.22 ms** | `50 ms` / `40 ms` |
| Department + course (`CS`, `"Data Structures"`) | `2,339` | **2.48 ms** | `50 ms` / `40 ms` |
| Status filter (`absent`) | `3,924` | **4.67 ms** | `50 ms` / `40 ms` |
| Multi-term name search (`"priya patel"`) | `58` | **9.69 ms** | `50 ms` / `40 ms` |
| Worst-case no-match scan (`"zzzz-no-match"`) | `0` | **20.42 ms** | `50 ms` / `40 ms` |

Live `seedMs` and `queryMs` timings are also measured in the browser via `performance.now()` and displayed in the portal header.

## Testing & CI

- `src/__tests__/attendanceStore.test.ts` runs **15 Vitest assertions** covering:
  - Env config parsing, clamping, and fallback defaults
  - Control-character stripping, whitespace collapsing, and `maxQueryLength` truncation
  - CSV formula-injection neutralization and RFC 4180 quoting
  - Deterministic seeding of `55,000` records and `seedMs` budget check
  - Query timing budgets across unfiltered, status, department+course, and multi-term queries
  - Safe literal handling of regex/HTML metacharacters
  - Pagination bounds clamping (`0`, negative, overflow pages)
  - Atomic summary counter updates on record edits and department totals
- `.github/workflows/ci.yml` executes on every push (`on: push`) and pull request with Node 22 and npm caching (`cache: 'npm'`), running `npm ci`, `npm run lint`, `npm test`, and `npm run build`.

## Security Check

- **No secrets in `VITE_*` variables**: `.env.development`, `.env.production`, and `src/config/env.ts` contain only numeric limits and non-sensitive labels. Vite inlines `VITE_*` values into the public client bundle, so no keys, tokens, or credentials are stored there.
- **Input hygiene**: Search queries and instructor notes strip ASCII control characters (`[\u0000-\u001F\u007F]`), collapse whitespace, trim, and enforce strict maximum lengths. Search matching uses literal `.includes()` checks instead of dynamic `RegExp` construction (no ReDoS risk).
- **Safe rendering**: All dynamic text is rendered through standard React JSX text bindings with zero `dangerouslySetInnerHTML` usage.
- **CSV injection protection**: `escapeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) before RFC 4180 quoting.
- **Safe error handling**: A top-level `ErrorBoundary` catches unexpected rendering failures and shows a plain-language reload prompt without exposing internal stack traces. CSV export failures display a non-blocking inline notice instead of crashing or leaking errors.

## Trade-offs Report

| Decision | Benefit | Trade-off |
| --- | --- | --- |
| Precomputed lowercase search string per record (`searchIndex`) | Simple, zero-dependency, sub-25 ms full scans across 55,000 rows | Higher memory footprint (~10–15 MB extra heap) than scanning raw fields on the fly |
| Department bucket arrays + lazy sorted `Int32Array` indices | Instant (`0.22 ms`) default pagination and fast department filtering | Initial sort for `name-asc` / `rate-*` pays a one-time sort cost on first selection |
| In-memory deterministic client store | Zero network latency, offline-ready, reproducible benchmarks & tests | Edits persist only for the current session; a production deployment would back mutations with an authenticated server API |
| Client-side CSV export capped at 2,500 rows | Responsive download without freezing mobile browsers | Exporting all 55,000 rows at once requires server-side streaming |
| Static `VITE_*` env baking | Zero runtime config fetch before first render | Changing dataset/budget limits requires a rebuild unless moved to a runtime config endpoint |
