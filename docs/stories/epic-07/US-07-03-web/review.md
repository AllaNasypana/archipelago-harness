---
artifact_type: review
story: US-07-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T17:21:05Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-web — Review

## Verdict

PASS — every check passes, every AC has a passing automated test, and there are no findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 11 replayed from the cache; api 3781 tests, web 14056 tests; web lint 3 warnings, none in a file of this story |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `pnpm --filter @archipelago/web test:browser` | 0 | 87 passed in Chromium, Firefox and WebKit, 9 of them of this story; against the `pnpm dev` already running from this repository's `apps/web` |
| `node scripts/pattern-check.mjs b7d9068` | 1 | six §9 lines, all table cell classes in `focus-goals-section.tsx`. The exception holds: 09-styles, data tables, keeps "Column widths, paddings and hide classes" in the table's JSX; §9a prescribes `text-left font-normal` for the row header; the alignment of the others is that of the delivered `comparison-table.tsx`. No §8, comment or lint line |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines |
| SHA-256 of the 10 files in `tests.md` | - | all equal; no test repaired |

## AC coverage

Paths are under `apps/web/`; `gate/` is `src/features/analytics/components/dashboard-gate/`.

| AC | Test | Passing |
| --- | --- | --- |
| 1 | `gate/focus-goals-section.spec.tsx` (AC-1 block); `gate/index.spec.tsx`, "draws the Focus Goals after the comparison"; `app-shell-messages.spec.ts`; `e2e/no-horizontal-scroll.browser-spec.ts`, "Dashboard Focus Goals show every value once at every width" (en, uk) | yes |
| 2 | `gate/focus-goals-section.spec.tsx` (AC-2 block) | yes |
| 3 | `gate/dashboard-sections.spec.tsx`, "DashboardSections Focus Goals (AC-3)", and the existing version-choice and re-read cases | yes |
| 4 | `gate/focus-goals-section.spec.tsx` (AC-4 block); `e2e/dashboard.browser-spec.ts`, "keyboard path from the comparison through the Focus Goals" | yes |
| 5 | `gate/index.spec.tsx`, existing no-plan cases: no table on the page | yes |
| 6 | `dashboard-fallback/index.spec.tsx`; `get-dashboard.spec.ts`, two accepted rows and nine refused; existing failed-read case of `gate/index.spec.tsx` | yes |

## Findings

None.

## Promote

`P1` — `docs/architecture/module-map.md`, web features, replace the `analytics` row with:

| `analytics` | Alignment Dashboard `/dashboard` (US-07-01-web, US-07-02-web, US-07-03-web): `?period=current\|previous` (current without it) in one Zod schema, an invalid value replaced by the bare URL with no api call; `requireDashboard` (`React.cache`, `server-only`) reads `GET /analytics/dashboard` (`lib/api/get-dashboard.ts`) once for all gates of a render, `null` = Load error; every part that waits for that read sits in `PeriodBoundary`, a `<Suspense>` keyed by the period; Current week badge, the api's date range, period pills and the Summary Cards ("—" with the reason without a plan or without time); the Attention Comparison under them: Planned, Actual and the api's Δ per Focus Goal, the Unplanned Attention row and the Total, Needs Review by the Planned sum only (D-07-08); the Focus Goals table under it: each Goal of the chosen version with its Project, Priority, at most one state badge, the week's and the all-time minutes as durations and the manual Progress, the name linking to Goal Details, not drawn without a plan; both versions are rendered on the server and `DashboardSections` holds the Current / Original choice (page state, Current after a period change, kept over a page re-read of the same week) for every section that follows the version; without a plan two disabled pills and a text; `PlanLinkGate` in the header links to that week's plan through `weeklyFocusHref` of `focus` (Edit Plan, View Plan for a past week); the web computes no week, share or deviation, only the Planned sum; the segment layout holds the page column and the Unverified banner of `auth`; later Dashboard sections follow | delivered | EPIC-07, ADR-014, ADR-019, BR-025, BR-026, D71, D73, D74, D-07-06, D-07-07, D-07-08 |

No pattern topic or index line changes.

## For the human

- **Deviation from the plan, accepted:** the Progress cell uses `flex items-center justify-end gap-2` with a `w-10` percent instead of `inline-flex`. It matches the mockup and the right alignment in spec → Table.
- **Long values:** the browser check uses short names and 90-minute durations only. I measured a hand-written copy of the table's markup with the app's CSS (Chromium, `uk`, 100-character unbroken Goal and Project names, "12345 год 59 хв", the "Проєкт в архіві" badge) in cards of 240, 560, 432, 688 and 944 px at viewports of 320, 640, 768, 1024 and 1280 px. The card widths are my estimates of the real ones. The table fitted its card each time. This is a one-off probe, not a test in the repository.
- **To look at:** the section on `/uk/dashboard` near 768 px, where the name column is narrowest (about 135 px in that probe).
- The Previous Week with a plan is proven by component tests only, as the spec states: the BFF cannot plan a past week.
- Deferred to the epic's verification pass: 1 check(s), `tests.md` → Deferred manual checks.
