---
artifact_type: test_report
story: US-05-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-15T09:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/plan.md, version: 1 }
---

# US-05-19-web — Tests

Paths under `apps/web/src/`; `F/` = `features/contributions/`; `C/` = `F/components/`.

## Tests

| AC      | Test file                                                 | Test name (title starts with)                                                              | Level                    |
| ------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------ |
| AC-1    | `C/goal-contributions/goal-contribution-table.spec.tsx`   | describe "Edit action": Edit then Delete, `en`/`uk` name, Tab order, no Edit with `open: null`, none on finalized/archived Goal/archived Project/Completed | component, `update`      |
| AC-1    | `C/contribution-edit-action/index.spec.tsx`               | "ContributionEditAction": label, hidden for `open: null` and read-only rows, hands row     | component (new, moved)   |
| AC-1..6 | `C/goal-contributions/goal-contributions-edit.spec.tsx`   | describes "the dialog", "save", "a refused save", "409 … row in the five", "… row left the five" (30 tests) | component, fake `fetch`  |
| AC-4..6 | `F/hooks/use-edit-contribution-reload.spec.tsx`           | describe "on a Goal Details section": fresh, locked, Completed, unchanged, left, `handleWeekFinalized` | unit, `update`           |
| AC-6    | `F/hooks/use-edit-contribution-state.spec.tsx`            | "handleLeft": closes, forgets opener, title focus, one toast with the stale title          | unit (new)               |
| AC-5, 6 | `F/utils/to-reloaded-latest-row.spec.ts`                  | "is left, never gone, when the entry is missing from the five newest"                      | unit, `update`           |
| AC-1, 3, 4 | `C/goal-contributions/goal-contributions-gate.spec.tsx` | "wraps the Delete owner and the view …", "gives the Edit owner …", "keys … empty to"      | component, `update`      |
| AC-1    | `C/goal-contributions/goal-contributions-view.spec.tsx`   | setup only: `EditContributionContext` `{ open: null }` in `view`, `withSlots`              | `update` (setup)         |
| AC-1    | `test/goal-delete-harness.tsx`                            | setup only: `EditContributionContext` `{ open: null }` above the Delete owner              | `update` (support)       |
| AC-1    | `C/contribution-edit-gate/index.spec.tsx`                 | mock and import path `'../edit-contribution'`                                              | `update` (moved path)    |
| AC-7    | `C/edit-contribution/index.spec.tsx`, `…-dialog.spec.tsx`, `…-states.spec.tsx` | moved from `contribution-edit-gate/`, bodies unchanged (one comment rewrapped)   | `update` (moved)         |
| AC-1..6 | `test/goal-edit-harness.tsx`                              | new harness: both owners, section view, page title, outside link; `routeGoalEdit`          | support (new)            |
| AC-1    | `test/edit-contribution-harness.tsx`                      | import paths of the two moved modules                                                      | `update` (moved path)    |

Existing proofs reused unchanged (spec → Tests): `use-edit-contribution-form.spec.tsx` (Enter, Ctrl+Enter,
leaving the dialog, Back, reload, Stay/Discard), `day-total-warning.spec.tsx`,
`use-cross-week-line.spec.tsx`; AC-7 `use-edit-contribution-reload.spec.tsx` list cases,
`goal-contributions-delete-refused.spec.tsx`, `goal-contributions-delete.spec.tsx`,
`contribution-list/contribution-table.spec.tsx` — all green.

## Stubs

| File | Stub |
| ---- | ---- |
| `C/edit-contribution/index.tsx` | re-exports `EditContribution` from `../contribution-edit-gate/edit-contribution`; IMPLEMENTATION moves the code here (Changes 9, 10), deletes the old three files |
| `C/contribution-edit-action/index.tsx` | re-exports `ContributionEditAction` from `../contribution-list/contribution-edit-action`; IMPLEMENTATION moves the code (Change 7) |
| `F/hooks/use-edit-contribution-state.ts` | `handleLeft` throws `not implemented` (Change 6) |
| `F/types.ts` | type only: `EditSection`, `EditContributionReloadOptions.section?`; `ReloadedRow` `left` kind NOT added (breaks `.row` reads until Changes 2, 3, 4) |

`pnpm exec tsc --noEmit`: one error, `test/goal-edit-harness.tsx` passes `latest` to `EditContribution`
(prop added by Change 9). Nothing else.

## Red run

`pnpm exec vitest run` in `apps/web`: exit 1, 11052 tests, 53 failed, 10999 passed; the 53 are all new or
changed tests of this story.

- `use-edit-contribution-reload.spec.tsx` (8): the section is ignored: `current.version` 4 → 5, 2 → 9, lock
  false → true, `lockReason` null → `goal_completed`, `onLeft` 0 → 1 call, `handleWeekFinalized`
  `under_date` → `locked` (x3).
- `use-edit-contribution-state.spec.tsx` (3): `handleLeft` stub throws `not implemented`.
- `to-reloaded-latest-row.spec.ts` (1): `{ kind: 'unchanged' }` → `{ kind: 'left' }`.
- `contribution-edit-gate/index.spec.tsx` (3): `element.type` is the old module's `EditContribution`, not
  the mocked `'../edit-contribution'`.
- `goal-contribution-table.spec.tsx` (5): the row has one button, not Edit + Delete (name not found; Tab
  order `Delete, Delete` → `Edit, Delete`).
- `goal-contributions-gate.spec.tsx` (3): no `edit-owner` around the Delete owner and the view.
- `goal-contributions-edit.spec.tsx` (30): all at the first step, no `Edit:` button in the section rows
  (AC-1 missing).

Beyond that first step the 30 are proven by a temporary scratch implementation of Changes 2 to 6 and 9
to 13 (the touched specs passed against it, except the 3 gate-index tests that need the real module
move; every file was then restored from a copy, none kept). The `uk` goal_completed case asserts no
focus on Close: the page helpers for it are `en`.

## Green on entry

| Test | Reason |
| ---- | ------ |
| `contribution-edit-action/index.spec.tsx` (all) | Moved component, behavior unchanged (plan Change 7); passes through the re-export stub. |
| `edit-contribution/*.spec.tsx` (moved, 3 files) | Moved only (AC-7); pass through the stub. |
| `goal-contributions-delete*.spec.tsx`, `goal-contributions-view.spec.tsx`, list specs | AC-7 / setup only; green unchanged. |

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-1 | In a real browser at 320 px width, open `/en/goals/<id>` of an Active Goal with an editable Contribution among the five newest; press Tab from the Contributions heading through the row. | Edit and Delete show with no horizontal page scroll; the focus ring shows on Edit, then Delete; opening Edit, the dialog fits with a 16 px margin. | Browser, width, screenshot or observation (US-05-20-ops AC-3, AC-4). |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `C/contribution-edit-action/index.spec.tsx` | 0ace1dbaaffc33464eb72831610017d7949f814c0e25c801b3bcfe44f7f665b9 |
| `C/contribution-edit-gate/index.spec.tsx` | 9994b58d845f7d90fff7f1a2e738a6582a9ac63da467e7f0ba386d430700e9d3 |
| `C/edit-contribution/edit-contribution-dialog.spec.tsx` | 105572a2e9c2199bc99adcecbf5332ff38d4d3336cbbc99ea4d3baa4ff72d5c6 |
| `C/edit-contribution/edit-contribution-states.spec.tsx` | 6e18a2978115a62c64bbdff6d31d13c5c3f7abc3ec795a91a5e0e28f86078619 |
| `C/edit-contribution/index.spec.tsx` | c7fdf9ae542a0e5a12c0a4c49989d2b83257b6c9d3114f5d6a51dfaa89de3bcc |
| `C/goal-contributions/goal-contribution-table.spec.tsx` | be261173ff2e4c25482f9b6787667a2e89671dbbade12676dedc336381c78508 |
| `C/goal-contributions/goal-contributions-edit.spec.tsx` | c32f488a7386ace45246328ab380d8ce5f6ed279e3a53a1443008367a9a86db7 |
| `C/goal-contributions/goal-contributions-gate.spec.tsx` | 1cb25d3900ffa439d0aada57ceb27d0dd533e58d8cbfebadb76ac9f189fa7cdb |
| `C/goal-contributions/goal-contributions-view.spec.tsx` | 69628d7b41082636f57a81990b9741b0fb8e70b0ae472e72b9cec0c2f763f595 |
| `F/hooks/use-edit-contribution-reload.spec.tsx` | c10073073c2319777b70460571a78896207c1c34c519e4b360782bac7497b850 |
| `F/hooks/use-edit-contribution-state.spec.tsx` | 85ce164a19b300cf6fe52e3d119b944f953f41382f5438ef1fa3f09e6525dbb8 |
| `F/utils/to-reloaded-latest-row.spec.ts` | 5c8f075a16cab2eed03123604e417a9dfe5021843d8b0680a9751c9df878d44d |
| `test/edit-contribution-harness.tsx` | dc0e7acf3fee0ef2d86492c58f2ba9ba307371724466e32eb02dcefe88fb7b84 |
| `test/goal-delete-harness.tsx` | 86715b44379a161026148f219eda245510210d4996c9f86fdb5993cf145b9c70 |
| `test/goal-edit-harness.tsx` | e0a1d86eddae0360327651fb034ca22a05b673677dc27210b04e56be082684bf |
