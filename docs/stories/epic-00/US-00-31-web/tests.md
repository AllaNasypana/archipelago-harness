---
artifact_type: test_report
story: US-00-31-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T18:05:55Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-31-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-31-web/plan.md, version: 1 }
---

# US-00-31-web — Tests

Paths under `apps/web/src/`. Plan → Decisions: TEST_FIRST moves the 38 specs (`git mv`, path-only
rewrites per spec → Import rules, no expectation touched) and extends the guard.

## Tests

| AC   | Test file                                                       | Test name                                                                                       | Level     |
| ---- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------- |
| AC-1, AC-2 | `components/component-folders.spec.ts`                     | `src/features/goals/components has no flat .tsx file (AC-1, AC-2)` (new `GUARDED_ROOTS` row; `describe` adds US-00-31-web) | unit, update |
| AC-1, AC-3 | the 38 `*.spec.tsx` under `features/goals/components/<folder>/` (hashes below): 20 `index.spec.tsx`, 17 part specs, `goal-list-empty-gate/goal-clear-no-goals-yet.spec.tsx` | every existing case, expectations unchanged; `./<n>` → `./index`, cross-folder `../<n>`, role folders `../../…`, `vi.mock` targets moved with imports | component, update (moved) |
| AC-4 | none new: `features/goals/index.ts`, `server.ts`, `goals/(list)/page.spec.tsx` untouched | proved by `git diff` (empty) and IMPLEMENTATION typecheck/build | static |

## Stubs

None. The components are not moved yet, so the specs cannot resolve them (the right red).

## Red run

`pnpm exec vitest run src/components/component-folders.spec.ts src/features/goals/components`
(in `apps/web`): exit 1, 39 files failed, 0 passed.

- `component-folders.spec.ts` → `src/features/goals/components has no flat .tsx file`:
  `[ …(38) ]` → `[]` (38 flat `features/goals/components/<file>`).
- 38 moved specs: `Failed to resolve import "./index"` (20 main specs) or `"./<part>"` (18 part
  specs) from their new folder — the component is not there yet.

Lint of the changed files: 0 errors; 1 warning `_goal` unused in `edit-goal-gate/edit-goal.spec.tsx:44`,
already in HEAD (line 41 of the flat file), left as is. Prettier clean; `pattern-check --width` clean.

## Green on entry

None.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `components/component-folders.spec.ts` | f9387c46ccb83bd169c595d97ed42b511103d5976d7d6dba5b27cd7a0924336b |
| `features/goals/components/create-goal-fallback/index.spec.tsx` | 1ec4c1bde9fec446bc1c4d60b13b803ea8f70bbd8d129897cd8c53df4599e901 |
| `features/goals/components/create-goal-form/index.spec.tsx` | 648ad98c856cc89712582ced3ce0182b8eb8b126052ccde30365d609f37fbb54 |
| `features/goals/components/create-goal-gate/create-goal-load-error.spec.tsx` | 03679fda48d59262c533fb39b456ab62fb9661ba7961d3dd1bdf7b337265bd99 |
| `features/goals/components/create-goal-gate/create-goal-no-projects.spec.tsx` | b7ff3024e12c55304c6de1d8e76dfb586acb4dae6ad57ddb27e0c835141bddce |
| `features/goals/components/create-goal-gate/index.spec.tsx` | 832dbf069ad95101e35ecccbea70a155365e900845487ff3552ae97793e39497 |
| `features/goals/components/edit-goal-fallback/index.spec.tsx` | a5f823d2d9f4d61929a3cb395708cb43a5ab9dad9f6e3e8dfd2bcecda729fd74 |
| `features/goals/components/edit-goal-gate/edit-goal-form.spec.tsx` | 57044246bb7b1f7291d4be585171abd0a4e468f87c2074cff9a60b3ff69cb907 |
| `features/goals/components/edit-goal-gate/edit-goal.spec.tsx` | f0e56c9773885320819f65a3d4ed9efc8c36ad02e4871166b3c3e613f2970a3e |
| `features/goals/components/edit-goal-gate/index.spec.tsx` | ecad3ad768728003f3fa4fc8f3687edd5f0b649161e3949f80c31c47c4acf722 |
| `features/goals/components/goal-details-fallback/index.spec.tsx` | 762f622c54c46269d9db0a2275252ddb404a58827b686207965f248c793e9ef9 |
| `features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx` | d4d0c053b0bb442b5ef8429d27537b687de0bfd330a6a6319880cc0714c8b40a |
| `features/goals/components/goal-details-gate/complete-goal-dialog.spec.tsx` | 693b43ee0473e50a462f7e272c445047b8fea551a1a21aaf7bcba06a597be53c |
| `features/goals/components/goal-details-gate/goal-banner.spec.tsx` | 42c19c217a8633e5beca867b960f04484d48845ee14819eef812f7c1cf92b1f0 |
| `features/goals/components/goal-details-gate/goal-details.spec.tsx` | 1c0a36c8e4f668ba2c7d6d0eebe6a1bd1f9ed0b5d0d24b59f5f04df786633c24 |
| `features/goals/components/goal-details-gate/goal-edit-link.spec.tsx` | 9d9fc0a5e990cfa51a4f067c1947cf507b52ef91f0b99f5c46617e1d680d68bf |
| `features/goals/components/goal-details-gate/goal-overdue-badge.spec.tsx` | b882209f7b13240764c6276c5e5ca70a9dd98d99f88b784326e8aadb5e7d3f31 |
| `features/goals/components/goal-details-gate/goal-progress.spec.tsx` | e98115776255af33890afa7506987047bc639abcfb12e9790716626f30d6e727 |
| `features/goals/components/goal-details-gate/goal-state-actions.spec.tsx` | b19c7c50d9a76d355f139f8ae502ca36b6c835e87b1dcfbdf0eda666fe891408 |
| `features/goals/components/goal-details-gate/index.spec.tsx` | cbec1e1ce9c24b366f032950fb14070b8ae9567dfe8b2238073c5ae0a423882c |
| `features/goals/components/goal-fields/goal-project-text.spec.tsx` | ac20d490598748da8615f0394f9d37a01840146bcd96f0736b0bfb512d131f80 |
| `features/goals/components/goal-fields/index.spec.tsx` | 797b2ed4394393337e120771f924f1b09f8220d1bc0c91789e7434774921bdfa |
| `features/goals/components/goal-filter-bar/index.spec.tsx` | d974d6965f0f4f0440c346c90641fb971ef6ed09aaeed302292a41f8d1f968c0 |
| `features/goals/components/goal-filter-fallback/index.spec.tsx` | 2408efc6af72868a943b065792ca7df94961e6cd69f13869095358dae4992e1f |
| `features/goals/components/goal-filter-gate/index.spec.tsx` | 7380559c368cc1ae5764f11ab9f2da25ac3c120a89948618f13767ecaa5b35ad |
| `features/goals/components/goal-list-create-action/index.spec.tsx` | f2e01a296ab54d0fbf399578c6cd42a1e0e82242a55df4bdd1c542593d940513 |
| `features/goals/components/goal-list-empty-gate/goal-clear-no-goals-yet.spec.tsx` | 748388575dd0b0c1b1a3a2bc067c7b98f5bfbfd1d0993ee8356e06ea06b2514f |
| `features/goals/components/goal-list-empty-gate/goal-list-empty-focus.spec.tsx` | a2ef5e67760bfc8f2c9a1934d13cd24c7655717e1e903ffcbab66c6289b89e6e |
| `features/goals/components/goal-list-empty-gate/goal-list-empty-when.spec.tsx` | 8bdc3be91f2de814f84047ca757dd8880cb51be80d6df1cb13aaf2531cb91131 |
| `features/goals/components/goal-list-empty-gate/goal-list-empty.spec.tsx` | 7306a2b2167caa1708e7be5244c9272d0157f4a5b4a47e09609084673f2b2fc8 |
| `features/goals/components/goal-list-empty-gate/goal-list-filtered-empty.spec.tsx` | 8fad8b047a1a67f7bb4773e0c2fc3e9e25b27667fa9cab77f668749ca208133b |
| `features/goals/components/goal-list-empty-gate/index.spec.tsx` | e04234d22d0f5325e6218938f018205ffe3c53315ca2a34d86f59f17b9002818 |
| `features/goals/components/goal-list-error/index.spec.tsx` | ebf6f170dfac7bdcbe2dadda86da7ed12045c5b875d4a91f3f61140e515bc6ea |
| `features/goals/components/goal-list/index.spec.tsx` | d97f88247e41bdb1216399f8a59bf66e4cf18c5bf0fcfae64b04627a1d09dae4 |
| `features/goals/components/goal-load-error/index.spec.tsx` | e2bcc4f3a1fc53d129ceae1e4f9fc640ec1e31e13eae26b781fdf1f424add343 |
| `features/goals/components/goal-not-found/index.spec.tsx` | c99815b5c1add356db18c7c7c3816d333aa86fddf8f6d1bb08ba9d6e121f2383 |
| `features/goals/components/goal-status-badge/index.spec.tsx` | c2de0f29f754cf11398917e138550a918f9a8e67b8c388b8abaab8df41a94555 |
| `features/goals/components/goal-table-fallback/index.spec.tsx` | 665c76ad76c51a5ba6733f84ff054f208cf4f8c0ab532a0783278039b97e4dc5 |
| `features/goals/components/goal-table/index.spec.tsx` | 5a24620c3cdc409e5e0414c6102ba26acb021d021abcc302b8793f09f80c9050 |
