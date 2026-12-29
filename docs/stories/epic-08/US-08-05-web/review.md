---
artifact_type: review
story: US-08-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T17:23:29Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
verdict: PASS
---

# US-08-05-web — Review

## Verdict

PASS — every check passes, every AC is covered by a passing test, and F1, the one blocking finding of v1, is resolved. Two non-blocking findings.

Re-review of `implementation.md` v2: the checks were run again on the changed code.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0, 0 | clients generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 11 from the cache, web build executed; web 796 test files and api 180 passed; web lint 0 errors, 3 warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 414 passed in Chromium, Firefox and WebKit, against the running `pnpm dev` of this repository (its working directory checked). The six lines marked ✘ are the "fails inside signUp…" cases of `sign-up-failure.browser-spec.ts`, which are expected to fail |
| `node scripts/pattern-check.mjs c503044`, `--gate` | 0, 0 | nothing found |
| SHA-256 of the test files against `tests.md` | — | 8 of 8 match; no test repair, none recorded |
| v1, before the F1 fix, not repeated: own look at the section (temporary Playwright script outside the repository, Chromium) | — | ten Goals, one off, a cell of 1440: By goal at 320, 768 and 1280 px in `en` and `uk`, By day at 320 px in `en`. As the spec describes; see F2 |

## AC coverage

`SEC` = `weekly-attention-section.spec.tsx`, `GATE` = `week-review-gate.spec.tsx`, `WA` = `weekly-attention.browser-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-table.spec.ts`; SEC "By goal"; `theme.spec.ts` "grid step contrast"; WA "draws each cell of a row in its step…", "puts the name above its cells only below 640 px" | yes |
| AC-2 | `week-chart.spec.ts` "without a series"; `filter-chip/index.spec.tsx`; SEC "filter", "series"; GATE "leaves the cards, the comparison and Goal Progress…"; WA "keeps the colour of each series…", "reaches the pills…"; `reflection-week.browser-spec.ts` (Tab order) | yes |
| AC-3 | SEC "Select all"; GATE "leaves Select all disabled for a mark without a chip…", "removes with Select all also a mark without a chip"; WA "reaches the pills…" | yes |
| AC-4 | SEC "Other goals" (nine and ten Goals); `goal-table.spec.ts` "fits the scale again…" | yes |
| AC-5 | GATE "Weekly Attention filter" (each row of spec → State, focus, section gone); WA "keeps view and filter over a re-read…" | yes |
| AC-6 | SEC "with every series off" (both views) | yes |
| AC-7 | WA "fits 320 px in both views and with a filter" (`en`, `uk`), "fits 320 px with 2 / 9 Goals" | yes |

## Findings

`RF` = `apps/web/src/features/reflections/`.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking in v1, **resolved** | Readability, AGENTS.md §5.2 Simplicity | `RF/utils/goal-table.ts:28` | `Math.max(1, …)` guards a state that does not occur: every series has time in the week, no table is made when none is shown, and `cellStep` answers 0 before it divides. The spec's "At least 1 … because each has time in the week" states that fact, it does not ask for a guard. Behaviour was correct | Done in v2: the guard is gone, no test changed, and `toGoalTable` is still called only while a series is shown (`weekly-attention-content.tsx`) |
| F2 | non-blocking | Design | `RF/components/reflection-view/goal-grid.tsx` (from `sm`) | At a 768 px viewport with the sidebar open the name column is about 90 px: "Run a half marathon" takes three lines, and a word longer than the column breaks inside ("Dashboar-d"). It follows spec → The table; at 320 and 1280 px names have room | Owner's choice: keep, or stack the name above the cells up to a wider breakpoint (a change of AC-1) |
| F3 | non-blocking | Test design | `RF/utils/goal-table.spec.ts`, SEC | The grouping of 1440 in `en` and `uk`, the weekday heads and the refit without Other goals are asserted in the unit test and again in the component test. The second level shows only the wiring, and the spec asks for it | Optional: none needed; a later change may keep one of the two |

Checked, nothing to note: no other needless guard in the new files (`?? 0` and `?.` on indexed reads are required by `noUncheckedIndexedAccess`; the early return of `selectAll` keeps marks without a chip, AC-3); web-patterns §4 and §5 (view and filter are page state by epic §5.3; `useI18n` only). The two exceptions named in `implementation.md` hold (`.data-table` alone, spec → Shared table classes; changed table display with explicit roles, C1). State is per week: `ReflectionView` keys its `Suspense` by the week, so another week opens By day with every series. The diff adds no request, write, BFF route, log, cookie, token or dependency, so Security and Concurrency have no surface here; the client part gets only labels, minutes, dates and Goal IDs. Work per render is bounded by nine series and seven days. No Next.js API is added; both doc paths of the plan exist.

## Promote

**P1** — `apps/web/docs/patterns/09-styles.md`, data table: after "Column widths, paddings and hide classes stay in the table's JSX. (US-03-04-web)" insert

>   - A table of tiles inside a section card (Weekly Attention By goal) takes `.data-table` only, without `.data-table-card`, `.data-table-head` and `.data-table-row`: a frame, row rules or a row hover would compete with the colour of its cells. (US-08-05-web)

No new line for the index.

**P2** — `docs/design/README.md` → Foundations, Tables (C1; not a pattern): replace "The one exception is the Plan form below 400 px (EPIC-06): its parts change display and each carries its explicit table role." with

> The two exceptions are the Plan form below 400 px (EPIC-06) and Weekly Attention By goal below 640 px (EPIC-08): their parts change display and each carries its explicit table role.

**P3** — `docs/design/README.md` → EPIC-08, chart colours (drift): replace "The chart colours are not theme tokens yet: the eight Goal colours" with "The chart colours are tokens in `theme.css`: the eight Goal colours", and delete "The story that builds the chart adds them to `theme.css`."

**Module map**, `docs/architecture/module-map.md`, web features: replace the row `reflections` with

| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web, US-08-04-web, US-08-05-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; between the cards and the comparison, outside that choice, Weekly Attention By day, only for a week with time: the api's `weeklyAttention` in its order as a Recharts stacked bar per day, each day a button whose name has its times; eight Goals with their own `--chart-n` colour, the further ones as Other goals; a Goal name that repeats in the week is shown with its Project; its second view By goal is a table of the same minutes, and a chip per series (the legend) switches it off in both views of this section only: view and filter are page state, kept over a page re-read by Goal ID, back to By day with every series after a reload (US-08-05-web); last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; it does not import `analytics`; the web computes no week, share, deviation or change, and adds only the minutes of a day and of Other goals; the other parts of the week page and the finalization are later stories | delivered | EPIC-08, ADR-013, ADR-014, ADR-019, BR-024, BR-025, BR-026, BR-030, D59, D60, D62, D-08-10, D-08-11, D-08-12, D76, D-08-13, D-08-19 |

## For the human

For the gate:

- Look at `RF/hooks/use-week-filter.ts` (what is remembered and when) and `goal-grid.tsx` (the table that stacks below 640 px).
- Decide F2, or leave it.
- From spec → Open points, still for you: a switched-off Goal that moves into a shown Other goals counts again there; after a failed re-read, or one without time, the section comes back By day with every series; five digits in an Other goals cell (over 166 hours on one day) are wider than the cell, without a page scroll.
- The "No goal is selected." line is not announced to a screen reader; the pressed chip tells its own state (spec-review F6, not taken).
- The scale swatches look round, because `rounded-sm` with the project radius is close to half of 16 px; the class is the mockup's.
- `FilterChip` is generic but has one user. If another feature takes it, web-patterns §9 gets a line then.
- No deferred manual check in `tests.md`. The pass in real Safari is US-08-01-ops.
