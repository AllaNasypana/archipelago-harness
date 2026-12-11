---
artifact_type: implementation_plan
story: US-04-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-11T08:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/spec-review.md, version: 1 }
---

# US-04-17-api — Plan

## Approach

Test-only story (spec Summary, R7): one new e2e file drives the delivered Contribution, Goal and
Project endpoints over HTTP and compares whole-row snapshots taken before and after each call.
One additive fixture helper reads full Contribution rows (with `created_at`, `updated_at`), because
`contributionRowsOf` omits the timestamps (C2). Everything else reuses existing helpers. No
production code, DTO, migration or error code. Tests are expected to pass on the first run
(story Notes); no code is added to make one fail.

## Changes

Order: support helper first, then the spec file.

| #   | File (create / modify)                                   | What and why                                                                                                                                                                                                                                                            | AC                   |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1   | `apps/api/test/support/contribution-fixtures.ts` (modify) | Add `contributionFullRowsOf(workspaceId: string): Promise<ContributionFullRow[]>` and `interface ContributionFullRow extends ContributionRow { created_at: Date; updated_at: Date }`. `SELECT *`-equivalent with `date` as `to_char(date,'YYYY-MM-DD')`, `request_id::text`, ordered `created_at, id`; `[]` while the table is missing. `contributionRowsOf` is untouched. | AC-2, AC-3, AC-4     |
| 2   | `apps/api/test/contributions-lifecycle.e2e-spec.ts` (create) | The 12 scenarios of spec "Scenario table" in three `describe` blocks (AC-1, AC-2, AC-3), each also comparing the bystander Workspace (AC-4). Local helpers below. | AC-1, AC-2, AC-3, AC-4 |

Local helpers inside #2 (not exported, no new support file; one use each):

- `seedWorkspace(options)` — `weekCaller(app)` + `insertProject` + `seedGoal` (from `goal-transition-e2e.ts`, which takes `{workspaceId, projectId}`) + optional Contributions: `open` (2026-03-10, open week) and `finalized` (2026-03-03, after `insertWeek(workspaceId, '2026-03-02', true)`). Answers `{ user, projectId, goalId, openId?, finalizedId? }`. Options: goal `progress`/`status`/`archived`, project `archived`, which Contributions.
- `goalSnapshot(projectId, goalId)` — reuse `snapshotOf` from `goal-transition-e2e.ts` (Goal row + history); no new code.
- `bystander()` — a second `seedWorkspace` with one Goal (`progress: 40`), one open and one finalized Contribution; returns `{ capture(): Promise<Snapshot> }` combining `goalRowsOf`, `goalTransitionsOf` and `contributionFullRowsOf`.
- `expectUnchanged(call, capture)` — `before = await capture(); response = await call(); expect(response.status).toBeLessThan(300); expect(await capture()).toEqual(before)` (2xx asserted so a rejected call cannot pass as "unchanged", spec Response DTO).
- HTTP wrappers: `postContribution`, `patchContribution`, `deleteContribution` (Bearer token, `supertest`), `patchGoal`, `patchProject`; transitions via `postGoalAction`; Project transitions via a local `postProjectAction(token, id, 'archive' | 'restore')`.

Request bodies (F1): Contribution Create `{ goalId, date: '2026-03-10', durationMinutes: 20, requestId: randomUUID() }`; Edit `{ date: <same stored date>, durationMinutes: <changed>, version: 1 }` (same week, no cross-week rules); Goal PATCH `{ name: 'Run more', priority: 2, version: <current> }`; Project PATCH `{ name: 'Health+', priority: 1, version: <current> }`. Goals seeded with `deadline: null` (BR-008 not touched); `description` omitted. The current `version` is read from the seeded row (`1`), never guessed after a call.

Open week (F3): nothing is seeded for `2026-03-09`; a missing `weeks` row is an open week. The finalized week `2026-03-02` is seeded with `insertWeek(…, true)` (D-04-10, ADR-014). Clock: `FakeClock` at `2026-03-18T12:00:00Z` as in `contributions-delete.e2e-spec.ts`.

## Impact

- No production file changes; OpenAPI and `packages/api-client` unchanged (nothing to regenerate).
- Existing tests: none changes an expectation. `contributionRowsOf` and its callers are untouched (new helper is additive); no existing test needs new setup.
- Cleanup: every row created hangs off the users created by `weekCaller`, so `cleanIdentity()` in `afterEach` removes it (pattern 03: nothing may stay in `archipelago_test`). The bystander user is created by `weekCaller` too.
- Out of scope, carried from spec-review F4: repeated transitions (NFR-003 D30, ADR-016 §4) belong to the EPIC-02 / EPIC-03 transition stories; Progress Events to EPIC-05 (D-04-10).
- Risk: a failing scenario names a real defect, fixed in the module that owns the written table (R7), outside this plan.

## Patterns

| §   | Topic                  | How the plan follows it (Changes #)                                                                                                                                  |
| --- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 03  | Test levels and files  | HTTP flow in `test/*.e2e-spec.ts` (#2), no int-spec, no other module's internals; runs against `archipelago_test` serially via `pnpm test:e2e`; `cleanIdentity` after each test; users via `weekCaller` (#2). |
| 03  | Fixtures in test/support | The only new shared helper is a fixture in `test/support/` (#1); one-use helpers stay local to the spec (#2); existing `snapshotOf`, `postGoalAction`, `seedGoal`, `goalRowsOf`, `goalTransitionsOf`, `insertWeek`, `insertContribution`, `weekCaller`, `FakeClock`, `createE2eApp` reused, none redefined. |
| 03  | Dates (ADR-006)        | Contribution `date` read as `to_char` string, never a JS Date (#1).                                                                                                  |
| —   | Module boundaries (apps/api/AGENTS.md) | Test talks HTTP and the database fixtures only; no import from `src/modules/**` (#2).                                                    |

## Migration

None.

## Decisions

- Scenarios are separate `it` blocks, not `it.each`: seeds and operations differ per row, and a failure names its scenario (spec Open points).
- Helper name `contributionFullRowsOf` as the spec proposes.
- AC-4 (F2): the bystander is seeded in every scenario and compared before and after it (superset of "once per AC", which rows 1, 5 and 10 would satisfy); the cost is one extra seed helper call per test.
- No library, ADR or convention is introduced.

## AC → test matrix

All in `apps/api/test/contributions-lifecycle.e2e-spec.ts` (level e2e) unless noted; scenario numbers are those of spec "Scenario table". Expected first run: all pass (A1).

| AC   | Test level | Test file                                                  | Cases                                                                                                                                                                                                                                                  |
| ---- | ---------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | e2e        | `apps/api/test/contributions-lifecycle.e2e-spec.ts`        | 1 create on Active Goal (progress 50) → Goal row + history equal; 2 edit; 3 delete; 4 Completed Goal (progress 100): edit then delete (BR-014 D24), each 2xx and Goal row + history equal after each                                                    |
| AC-2 | e2e        | same                                                       | 5 archive; 6 restore (seed archived); 7 complete (progress 100); 8 reopen (seed completed, progress 100); 9 edit Goal (name, current version) — each: open + finalized Contribution full rows equal after the call                                      |
| AC-3 | e2e        | same                                                       | 10 Project archive; 11 Project restore (seed archived Project) → rows equal, then Edit and Delete of the finalized one each answer `409` with code `week_finalized`, rows still equal; 12 Project edit (name, current version) → rows equal              |
| AC-4 | e2e        | same                                                       | Bystander Goal row + history + Contribution full rows (open and finalized) equal before/after in every scenario 1–12, via `expectUnchanged`                                                                                                              |
| —    | support    | `apps/api/test/support/contribution-fixtures.ts`           | `contributionFullRowsOf` exercised by scenarios 5–12 (no separate test; a helper that selected too little would make scenarios 5–12 weaker, so the implementor checks it returns `created_at`, `updated_at`, `version`, `request_id`)               |

## Checks

- `pnpm --filter @archipelago/api test:e2e -- contributions-lifecycle` (needs `pnpm db:up`), then the full `pnpm --filter @archipelago/api test:e2e` to confirm no other spec regressed.
- `pnpm --filter @archipelago/api lint` and `typecheck`; read warnings for the two changed files.
- `pnpm exec prettier --check` on the two changed files.
- `git status` shows only the two test files under `apps/api/test/` changed (no `src/`, no `prisma/`).
