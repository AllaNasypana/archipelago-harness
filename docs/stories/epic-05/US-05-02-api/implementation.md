---
artifact_type: implementation_report
story: US-05-02-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-12T12:43:58Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-12T12:24:33Z, from: REVIEW, key: implementation_issues }
  - { at: 2026-12-12T12:40:23Z, from: HUMAN_ACCEPTANCE, comment: "Owner-requested hardening: (1) setProgress also guards on the previous progress (fields gain previousProgress, WHERE adds AND progress = <previous>), new int case; (2) remove week!.weekStart non-null assertion without changing behaviour." }
---

# US-05-02-api — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/api/prisma/schema.prisma` | model `GoalProgressEvent`, back-relations on `Goal` and `Workspace` (`prisma format` realigned those two models' columns) | 1, 3 |
| `apps/api/prisma/migrations/20261212121220_add_goal_progress_events/migration.sql` | new table, index, two FKs, three hand-added named CHECKs; not applied to dev DB | 1, 3 |
| `goals/application/goal-repository.ts` | `setProgress` fields `{ id, version, previousProgress, progress }` (round 3) | 1, 4 |
| `goals/infrastructure/prisma-goal-repository.ts` | `setProgress` (raw conditional UPDATE on id + version + `progress = previousProgress`), `appendProgressEvent` (raw INSERT) | 1, 3, 4, 6 |
| `goals/application/update-goal-progress.ts` | use case, spec steps 1-9, one `unitOfWork.run`; passes the loaded `previousProgress` to `setProgress`; locks `weeks.map(({ weekStart }) => weekStart)` | 1, 3, 4, 5, 7 |
| `goals/presentation/update-goal-progress.request.dto.ts` | DTO decorators (Note as Contribution); `progress`, `version` `@ApiProperty` `type: 'integer'` | 2 |
| `goals/presentation/goals.controller.ts` | `PATCH :id/progress` `updateGoalProgress`, error mapping, 422 `fieldErrors.progress` | 1-5 |
| `goals/goals.module.ts` | `provide(UpdateGoalProgress, …)` with `WeekLock` | 1, 7 |
| `packages/api-client/openapi.json`, `src/generated/*` | regenerated with `openapi:generate` (unchanged in round 3) | 1 |

`GoalProgressUnchangedError`, `NewProgressEvent` and `appendProgressEvent` came from TEST_FIRST (final).

## Deviations from the plan

- **Owner-approved (HUMAN_ACCEPTANCE 2026-12-12T12:40:23Z)**, deviating from spec → Port and Use case step 7 and plan #2, #6, #7: `setProgress` also takes `previousProgress` and its UPDATE adds `AND progress = <previous>`; `null` still means stale (`GoalStaleWriteError`, no re-read). Spec and plan are not edited (not this stage's artifacts).
- `week!.weekStart` replaced by mapping the returned `WeekRef[]` to `weekStarts`: `weeksOfInstants` returns one result per instant (US-05-01-api AC-3), so one instant → the same single week locked. No new branch.
- Parameterless `setProgress()` stubs (`test/support/{goal-transition-unit,goal-references-fakes,goal-status-unit}.ts`, the five `*.spec.ts` of plan Impact) still satisfy the port and are not touched.

## Green run

Round 3, after the last edit:

- `pnpm --filter @archipelago/api test:int`: 74 files, 733 passed (one new case; the same-version race is green).
- `pnpm --filter @archipelago/api test:e2e`: exit 0, 43 files, 993 passed.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`: exit 0, 4/4 tasks, lint 0 warnings, unit 128 files / 2981 passed.
- `node scripts/pattern-check.mjs --width`: nothing found. `prettier --write` on the five changed files: unchanged.
- No schema, migration or OpenAPI change this round, so no `prisma:generate` / `openapi:generate`.

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `apps/api/test/goals-progress.e2e-spec.ts` ("stamps the Event with the server clock…") | `clock.set(later)` moved before `caller()` and the seeding | The sign-in ran at the start instant, and the jump 2 days ahead made the token `401 session_invalid`. Setup order only; every expectation is unchanged. |

### Owner-directed test changes (round 3; not technical repairs)

Directed by the HUMAN_ACCEPTANCE comment ("update … the tests that call setProgress, and add an int case"); hashes differ from `tests.md` for these two files.

| Test file | What changed |
| --- | --- |
| `goals/application/update-goal-progress.spec.ts` | fake `setProgress` takes a `ProgressFields` type with `previousProgress`; the "passes the guard fields…" expectation adds `previousProgress: stored`. No case removed or loosened. |
| `goals/infrastructure/prisma-goal-repository.progress.int-spec.ts` | helper type and the four `setProgress` calls add `previousProgress` (40, or 99 for the 99→100 case); new case "answers null for the current version but another stored progress and leaves the row unchanged (AC-4)": seeded 40, `version` 1, `previousProgress` 30 → `null`, `goalRowsOf` equal to before. |

## Notes for review

- `setProgress` guards id + `version` + previous progress; it has no `archived_at` or status guard and no re-read on `null` (D-05-01 item 3, spec C3): US-05-03-api adds them. `lockOfChild`'s result and `WeekFinalizedError` (500) are deliberately unhandled until then.
- Stale check precedes unchanged (spec step 2 before 3); both run before the clock read and any lock, so 403/404/409/422 create no `app.weeks` row.
- No log call added; Note and body are never logged.
- Migration is applied to `archipelago_test` only; the human applies it to dev after acceptance.
- The schema diff looks larger than the change because of Prisma column realignment.

## Feedback addressed

| Item | Change |
| --- | --- |
| (1) previous-value guard | Port fields gain `previousProgress`; adapter UPDATE adds `AND progress = ${previousProgress}::smallint`; use case passes the loaded value; unit fake/expectation and int calls updated; new int case (other stored progress → `null`, row unchanged). Index and everything else unchanged. |
| (2) `week!.weekStart` | Removed: `assertOpen(workspaceId, weeks.map(({ weekStart }) => weekStart), tx)`; chosen over destructuring `[{ weekStart }]`, whose element is `WeekRef | undefined` under `noUncheckedIndexedAccess`. Unit test `weekStarts: [WEEK_START]` still passes. |
