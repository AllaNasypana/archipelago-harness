---
artifact_type: review
story: US-08-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T13:50:47Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-03-web — Review

## Verdict

PASS — every check passes, every AC has a passing test; two findings, both non-blocking.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`; the same for web | 0; 0 | clients generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, all replayed from the Turborepo cache for unchanged inputs; web 791 files, 14491 tests; api 180 files, 4005 tests; web lint 3 warnings, none in this story's files |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 passed |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` (whole suite, on the running `pnpm dev` of this repository) | 0 | 357 passed in Chromium, Firefox and WebKit; the 6 `✘` lines of `sign-up-failure.browser-spec.ts:243` are its own `test.fail()` cases |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines to fix |
| `node scripts/pattern-check.mjs` | 1 | 6 §9 lines in `goal-progress-section.tsx` (48, 51, 54, 57, 73, 76): cell paddings and hide classes of a data table, which §9 keeps in the table's JSX (US-03-04-web). The exception holds |
| SHA-256 of the 10 test files | – | equal to `tests.md`; no test repair |

## AC coverage

**V/** = `apps/web/src/features/reflections/components/reflection-view/`; other paths are under `apps/web/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `V/goal-progress-section.spec.tsx` (content, colour, Goal cell); `V/week-review-gate.spec.tsx` (place, both statuses); `get-week-review.spec.ts` (order, fields); `format-number.spec.ts`; `deviation-tone.spec.ts`; `e2e/reflection-week.browser-spec.ts` | yes |
| AC-2 | `V/week-review-gate.spec.tsx` "keeps its Goals and values when the Original is chosen"; `e2e/reflection-week.browser-spec.ts` | yes |
| AC-3 | `V/goal-progress-section.spec.tsx` (Table, Line); `V/week-review-gate.spec.tsx` (no time); `e2e/reflection-week.browser-spec.ts` (keyboard) | yes |
| AC-4 | `V/goal-progress-section.spec.tsx` (words); `e2e/no-horizontal-scroll.browser-spec.ts` (320 px states, long name, one form per width) | yes |
| AC-5 | `get-week-review.spec.ts` "answers unexpected for %s" (8 shapes); `V/week-review-gate.spec.tsx` (the error block of a failed read) | yes |
| AC-6 | `reflection-fallback/index.spec.tsx` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Test design | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts:605` | "shows each value once at every width" checks the Start and End column headers and the line under the Goal, not the body cells, which carry their own `hidden sm:table-cell`. If a cell lost it, the value would show twice at 320 px and no assertion names that. The code is right today, and the headers cover the spec's "columns" | also assert the visible cells of the row: one at 320 px, three from 640 px |
| F2 | non-blocking | Readability | `apps/web/src/lib/api/get-week-review.ts`, `WeekGoalProgress` | `start`, `end` and `change` are written by hand, though `WeekReviewGoalProgressResponseDto` has them and `apps/web/AGENTS.md` prefers generated types. The approved plan gives this type, and neighbours do both (`PlanGoal`, `AttentionGoal` by hand; `DashboardVersion` with `Pick`), so it does not buy a loop | `GoalFields & Pick<WeekReviewGoalProgressResponseDto, 'start' \| 'end' \| 'change'>` |

## Promote

- **P1** — `apps/web/docs/patterns/10-localization.md`, **Messages**, the ADR-020 bullet: after
  "a value that rounds to zero has no sign) (US-07-02-web);" insert:

  ```text
   one of two whole percentages with `formatWholePercentagePoints(locale, value)` ("+15 pp" / "+15 в. п.", 0 → "0 pp") (US-08-03-web);
  ```

  No index entry: the rule exists.
- **P2** — `docs/architecture/module-map.md`, web features, replace the `reflections` row with:

  ```text
| `reflections` | Weekly Reflection `/reflection` (US-08-01-web, US-08-02-web, US-08-03-web): without `?week=` the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; with `?week=<Monday>` the page of that week: `WeekReviewGate` reads `GET /reflections/weeks/{week}` once (`requireWeekReview`, `lib/api/get-week-review.ts`, `server-only`) and draws its dates, status, Summary Cards and Attention Comparison with the shared parts of `components/ui`, the Current / Original choice as page state; last, outside that choice, Goal Progress: the Start, End and Change of the api's `progress` in its order, for both plan versions, with or without a plan; a missing or malformed part fails the whole read; a value that is no date (no api call) or that the api refuses is replaced by the overview; a failed read, also a re-read of a shown week, is the Load error; it does not import `analytics`; the web computes no week, share, deviation or change; the other parts of the week page and the finalization are later stories | delivered | EPIC-08, ADR-013, ADR-014, ADR-019, BR-024, BR-025, BR-026, BR-030, D59, D60, D62, D-08-10, D-08-11, D-08-12 |
  ```

## For the human

- Look at `V/goal-progress-section.tsx` and `V/week-content.tsx`: the section stands outside the
  part that follows the version pills, so AC-2 holds by construction.
- By design (AC-5), a `200` with a malformed `progress` shows the load error of the whole week.
- F1 and F2 are yours to weigh: fix now, or leave.
- The mockup states were compared with the code, not judged by eye in a browser; the differences
  are those the spec lists ("that week", one badge, cell paddings and weights).
- `turbo` replayed cached results; the integration and browser checks were run anew.
- No manual check is deferred.
