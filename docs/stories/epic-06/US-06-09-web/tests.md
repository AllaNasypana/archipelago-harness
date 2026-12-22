---
artifact_type: test_report
story: US-06-09-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-12-20T01:07:53Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-web/spec.md, version: 6 }
  - { path: docs/stories/epic-06/US-06-09-web/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-19T23:57:16Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-19T23:59:54Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-12-20T00:16:42Z, from: HUMAN_ACCEPTANCE, comment: "fix all 5 code-review findings; failing tests first (or proof a finding is false), then the fix" }
  - { at: 2026-12-20T01:06:54Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-09-web — Tests

Spec v6 (re-read, baseline, hold, hold end, Load error in the block) and plan v2 (block `failed`,
`carry: CarryForward | null`). Spec AC numbers are in the test names. Owner findings 1-5 of the
HUMAN_ACCEPTANCE comment are all covered: 1 and 5 now have a spec (AC-2, AC-7); 2, 3 and 4 kept
their tests of round 3.

## Feedback addressed

| Finding | Change |
| --- | --- |
| test_gap: `weekly-plan-create.spec.tsx` "shows the Load error after Cancel too, keeping the latest read for a later success (AC-7)" expected Empty after a success that follows a failure under Empty | Renamed "shows the Load error after Cancel too, then opens a later successful read as a first load (AC-7)". It now expects what spec v6 → Re-read, row "Load error (... a failure under Empty)" / Success, and AC-7 state: the page-opened carried draft of that read (banner, `ARCHIVED_READ` rows, Confirm blocked), no Create Weekly Plan, no focus move (page title keeps the focus it got at the swap). No other test changed. |

## Tests

| AC | Test file | Group | Level |
| --- | --- | --- | --- |
| 1, 6, 7 | apps/web/src/lib/api/get-carry-forward.spec.ts | adapter: path, bearer, no-store, mapping, `plan: null`, 400/401, bad shapes, timeout | unit, unchanged |
| 1, 6, 7 | apps/web/src/features/focus/utils/require-carry-forward.spec.ts | carried with weekEnd; nothing to carry; failure to `null`; `session_*` redirects | unit, unchanged |
| 1, 2 | apps/web/src/features/focus/utils/carried-rows-of.spec.ts | order, text values, refusal per state, no `retained` | unit, unchanged |
| 2 | apps/web/src/features/focus/utils/carried-equal.spec.ts | equal; another version, weekStart, Goal set, order, id, name, project name, value, each state field | unit (new, stub) |
| 2, 7 | apps/web/src/features/focus/utils/reread-carry.spec.ts | every cell of the Re-read table: no form (failed, Empty), untouched page-opened, held, hold end, `swap` | unit (new, stub) |
| 2, 7 | apps/web/src/features/focus/hooks/use-lost-focus.spec.tsx | true only when the last focused element left the page; follows the focus; stops on unmount | hook (new, stub) |
| 1-5, 7 | apps/web/src/features/focus/hooks/use-weekly-plan-create.spec.tsx | `useWeeklyPlanCreate(carry)`: `failed` start, first load after failure, redraw on a newer read, equal read, held draft, hold end (edit undone, Confirm ends), hold flags, `carryForward` of the latest read, failures; pending `startEmpty` | hook, update + new |
| 1, 2, 3, 5 | apps/web/src/features/focus/hooks/use-plan-form.spec.tsx | opened on a carried plan; new: `onDirtyChange` true on change, false on undo and unmount, with and without an opening | hook, new tests |
| 1-4, 7 | apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx | prop `carry` (update of the whole carried block); new: re-read of the untouched draft (AC-2), hold flags, failure and recovery (AC-7, incl. a success after a failure under Empty opens as a first load), Empty across re-reads | component, update + new |
| 5 | apps/web/src/features/focus/components/week-tab-gate/weekly-plan-guard.spec.tsx | carried draft asks only when rows changed | component, update (`carry`) |
| 1, 6, 7 | apps/web/src/features/focus/components/week-tab-gate/index.spec.tsx | the gate reads the carry only on Create; a failed carry or week read: one Load error, no Create, no form | component, unchanged (see Green on entry) |
| strings | apps/web/src/features/i18n/utils/messages.spec.ts | en/uk parity | unit, existing, not edited |

Updates of existing tests (the plan's `carried` → `carry`, `CreateBlock.baseline`): in
`weekly-plan-create.spec.tsx` the `block` helper, `CarriedPage` and the server-render test pass
`carry`; `renderCarried` takes a plan, `null` (nothing to carry) or `'failed'`, and `update`
keeps the props so far (a re-render is no longer a new read). "sends no request ... on open" now
expects the re-read **not** held (spec AC-2 v6) and the rows shown. In
`use-weekly-plan-create.spec.tsx` the old "keeps the goals captured at open when a later carried
prop arrives" is replaced by the redraw / held cases. `weekly-plan-guard.spec.tsx` passes `carry`.

## Stubs

Types in `features/focus/types.ts`: `CreateBlock` gets `failed` and `carried.baseline`
(replaces `goals`); `PlanFormProps` (create) gets `onDirtyChange`. Files that throw
`not implemented`: `utils/carried-equal.ts`, `utils/reread-carry.ts`, `hooks/use-lost-focus.ts`.
The type change leaves the current `use-weekly-plan-create.ts` and `weekly-plan-create.tsx` not
type-checking until IMPLEMENTATION reworks them.

## Red run

Round 6 (re-entry, production code exists): `cd apps/web && pnpm exec vitest run src/features/focus src/features/i18n`: exit 0, 85 files, 1585 passed. The one changed test is green on entry (below); no test is red. The red run of the first rounds is in Git.

`node scripts/pattern-check.mjs --gate`: nothing found. `eslint` and `prettier --write` on the changed spec: clean.

## Green on entry

| Test | Reason |
| --- | --- |
| use-plan-form: seeds the rows, no Edit change, arms on change, saving state, posts `version 0` | built in round 1, unchanged behaviour |
| use-weekly-plan-create: holds after Start from Empty Plan; startEmpty waits for the leave; open / discard; reports saving | behaviour already built and unchanged by v6 |
| weekly-plan-create: offers Create only when nothing is carried; changes nothing for the Create form when a later read fails | the Empty state and the Create form already ignore a read |
| index.spec (the carry describe), 14 tests | the gate's observable output is the same: v1 drew the failed-carry Load error in the gate, v2 draws it in the block (spec AC-7, one Load error, no Create, no form); they stay as the regression guard of the move |
| carried-rows-of, require-carry-forward, get-carry-forward | built in round 1, unchanged by v6 |
| weekly-plan-create: shows the Load error after Cancel too, then opens a later successful read as a first load (AC-7) | IMPLEMENTATION already follows spec v6 → Re-read (Load error row, Success: first load); only the test's expectation was wrong |

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| NFR-005 Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order | Sign in, open `/en/weekly-focus` on a week with no plan whose previous week has a confirmed plan. Press Tab from the page title; then press Cancel and Tab again. | Tab order: Start from Empty Plan, then the form as today; in the Empty state Create Weekly Plan, then Carry Forward Last Plan; a visible focus ring on every one | Screenshot of each focus state, or the owner's written observation |
| NFR-006 320 px | Same weeks, viewport 320 px wide, states carried draft and Empty with Carry Forward Last Plan | No horizontal scroll; Start from Empty Plan and the two Empty buttons take the full width, stacked | Screenshot of both states at 320 px |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/web/src/lib/api/get-carry-forward.spec.ts | 5294bbbbd7f42c994ec1c72bfa57acc62114f9623f56c69e5f390ce5ec5aaf42 |
| apps/web/src/features/focus/utils/require-carry-forward.spec.ts | 10d9b8eea600401aa5b55adb4456103fe185aea5bb7e405cb3e55bf80fb005cf |
| apps/web/src/features/focus/utils/carried-rows-of.spec.ts | 7b1ae01ae39ddc0f5b60767ea07c2f817a40727df1fd4f86f4d6af2c26172780 |
| apps/web/src/features/focus/utils/carried-equal.spec.ts | 00686121055b0dcd4badf98f31d67733e7877b2eec80f50bfc0153fc2c96efc6 |
| apps/web/src/features/focus/utils/reread-carry.spec.ts | 4d83501a29d0a2c361265003fe530ab6b5ccae7ce598f7486232951f59d56b17 |
| apps/web/src/features/focus/hooks/use-lost-focus.spec.tsx | 748fabdb1520d9af2e5bf824acde7c43bf5ed2c680e662f65843dd064343814f |
| apps/web/src/features/focus/hooks/use-weekly-plan-create.spec.tsx | cead810c54838cafa9ada4061af3978a7207f737f20a33583a3916c9e0d98ee9 |
| apps/web/src/features/focus/hooks/use-plan-form.spec.tsx | 300d8df615070ea6139fc7829a0005e9f930500db7abbc7a285db3604ab0b9a9 |
| apps/web/src/features/focus/components/week-tab-gate/index.spec.tsx | 86e620b2e5110ef94f2856266034c280bcf2830d51dd7b8813250ab77ec66352 |
| apps/web/src/features/focus/components/week-tab-gate/weekly-plan-create.spec.tsx | 21a5ce63c16d1017fd1c6ada89f9338b8f228e08f304b83e9a76b0b87afcb2c3 |
| apps/web/src/features/focus/components/week-tab-gate/weekly-plan-guard.spec.tsx | 8ca881b11fc4eda35d0b25422489f4d309c2d62a516a592372a5a4eed994477d |
