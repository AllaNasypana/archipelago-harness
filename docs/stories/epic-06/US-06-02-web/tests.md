---
artifact_type: test_report
story: US-06-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T16:32:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-02-web — Tests

Paths are under `apps/web/src/`; `gate/` is `features/focus/components/week-tab-gate/`, `focus/` is
`features/focus/`. Each test name carries its AC. Comment width and lint:
`node scripts/pattern-check.mjs --gate` prints 0 lines.

## Tests

| AC      | Test file                                           | Test name (summary)                                                                      | Level     |
| ------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------- |
| 1, 2    | `gate/plan-form.spec.tsx`                           | start state, options "Goal — Project", row anatomy, order, Remove focus, both hints, 5 max | component |
| 3       | `gate/plan-form.spec.tsx`                           | body in row order, typed text → integer, one request on double press, Enter / Ctrl / Cmd | component |
| 3       | `gate/plan-form.spec.tsx`                           | Saving: aria-disabled and aria-busy Confirm, Cancel aria-disabled and inert, `onConfirmed` | component |
| 4       | `gate/plan-form.spec.tsx`                           | six failure kinds → destructive toast, values kept, usable, no resend, next press dismisses | component |
| 5       | `gate/plan-form.spec.tsx`                           | 409 stale_write → warning toast then `onPlanExists`; `session_*` → redirect, no toast    | component |
| 6       | `gate/plan-form.spec.tsx`                           | Cancel calls `onCancel`, no request                                                      | component |
| 1, 6    | `gate/weekly-plan-create.spec.tsx`                  | Empty ↔ form, Draft badge, focus on Add a goal / Cancel, reopen empty, re-read hold      | component |
| 3, 4, 5 | `gate/weekly-plan-create.spec.tsx`                  | 201 → one `router.refresh()`, stays Saving, no toast; title focused on swap; 409 order   | component |
| 1, 2    | `focus/hooks/use-plan-form.spec.tsx`                | rows, options, add, remove, duplicates, maximum (`renderHook`)                           | hook      |
| 6       | `gate/weekly-plan-empty.spec.tsx`                   | `update`: read-only block without `canPlan`; a stray `canPlan` shows no Create           | component |
| 7       | `gate/index.spec.tsx`                               | `update`: eligible read once with locale; Load error; redirect; no read elsewhere        | component |
| 3       | `focus/utils/to-planned-attention.spec.ts`          | digits-only → integer, anything else as typed                                            | unit      |
| 3       | `focus/utils/parse-confirm-plan-body.spec.ts`       | valid, empty goals, stripped keys, 16 invalid shapes → `validation_failed`               | unit      |
| 3-5     | `focus/requests/post-confirm-plan.spec.ts`          | request shape, outcome per status/code, never rejects, no resend                         | unit      |
| 7       | `focus/utils/require-eligible-goals.spec.ts`        | goals, empty, `session_*` redirect, other → `null`                                       | unit      |
| 3-5     | `lib/api/confirm-weekly-plan.spec.ts`               | POST shape, encoded week, `plan: null` → unexpected, 401/409 expected, others unexpected | unit      |
| 7       | `lib/api/list-eligible-goals.spec.ts`               | pages, repeated cursor, mapping, errors, no log                                          | unit      |
| 3-5     | `app/api/focus/plans/[week]/route.spec.ts`          | origin 403, body parse 400, forwarding, 201 empty, 409 pass-through, 500 map, session    | route     |
| 3-5     | `app/api/focus/plans/[week]/route.int-spec.ts`      | stubbed `fetch` + real session row: forwarding, 409, 401 ends session, 500 map, no token | int       |

`features/server-entries.spec.ts` and `features/i18n/utils/messages.spec.ts` are existing and pass
now; they must keep passing with `focus/server.ts` and the new keys.

Assumptions (names the plan did not fix): `usePlanForm` returns `rows`, `options`, `isAtMax`,
`add(goalId)` and `remove(goalId)`; `options` are `{ value: goalId, label: "Goal — Project" }`. Toast
tone is read from the toast box class (`border-destructive` / `border-warning`). The page title is
an `h1#page-title` outside the block; the swap is a `rerender` that unmounts `WeeklyPlanCreate`.

## Stubs

Each throws `not implemented` and has the planned signature; IMPLEMENTATION replaces them.

- `focus/utils/to-planned-attention.ts`, `focus/utils/parse-confirm-plan-body.ts`,
  `focus/utils/require-eligible-goals.ts`, `focus/requests/post-confirm-plan.ts`
- `focus/hooks/use-plan-form.ts` (returns the state type above)
- `gate/plan-form.tsx`, `gate/weekly-plan-create.tsx`
- `lib/api/list-eligible-goals.ts` (also exports `EligibleGoal`), `lib/api/confirm-weekly-plan.ts`
- `app/api/focus/plans/[week]/route.ts` (`POST`)
- `focus/server.ts`: the real re-export of `parseConfirmPlanBody`.
- `focus/types.ts` (modified): `PlanRow`, `ConfirmPlanOutcome`, `ConfirmPlanBody`, `PlanFormProps`
  added (types only, the plan's #1).

`pnpm exec tsc --noEmit` has one error, expected: `weekly-plan-empty.spec.tsx` renders
`WeeklyPlanEmpty` without `canPlan`, which the plan (#17) removes.

## Red run

`pnpm exec vitest run src/features/focus src/lib/api/confirm-weekly-plan.spec.ts
src/lib/api/list-eligible-goals.spec.ts src/app/api/focus src/features/server-entries.spec.ts
src/features/i18n/utils/messages.spec.ts` (in `apps/web`): exit 1, 12 files failed, 231 failed, 416
passed (existing and guard tests).

- Every case of `plan-form.spec.tsx` (47), `weekly-plan-create.spec.tsx` (17), `use-plan-form.spec.tsx`
  (7), `post-confirm-plan.spec.ts` (16), `parse-confirm-plan-body.spec.ts` (19),
  `to-planned-attention.spec.ts` (16), `confirm-weekly-plan.spec.ts` (29),
  `list-eligible-goals.spec.ts` (29), `route.spec.ts` (37): fails at the stub call
  (`Error: not implemented`), after its arrange step (render, fetch stub and session seed ran).
- `require-eligible-goals.spec.ts` (6): 5 at the stub call; the redirect case → `rejects.toThrow`
  got `not implemented`.
- `weekly-plan-empty.spec.tsx` (2 of 4): a stray `canPlan` → expected "No confirmed plan", got the
  Create block (the current component).
- `gate/index.spec.tsx` (6 of 45): `requireEligibleGoals` expected once with `en` / `uk` (4 cases:
  both locales, future week, uk create block); Load error not shown (`load-error` not found);
  redirect: promise resolved instead of rejecting.
- `pnpm --filter @archipelago/web test:int`: `route.int-spec.ts` 15 failed at the `POST` stub call;
  the other int specs pass.

## Green on entry

Not a re-entry. Tests that pass now by design: `weekly-plan-empty.spec.tsx` "shows No confirmed
plan without any action" (2, the read-only branch exists); the `gate/index.spec.tsx` negative
guards "reads no eligible Goal for a week with a plan / a past or finalized week / a failed plan
read" and "reads none on a beyond week, a failed view or the other tabs" (they pin that the read
does not spread); existing `index.spec.tsx` cases, which keep passing with the eligible mock.

## Deferred manual checks

| AC     | Steps                                                                                                                                                                                                                                                  | Expected                                                                                                                                                  | Evidence to capture                                  |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 1-6    | `/en/weekly-focus` on a plannable week with no plan and 3 eligible Goals. Tab to Create Weekly Plan, press Enter; Tab through Add a goal (Enter opens list, choose with arrows + Enter), the Planned field, Remove, Cancel, Confirm. Repeat in `/uk`. | Focus ring visible on every control; order Add a goal, field, Remove, Cancel, Confirm; focus lands on the new field after Add, on the page title after confirm | Screen recording or screenshots per step, en and uk (NFR-005) |
| 1, 2   | Same page at 320 px width: add five Goals with long names and Projects, in `en` then `uk`.                                                                                                                                                              | No horizontal scroll; Goal column wraps; field, `%` and Remove stay visible; "at most 5" hint shows                                                       | Screenshots at 320 px, en and uk (NFR-006)           |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `features/focus/components/week-tab-gate/index.spec.tsx` | `a841db3851529185aa5a50036cc4772b88cec23ff1a077bc704fe9947d1aa112` |
| `features/focus/components/week-tab-gate/weekly-plan-empty.spec.tsx` | `6946ff93d5fe06c766489ff499a157504d75429e2f5d555a574e5c522ba63d30` |
| `app/api/focus/plans/[week]/route.int-spec.ts` | `e5d0001a8823401e88269ad5f0fc9c1858cf1e262869d067e7510b1758557ebc` |
| `app/api/focus/plans/[week]/route.spec.ts` | `ad90753bf76e10c2884965dafb765c66ab76ba9e06bb7e8212742195543e37cf` |
| `features/focus/components/week-tab-gate/plan-form.spec.tsx` | `b551f7a3e086b34485390aaebf1d259eef3b9f87235cd64388be7de030ea7849` |
| `features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx` | `5cb26a5707eff4db9044b53e17fc5058605510c7520d9156584e272fdd92eb80` |
| `features/focus/hooks/use-plan-form.spec.tsx` | `e57a2e06fa4f5a57d7402292bb340ec6b27f193ca50b39359b926c93cc95b306` |
| `features/focus/requests/post-confirm-plan.spec.ts` | `ced299014d1a7000a4f445d77bdf103c0fdac950b0569d2a4e341f5ba4b7344c` |
| `features/focus/utils/parse-confirm-plan-body.spec.ts` | `0795f6ec0ed2c840c91bb814a540df489fe7107a024b2c51f8e84a47e1691a6d` |
| `features/focus/utils/require-eligible-goals.spec.ts` | `7ad1ea6c879e4cde1c3258472fe682bc71d2d11d7b9248dc9d461d9844b752bd` |
| `features/focus/utils/to-planned-attention.spec.ts` | `cacab5d502df021d8912936839bc0e136daa47806b0a5e6428e13bf638906847` |
| `lib/api/confirm-weekly-plan.spec.ts` | `814ba55f58950c3285bfb11c86b1ddfdfefd871e00919ffb62adfb6b6868bbb9` |
| `lib/api/list-eligible-goals.spec.ts` | `c1980ddcae60d355ff0637f3b6e37c19e62bcde990e55daaacbc5f4e238ee909` |
