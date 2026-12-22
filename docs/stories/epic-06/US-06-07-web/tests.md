---
artifact_type: test_report
story: US-06-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-16T22:18:30Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
  - { path: docs/stories/epic-06/US-06-07-web/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-16T21:38:40Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-07-web — Tests

All paths under `apps/web/src/`; `F` = `features/focus/`, `WTG` = `F/components/week-tab-gate/`.
Texts sit in literal `en` / `uk` tables, never read from `getMessages(...).editForm`.

## Tests

| AC | Test file | Test name (describe) | Level |
| --- | --- | --- | --- |
| 1, 2, 3 | `F/utils/plan-change.spec.ts` | `planChangeOf`: unchanged, 7 substantive kinds, order_only, parsed "060" | unit |
| 1, 4 | `F/utils/plan-rows-of.spec.ts` | `planRowsOf`: order, text values, `retained` per state, `refusal` null | unit |
| 5, 6 | `F/utils/plan-refusal-of.spec.ts` | `planRefusalOf`: 401 both ways, goal codes by index, week codes, failed | unit |
| 2 | `F/utils/parse-save-plan-body.spec.ts` | `parseSavePlanBody`: valid, version 1 bound, strip, 11 invalid shapes | unit |
| 2, 3, 5, 6 | `F/requests/put-save-plan.spec.ts` | `putSavePlan`: url/PUT/body, saved, stale, goals_refused, week_refused, 401, failed | unit |
| 2, 5, 6 | `lib/api/save-weekly-plan.spec.ts` | `saveWeeklyPlan`: PUT/Bearer/no-store/timeout, `toRead`, each expected error, fieldErrors rules | unit |
| 2, 5, 6 | `app/api/focus/plans/[week]/route.spec.ts` (add) | `PUT`: origin 403, 400 shapes, forward, empty 200, stale, week codes, goal fieldErrors, 500, 401 | route |
| 1 | `WTG/edit-plan-button.spec.tsx` | **update**: C1 case → "calls onClick once"; `onClick` as setup; `ref` case | component |
| 1-4 | `F/hooks/use-plan-form.spec.tsx` (add) | edit rows, unchanged, add-back, substantive, order only, retained, removed inactive not offered | hook |
| 2, 5, 6 | `F/hooks/use-plan-form.spec.tsx` (add) | onSaved + lock, onStale + lock, lock release, Save focus, goals_refused, toasts | hook |
| 1, 2, 5 | `F/hooks/use-weekly-plan-edit.spec.tsx` | snapshot, cancel, onSaved timing, conflict, Reload, same version | hook |
| 1-6 | `WTG/plan-form.spec.tsx` (add) | start, order-only hint, save, retained, status lines, conflict (en and uk) | component |
| 1, 2, 3, 5, 6 | `WTG/weekly-plan-edit.spec.tsx` | read ↔ edit, Cancel, Activity, save, order-only, 401, 500, refused, conflict | component |
| 7, 1 | `WTG/index.spec.tsx` | **update**: "a week with a plan" row replaced; describe for the edit read (v1) | component |
| 5 | `src/hooks/use-stale-edit.spec.tsx` (add) | `onStale(baseline)`: other version keeps flag, baseline version toasts, `onSubmitStart` drops the check | hook |
| 1, 5, 6, 7 | `F/hooks/use-weekly-plan-edit.spec.tsx` (add) | held `goals`, Cancel with `null` Goals, opened-version conflict, `open()` clean, late stale / saved after Cancel, Reload, hide | hook |
| 2 | `F/hooks/use-plan-form.spec.tsx` (add) | while saving `add` / `remove` / `change` ignored, create and edit | hook |
| 2 | `WTG/plan-form.spec.tsx` (add) | while saving: `readOnly` field keeps focus, Remove / handle `aria-disabled`, Add a goal disabled, its focus to submit; create and edit | component |
| 1-7 | `WTG/weekly-plan-edit.spec.tsx` (add) | `null` Goals closed, kept draft and Select list on a `null` re-read, Cancel to title, late 409 after hide then clean Edit | component |
| 1, 6, 7 | `WTG/index.spec.tsx` (add describe) | week change drops Edit / Create form, `null` re-read keeps draft, closed `null` one Load error, refused then `null` then Cancel | component |
| 1-6 | `features/i18n/messages/plan-edit-strings.spec.ts` | `focus.plan.editForm.*` in en and uk, uk plurals few/many | unit |

The key-parity spec (`utils/messages.spec.ts`) stays unchanged; the new strings spec states the exact keys.

## Stubs

Only so tests compile and fail at the call. Each throws `not implemented` (the component returns
`null`); IMPLEMENTATION replaces them. Typed as function constants so no param is unused.

- `F/utils/plan-change.ts`, `plan-rows-of.ts`, `plan-refusal-of.ts`, `parse-save-plan-body.ts`
- `F/requests/put-save-plan.ts`; `lib/api/save-weekly-plan.ts` (starts with `import 'server-only';`)
- `F/hooks/use-weekly-plan-edit.ts` (return type `{ isOpen, opened, open, cancel, edit, editRef }`)
- `WTG/weekly-plan-edit.tsx` returns `null`
- `app/api/focus/plans/[week]/route.ts`: `PUT` rejects `not implemented`, not wrapped in `withSameOrigin`
- `F/types.ts`: added `PlanRow.retained?`, `SavePlanBody`, `PlanChange`, `PlanRefusal`,
  `SavePlanOutcome`, `PlanEdit` (type-only). `PlanFormProps` is unchanged (the union comes with
  IMPLEMENTATION); edit specs build the props with `as unknown as PlanFormProps`.

Typecheck of the new specs is red until IMPLEMENTATION: `useWeeklyPlanEdit(plan, eligibleGoals)`,
its `goals`, and `onStale(baseline?)` of `useStaleEdit` are not stubbed (the code is the v1 draft).

## Choices IMPLEMENTATION must meet

- `usePlanForm` in edit mode also returns `isSaveDisabled` and `saveRef` (plan #15 names them);
  its row-text updater `change` keeps its name, so the change kind is not tested by name.
- `useWeeklyPlanEdit` returns `isOpen`, `opened`, `open`, `cancel`, `edit` (`PlanEdit`), `editRef`;
  Reload is `edit.onReload`. Goals-refused is tested through `WeeklyPlanEdit` (one re-read, form
  open, no title focus), so its hook name is free.
- `useWeeklyPlanEdit(plan, eligibleGoals: EligibleGoal[] | null)` also returns `goals` (last
  non-null list, `null` if none yet; plan #15); the closed card tests the live prop for `null`.
  A late outcome is called through the `edit` object captured at `open()`; it must only re-read.
- Add a goal is `disabled`, the Planned field `readOnly` (enabled), Remove and handles
  `aria-disabled` while a save is pending; a keyboard submit moves the Add a goal focus to submit.
- The re-read is `router.refresh()`: specs return a pending promise from it to hold the transition.
- `WeeklyPlanEdit` takes `title, week, plan, eligibleGoals, badges, view`; the form is its only
  `textbox` owner. `PlanForm` edit mode: submit `/^Save Changes/` (uk `/^Зберегти зміни/`) with an
  `svg.lucide-save`, `aria-disabled`; conflict `role="alert"` with a `Reload Current Plan` button
  (`aria-busy` while `isRereading`); Add a goal select, fields, Remove and handles `disabled`.

## Red run

`pnpm --filter @archipelago/web exec vitest run` (whole web suite), exit 1: 6 files failed, 659
passed; 31 tests failed, 12275 passed. Production code is the v1 draft, so v1 tests pass; the 31
below are this rerun's. No other file fails. `eslint` of the changed specs and
`node scripts/pattern-check.mjs --gate`: clean.

| File | Failing | Where they fail |
| --- | --- | --- |
| use-stale-edit.spec | 3 | baseline ignored: flag cleared / toast shown (expected kept / none); no toast on baseline; `onSubmitStart` keeps the check (toast 1, expected 0) |
| use-weekly-plan-edit.spec | 12 | `goals` undefined (expected the list / `null`); no title focus on Cancel; flag cleared on a newer live version; late stale raises the flag, late saved closes and focuses (title focus 1-2, expected 0-1) |
| use-plan-form.spec | 2 | `add` / `change` / `remove` change the rows while saving |
| plan-form.spec | 6 | no `readonly`; Add a goal enabled; focus stays on Add a goal after Ctrl+Enter |
| weekly-plan-edit.spec | 4 | no `load-error` for `null` Goals; `null` re-read crashes (`filter` of `null`); hidden late 409 leaves `role="alert"` on the next Edit |
| index.spec | 4 | form stays after a week change; `null` re-read unmounts the form (no Read books field) |

## Green on entry

Intended regression guards, not red: `index.spec` rows "a past week with a plan" and "a finalized
week with a plan" of `reads no eligible Goal for %s`, and "shows one Load error ... closed block"
(AC-7, the v1 gate already does it); the first two cases of `edit-plan-button.spec`.

## Feedback addressed

Rerun: `spec.md` v3 → v5, `plan.md` v1 → v2. Added tests for: opened-version conflict and the
`baseline` of `useStaleEdit` (spec item 2); `open()` clears the flag and a late outcome of an
ended session only re-reads (item 5); held Goals and the `null` re-read, Cancel to the title
(item 4, F11); the saving freeze, create and edit (item 6); week change with an open form
(item 1). F1 / F2 (`warning`, `isStale` read from the hook) are tested through the rendered form
(`plan-form.spec`), no hook-level test. v1 tests are unchanged.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 1, 5 (NFR-006, R17) | Open `/en/weekly-focus` at 320 px width on a current week with a plan; press Edit Plan; with 5 goals check the form; force a conflict (change the plan in a second tab, press Save Changes) | No horizontal scroll in the form, the conflict banner and its Reload Current Plan button; all controls reachable | Screenshots of the form and of the conflict at 320 px (→ US-06-16-ops pass) |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/focus/utils/plan-change.spec.ts` | bc584454241b8e5ce6c4618f7eba18f73a6a315d1b365bd83ae019a16f16889d |
| `apps/web/src/features/focus/utils/plan-rows-of.spec.ts` | 0af5183779348fde809866cb36d2e56933b715fbc6ae4518350afcf3527a1fbd |
| `apps/web/src/features/focus/utils/plan-refusal-of.spec.ts` | 0cadc8bc0c4d4ed01417b4ebf67bcbcf8ca105a0f15aa9cd1940d3d68e0873f9 |
| `apps/web/src/features/focus/utils/parse-save-plan-body.spec.ts` | c257d25bf84664a17001951b119845a4297ff07d5bb9e833f7e931fd8ddbf6b6 |
| `apps/web/src/features/focus/requests/put-save-plan.spec.ts` | 524f0026f0b2b25228183558658ea6c10a07b45cb0798b64a5f076e318034a84 |
| `apps/web/src/lib/api/save-weekly-plan.spec.ts` | 4d40f8110b8c20f1d7530f42fe97ce0584f7b86ba886d80873dd32c19139e6d7 |
| `apps/web/src/app/api/focus/plans/[week]/route.spec.ts` | b34b36985c863e4621a526cfc4abf3fbcdc66541edd3089eccd67bb2cc2bb3b0 |
| `apps/web/src/features/focus/components/week-tab-gate/edit-plan-button.spec.tsx` | e79fd2f78a33e2134203e95020cd41b6719c71d71b25a4ef8e017751e96ab2ed |
| `apps/web/src/features/focus/hooks/use-plan-form.spec.tsx` | 1c0ab83a0ebe21ccd71ca52ce98311b0dafeb47a3fb3c0b5255e659c50b7c92e |
| `apps/web/src/features/focus/hooks/use-weekly-plan-edit.spec.tsx` | 1d68d8722f06b5e5ee616240f5e7e8d2740bee606608b3561cb91bbaf5fa117e |
| `apps/web/src/features/focus/components/week-tab-gate/plan-form.spec.tsx` | 6bbf37f5941d75d870180e21925a4624547908de1f8ed0f49e3213f272fe15f7 |
| `apps/web/src/features/focus/components/week-tab-gate/weekly-plan-edit.spec.tsx` | 9b79680e9cb44dd6338b80d87482e11437d5712355acfe778be262e2d4233412 |
| `apps/web/src/features/focus/components/week-tab-gate/index.spec.tsx` | 21cde60c930a7aea43015fb1d476a27899b2c2dda1d480d132ca0d0c3c656301 |
| `apps/web/src/features/i18n/messages/plan-edit-strings.spec.ts` | 372850f66b40a546926ed6f08a45f3b6de65d2bd1d29d029b9183cf128c9e434 |
| `apps/web/src/hooks/use-stale-edit.spec.tsx` | e09a3cf1cfea427b3b6d67a8a82e508919617e8830fae7a5a79f1a071c0ff133 |
