---
artifact_type: implementation_plan
story: US-08-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T13:29:53Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-03-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
---

# US-08-03-web — Implementation plan

## Approach

The adapter of the week review stops dropping `progress`, and one Server Component draws it last on the
week page, outside the client part that follows the version pills, so AC-2 holds by construction. The
Goal cell, the badge rule, the colour by sign and the percent style are reused; the only new formatting
is the whole-pp style. No new request, handler, hook, store, schema or client file. `spec-review.md` v2
has no open finding.

## Changes

Paths are under `apps/web/`; **V/** = `src/features/reflections/components/reflection-view/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/lib/utils/deviation-tone.ts` (create); `src/components/ui/comparison-table/deviation-tone.ts` (delete) | Move `deviationTone(value: number): string` unchanged: it gets a second user | AC-1 |
| 2 | `src/components/ui/comparison-table/index.tsx` (modify) | Import from #1; nothing else | AC-1 |
| 3 | `src/features/i18n/utils/format-number.ts`, `src/features/i18n/index.ts` (modify) | Add and export `formatWholePercentagePoints(locale: Locale, value: number): string` (spec → Strings, table). It and `formatPercentagePoints` share one private helper for the minus, plain spaces and message; the latter's output does not change | AC-1 |
| 4 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | `reflections.week.goalProgress.{title,start,end,description.withPlan,description.withoutPlan,empty}`, texts from spec → Strings | AC-1, AC-3 |
| 5 | `src/lib/api/version-attention.ts` (modify) | Export `type GoalFields` (`goalId`, `name`, `completed`, `archived`, `project { name, archived }`) and `toGoalFields(value: unknown): GoalFields \| null`, taken out of `toGoal`, which uses it; same accepted values | AC-5 |
| 6 | `src/lib/api/get-week-review.ts` (modify) | Export `type WeekGoalProgress = GoalFields & { start; end; change: number }`; `WeekReview` gains `progress: WeekGoalProgress[]`; a private item mapper (#5, `isCount` for `start`/`end`, integer `change`). Parse `progress` **before** the early return for a week without a plan; missing, not an array or one bad item → the whole read is `null` | AC-1, AC-3, AC-5 |
| 7 | `src/features/reflections/constants.ts` (modify) | `GOAL_PROGRESS_TITLE_ID` | AC-1 |
| 8 | `V/goal-progress-section.tsx` (create) | `GoalProgressSection({ locale, hasPlan, goals }: GoalProgressSectionProps): ReactElement`, props `locale: Locale`, `hasPlan: boolean`, `goals: WeekGoalProgress[]`. Server Component: heading, then Table or the Line by `goals.length` (spec → UI states, Design, Accessibility); reuses `PlanGoalCell` with the line as `children`, #1, `formatPercent`, #3 | AC-1, AC-3, AC-4 |
| 9 | `V/week-content.tsx` (modify) | Renders #8 last in both branches: after `NoPlanComparison`, and as a sibling after `WeekSections`, never inside `WeekVersionView`. Doc comment names it | AC-1, AC-2, AC-3 |
| 10 | `src/features/reflections/components/week-review-fallback/index.tsx` (modify) | `SummarySkeleton sections={2}` | AC-6 |

## Impact

- Still one `GET /api/v1/reflections/weeks/{week}`; the rows are the api's list, not sorted or filtered. No write, lock or new client state.
- A `200` without a valid `progress` now gives the week's load error (AC-5). The generated client already has the field.
- A Goal's name now stands in two tables of the page, so page-wide row queries become ambiguous (matrix, `update` rows).
- Unchanged: `formatPercentagePoints` output, the Dashboard and Weekly Focus comparisons, `PlanGoalCell`, the version pills.
- Setup only: TEST_FIRST adds a default `progress` ("Read books", "Ship the app") to `weekReview()` in `src/test/fixtures/week-review.ts`; its other importers change no expectation.
- At acceptance, not Changes of this story: the whole-pp style in `10-localization.md`, the `reflections` web row of the module map.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 1 | React Compiler | No memo, no state, no effect (#8, #9) |
| 6 | Suspense | The read stays in `WeekReviewGate`; only its fallback gains a section (#10) |
| 7 | BFF error format | Another shape of a `200` is `unexpectedFailure`; only named fields pass; codes unchanged (#5, #6) |
| 8 | File roles | #8 has one importer, so it is flat in `V/` and UI only; shared tone in `lib/utils` (#1); constant in `constants.ts` (#7); `lib` and its specs import no feature |
| 9 | Styles | `section-card`, `data-table*`, `hint-line`, `line-icon` reused, no new class set or token (#8). Cell paddings and hide classes like `comparison-table` stay in the table's JSX (US-03-04-web) |
| 9a | Interactive elements | The Goal link of `PlanGoalCell` is the only control; table named by the `h2`, `th` scopes; muted text turns foreground on a hovered row (#8) |
| 10 | Localization | Both message files; numbers only through `features/i18n` (#3, #4) |
| 12 | Tests | Browser data through the BFF, then `moveBackWeeks`; names by role from the message files (matrix) |

## Migration

None.

## Decisions

No new library, pattern or ADR, and no Next.js API, file convention or config flag is added.

## AC → test matrix

Spec and test files are under `apps/web/`. "Section spec" = `V/goal-progress-section.spec.tsx` (new).

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit | `src/lib/api/get-week-review.spec.ts` | `progress` only with the fields of `WeekGoalProgress`, api order, with a plan and without; `[]` stays `[]`; `change` ≠ `end − start` passed on |
| AC-5 | unit | `src/lib/api/get-week-review.spec.ts` | `unexpected`: no `progress`; not an array; item without `name`; without `project`; `start` 7.5; `end` negative; `change` `null`; one of them also without a plan |
| AC-1, AC-5 | unit | update `src/lib/api/get-week-review.spec.ts` | base `body()` gets a **valid** `progress` with extra fields (`project.id`, `note`), so the existing `unexpected` cases still fail for their own reason; the two full-result cases then expect it |
| AC-1 | unit | `src/features/i18n/utils/format-number.spec.ts` | `en`/`uk` exact: 15, −10, 0, 100, −100 (spec → Strings) |
| AC-1 | unit | update (moved) `src/components/ui/comparison-table/deviation-tone.spec.ts` → `src/lib/utils/deviation-tone.spec.ts`; TEST_FIRST removes the old file | present tone and hover cases, plus 1 rise and −1 fall; no feature import |
| AC-1 | unit | update `src/features/i18n/utils/format-number.spec.ts` | receives the moved sign check: for the present values of the tone spec (±0.05, ±0.04, 0, ±100/3, 15, −10) the first character of `formatPercentagePoints` agrees with `deviationTone` in `en`/`uk` |
| AC-1 | component | Section spec | `en`/`uk`: region and table named; four column headers; rise, fall, unchanged with Start above 0: Start, End, Change in the given order; description "with a plan"; colours `text-info`, `text-warning-text`, `text-muted-foreground`; row header link `/<locale>/goals/<id>`, Project, only badge Archived for archived + completed |
| AC-3 | component | Section spec | without a plan: Table and "without a plan"; `[]`: empty text, no table, neither description (`en`/`uk`) |
| AC-4 | component | Section spec | line under the Goal: "Start", "20%", "End", "35%" in order (`uk` words); arrow `aria-hidden` |
| AC-1 | component | `V/week-review-gate.spec.tsx` | region after Attention Comparison: pending and finalized, with a plan and without |
| AC-2 | component | `V/week-review-gate.spec.tsx` | Goal only in the Original: section rows read the same before and after Original, comparison changes |
| AC-3 | component | `V/week-review-gate.spec.tsx` | wiring of the description: without a plan and 0 minutes → "without a plan"; with a plan and 0 minutes → "with a plan" |
| AC-1, AC-2 | component | update `V/week-review-gate.spec.tsx` | `rowOf`/`cellsOf`, the "Ship the app" row header queries (the `toBeNull` one too) and the Total (last row) are scoped to the comparison region; same expectations |
| AC-3 | component | update `V/week-review-gate.spec.tsx` | "without a plan and with %d minutes says so": no table **in the comparison region**; the case sets `progress` itself |
| AC-5 | component, existing | `V/week-review-gate.spec.tsx` | "stands under the back link and the title in %s (AC-6)": load error, no table |
| AC-6 | component | update `src/features/reflections/components/reflection-fallback/index.spec.tsx` | date case: title says two sections; 5 `.card`, 2 `.section-card`; one status |
| AC-1, AC-3 | unit, existing | `src/features/i18n/messages/messages.spec.ts` | `en`/`uk` key parity |
| AC-1, AC-2 | browser | `e2e/reflection-week.browser-spec.ts` (extend the two-version keyboard test) | progress update in the week; after the rounding button Tab goes to the section's Goals in order; updated Goal reads End and a rise; Original leaves the rows; Enter on a Goal opens its Details, as the last step of the test |
| AC-3 | browser | `e2e/reflection-week.browser-spec.ts` (extend the no-plan keyboard test) | Tab from the Contributions link to the section's Goal (check it before Enter leaves the page) |
| AC-4 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` (extend the US-08-02 week tests; the section needs its own region locator) | 320 px, `en`/`uk`, no page scroll and the table fits its card: two versions (add a progress update); plan without time; archived Project; no plan with time; no plan, no time (the Line); Loading |
| AC-4 | browser | `e2e/no-horizontal-scroll.browser-spec.ts` (new) | no plan, no time, progress update of a 100-character name without spaces (320 px); one form per width: 320 line visible, Start/End columns not; 640 and 768 reverse; Change visible at each; table fits |

Browser data: one shared helper in `e2e/past-weeks.ts` sends `PATCH /api/goals/{id}/progress`
(`progress`, `note: null`, `version: 1`) from `beforeMove`; a Goal created there is at version 1, and
neither a plan nor a Contribution raises it (one progress update per Goal). The long-name Goal is created there with `POST /api/goals`.
No manual check is deferred.

## Checks

- `pnpm db:up`, `pnpm dev`, then `caffeinate -d -u pnpm --filter @archipelago/web test:browser reflection-week no-horizontal-scroll`.
- `pnpm build`; `node scripts/pattern-check.mjs`.
