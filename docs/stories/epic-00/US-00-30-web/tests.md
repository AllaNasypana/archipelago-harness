---
artifact_type: test_report
story: US-00-30-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:45:44Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-30-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-30-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-30-web/plan.md, version: 1 }
---

# US-00-30-web — Tests

## Tests

| AC | Test file | Test name | Level |
| -- | --------- | --------- | ----- |
| AC-2, AC-1 | `components/component-folders.spec.ts` | `src/features/projects/components has no flat .tsx file (AC-1, AC-2)` (new `it.each` root) | unit, update |
| AC-3 | 25 moved specs below | all existing cases, expectations unchanged, import and `vi.mock` paths only (spec → Import rewrites) | component, update |
| AC-4 | none (static) | `features/projects/index.ts`, `server.ts` untouched; checked by typecheck, build and `git diff` | static |

The 25 specs were moved with `git mv` (main spec → `<n>/index.spec.tsx`, part spec keeps its name in
its owner folder) and only import and `vi.mock` paths were rewritten (spec → Import rewrites).
The guard also gained `US-00-30-web` in its title and the root in its comment. One comment line
in `edit-project-gate/edit-project.spec.tsx` was rewrapped (pattern-check width, 101 columns, text
unchanged). Existing lint warnings in moved files are untouched (`_project` unused in
`edit-project.spec.tsx`, the others sit in files outside this story).

## Stubs

None. The 26 components stay flat until IMPLEMENTATION moves them.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/features/projects src/components/component-folders.spec.ts`
→ exit 1, 26 files failed, 25 passed (the flat specs of other features and the other folders).

- `component-folders.spec.ts` > `src/features/projects/components has no flat .tsx file`: fails at
  the assertion, 26 flat names received → `[]` expected.
- 25 moved specs: `Failed to resolve import "./index"` (main specs) or `"./<part>"` (part
  specs): the component is not yet in the folder (the right reason; no assertion is reached).

## Green on entry

None.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `components/component-folders.spec.ts` | `facb9bb8a1c5575fe2fef1775536b93a04882198f4762b6e158fbdce5660183a` |
| `features/projects/components/create-project-form/index.spec.tsx` | `0cf5be8858bd349ca251b476910e133ff9bb710572e4339aea94e47687939b6c` |
| `features/projects/components/edit-project-fallback/index.spec.tsx` | `a85735c29174516c3ffa61870ec8d364689f809fc4d83f13c9de69a3774f6384` |
| `features/projects/components/edit-project-gate/edit-project-form.spec.tsx` | `fc6554c57685e47335b54ad661d5a81e9beee5e6daf8f9dbc8e9bdcbe42b9bd6` |
| `features/projects/components/edit-project-gate/edit-project.spec.tsx` | `42bed7eea4d81f0807b02fd0db71ef492f570650a9ff6599ebf87dbf439ac8c8` |
| `features/projects/components/edit-project-gate/index.spec.tsx` | `26f3ca7eaaeeb5fb15ab6a7089f41b7564c6c176fe6e723c4d70f971a5f6984e` |
| `features/projects/components/project-details-fallback/index.spec.tsx` | `a2c18979cfacdc976ef67f3e0062f2ada305b52fb4a950705ff5730f1e647577` |
| `features/projects/components/project-details-gate/archive-project-dialog.spec.tsx` | `0d1a2d52366557740c1924baea2fda706c9a1d757a34f6dde80325272e8d8bfe` |
| `features/projects/components/project-details-gate/index.spec.tsx` | `a0f7d4217639cbd958fc86c743101e8e2468c3fe4cd568a549ccb4bfc7baaad2` |
| `features/projects/components/project-details-gate/project-details.spec.tsx` | `16a32e3491fbe167f46fa979659c302ae8b9a14a75f445f291cefa9afc2f2834` |
| `features/projects/components/project-details-gate/project-edit-link.spec.tsx` | `eaa8ff774393e603bdcfdc15c47103fc9177f3ec7b18e5b91d4ac77577fd1b81` |
| `features/projects/components/project-details-gate/project-goals-empty.spec.tsx` | `5d29995c1504250d8fe8115a4a1208596de4c2e185b778eca2818d45f7c97111` |
| `features/projects/components/project-details-gate/project-goals-gate.spec.tsx` | `caa13de2c73d55978eedd9d9601bca32cf36736850833b2c2df4aff1c4aac329` |
| `features/projects/components/project-details-gate/project-goals-section.spec.tsx` | `33985ca6f2fc3c1e428d648957673b6c7d7142ac4d2fc57fc78bf6eb5ce615f5` |
| `features/projects/components/project-details-gate/project-state-actions.spec.tsx` | `bb5d1547b619db946cdc09a3195279492445a3aa9eab7ff25b7b38cd504b0144` |
| `features/projects/components/project-fields/index.spec.tsx` | `e7198586e20b78b83d9fbca8e1ea3b8ba38399a9f215c830f7eaa4403527dd60` |
| `features/projects/components/project-list-create-action/index.spec.tsx` | `d4edb0e27f185f19b9e01efb775b668c143212d9131e69688b1f4a12e00fea6a` |
| `features/projects/components/project-list/index.spec.tsx` | `4ef0319ec201569311bfaff46a6f5e7d2332acc7a3ee50559fe57c5008f3c128` |
| `features/projects/components/project-list/project-list-empty.spec.tsx` | `c9160d14a6c8d710f8570bf46af35430e89bc8b875022903979fe85ae321f1f7` |
| `features/projects/components/project-list/project-list-error.spec.tsx` | `ae81213a0e67af8e631609e9d65901845c5e31ae786b230d83e0b7ca7bf96ce6` |
| `features/projects/components/project-list/project-table.spec.tsx` | `690cbc12d8fae6331b264ad950f997a728e2eb946e7a3127b1243a901f4060c5` |
| `features/projects/components/project-load-error/index.spec.tsx` | `81e6a8c0c780b7cc833dbca8dec63f4df051362597590da060c6f1f14e99ebf1` |
| `features/projects/components/project-not-found/index.spec.tsx` | `fd26f6632dadf25b98e3600517196aeb5a4495eca089b1dbe4844d850f46df19` |
| `features/projects/components/project-status-filter-fallback/index.spec.tsx` | `a0c7c9fe863e47eef59609644c7054f7167f9bde8edcba8d192ccd6430cff440` |
| `features/projects/components/project-status-filter/index.spec.tsx` | `c816dc491ff7a8387f41d2dc711b77db40934505b0c68753da645f95454e6fa7` |
| `features/projects/components/project-table-fallback/index.spec.tsx` | `ef508f6eed45a73e8b323223f748d8490c63db1897f61b51ac4a6f56f71a15a0` |
