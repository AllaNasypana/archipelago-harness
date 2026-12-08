---
artifact_type: test_report
story: US-04-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T21:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-21-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
---

# US-04-21-web — Tests

Paths are under `apps/web/src/`. Every file already existed; new cases sit in a new `describe`
(`update` = an expectation changed). No new file, fixture or vector set (D-04-18).

## Tests

| AC        | Test file                                       | Test name (short)                                                                                                           | Level     |
| --------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------- |
| AC-1      | `features/goals/components/goal-fields.spec.tsx` | chooses Nov 30 not Nov 12 (l.199, `update`); past days dimmed, click ignored; today chosen; ArrowLeft/PageUp keep focus off a past day; Previous disabled in today's month | component |
| AC-1      | `components/ui/date-picker.spec.tsx`            | min = today: keys never focus a past day, Enter picks today only; click on a day before min changes nothing                  | component |
| AC-1      | `features/goals/components/create-goal-form.spec.tsx` | days before today dimmed in the Create calendar, click ignored                                                         | component |
| AC-1      | `features/goals/components/edit-goal-form.spec.tsx` | days before today dimmed in the Edit calendar of a later stored Deadline                                                | component |
| AC-2      | `hooks/use-date-picker.spec.tsx`                | value < min: `earliest` = value, opens on min, auto-focus on min's day, month change clamps at value's month                 | unit      |
| AC-2      | `components/ui/date-picker.spec.tsx`            | past value: text shown; opens on min month with focus on min; Previous reaches value's month then disables; Month Select clamps; stored day selected + disabled, click ignored; Clear shown and sets `''` | component |
| AC-2      | `components/ui/date-picker-caption.spec.tsx`    | `min` after value: Previous enabled to the value's month only; Year Select clamps up to it                                   | component |
| AC-2      | `features/goals/components/edit-goal-form.spec.tsx` | past stored Deadline shown, no `beforeunload` question while untouched, question after another field changes; saving another field sends the date unchanged; opens on today's month with stored day chosen and dimmed | component |
| AC-3      | `features/goals/components/edit-goal-form.spec.tsx` | Clear on a past stored Deadline saves `deadline: null`                                                                      | component |
| AC-3      | `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx` (goals) | existing: choose then Clear sends `null` (Create l.943, Edit l.335): unchanged, still green                      | component |
| AC-4      | `features/goals/utils/to-*-goal-outcome.spec.ts` | code + `fieldErrors.deadline` -> `field_errors`; code alone -> `unexpected`; `stale_write` -> `stale` | unit      |
| AC-4      | `lib/api/create-goal.spec.ts`, `lib/api/update-goal.spec.ts` | 422 with code -> `fieldErrors.deadline` (also when the api omits it); 422 other code -> `unexpected`; Update 409 `stale_write` unchanged | unit      |
| AC-4      | `app/api/goals/route.spec.ts`, `app/api/goals/[id]/route.spec.ts` | api 422 -> BFF 422 `{ code, fieldErrors.deadline }`, no session change, nothing logged (closes spec Open point 2)  | route     |
| AC-4      | `features/goals/requests/post-create-goal.spec.ts`, `patch-update-goal.spec.ts` | 422 body -> `field_errors`; Update 409 `stale_write` -> `stale`                                          | unit      |
| AC-4      | `features/goals/hooks/use-create-goal-form.spec.tsx`, `use-edit-goal-form.spec.tsx` | refusal in `en`/`uk` set on Deadline only, focused (Create), no toast, no navigation; Edit stale unchanged | hook      |
| AC-4      | `create-goal-form.spec.tsx`, `edit-goal-form.spec.tsx` (goals) | `en`/`uk` message under Deadline, `aria-invalid`, focus, values kept, form enabled, no toast, first day unchanged after the refusal (one request); Create: message clears on choosing another day; Edit: `stale_write` takes the stale flow, no Deadline error | component |
| AC-4      | `features/i18n/messages/edit-goal-strings.spec.ts` | `EXPECTED` gains `errors.goal_deadline_before_today` (en, uk)                                                            | unit      |
| AC-5      | `features/goals/components/goal-fields.spec.tsx` | layout classes: `sm:max-w-56`, popover `--radix-popper-available-width`, days `size-9`                                      | component |
| AC-5      | manual M1                                       | see Manual checks                                                                                                           | manual    |
| AC-6      | `hooks/use-date-picker.spec.tsx`                | value equal to / after min, empty, no min: `earliest` = `lowest`, opens on the value's month (else today)                    | unit      |
| AC-6      | `components/ui/date-picker.spec.tsx`, `date-picker-caption.spec.tsx` | value equal/after min opens on its month with focus on it; Previous stops at min's month                          | component |

## Manual checks

| ID | AC   | Steps                                                                                                                                                                                                                      | Evidence                                   | Result  |
| -- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------- |
| M1 | AC-5 | Real browser at 320 px, `en` then `uk`, Create Goal and Edit Goal (one with a past stored Deadline): closed field; open calendar (dimmed days, stored past day chosen and dimmed, legible not by color alone); a refusal message under Deadline. No horizontal page scroll. | Screenshots, one per state and language | not met |

## Stubs

None. `earliest` is read in the hook spec through a cast (`earliestOf`), so no production file changed.

## Red run

Command: `pnpm exec vitest run <the 17 files>` in `apps/web`. Exit code 1: 39 failed, 709 passed.
`tsc --noEmit`, `eslint` and `prettier --check` on the 17 files: clean.

- `lib/api/create-goal.spec.ts`, `update-goal.spec.ts` (2 each): 422 with the code and without `fieldErrors` -> `unexpected`, not whitelisted.
- `app/api/goals/route.spec.ts`, `[id]/route.spec.ts` (1 each): 422 becomes 500 `unexpected` (adapter drops it).
- `features/goals/requests/*` (1 each), `utils/to-*-outcome.spec.ts` (1 each): code maps to `unexpected`.
- `edit-goal-strings.spec.ts` (1): key missing in `en`/`uk`.
- `use-date-picker.spec.tsx` (7): `earliest` is not returned; value < min does not open on min.
- `use-create-goal-form.spec.tsx`, `use-edit-goal-form.spec.tsx` (2 each): `fieldErrors.deadline` undefined (code unmapped).
- `goal-fields.spec.tsx` (3): `min` not passed: past days enabled, keys reach past days, Previous enabled.
- `date-picker.spec.tsx` (5): past value: opens on its month, Previous stops at min's month, stored day not rendered (grid starts at min).
- `date-picker-caption.spec.tsx` (2): Previous disabled at min's month, Year Select clamps to min.
- `create-goal-form.spec.tsx` (4): past day enabled; refusal text absent in `en`/`uk`; no `aria-invalid` after the 422.
- `edit-goal-form.spec.tsx` (4): past day enabled; past stored day not reachable; refusal text absent in `en`/`uk`.

## Green on entry

New cases that pass now, each because the behavior is delivered (library or existing code), not a gap:

- `date-picker.spec.tsx`: "min = today: keys never focus a past day", "click on a day before min", "Clear shown for the stored value", the AC-6 cases "value equal to / after min opens on its month" and "Previous stops at min's month" (react-day-picker 10 already skips disabled days and `startMonth` = `lowest`; plan Decisions: a test, not code).
- `date-picker-caption.spec.tsx`: "value inside min, Previous stops at min's month" (AC-6 guard).
- `use-date-picker.spec.tsx`: "month change below min with an in-range value clamps at min" (AC-6 guard).
- `edit-goal-form.spec.tsx`: past stored Deadline shown, no leave question, question after a change, other-field save sends it unchanged, Clear sends `null`, `stale_write` takes the stale flow (existing dirty check and mapper).
- `goal-fields.spec.tsx`: the `update` case (Nov 30), "chooses today", "layout classes" (delivered); the red AC-1 rows are the three next to them.
- `use-edit-goal-form.spec.tsx`, `to-update-goal-outcome.spec.ts`, `update-goal.spec.ts`, `patch-update-goal.spec.ts`: the `stale_write` -> stale guards (mapping by `code`, ADR-008).

## Test file hashes

| Test file                                                    | SHA-256                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------ |
| `app/api/goals/[id]/route.spec.ts`                           | 1ceb04e29e6f23bcb78fdd7af39343bc0669c323ee4e703a8f2fcbc4a31e36e5 |
| `app/api/goals/route.spec.ts`                                | 3f47bd21effbde66a70f6f2de8c2b5e2dbc6ca7970bbdf812750f4153dd766b2 |
| `components/ui/date-picker-caption.spec.tsx`                 | 1b311a5807b7cbadaa37c02bee72482f6f58ec982899d3cceca6c6e5bc26f2a2 |
| `components/ui/date-picker.spec.tsx`                         | 7c42f70bcb43d98e9fccc50c36743b08786d10e5989dfacfe0dc35a333ca861e |
| `features/goals/components/create-goal-form.spec.tsx`        | 1d73abf39bb964a3f57d180c74ec9f551e42009322912fe4beca20d4f9190ff3 |
| `features/goals/components/edit-goal-form.spec.tsx`          | 2571a5074961e2e4a77e60c632c0a06b71643f4a23422f4763e3f1c6bb082bab |
| `features/goals/components/goal-fields.spec.tsx`             | 15419dbf7e7e15fedbef6104aa4761241570f534acc7ad073e771938242bac6a |
| `features/goals/hooks/use-create-goal-form.spec.tsx`         | 3dd7ec33ebfb981ef00574f81ce8128a44c41e203b577d07d47298962232e0e6 |
| `features/goals/hooks/use-edit-goal-form.spec.tsx`           | 424c09a6c16c75813e22e3ac2e09f345d26748a38bfbcee327dbd9700b7ab7d3 |
| `features/goals/requests/patch-update-goal.spec.ts`          | 54f37475a8dd3db60d2891177dcb97b10eb72671571dda15aa1aac9150ed5547 |
| `features/goals/requests/post-create-goal.spec.ts`           | e634a8f56c48ab00e80baedd3db7d01cd07c82f3e22a4caac0fc4c6fb05fbf1f |
| `features/goals/utils/to-create-goal-outcome.spec.ts`        | af61b4d90af3e6729f7860908b9313a054c7359d13754e140cd0867882b1d503 |
| `features/goals/utils/to-update-goal-outcome.spec.ts`        | 4c42eb7587aa887e9abdadd4d3d9d35bdfa870a67104f8be10a90045aaff7fc9 |
| `features/i18n/messages/edit-goal-strings.spec.ts`           | f02a24fa488af721249451d9cd38d0332de796aacec0db9e3e242250efc76a49 |
| `hooks/use-date-picker.spec.tsx`                             | 8a2f1e8614fbef3f8058b97a3ce31dbb7d05d043a5d584cc223002e572f04608 |
| `lib/api/create-goal.spec.ts`                                | fa48e4e4a0d8a8bf7ed9bcdb98612d6271fc473f72dfc252586fb5951088bf26 |
| `lib/api/update-goal.spec.ts`                                | 7638891b83571e4041a5200cd8240a7ef4b77dd341e04c2a84bac61d54fa0867 |
