---
artifact_type: test_report
story: US-04-17-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-11T07:34:43Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-17-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/plan.md, version: 1 }
feedback:
  - { at: 2026-12-11T07:34:06Z, from: REVIEW, key: test_gap }
---

# US-04-17-api — Tests

All tests are in `apps/api/test/contributions-lifecycle.e2e-spec.ts`. Per the story Notes, spec "Expected first run" and plan Approach, the behavior already holds: the tests are expected to pass on entry and no production code was added to make one fail.

## Tests

| AC         | Test file                                           | Test name (scenario)                                                                     | Level  |
| ---------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------ |
| AC-1, AC-4 | `apps/api/test/contributions-lifecycle.e2e-spec.ts` | create leaves the Goal row and history equal (1)                                         | e2e    |
| AC-1, AC-4 | same                                                | edit leaves the Goal row and history equal (2)                                           | e2e    |
| AC-1, AC-4 | same                                                | delete leaves the Goal row and history equal (3)                                         | e2e    |
| AC-1, AC-4 | same                                                | edit then delete on a Completed Goal leave it equal (4)                                  | e2e    |
| AC-2, AC-4 | same                                                | Goal archive / restore / complete / reopen / edit (5-9, five tests)                      | e2e    |
| AC-3, AC-4 | same                                                | Project archive (10); restore then 409 week_finalized on edit and delete (11); edit (12) | e2e    |
| AC-2, AC-3 | `apps/api/test/support/contribution-fixtures.ts`    | `contributionFullRowsOf` (support helper, exercised by 5-12)                             | update |

Scenario 11 also snapshots the Contribution full rows after the restore and asserts them `toEqual` after the two `409 week_finalized` calls (AC-3 "stays deep-equal"). Goal snapshots use the shared `snapshotOf` (`test/support/goal-transition-e2e.ts`); no local copy.

Every operation asserts 2xx (so a rejected call cannot pass as "unchanged") and compares a bystander Workspace's Goal row, history and Contribution rows before and after (AC-4, in every scenario).

## Stubs

None.

## Red run

Command: `pnpm exec vitest run --config vitest.config.e2e.ts test/contributions-lifecycle.e2e-spec.ts` in `apps/api`, exit 0, 12 passed, 0 failed (re-run after the round-2 fixes).

No test is red. Expected and recorded per the story Notes and spec: the lifecycle independence already holds (`contributions` only takes `FOR SHARE` locks on the Goal; Goal and Project repositories never write `app.contributions`). The tests are regression guards; none was weakened to pass: each scenario asserts the 2xx status and whole-row equality including `updated_at` and `version`.

## Green on entry

All 12 tests, for the reason above (no behavior is missing; story Notes: "TEST_FIRST records that as expected"). Scenario 11 with the new deep-equal check passes too: the `409 week_finalized` paths of Edit and Delete write nothing.

## Deviations from the plan

- Goal and Project PATCH bodies use `priority: 'P3'` (the DTOs take `P1`..`P4`, as `goals-update` / `projects-update` do), not the numeric `2` of the plan's request-body note.
- Contribution Edit sends `note: 'Edited'` and `durationMinutes: 45` with the stored date (same week).
- `postProjectAction`, `patchGoal` and the other HTTP wrappers are local to the spec, as planned.

## Checks

`pnpm lint` and `pnpm typecheck` in `apps/api`: exit 0, no warnings. `prettier --write` on the spec file: clean.

## Test file hashes

| Test file                                           | SHA-256                                                          |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/api/test/contributions-lifecycle.e2e-spec.ts` | e88e94729d749f753ed1b33b19e28b171bb7c89dde17df8e2c3ede1399c4f416 |
| `apps/api/test/support/contribution-fixtures.ts`    | c09e37c514955da2242b795bb38f3308b378ed370b1a14b565c1d0858e222706 |

## Feedback addressed

| Finding | Change                                                                                                                                                                                                                                          |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | Scenario 11: `before = await contributionSnapshot(user)` after the restore `expectUnchanged`; after the edit and delete `409`s, `expect(await contributionSnapshot(user)).toEqual(before)` replaces the `toContain(finalizedId)` check.         |
| F2      | Local `goalSnapshot` deleted; `snapshotOf(projectId, goalId)` imported from `test/support/goal-transition-e2e.ts` and used for the user (scenarios 1-4) and the bystander. The now-unused `goalRowsOf` / `goalTransitionsOf` import is removed. |
