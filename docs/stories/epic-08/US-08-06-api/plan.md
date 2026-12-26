---
artifact_type: implementation_plan
story: US-08-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T10:14:14Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-06-api — Implementation plan

## Approach

`reflections` gets its first table, `app.reflection_answers`, one repository port with three
statements, and two use cases: `SaveWeekAnswers` and `GetWeekAnswers`. A save is one transaction:
Workspace, `ReviewableWeek`, `WeekLock.assertOpen`, one write. The write itself decides staleness (the
unique key for `version` 0, the conditional update for the rest), so there is no pre-read, no row lock
and no re-read. The existing `ReviewableWeek`, `WeekReviewParamsDto` and text validators are reused; no
other module's code changes. Outside the module only the local move command changes, because the new
row belongs to a week (D-08-09).

## Changes

Paths are under `apps/api/`; `R/` = `src/modules/reflections/`.

| # | File | What and why | AC |
| --- | --- | --- | --- |
| 1 | `R/domain/week-answers.ts` (create) | `type WeekAnswers = { wentWell: string; didNotGoAsPlanned: string; willChangeNextWeek: string }`; `MAX_ANSWER_LENGTH = 2000`; `assertAnswersWithinLimit(answers: WeekAnswers): void`, which throws `AnswerTooLongError` when one is over the limit in UTF-16 units (BR-031) | 4 |
| 2 | `R/domain/errors.ts` (modify) | `StaleAnswersWriteError` and `AnswerTooLongError`, both `extends Error`, without any answer text in them | 3, 4, 7 |
| 3 | `R/application/reflection-answers-repository.ts` (create) | `type StoredAnswers = WeekAnswers & { version: number }`; abstract `ReflectionAnswersRepository`: `find(ref: { workspaceId; weekStart }, tx): Promise<StoredAnswers \| null>`; `insertFirst(input: { workspaceId; weekStart; answers: WeekAnswers }, tx): Promise<StoredAnswers \| null>`, `null` when the week has answers; `update(input: { workspaceId; weekStart; expectedVersion: number; answers: WeekAnswers }, tx): Promise<StoredAnswers \| null>`, `null` when `expectedVersion` is not the stored one | 1, 2, 3 |
| 4 | `R/application/save-week-answers.ts` (create) | `SaveWeekAnswers.execute(command: { userId; week; version: number; answers: WeekAnswers }): Promise<StoredAnswers>`. `assertAnswersWithinLimit` before `UnitOfWork.run`, then the order of spec → Use cases; `version === 0` picks `insertFirst`, else `update`; `null` throws `StaleAnswersWriteError` | 1, 3, 4, 5, 6 |
| 5 | `R/application/get-week-answers.ts` (create) | `GetWeekAnswers.execute(query: { userId; week }): Promise<StoredAnswers>`; no row gives three empty strings and `version` 0 | 2, 5, 6 |
| 6 | `prisma/schema.prisma` (modify) | model `ReflectionAnswers` (spec → Persistence) with a `///` line naming its owner and the CHECKs; back-relation `reflectionAnswers` on `Workspace` | 1 |
| 7 | `prisma/migrations/<timestamp>_add_reflection_answers/migration.sql` (create) | see Migration | 1, 3 |
| 8 | `R/infrastructure/prisma-reflection-answers-repository.ts` (create; delete `.gitkeep` beside it) | `PrismaReflectionAnswersRepository extends ReflectionAnswersRepository`: the three raw statements of spec → Persistence; one row mapper and one column list for all three | 1, 2, 3, 6 |
| 9 | `R/presentation/save-week-answers.request.dto.ts` (create) | `SaveWeekAnswersRequestDto`: three answers and `version` (spec → Request DTO). One file-local property decorator (`applyDecorators`) holds the answer rules and `maxLength`, so they are not written three times | 1, 4 |
| 10 | `R/presentation/week-answers.response.dto.ts` (create) | `WeekAnswersResponseDto` with `static from(answers: StoredAnswers)` | 1, 2 |
| 11 | `R/presentation/reflections.controller.ts` (modify) | `getWeekAnswers` (`@Get('weeks/:week/answers')`, `no-store`) and `saveWeekAnswers` (`@Put` of the same path); the `409` description names `week_finalized` and `stale_write`. File-local `toApiError(error: unknown): unknown` for E8, E9, E10, used by both and by `getWeekReview` instead of its inline mapping | 1–5 |
| 12 | `R/reflections.module.ts` (modify) | `{ provide: ReflectionAnswersRepository, useClass: PrismaReflectionAnswersRepository }` and `provide(...)` of #4 and #5; `WeekLock` comes from the imported `WeeksModule`. No new import of a module, no export | 1, 2 |
| 13 | `scripts/move-test-account-back.ts` (modify) | `MOVED_COLUMNS.reflection_answers = { dates: ['week_start'], instants: [] }`. After the second `lockWeeks()` read the IDs ordered by `week_start`; `shift` one row at a time in that order, beside the plans. `MoveResult` unchanged; the "one row at a time" comment covers it | D-08-09 |
| 14 | `packages/api-client/openapi.json`, `src/generated` | regenerate (`openapi:generate`) and commit | contract |

**Written by TEST_FIRST** (test support, not product code):

| # | File | What |
| --- | --- | --- |
| T1 | `packages/shared/src/validation-vectors/reflection-answer.ts` (create), `index.ts` (modify) | `reflectionAnswerVectors: NormalizedVectorSet`, values of spec → Shared vectors |
| T2 | `test/support/reflection-answers-fixtures.ts` (create) | `insertAnswers(...)` and `answersRowsOf(workspaceId)`: every row of one Workspace, `week_start` as text; empty while the table is missing |
| T3 | `test/support/identity-fixtures.ts` (modify) | `cleanIdentity()` deletes the answers rows before `workspaces` |
| T4 | `test/support/account-rows.ts` (modify) | `addWeekData` adds an answers row for its week; its comment names it |

T3 and T4 stand behind `tableExists('reflection_answers')`, as the statements around them: without the
guard every suite with a user fails in the red run, before the migration exists.

## Impact

**Must not change:** the body, codes and precedence of `GET /reflections/weeks/{week}` after its mapping
moves into `toApiError` (`test/reflections-week-review.e2e-spec.ts` stays as it is); the printed line of
the move command; the module's dependencies and its empty `exports`.

**Queries.** Fixed for each request. Save: Workspace, timezone history, the two statements of the week
lock, one write. Read: Workspace, timezone history, one select. A row holds at most 6,000 UTF-16
units; nothing grows with user data. The unique key serves the read and the update. The body stays
far below Express's default limit of 100 kB, also with every unit escaped.

**Locks.** The week row `FOR SHARE`, then the answers row through its write (ADR-014 order), then the
Workspace row at `COMMIT` (deferred trigger). The length check runs before the transaction.

| Each write (`apps/api/AGENTS.md`) | Answer |
| --- | --- |
| Two at once | first saves: the unique key; later saves: the conditional update, which re-checks `version` after waiting for the row. One wins, the other is `409 stale_write` |
| A retry | `409 stale_write`, applied once (ADR-016 §1) |
| Row changed since read | the `version` match (ADR-012) |
| Another Workspace | not addressable; every statement filters by the resolved `workspaceId` |
| A state the UI never sends | `version` ≥ 1 with nothing stored, a finalized or not reviewable week: refused; the week row `assertOpen` made rolls back |
| Fails halfway | one transaction |
| Finalization at the same time | the week lock: one waits for the other (ADR-014) |

**What could regress.** `cleanIdentity()` runs in every database suite: a missed delete fails them all on
the `RESTRICT` key. `version` can overflow only after 2,147,483,647 saves of one week: no guard.

**Review findings.** F4: an unpaired surrogate is stored as U+FFFD, accepted as written, no code and no
vector. F5: the control-character rule stays in the DTO, as for the other texts. Both remain the
owner's to change at the gate.

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| 1 | Unit of Work | One `run` with an explicit `tx`; `assertOpen` once, before the own row; `ON CONFLICT DO NOTHING RETURNING` and the conditional update, no `P2010` catch, no retry: #4, #8. The read creates no week row: #5 |
| 3 | Tests | Vectors shared; database cases only in `int` and `e2e`; the injected failure replaces one method of the real adapter: matrix |
| 4 | Conventions | ADR-005, 006, 011, 012, 014, 016 as decided; no new one |
| 6 | Persistence, logging | snake_case maps, `week_start` in raw SQL only, CHECKs and revision trigger in the creating migration, the move command: #6, #7, #8, #13. No log call |
| 7 | HTTP | `MaxUtf16Length`, `NoControlCharactersExceptTabAndLineBreaks`, the existing `week` DTO; mapping in `presentation/`; client regenerated: #9, #11, #14 |
| 8 | Authentication | `SessionGuard`, `@CurrentPrincipal()`, `CallerWorkspace.of` inside the transaction: #4, #5, #11 |

Searched before planning: no existing helper covers #1 or #8. `createFirst` and `StalePlanWriteError` of
`focus` are its own and are not imported.

## Migration (api `app`)

- Name `add_reflection_answers`: `prisma migrate dev --create-only`, then add by hand, under a header
  comment that says why: `reflection_answers_week_start_monday_check`,
  `reflection_answers_version_check` and the deferred trigger
  `reflection_answers_bump_workspace_revision`.
- Additive: one empty table, no existing row is read or changed, no backfill.
- Locally: `prisma migrate dev` for the development database, then `prisma:generate`; the test
  database is migrated by the `globalSetup` of `test:int` and `test:e2e`. No reset of either is needed.

## Decisions

| Topic | Choice |
| --- | --- |
| Library, ADR | none new |
| One `PUT` with `version` ≥ 0 | C3 of the clarification; departs from the letter of pattern 01 (create exactly `0`, edit ≥ 1), keeps both of its statements. Promotion is the owner's choice at acceptance |
| Two write methods in the port | each is one statement with one meaning of `null`, as in `focus`; the use case shows which one runs |
| Names | `WeekAnswers` in code, since `ReflectionAnswers` is the Prisma model (pattern 06) |

## AC → test matrix

e2e file **E** = `test/reflections-week-answers.e2e-spec.ts` (new). Race file **I** =
`R/application/save-week-answers.race.int-spec.ts` (new). DTO file **D** =
`R/presentation/save-week-answers.request.dto.spec.ts` (new). ACs are those of `spec.md`.

| AC | Level | File | Cases |
| --- | --- | --- | --- |
| AC-1 | e2e | E | first save → `version` 1, later save → 2, a `GET` after each gives the same body; exactly as sent, each text in its own field (outer spaces, final line break, CR + LF, tab, emoji); three blank answers → 1, the same body again → 2 |
| AC-2 | e2e | E | nothing stored → empty strings and 0, no week row and no answers row; finalized after a save → same answers and `version`; `Cache-Control: no-store` on the `GET` |
| AC-3 | e2e | E | E10: `0` with answers stored, lower, higher, ≥ 1 with none stored → only `code`, row unchanged or absent, no new week row; the applied body repeated → `409`, `version` raised once |
| AC-3 | int | I | two first saves, week row present: the second reaches `insertFirst` and waits, then is stale; two first saves, no week row: the second waits before `insertFirst`, then is stale, one week row and one answers row; two saves of one `version`: the second waits, then is stale, the row has the first one's answers and `version` 2 |
| AC-4 | unit | D | `reflectionAnswerVectors` for each of the three fields: accept equals `stored`, reject gives exactly E1 or E2 |
| AC-4 | unit | `R/application/save-week-answers.spec.ts` (new) | 2,000 units in every answer pass; 2,001 in each one of the three → `AnswerTooLongError`, no transaction begun |
| AC-4 | unit | D | E3 (missing, `null`, number), E4, E5 (missing, fraction, string), E6 (`workspaceId`); `version` 0 and 2147483647 pass |
| AC-4 | e2e | E | wiring: 2,001 units in one answer and NUL in another → exactly these two `fieldErrors`, stored row unchanged |
| AC-5 | e2e | E | E9 with answers (row unchanged) and without (no row); for `GET` and `PUT`: no date, Tuesday, current week, future week, week before the first → E7 / E8, no answers row, no week row |
| AC-5 | e2e | E | precedence: over the limit on the current week → E1; finalized week before the first one → E8; finalized with a stale `version` → E9 |
| AC-5 | int | I | a save that holds the week lock makes the finalization wait, both commit; a save that waits for an uncommitted finalization → `WeekFinalizedError`, nothing stored |
| AC-6 | e2e | E | two users, the same Monday, both `version: 0`, one saves again: each reads only its own |
| AC-7 | e2e | E | captured output over a `200` save and read, E1, E2, E9, E10: no marker; write failure with the marker in its message → `500` with only `internal_error`, the line `request failed` present, no marker |
| E11 | e2e | E | no token, garbage token → `401 session_invalid`: `GET` with a Tuesday, `PUT` with an answer over the limit. `session_expired`: existing case in `test/session-guard.e2e-spec.ts` |
| E12 | e2e | E | no timezone entry → `500 internal_error` on both endpoints |
| Constraints | int | `R/infrastructure/prisma-reflection-answers-repository.int-spec.ts` (new) | direct insert of a Tuesday, of `version` 0 → `23514`; a second row of the week → `23505` |
| Revision trigger | int, existing | `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | the catalog case; no edit |
| Command: listed | int, existing | `scripts/move-test-account-back.command.int-spec.ts` | "are all either moved or listed as having no week (AC-7)"; no edit |
| Command: moved | int | `update` `scripts/move-test-account-back.int-spec.ts` | "moves every listed column N weeks earlier…": `MOVED` gains `reflection_answers: { dates: ['week_start'] }`, the counts stay. New case: answers in two neighbouring weeks move by one week |
| Contract | e2e | `test/openapi.e2e-spec.ts` (new cases) | both operations, statuses, body and response as in spec → Tests; the existing drift checks need #14 |

**For TEST_FIRST**

- The week under test is a past Monday (clock 2026-03-18: use `2026-03-09`). The race tests of `focus`
  use the current week, which is refused here.
- Race double: a subclass of the real adapter that signals on entering the write and pauses **after**
  `super.insertFirst` / `super.update`. The doubles of `focus` pause before the write; here the week lock
  is shared, so the second save would then win instead of waiting. Detect the wait with `waitsForLock`.
- Unit use case: `CountingWeekRepository.lockShared` rejects, so the passing case needs a week
  repository that answers an open week. "No transaction" is an empty log of `PassThroughUnitOfWork`.
- `500` case: take the adapter from the app by its port token (`strict: false`), make `insertFirst`
  reject once, restore it. `captureLogs()` starts after the app is built.
- Neighbouring weeks: insert the later week's row first (`seedFullAccount`), then the earlier one with
  `insertAnswers`; in ascending order a single `UPDATE` could pass by luck.

## Checks

Beyond the baseline, from the repository root, with `pnpm db:up`:

1. `pnpm --filter @archipelago/shared build` (the vectors), `pnpm --filter @archipelago/api prisma:generate`
2. `pnpm --filter @archipelago/api test:int`, then `pnpm --filter @archipelago/api test:e2e` (never together)
3. `pnpm --filter @archipelago/api openapi:generate` leaves no diff
4. `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/shared`,
   `pnpm --filter @archipelago/web typecheck` (generated client), `pnpm format:check`
5. `node scripts/pattern-check.mjs --gate`

No manual check. At acceptance: the `reflections` row of the module map ("no table yet") and, if the
owner wants it, the one-endpoint form in pattern 01.
