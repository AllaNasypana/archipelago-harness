---
artifact_type: implementation_report
story: US-06-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T16:52:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T16:43:44Z, from: REVIEW, key: implementation_issues }
---

# US-06-02-web — Implementation

## Feedback addressed

| Finding | Change |
|---|---|
| F1 | `use-plan-form.ts`: the initial focus runs in `useMountEffect` (`@/hooks/use-mount-effect`) |
| F2 | `constants.ts`: the `MAX_PLAN_GOALS` comment cites BR-019, WF-AC-04 (rewrapped to the width) |
| F3 | `post-confirm-plan.ts`: `bffErrorCode(json) === 'stale_write'`; the hand-written extraction is gone |
| F4 | `types.ts`: `ConfirmPlanBody = z.infer<typeof confirmPlanBodySchema>` (type import) |
| F5a | new `gate/plan-form-hint.tsx` (`PlanFormHint`, children only); `plan-form.tsx` uses it for both hints and drops `Info` |
| F5b, F6, F7 | notes; no change (F5b is the owner's call across features) |

Paths under `apps/web/src/`; `gate/` is `features/focus/components/week-tab-gate/`, `focus/` is
`features/focus/`. The TEST_FIRST stubs are replaced; none remains.

## Changes

| File | Change | AC |
|---|---|---|
| `focus/constants.ts` | `MAX_PLAN_GOALS = 5` (BR-019, WF-AC-04) | 2 |
| `focus/utils/to-planned-attention.ts` | trimmed digits → `Number`, else as typed | 3 |
| `focus/schemas/confirm-plan-body-schema.ts`, `focus/utils/parse-confirm-plan-body.ts`, `focus/server.ts` | Zod body (unknown keys stripped), `validation_failed`, route entry | 3 |
| `lib/api/get-weekly-plan.ts` | exports `toRead` only | 3 |
| `lib/api/list-eligible-goals.ts` | all pages by `nextCursor`, repeated cursor → `unexpected`, `401 session_*` expected | 7 |
| `lib/api/confirm-weekly-plan.ts` | `POST`, encoded week, body rebuilt, `201` with `plan: null` → `unexpected`, `401`/`409 stale_write` expected | 3-5 |
| `focus/utils/require-eligible-goals.ts` | like `requireWeeklyPlan` | 7 |
| `focus/requests/post-confirm-plan.ts` | status/code → outcome, never rejects | 3-5 |
| `focus/hooks/use-plan-form.ts` | rows, options, add/remove with focus, ref lock, `useMutation`, toasts, Cancel guard | 1-5 |
| `focus/hooks/use-weekly-plan-create.ts` | open/cancel, `handleStored` (refresh in transition), re-read hold, title focus on unmount | 3, 5, 6 |
| `gate/plan-form-row.tsx`, `gate/plan-form.tsx` | the form, table, Add a goal, hints, actions | 1-5 |
| `gate/plan-form-hint.tsx` | the hint line with the Info icon, used twice by `PlanForm` | 1, 2 |
| `gate/weekly-plan-create.tsx` | Empty ↔ form, Draft badge | 1, 6 |
| `gate/weekly-plan-empty.tsx` | read-only block only (`canPlan` dropped) | 6 |
| `gate/index.tsx` | reads eligible Goals only when no plan and `canPlan`; `null` → heading + `WeekLoadError` | 7 |
| `app/api/focus/plans/[week]/route.ts` | `POST` with `withSameOrigin`, `201` empty body | 3-5 |
| `features/i18n/messages/en.json`, `uk.json` | `focus.plan.form.*` | 1-5 |

## Deviations from the plan

- **Initial focus is in `usePlanForm`**, not `useWeeklyPlanCreate.open()` (spec → Components): the
  form is not mounted when `open()` runs, so the form focuses Add a goal, else Cancel, on mount
  (`triggerRef`, `cancelRef`). The form is reusable, so onboarding gets it too.
- **Focus after Add:** the Select returns the focus to its trigger when it closes, after any
  effect of the commit, so a timer alone loses. `add()` sets a one-shot flag that the trigger's
  `onFocus` (`handleTriggerFocus`) consumes by moving the focus to the new field. At five rows
  there is no trigger, so only the timer effect focuses the field. `remove()` clears the flag.
- `confirmWeeklyPlan` does not use `satisfies ConfirmWeeklyPlanRequestDto`: `plannedAttention` may
  be text as typed (C2), which the DTO's `number` refuses. Its own body type states that.
- `PlanForm` and the row carry the table as `card data-table-card` (plan #15), not a bare
  `overflow-hidden rounded-lg border` div.

## Green run

- Round 2, after the last edit: `pnpm turbo run lint typecheck test --filter=@archipelago/web`:
  exit 0, 5/5 tasks; 647 files, 11677 tests passed. `lint` prints warnings only for files outside this story; `eslint` on the story's files
  prints none.
- `pnpm --filter @archipelago/web test:int`: round 1, exit 0; 22 files, 376 passed (includes
  `route.int-spec.ts`). Not rerun in round 2: the route's runtime is unchanged (F4 is a type only).
- `pnpm exec tsc --noEmit`: exit 0. `prettier --check` on the story's files: clean.
- `node scripts/pattern-check.mjs --gate` (round 2): 0 lines to fix.

## Test repairs

| File | What changed | Why technical |
|---|---|---|
| `gate/plan-form.spec.tsx` | `choose()` takes a `locale` and clicks `trigger(locale)`; the three `uk` cases call `choose(user, GOAL_1, locale)` instead of `addGoals` | the helper looked up the `en` name of Add a goal under `uk`, so the trigger was never found; expectations unchanged |
| `gate/plan-form.spec.tsx` | `notifications(locale)` names the region "Сповіщення" in `uk` | the region's accessible name is localized; the assertions are unchanged |

## Notes for review

- `px-2 py-3 sm:px-4` repeats as `CELL` inside `plan-form-row.tsx`; the same set exists in
  `goal-table` and `project-table` as an inline cell class (not a component-level style).
- A failed own refresh after a `201` leaves the form in Saving until the D-05-18 re-read (plan →
  Impact, spec-review F9); no code releases it.
- Deferred manual checks stay in `tests.md` (US-06-16-ops AC-1, AC-3).
- Open points of `spec.md` (empty-plan hint wording, row stacking below `sm`) are unchanged.
