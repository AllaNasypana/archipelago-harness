---
artifact_type: test_report
story: US-06-23-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T14:36:45Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-23-web/story.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
---

# US-06-23-web — Tests

Paths are under `apps/web/src/`. All files are `update` (no new test file): the story adds cases to existing specs.

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-1 | `features/goals/components/goal-details-gate/goal-banner.spec.tsx` | names the Project, says restoring it restores the Goal too and links to it for a Goal archived with its Project in en / uk | component, update |
| AC-1 | same | gives only the both-archived banner the id ... (now also the AC-1 Goal has no `GOAL_BANNER_ID`) | component, update |
| AC-1 | `features/goals/utils/goal-view-state.spec.ts` | `bannerKind` rows: both archived together / on its own, completed together, Goal-only, Project-only and nothing archived with flag true | unit, update |
| AC-1 | `.../goal-details-gate/goal-state-actions.spec.tsx` | offers no action at all, not even Restore Goal, for a Goal archived with its Project in en / uk | component, update |
| AC-1 | `.../goal-details-gate/goal-details.spec.tsx` | shows the banner with the Project, the text and the link, no action and an empty wrapper, and both Archived badges in en / uk | component, update |
| UI state | `.../goal-state-actions.spec.tsx` | Archive / Mark as Completed / Reopen answered 409 project_archived: re-read lands on the AC-1 view, no button, title focused, toast | component, update |
| UI state | same | Restore answered 500: focuses the title because Restore Goal is gone, with the destructive toast | component, update |
| UI state | `features/goals/hooks/use-goal-state.spec.tsx` | Restore gone from the re-read page: focuses the title after a failure when `hasRestore` goes false; keeps focus while it stays true | hook, update |
| AC-2 | `goal-details.spec.tsx`, `goal-state-actions.spec.tsx`, `goal-banner.spec.tsx` | existing both-archived cases (flag false) unchanged, plus "keeps the order banner and a disabled Restore Goal for a Goal archived on its own" | component, update |
| AC-3 | `features/goals/components/goal-table/index.spec.tsx` | shows the en / uk Archived badge beside the Project in the Archived view and offers no Edit | component, update |
| AC-4 | `lib/api/get-goal.spec.ts` | `getGoal` returns the field as sent (true / false); unexpected for missing, null, "true", 1; `isGoalReadBody` accepts true/false, rejects missing, null, "true", 1, 0 | unit, update |
| Strings | `features/i18n/utils/messages.spec.ts` | existing en/uk parity test, no change (plan: no `update`) | unit, existing |

Fixture-only updates (`archivedWithProject: false` added to a `GoalRead` literal, no expectation changed): `goal-details-can-update.spec.tsx`, `edit-goal-gate/index.spec.tsx`, `goal-details-gate/index.spec.tsx`, `goal-contributions-gate.spec.tsx`, `to-goal-contribution-form.spec.ts`, `goal-add-state.spec.ts`, `require-goal.spec.ts`. `goal-view-state.spec.ts` and `goal-banner.spec.tsx` are retyped to `GoalRead`; `goal-state-actions.spec.tsx` `View` and `use-goal-state.spec.tsx` `Props` gain the new field (`hasRestore` defaults to `archived`).

Deviation from plan Impact: `app/api/goals/[id]/route.int-spec.ts` and `.../progress/route.int-spec.ts` are left unchanged. Both mock the PATCH answers, which the BFF checks with `isGoalBody`, not `isGoalReadBody` (grep: only `getGoal` uses it); spec C2 keeps those answers without the field.

## Stubs

None. Production code is untouched.

## Red run

`pnpm exec vitest run src/features/goals src/lib/api/get-goal.spec.ts src/features/contributions src/features/i18n` (in `apps/web`): exit 1; 36 failed, 4987 passed; 6 files failed. All failures are missing behavior:

- `get-goal.spec.ts`: 20 failed. `getGoal` drops the field: "returns the UI fields..." and the 10 "keeps / returns ... as sent" cases (fixture now carries the field) fail at `toEqual`; archivedWithProject true/false at `toMatchObject`; 4 invalid values return `ok: true` instead of `unexpected`; `isGoalReadBody` accepts missing / null / "true" / 1 / 0 (expected false).
- `goal-view-state.spec.ts`: 2 failed: `bannerKind` gives `both-archived`, expected `archived-with-project`.
- `goal-banner.spec.tsx`: 3 failed: no heading for the Project title (banner is `both-archived`) in en / uk; the AC-1 Goal still gets `GOAL_BANNER_ID`.
- `goal-details.spec.tsx`: 2 failed (en / uk): no `h2` "The project ... is archived" in the banner.
- `goal-state-actions.spec.tsx`: 6 failed: 2 "offers no action at all" and the 4 re-read cases stop at "expected 0 action buttons, got 1" (disabled Restore Goal still rendered).
- `use-goal-state.spec.tsx`: 1 failed: title not focused when `hasRestore` goes false (hook still reads `archived`).

## Green on entry

| Test | Reason |
| ---- | ------ |
| goal-table: archived Goal of an archived Project, en / uk (AC-3) | spec R1: the Goals List already shows the Project badge and no Edit; test-only AC |
| goal-details: "keeps the order banner and a disabled Restore Goal" (AC-2) | delivered behavior, regression guard for the flag `false` |
| use-goal-state: "keeps the focus where it is ... while Restore Goal is still offered" | delivered behavior, guards the new `hasRestore` argument |

## Checks run

- `pnpm exec prettier --check` on the 14 files: clean. `eslint` on `src/features/goals`, `src/features/contributions`, `src/lib/api/get-goal.spec.ts`: no warning on a changed line (one old `_goal` warning in `edit-goal.spec.tsx`, not touched). `node scripts/pattern-check.mjs --gate`: nothing to fix.
- `tsc --noEmit` in `apps/web`: 18 errors, all "'archivedWithProject' / 'hasRestore' does not exist" (excess property or prop) on the new fixtures and props. They disappear when IMPLEMENTATION adds the type, field and prop (plan #1, #5, #6); no stub is added so that no production file changes in this stage. Vitest does not typecheck, so the red run is unaffected.
- Not run: `test:int` (no int-spec changed).

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `src/features/contributions/components/goal-contributions/goal-contributions-gate.spec.tsx` | `428e6b5faf2b83df4fcf1925b600cd87601be4b4cc9f29f01b03152da41e8fa4` |
| `src/features/contributions/utils/goal-add-state.spec.ts` | `1a9afdecbbda4a4e78ef0ee0edf41eb788e0ea14a4a497259d6f38099582e5d7` |
| `src/features/contributions/utils/to-goal-contribution-form.spec.ts` | `26a0412bdc5097e4e313544796f6314790e63c1435c6b42aa48c39fa8098b3be` |
| `src/features/goals/components/edit-goal-gate/index.spec.tsx` | `490310562231a1faa428225f1c3668f32c328096e2c6d8da01ee6c7f2dbc92e5` |
| `src/features/goals/components/goal-details-gate/goal-banner.spec.tsx` | `1de4f73daca8b784c442186f7d61dd510d0d758e18ea1fd1339830c346630ece` |
| `src/features/goals/components/goal-details-gate/goal-details-can-update.spec.tsx` | `5a1d3fa2bec278383fade168e444dd1dd5af4e23cd4ed3a0c8a5fe84fcfd606e` |
| `src/features/goals/components/goal-details-gate/goal-details.spec.tsx` | `d004209edc1d322486f91ac9f05e307e96147a49c1954e2f9fb9d7050de38e63` |
| `src/features/goals/components/goal-details-gate/goal-state-actions.spec.tsx` | `1be1c2b5d4491db3dd53e3701b6c3165f695b91b0c956618d9350527e9fe7219` |
| `src/features/goals/components/goal-details-gate/index.spec.tsx` | `511b8be0aeefea857d4bdf90a855486ba87c3f6f87e96bec4b1f2d03051098c5` |
| `src/features/goals/components/goal-table/index.spec.tsx` | `4769df295699ad989e3114c16d0d687d9b82bdc9c01a447fc11b7bad34cb2b8f` |
| `src/features/goals/hooks/use-goal-state.spec.tsx` | `6239811aa656964ca1452a8c428bde259767136dd93bcb202554d20d79ebe9b9` |
| `src/features/goals/utils/goal-view-state.spec.ts` | `2842c45b04aa5c2fd29f690d196e16113d35f72233f60c8154bb6050445448d2` |
| `src/features/goals/utils/require-goal.spec.ts` | `968f53b4d3ca19cb1087aa03412d594ce4238c08cd349b534073ab88d794a148` |
| `src/lib/api/get-goal.spec.ts` | `df5d61c496689a8c858efe3fde82d9eb5d5d1c4651c662cbc956ab2ee9ed8d33` |
