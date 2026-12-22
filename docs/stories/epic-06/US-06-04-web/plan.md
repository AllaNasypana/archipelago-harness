---
artifact_type: implementation_plan
story: US-06-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T17:40:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
---

# US-06-04-web — Plan

Paths are under `apps/web/src/`. `focus/` = `features/focus/`, `gate/` =
`features/focus/components/week-tab-gate/`. The spec holds fields, copy and states; this plan
places them.

## Approach

One Zod schema is the only home of the BR-019 field rule. Two pure utils derive what the UI shows
from the raw row texts: a field state, and one `PlanStatus` with the total. `usePlanForm` calls
them on each render, so the message, Total and status line follow the text with no extra state.
Submit refuses while blocked. The BFF adapter maps six lifecycle codes (Goal codes rebuild
`fieldErrors`); `postConfirmPlan` turns them into two outcome kinds; the hook marks refused rows
(`PlanRow.refusal`) or shows the week toast. The page re-reads Goals with the existing refresh
transition, which keeps client `useState`, so the draft survives. No new route, library, token or
class.

## Changes

Order: types, schemas, utils, adapter, request, hooks, components, messages. Cell detail is in
the notes under the table.

| #   | File                                                 | What and why                                  | AC      |
| --- | ---------------------------------------------------- | --------------------------------------------- | ------- |
| 1   | `focus/types.ts` (modify)                            | row, status, refusal, outcome and props types | 2,4,5   |
| 2   | `focus/schemas/planned-attention-schema.ts` (create) | `plannedAttentionSchema`, the rule            | 1       |
| 3   | `focus/utils/plan-allocation.ts` (create)            | `fieldStateOf`, `planAllocationOf`            | 1,2,3   |
| 4   | `focus/utils/goal-refusals-of.ts` (create)           | `goalRefusalsOf`                              | 4       |
| 5   | `lib/api/confirm-weekly-plan.ts` (modify)            | six more `expected` codes, Goal `fieldErrors` | 4,5     |
| 6   | `focus/requests/post-confirm-plan.ts` (modify)       | two new outcome kinds                         | 4,5     |
| 7   | `focus/constants.ts` (modify)                        | `WEEK_REFUSAL_TEXT` reason → text key         | 5       |
| 8   | `focus/hooks/use-plan-form.ts` (modify)              | allocation, guard, refusals                   | 2–6     |
| 9   | `focus/hooks/use-weekly-plan-create.ts` (modify)     | `refreshGoals`                                | 4       |
| 10  | `gate/plan-total.tsx` (create)                       | `PlanTotal`                                   | 2       |
| 11  | `gate/plan-status-line.tsx` (create)                 | `PlanStatusLine`                              | 2       |
| 12  | `gate/plan-form-row.tsx` (modify)                    | message, badge, warning, aria                 | 1,4     |
| 13  | `gate/plan-form.tsx` (modify)                        | Confirm blocked, Total row, status line       | 2,3,6   |
| 14  | `gate/weekly-plan-create.tsx` (modify)               | passes `onGoalsRefused`                       | 4       |
| 15  | `focus/utils/to-planned-attention.ts` (delete)       | unused; its spec is deleted by TEST_FIRST     | 1       |
| 16  | `features/i18n/messages/en.json`, `uk.json` (modify) | the spec's Strings, real `uk`                 | 1,2,4,5 |

Notes by row:

1. `PlanRow` + `refusal: PlanGoalState | null`. Add `PlanStatus` (kind union: `no_goals`, `over`
   with `total`, `refused` with `count`, `missing`, `needs_review` with `unallocated`, `full`),
   `GoalRefusal`, `WeekRefusal`; `ConfirmPlanOutcome` + `goals_refused` / `week_refused`;
   `PlanFormProps` + `onGoalsRefused: () => void`.
2. `z.string().trim()` → refine (`/^\d+$/`, 1–100, message `planned_attention_range`) →
   `.transform(Number)`.
3. `fieldStateOf(text: string): 'empty' | 'invalid' | 'valid'` (blank = empty, by `safeParse`).
   `planAllocationOf(rows: PlanRow[]): { total: number; status: PlanStatus; isBlocked: boolean }`;
   AC-2 order; total of valid values only.
4. `goalRefusalsOf(json: unknown, sent: ConfirmPlanBody): GoalRefusal[] | null`. Per spec-review
   F2 it trusts the adapter's shape: key index → `sent.goals[i].goalId`, code → `PlanGoalState`;
   `null` for an index past the sent Goals, an unknown code or no entry.
5. Keep `response.clone()` before `apiFailure`. A private `withRefusedGoals` rebuilds `fieldErrors`
   from the clone (key `goals.<i>.goalId`, `i` < sent count, Goal-code values, ≥ 1 entry), else
   `unexpected`. Precedent: `withRefusedField` in `lib/api/create-contribution.ts`.
6. Map by `code` alone (pattern 07): Goal code with `goalRefusalsOf(json, body) !== null` →
   `goals_refused`; week code → `week_refused`; `stale_write` and the rest unchanged.
7. `Record<WeekRefusal, keyof Messages['focus']['plan']['form']['weekRefused']>`,
   `as const satisfies`.
8. `allocation = planAllocationOf(rows)` in render. `add` sets `refusal: null`. `onSubmit`:
   `preventDefault`, return when `isLocked` or `allocation.isBlocked` (before the toast clear),
   body goals through `plannedAttentionSchema.parse`. `goals_refused`: set `refusal` by `goalId`,
   unlock, `pendingFocus` = first refused row in row order, `onGoalsRefused()`, no toast.
   `week_refused`: `errorToast.show` (destructive, `saveFailed`, text from #7), unlock. Return
   `allocation`.
9. `refreshGoals(): void` = `startRefresh(() => router.refresh())`; does not set `isStored`.
   `handleStored` reuses it.
10. `PlanTotal({ total: number })`: `p role="status"`, `form.totalLabel` + `formatPercent`;
    `text-destructive` over 100. One importer, flat (pattern 08).
11. `PlanStatusLine({ status: PlanStatus })`: always-mounted `div role="status"`; swaps the line
    with its icon and tone classes (spec UI states), `formatPlural` for `refused`, `formatPercent`
    for `{min}`, `{max}`, `{percent}`; markup of `.notice-line` / `PlanFormHint`.
12. Badge (`GoalStateBadge`) in `.data-table-tags` and a `hint-line` warning under the Project
    when refused; `errors.planned_attention_range` as `p.mt-1 text-sm text-destructive` when
    `fieldStateOf` is `invalid`; `useId` ids; `Input` gets `aria-invalid` and `aria-describedby`.
    Not composed with `Field` (spec Components).
13. Confirm `disabled={allocation.isBlocked}` (`keepFocus` gives `aria-disabled`); a row
    `flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between` with Add a goal / hint and
    `PlanTotal` (rows exist); `PlanStatusLine` above `.form-actions`.
14. The implementor deletes the util; TEST_FIRST deletes its spec, moving the cases (rows 2, 3).
15. `errors.planned_attention_range`; `focus.plan.form.{totalLabel, refusedGoal, status.*,
weekRefused.*}`; `status.refused` plural (`one`, `other`; uk `one`, `few`, `many`, `other`).

## Impact

- `409 week_finalized` and `409` Goal codes with usable `fieldErrors` no longer map to
  `unexpected` / `failed`. `409 goal_archived` without `fieldErrors`, other `422` codes and `400`
  stay as they are (spec Out of scope, R8).
- A blank or invalid plan no longer sends a request; the api still validates it (D-06-10).
- Spec-review: F1 is a recorded deviation (no `400` mapping, nothing built). F2 is answered by
  row 4. F3 (a failed re-read shows `WeekLoadError`, the draft is lost, as on any gate re-read)
  needs no code or test.
- Setup-only changes: `renderForm` in `plan-form.spec.tsx` passes `onGoalsRefused`;
  `use-plan-form.spec.tsx` props gain it and expected rows gain `refusal: null`.
- Unchanged: the route `app/api/focus/plans/[week]/route.ts`, `lib/api/errors.ts`,
  `focus/index.ts`, `focus/server.ts`, `packages/api-client` (already has the codes).

## Patterns

| §   | Topic           | How the plan follows it (Changes #)                                                                |
| --- | --------------- | -------------------------------------------------------------------------------------------------- |
| 01  | React Compiler  | `allocation` and field states derived in render, no memoization: 8, 12                             |
| 07  | BFF errors      | one mapping place in the adapter; client maps by `code`: 5, 6                                      |
| 08  | File roles      | schema, utils, types in their roles; flat one-importer components: 1–4, 10, 11                     |
| 09  | Styles          | reuses `.notice-line`, `.hint-line`, `.numeric`, soft tokens; no new class: 10–13                  |
| 09a | Interactive     | Confirm `disabled` + `keepFocus` = `aria-disabled`, focusable: 13                                  |
| 10  | Localization    | both files; `formatPercent` / `formatPlural` (ADR-020); `errors.<code>`: 11, 12, 16                |
| 10a | Form primitives | one client code `planned_attention_range`, precedent `progress_range`: 2, 12                       |
| 11  | BFF session     | unchanged; `401` still goes through `redirectIfEnded`: 6                                           |
| 12  | Tests           | role and name queries; toasts dismissed in `afterEach`: the matrix                                 |
| 13  | Navigation      | `router.refresh()` only via `useRefreshTransition`; `PlanForm` free of navigation (D-01-09): 9, 14 |

## Migration

None: no `app` or `bff` schema change.

## Decisions

- No new library, ADR or convention.
- `router.refresh()` keeps client state: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`
  ("merge the updated React Server Component payload without losing unaffected client-side React
  (e.g. `useState`)"). Relied on by rows 9, 14. No other Next.js API or flag is new.
- Refusal marks live in `PlanRow.refusal`, so they follow a row when it is removed or replaced.
- `isLocked` stays a ref (synchronous double-press guard); `isBlocked` is derived.

## AC → test matrix

Vitest + Testing Library. Vectors come from `weeklyPlanVectors`
(`@archipelago/shared/validation-vectors`), numbers as `String(v)`, never copied. `update` = an
existing test whose expectation changes (spec → Tests the plan must reverse); TEST_FIRST records
hashes. `focus/` and `gate/` as above.

| AC      | Level            | Test file                                        | Cases                                                                                                                               |
| ------- | ---------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1       | unit             | `focus/schemas/planned-attention-schema.spec.ts` | all `accept` / `reject` vectors; the cases of `to-planned-attention.spec.ts`; code                                                  |
| 1       | unit             | `focus/utils/plan-allocation.spec.ts`            | `fieldStateOf`: empty, blank, `1`, `100`, `0`, `101`                                                                                |
| 1       | component        | `gate/plan-form.spec.tsx`                        | message under the name, `aria-invalid`, described; empty none; valid clears at once; `uk`                                           |
| 2       | unit             | `focus/utils/plan-allocation.spec.ts`            | `total` accept never over, reject over; `goals` `[]`; AC-2 order; valid values only                                                 |
| 2       | component        | `gate/plan-form.spec.tsx`                        | Total as `status`, absent without rows; each of the six lines; `uk` plural of refused (1, 2, 5)                                     |
| 3       | unit             | `focus/utils/plan-allocation.spec.ts`            | `isBlocked`: no row, over, refused, empty, invalid true; under, full false                                                          |
| 3       | component        | `gate/plan-form.spec.tsx`                        | `aria-disabled`, focusable; click, Enter, Space, Ctrl/Cmd+Enter send nothing; valid posts integers                                  |
| 3       | hook             | `focus/hooks/use-plan-form.spec.tsx`             | blocked `onSubmit` makes no call and keeps the toast; `allocation` returned                                                         |
| 4       | unit             | `focus/utils/goal-refusals-of.spec.ts`           | each of the 3 codes → state and sent `goalId`; index past sent, unknown code, no entry → `null`                                     |
| 4       | unit             | `lib/api/confirm-weekly-plan.spec.ts`            | **update** `unexpected for an api %s…`: week_finalized leaves. New: Goal fields kept or `unexpected`                                |
| 4,5     | route            | `app/api/focus/plans/[week]/route.spec.ts`       | **update** `answers 500 unexpected for %s…`: week_finalized → 409 `{ code }`. New: Goal fields, 422                                 |
| 4,5     | int              | `app/api/focus/plans/[week]/route.int-spec.ts`   | **update** `answers 500 unexpected for a NestJS %s…`: `409 week_finalized` → `409 { code }`, session kept                           |
| 4,5     | unit             | `focus/requests/post-confirm-plan.spec.ts`       | **update** `maps %s to failed`: other 409 → `week_refused`. New: `goals_refused`, `failed`, 422                                     |
| 4       | hook             | `focus/hooks/use-plan-form.spec.tsx`             | **update** rows gain `refusal: null`. New: `goals_refused` marks rows, one callback, no toast, focus                                |
| 4       | component        | `gate/plan-form.spec.tsx`                        | refused row: badge, warning, described field; line counts; blocked until removed; no toast                                          |
| 4       | component        | `gate/weekly-plan-create.spec.tsx`               | **update** `keeps the form and refreshes nothing on a failed save`. New: Goal refusal refreshes once, draft kept, title not focused |
| 5       | component        | `gate/plan-form.spec.tsx`                        | **update** `shows one destructive toast for %s…`: other 409 → week toast. New: 3 codes, `en`, `uk`                                  |
| 6       | component        | `gate/plan-form.spec.tsx`                        | Enter moves to next Planned field, from last to Select or Confirm; Ctrl/Cmd+Enter submits                                           |
| 1–6     | component        | `gate/plan-form.spec.tsx`                        | **update** the setup and no-send specs the spec lists; `renderForm` passes `onGoalsRefused`                                         |
| 1–6     | component        | `gate/weekly-plan-create.spec.tsx`               | **update** setup (type a value) of the four specs the spec lists                                                                    |
| 1       | unit             | `focus/utils/to-planned-attention.spec.ts`       | **delete**; cases moved to the schema and `fieldStateOf` specs                                                                      |
| 1,2,4,5 | unit             | `features/i18n/messages/messages.spec.ts`        | existing parity test covers every new key; no new file                                                                              |
| 2,3     | manual, deferred | none                                             | 320 px Total wraps, no horizontal scroll; focus ring on `aria-disabled` Confirm; screenshots                                        |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web test:int` (the changed `route.int-spec.ts`; needs `pnpm db:up`).
- `node scripts/pattern-check.mjs --gate`.
- Grep: no import of `to-planned-attention` and no `Intl.` / `toLocaleString` in the new files.
