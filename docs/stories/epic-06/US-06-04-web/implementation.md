---
artifact_type: implementation_report
story: US-06-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-16T17:53:22Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T17:43:31Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-16T17:49:48Z, from: REVIEW, key: implementation_issues }
---

# US-06-04-web — Implementation

Paths under `apps/web/src/`; `focus/` = `features/focus/`, `gate/` = `features/focus/components/week-tab-gate/`.

## Verdict

`PASS`: all story tests and package checks pass.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | `refused` and `needs_review` share one `case` that picks only the text. The three notice kinds render through the new part `gate/plan-notice-line.tsx` (`PlanNoticeLine`, `tone` → icon, line and icon color, `cn()`). The icon set has one home, the new `.notice-line-icon` (`styles/components.css`: `mt-0.5 size-4 shrink-0`); the caller adds the tone color |
| F2 | `PlanTotal({ total, isOver })`, `cn('numeric text-base font-semibold', isOver && 'text-destructive')`; `plan-form.tsx` passes `isOver={allocation.status.kind === 'over'}` |
| F3 | `GOAL_REFUSAL_STATE` (code → `PlanGoalState`) in `focus/constants.ts`. `post-confirm-plan.ts` and `goal-refusals-of.ts` test it with `Object.hasOwn`, so a code such as `toString` no longer reads a prototype member |
| F4 | `MIN_PLANNED_ATTENTION` / `MAX_PLANNED_ATTENTION` in `focus/constants.ts`, used by the schema, `plan-allocation.ts` (was `FULL`) and the status line; `PlanTotal` has no literal left (F2) |

## Changes

| File | Change | AC |
| --- | --- | --- |
| `focus/types.ts` | `PlanRow.refusal`; `ConfirmPlanOutcome` + `goals_refused`, `week_refused`; `PlanFormProps.onGoalsRefused` (`PlanStatus`, `GoalRefusal`, `WeekRefusal` came from TEST_FIRST) | 2,4,5 |
| `focus/schemas/planned-attention-schema.ts` | `plannedAttentionSchema`: trim, `/^\d+$/`, 1–100, code `planned_attention_range`, `Number` | 1 |
| `focus/utils/plan-allocation.ts` | `fieldStateOf`, `planAllocationOf` (AC-2 order, valid values summed) | 1,2,3 |
| `focus/utils/goal-refusals-of.ts` | `goalRefusalsOf`: `goals.<i>.goalId` → sent `goalId` + state, else `null` | 4 |
| `lib/api/confirm-weekly-plan.ts` | six more `expected` codes; `response.clone()`; `withRefusedGoals` keeps valid `goals.<i>.goalId` fields (< sent count, Goal codes, ≥ 1) else `unexpected` | 4,5 |
| `focus/requests/post-confirm-plan.ts` | maps by `code`: Goal code + usable fields → `goals_refused`; three week codes → `week_refused` | 4,5 |
| `focus/constants.ts` | `WEEK_REFUSAL_TEXT` reason → message key; `GOAL_REFUSAL_STATE`; Planned bounds | 1,2,4,5 |
| `focus/hooks/use-plan-form.ts` | `allocation` in render; `add` sets `refusal: null`; submit returns when blocked (toast untouched); body via the schema; `goals_refused` marks rows, focuses the first, `onGoalsRefused()`, no toast; `week_refused` toast | 2–6 |
| `focus/hooks/use-weekly-plan-create.ts` | `refreshGoals` (refresh transition, no `isStored`); `handleStored` reuses it | 4 |
| `gate/plan-total.tsx`, `gate/plan-status-line.tsx`, `gate/plan-notice-line.tsx` | new: Total `role="status"` (`isOver`); always-mounted status region with the line; the tone part of its notice lines | 2 |
| `styles/components.css` | `.notice-line-icon` | 2 |
| `gate/plan-form-row.tsx` | badge, refusal warning, range message, `aria-invalid`, `aria-describedby` | 1,4 |
| `gate/plan-form.tsx` | Confirm `disabled={allocation.isBlocked}` (`keepFocus` → `aria-disabled`); Add a goal / Total row; status line | 2,3,6 |
| `gate/weekly-plan-create.tsx` | passes `onGoalsRefused={refreshGoals}` | 4 |
| `focus/utils/to-planned-attention.ts` | deleted (no importer left) | 1 |
| `features/i18n/messages/en.json`, `uk.json` | `errors.planned_attention_range`; `focus.plan.form.{totalLabel,refusedGoal,status.*,weekRefused.*}`, real `uk`, `uk` plural `one/few/many/other` | 1,2,4,5 |

AC-6 (Enter, Ctrl/Cmd+Enter) needed no code: `handleFormEnterKeyDown` already does it, and a blocked submit is refused in the hook.

## Deviations from the plan

- `WEEK_REFUSAL_TEXT` is typed `satisfies Record<WeekRefusal, string>`, not by `keyof Messages…`: importing `Messages` made `focus/constants.ts` reach the i18n client files, so `server-entries.spec.ts` ("reaches no client file", AC-3 of an earlier story) failed. The hook indexes `text.weekRefused` with the literal values, which the compiler checks.
- `PlanStatusLine` uses a local `line()` function in the component, not a lookup table, because each kind has its own markup.
- The plan said "no new class" (Patterns 09); F1 needed `.notice-line-icon` and the part `PlanNoticeLine` (§8: its own flat file, one importer folder).

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | 0 | 5/5 tasks; lint 0 errors, 3 warnings (pre-existing, files not touched: `priority-field`, `edit-goal.spec`, `edit-project.spec`); 649 files / 11848 tests passed |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines |
| `node scripts/pattern-check.mjs 4911d3c` | 1 | 1 line, `plan-form-row.tsx:40`, covered by the `.hint-line` exception (Notes) |
| `pnpm exec prettier --write` on the changed files | 0 | formatted |

`test:int` not re-run this round: `lib/api` and the route are unchanged since round 1 (379 passed, 22 files).

## Test repairs

None.

## Notes for review

- Round 2 ran `git rm --cached` on `focus/utils/to-planned-attention.ts`, so that deletion is staged; this round made no Git write.
- §9 exception: `plan-form-row.tsx:40` keeps `mt-0.5 size-4 shrink-0 text-warning`, as the `.hint-line` bullet prescribes for its icon (accepted in review F1).
- `DayTotalWarning` (`contributions`) and `weekly-plan-view.tsx` keep the old notice icon set: code this story does not need. At promotion the §9 `.notice-line` bullet should name `.notice-line-icon`.
- The plan's `fieldStateOf` and `planAllocationOf` both use `plannedAttentionSchema.safeParse`, so the rule has one home.
- `PlanRow.refusal` is not cleared when the user edits the value of a refused row; the row leaves only by Remove (AC-4: blocked until removed).
- Deferred manual checks of `tests.md` (320 px Total wrap, focus ring on `aria-disabled` Confirm) are not made.
- Spec-review F1 (no `400` mapping) is as planned: nothing built.
