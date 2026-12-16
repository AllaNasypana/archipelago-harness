---
artifact_type: test_report
story: US-06-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T17:44:07Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T17:43:31Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-04-web — Tests

Paths under `apps/web/src/`; `focus/` = `features/focus/`, `gate/` = `features/focus/components/week-tab-gate/`.
Vectors: `weeklyPlanVectors` from `@archipelago/shared/validation-vectors` (ADR-004), imported, never copied.

## Feedback addressed

| Finding | Change |
| --- | --- |
| test_gap: `gate/plan-form.spec.tsx` "shows the state badge of a refused Goal for %s (AC-4)", row `project_archived` expected `Archived` | Row now expects `Project archived`: spec Strings ("Badges reuse `GoalStateBadge` texts"); `GoalStateBadge` shows `contributions.list.restriction.projectArchived` for a project-archived Goal. Rows `goal_archived` (`Archived`, `goals.details.archived`) and `goal_completed` checked against the same component and kept. No other test changed. |

## Tests

| AC | Test file | Test name (abridged) | Level |
| --- | --- | --- | --- |
| 1 | `focus/schemas/planned-attention-schema.spec.ts` | every `accept` / `reject` vector as text; trim; moved legacy cases (`'٣'`, `'１２'`, `'5%'` ...); code `planned_attention_range` | unit |
| 1,3 | `focus/utils/plan-allocation.spec.ts` | `fieldStateOf` empty / blank / valid / invalid (+ vectors); `isBlocked` per state | unit |
| 2 | `focus/utils/plan-allocation.spec.ts` | total `accept` never over, `reject` over with total; `[]` → no_goals; valid values only; order over → refused → missing → under → full | unit |
| 4 | `focus/utils/goal-refusals-of.spec.ts` | 3 codes → state + sent `goalId`; several indexes; `null` for index past sent, unknown code, no entry, non-object | unit |
| 4,5 | `lib/api/confirm-weekly-plan.spec.ts` | **update** "returns unexpected for an api %s": `409 week_finalized` leaves. New: 3 week codes unchanged, week `fieldErrors` dropped, Goal codes keep `goals.<i>.goalId`, 8 unusable shapes → `unexpected` | unit |
| 4,5 | `app/api/focus/plans/[week]/route.spec.ts` | **update** "answers 500 unexpected for %s": `409 week_finalized` row removed. New: 3 week codes → `{ code }`, 3 Goal codes → `{ code, fieldErrors }`, index past sent → 500 | route |
| 4,5 | `app/api/focus/plans/[week]/route.int-spec.ts` | **update** "answers 500 unexpected for a NestJS %s": `week_finalized` row removed. New: 3 week codes, `goal_archived` with `fieldErrors`, session kept | int |
| 4,5 | `focus/requests/post-confirm-plan.spec.ts` | **update** "maps %s to failed": other-409 row now `something_else`. New: 3 Goal codes → `goals_refused`; 3 week codes → `week_refused`; 3 unusable Goal 409 → `failed`; no repeat | unit |
| 2,3,4 | `focus/hooks/use-plan-form.spec.tsx` | **update** row gains `refusal: null`, props gain `onGoalsRefused`. New: `allocation` returned; blocked submit makes no call and keeps the toast; no-row submit; `goals_refused` marks rows, one callback, no toast, unlocks; unblocks after remove | hook |
| 1 | `gate/plan-form.spec.tsx` | message under the name for each `reject` vector and legacy texts; none for `accept`, empty, blank; clears at once; only the invalid row; `uk` | component |
| 2 | `gate/plan-form.spec.tsx` | no Total + no_goals line (en/uk); Total of valid values as `status`; over line + destructive Total + no field marked; `total` vectors; missing; needs-review; full; one status region swapped; refused count en 1,2 and uk 1,2,5 | component |
| 3 | `gate/plan-form.spec.tsx` | `aria-disabled`, focusable, not busy; click / Enter / Space / Ctrl / Cmd+Enter send nothing; 4 blocking states; toast left alone; clears → posts integers | component |
| 4 | `gate/plan-form.spec.tsx` | refused rows by index: badge, warning, count, focus on first in row order, draft kept, no toast, one callback; 3 badges; blocked until removed; `uk` | component |
| 5 | `gate/plan-form.spec.tsx` | **update** "shows one destructive toast for %s": other-409 row removed. New: 3 codes × en/uk toast text, draft kept, Confirm / Cancel usable | component |
| 6 | `gate/plan-form.spec.tsx` | Enter → next field; last → Select; last with no Select → `aria-disabled` Confirm; Ctrl+Enter submits an unblocked plan | component |
| 1–6 | `gate/plan-form.spec.tsx` | **update** start state and no-eligible (`aria-disabled` Confirm); `'0.5'` → `'25'`; typed-text table keeps `' 7 '`, `'050'`; no-row and untouched-field now send nothing; setup types `60` in the double-press, toast, no-resend, stale_write and session-ended specs; `renderForm` passes `onGoalsRefused` | component |
| 4 | `gate/weekly-plan-create.spec.tsx` | **update** setup (add a Goal, type `60`) of 4 specs. New: refusal refreshes once, draft kept, no toast, title not focused even after the block is replaced | component |
| 1 | `focus/utils/to-planned-attention.spec.ts` | **deleted** (cases moved to the schema and `fieldStateOf` specs) | unit |
| 1,2,4,5 | `features/i18n/messages` parity spec | existing; no new file (plan) | unit |
| 2,3 | none | deferred, see Deferred manual checks | manual |

## Stubs

- `focus/schemas/planned-attention-schema.ts`: `plannedAttentionSchema`, transform throws `not implemented`.
- `focus/utils/plan-allocation.ts`: `fieldStateOf`, `planAllocationOf`, throw `not implemented`.
- `focus/utils/goal-refusals-of.ts`: `goalRefusalsOf`, throws `not implemented`.
- `focus/types.ts`: added only the types `PlanStatus`, `GoalRefusal`, `WeekRefusal`. `PlanRow.refusal`, the two outcome kinds and `PlanFormProps.onGoalsRefused` are left to IMPLEMENTATION (adding them breaks production typecheck). Until then the specs' typecheck is red for those fields (Vitest does not typecheck; rows are cast `as PlanRow`).
- Deleted `focus/utils/to-planned-attention.spec.ts` (plan row 14). The util is deleted by IMPLEMENTATION. Note: I ran `git rm --cached` on that spec by mistake, so its deletion is also staged; the working tree is as intended.

## Red run

`pnpm --filter @archipelago/web exec vitest run <file>` per file, then the whole web suite: only the files below fail. Counts are failing / total.

- `planned-attention-schema.spec.ts` 27/27, `plan-allocation.spec.ts` 46/46, `goal-refusals-of.spec.ts` 11/11: fail at the stub call (`not implemented`).
- `confirm-weekly-plan.spec.ts` 7/43: week codes, `fieldErrors` dropped, 3 Goal codes — received `unexpected` 500 → expected the code (and fields).
- `route.spec.ts` 6/43: same, status 500 → 409 / 422 (week codes) and 409 + `fieldErrors` (Goal codes). `route.int-spec.ts` (`vitest.config.integration.ts`, DB up) 4/18: 500 → 409 / 422.
- `post-confirm-plan.spec.ts` 6/26: `failed` → `goals_refused` / `week_refused`.
- `use-plan-form.spec.tsx` 6/12: `refusal` missing, `allocation` undefined, blocked submit still calls fetch (2 → 1), `onGoalsRefused` never called.
- `plan-form.spec.tsx` 66/113: Confirm has no `aria-disabled`; no-row and untouched field still send (1 call → 0); no message, Total, status line, badge, warning or week toast text found (`Unable to find an element with the text`); blocked Confirm sends; `onGoalsRefused` 0 → 1; Confirm after Enter from the last field lacks `aria-disabled`.
- `weekly-plan-create.spec.tsx` 2/19: `refresh` 0 → 1 on a Goal refusal.

Total 181 red (177 unit, 4 int); every one reaches its assertion or the stub.

## Green on entry

- Re-entry 1: plan-form "shows the state badge of a refused Goal for project_archived (AC-4)" passes on entry: IMPLEMENTATION already renders `GoalStateBadge`; the whole file runs 113/113 (`pnpm --filter @archipelago/web exec vitest run src/features/focus/components/week-tab-gate/plan-form.spec.tsx`, exit 0).

First round:

A guard or setup update, not new behavior; each stays green after IMPLEMENTATION.

- Setup updates that only add a Goal and type `60` (plan-form: double press, toast text, no resend, stale_write, session ended; weekly-plan-create: 4 specs; use-plan-form rows with `refusal: null` is red): they must keep passing once Confirm blocks an empty field.
- plan-form AC-1 "no message for `accept`", "empty or blank shows no message": the field has no message today.
- plan-form AC-6 Enter to next field, to Add a goal, Ctrl+Enter on an unblocked plan: `handleFormEnterKeyDown` already does it; regression guards (D37, FR-051).
- adapter, route and `post-confirm-plan` rows that keep `unexpected` / `failed` (`goal_archived` without `fieldErrors`, other `422`, `400`, `403`, `404`, `5xx`): R8 unchanged.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 2 | Open `/en/weekly-focus` on a plannable week, press Create Weekly Plan, add 2 Goals, resize to 320 px wide | Total wraps under Add a goal below `sm`; no horizontal scroll; Total and status line readable | Screenshot at 320 px |
| 3 | In that form leave a Planned field empty, Tab to Confirm | Confirm shows the focus ring while `aria-disabled`; Enter and Space do nothing | Screenshot of the ring; note |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `focus/schemas/planned-attention-schema.spec.ts` | 7a865e2b90c85bcf3289dce490fac8da1c65c21b4c34409db79e84bc67693ea1 |
| `focus/utils/plan-allocation.spec.ts` | 06d8f89ba339dba866e3c63f08d39445c1aa895627b4aa612e27333418e0df45 |
| `focus/utils/goal-refusals-of.spec.ts` | 683947f1c73ab48266baea58d8c8385af0b2a2ef68692653639b6d6b468754de |
| `lib/api/confirm-weekly-plan.spec.ts` | fcd799508ae0e821b959284112adcb3a64894c86250bceee53587880150802d5 |
| `app/api/focus/plans/[week]/route.spec.ts` | 13b582ea208dd32fe1eb91ac8f79a6ebe9f8840eea2785c581b238ae2a0d7f5b |
| `app/api/focus/plans/[week]/route.int-spec.ts` | 23ca852036cf8cd1040e403246b71afa7b9a20b689b53bb42f71fc81e4c0ac13 |
| `focus/requests/post-confirm-plan.spec.ts` | 35b05afb82342f3961ebb3704018fe9db2fb2fae1ae8701dae33279ee0fc34c7 |
| `focus/hooks/use-plan-form.spec.tsx` | 9ba0a9b7da1616df77905291bce1f0341b63799f96a3f9127dff3fee2caf1315 |
| `gate/plan-form.spec.tsx` | dce3ee2dc74a48b6816c34da277fd025842f640133c2e63de69cac2f4e2ff210 |
| `gate/weekly-plan-create.spec.tsx` | 3976187e7f576f7bad2551bcc2bccef239b4bed9f7814e6df038ad2e129516b0 |
