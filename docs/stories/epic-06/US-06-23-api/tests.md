---
artifact_type: test_report
story: US-06-23-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T21:47:51Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-23-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-23-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-19T21:46:03Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-23-api — Test report

Paths under `apps/api/`; `t/` = `test/`, `g/` = `src/modules/goals/infrastructure/`. `update` = existing file changed.

## Tests

| AC                | Test file                                                                                               | Test name (short)                                                                                                                          | Level       |
| ----------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| AC-1              | t/goals-get.e2e-spec.ts                                                                                 | Goal archived with its Project reads true/true                                                                                             | e2e, update |
| AC-1, AC-2        | t/goals-list.e2e-spec.ts                                                                                | `view=archived` / `all`: marked true/true, own true/false, Active false/false                                                              | e2e, update |
| AC-1 repeat       | t/project-archiving.e2e-spec.ts                                                                         | repeat Archive, Complete, Reopen after Project Archive: 200, true/true, state unchanged                                                    | e2e, update |
| AC-1..3           | t/project-archiving.e2e-spec.ts                                                                         | own Archive then Project Archive true/false; Restore Project: A false/false, B true/false; Restore Goal B false/false                      | e2e, update |
| AC-2              | t/goals-get.e2e-spec.ts                                                                                 | Archived Goal gains `archivedWithProject: false`; not archived false/false                                                                 | e2e, update |
| AC-4              | t/goals-update, goals-archive, goals-progress, goals-restore, goals-complete, goals-reopen .e2e-spec.ts | whole-body `toEqual` / `toMatchObject` gain `archivedWithProject: false`; archive also asserts row `archived_with_project` equals the body | e2e, update |
| AC-4              | t/project-archiving.e2e-spec.ts                                                                         | Edit of a Goal restored with its Project false/false                                                                                       | e2e, update |
| AC-4 mapping      | g/prisma-goal-repository.archive-with-project.int-spec.ts                                               | findById, list, update RETURNING, archive / restore RETURNING map the mark                                                                 | int, update |
| AC-4 mapping      | g/prisma-goal-repository.int-spec.ts (findById, create), g/prisma-goal-repository.update.int-spec.ts    | whole-view `toEqual` gains `archivedWithProject: false`                                                                                    | int, update |
| AC-4 mapping      | g/prisma-goal-repository.list.int-spec.ts                                                               | "maps the stored columns to the Goal view (AC-2)": whole-view `toEqual` gains `archivedWithProject: false`                                 | int, update |
| AC-4 mapping      | g/prisma-goal-repository.progress.int-spec.ts                                                           | setProgress "writes progress, version + 1 ... returns the view (AC-1)": whole-view `toEqual` gains `archivedWithProject: false`            | int, update |
| OpenAPI           | t/openapi.e2e-spec.ts                                                                                   | required boolean in `GoalDetailsResponseDto` and `GoalReadResponseDto`, none in `GoalResponseDto`                                          | e2e, update |
| AC-4 Create, AC-5 | t/goals-create.e2e-spec.ts, goals-get, goals-list                                                       | unchanged (see Green on entry)                                                                                                             | e2e         |

Notes: the repository `update` and `setProgress` write only non-archived rows and `archive` of an
archived row returns `null`, so their RETURNING can only read `false`; the `true` mapping is
proved through `findById` and `list`.

## Stubs

None. Plan #5 (typed `GoalView` fixtures gain `archivedWithProject: false`) is IMPLEMENTATION setup, not done here: `typecheck` flags them until then.

## Red run

`pnpm --filter @archipelago/api test:e2e`: exit 1, 25 failed, 1352 passed (no filter applied, full suite). All failures at the assertion (key missing, `undefined` → expected):

- goals-update 1, goals-archive 2, goals-progress 7, goals-restore 2, goals-complete 1, goals-reopen 2: `archivedWithProject` absent from the body.
- goals-get 4 (shape, Archived Goal, two new): missing key; goals-list 2 (shape, new).
- project-archiving 3 new: `[true, undefined]` → `[true, false|true]`.
- openapi 1: `archivedWithProject` undefined in `GoalDetailsResponseDto`.

`pnpm --filter @archipelago/api test:int`: exit 1, 6 failed, 1053 passed: `findById` and `list` (new), `update` RETURNING (new), archive / restore RETURNING (new), and the two existing whole-view `toEqual` (findById, update) at `archivedWithProject` undefined.

`node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Feedback addressed

Re-entry from IMPLEMENTATION (`test_gap`, implementation.md → Test gap):

| Finding | Change                                                                                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1      | g/prisma-goal-repository.int-spec.ts, create "inserts an Active, unarchived Goal ... (AC-1)": `archivedWithProject: false` added beside `archived: false`; row added to Tests |
| T2      | g/prisma-goal-repository.list.int-spec.ts, "maps the stored columns to the Goal view (AC-2)": same; row added                                                                 |
| T3      | g/prisma-goal-repository.progress.int-spec.ts, setProgress "writes progress, version + 1 ... (AC-1)": same; row added                                                         |

Expectation per spec Persistence (create, list, Progress RETURNING select the column) and plan
"Existing int specs" (a whole-view `toEqual` gains the key). No other test changed.

## Green on entry

- T1–T3 (this round): pass on entry, since IMPLEMENTATION already selects and maps the column.
  `pnpm --filter @archipelago/api test:int`: exit 0, 101 files, 1059 passed.
  `node scripts/pattern-check.mjs --gate`: 0 lines.

- `t/goals-create.e2e-spec.ts` body `toEqual` (AC-4 Create): unchanged, passes now and must keep passing; it is the guard that `GoalResponseDto.from` leaks no key.
- AC-5 cases (403, 404, other-Workspace list empty): existing tests, unchanged, pass.

## Test file hashes

| Test file                                                 | SHA-256                                                          |
| --------------------------------------------------------- | ---------------------------------------------------------------- |
| g/prisma-goal-repository.archive-with-project.int-spec.ts | e20490e898896b7efa8e1d29162ebcbe3c0c6ecd4a13298a01f76891123d3fd3 |
| g/prisma-goal-repository.int-spec.ts                      | e371cdeb429f8563813732e24b5786a1283376dceb106228f1c0869f70795749 |
| g/prisma-goal-repository.list.int-spec.ts                 | 1a8c8cad24ff760d51df6ca17175334c88dd770a1acf0f04fb653bbe3e8e550a |
| g/prisma-goal-repository.progress.int-spec.ts             | 18f8a1536d1955742af2a4dd36c38b17187bd909ea8d581ffd6bdabde74a774b |
| g/prisma-goal-repository.update.int-spec.ts               | de13ba7e23ce9576b76be403b4ac105023d31051dbb74168700da56755fb58c6 |
| t/goals-archive.e2e-spec.ts                               | 8bbbe3a3f25227f2735a9b73e6f3b67ab5a13a826371d1f9f04c32a629afdc21 |
| t/goals-complete.e2e-spec.ts                              | 2d712048ebf4af1a14137f7e3bf8445c4d8f13652b7bfd1e38f6794b29340ba3 |
| t/goals-get.e2e-spec.ts                                   | fb3698f75ce7b1b14f4881a08fafba90b2101f8a0a382fb6425250954824152d |
| t/goals-list.e2e-spec.ts                                  | 53993dd2c7644f530f4fd57545d6ec8648510562882eb561c2463cdf8ecb5a20 |
| t/goals-progress.e2e-spec.ts                              | 70aba0deb447bdfdd3ea06ce0262be6335a59d2df082ff441ce61c2945f2a1c3 |
| t/goals-reopen.e2e-spec.ts                                | 1c184456dd74f16607cf452de892b6ce7b7508e77390760036a8deed8bd8231e |
| t/goals-restore.e2e-spec.ts                               | 3eaad71b3060170d22256ddc08d185285a962c52a24f9144a55d53fa93b6d402 |
| t/goals-update.e2e-spec.ts                                | 450eb9e981d40582c2b2343083c56bd63c0da83e2d8c5dc5cb737b3485b49b50 |
| t/openapi.e2e-spec.ts                                     | 643099ff23e74db7805a002acaa499d1d582e0e627fff4c6c9b72888a5e39cb1 |
| t/project-archiving.e2e-spec.ts                           | 9b79a49d90b89de63876b25658dc18ac299b8dd6f3b8b35fc37a8f084a0837f5 |
