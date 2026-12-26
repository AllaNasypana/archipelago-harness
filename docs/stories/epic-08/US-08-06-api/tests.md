---
artifact_type: test_report
story: US-08-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T10:26:38Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-06-api — Tests

## Tests

Paths are under `apps/api/`; `R/` = `src/modules/reflections/`. ACs are those of `spec.md`.
E = `test/reflections-week-answers.e2e-spec.ts`, I = `R/application/save-week-answers.race.int-spec.ts`,
D = `R/presentation/save-week-answers.request.dto.spec.ts`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1 | E | "saving and reading": raises the version with each save…; stores each answer exactly as sent…; saves three blank answers… | e2e |
| 2 | E | answers three empty strings, version 0 and no-store…; reads the same answers and version after the finalization | e2e |
| 3 | E | "a stale save": 0 / lower / higher with answers stored; version 1 with nothing stored; same body sent again | e2e |
| 3 | I | two first saves with the week row there; without a week row; two saves of one version | int |
| 4 | D | per answer field: `reflectionAnswerVectors` accept and reject (E1, E2); missing / null / number (E3) | unit |
| 4 | D | "version and unknown keys": E4, E5, E6, bounds 0 and 2147483647 | unit |
| 4 | `R/application/save-week-answers.spec.ts` | saves three answers of 2,000 units; refuses 2,001 units in each field before any transaction | unit |
| 4 | E | names exactly the two refused answers and keeps the stored row | e2e |
| 5 | E | "a week that cannot be saved": E9 with and without answers; E7 / E8 for GET and PUT (5 weeks); E1 before E8, E8 before E9, E9 before E10 | e2e |
| 5 | I | a save that holds the week lock makes the finalization wait; a save that waits for an uncommitted finalization | int |
| 6 | E | keeps the answers of two Workspaces apart for the same week | e2e |
| 7 | E | "no answer text in the logs": save, read and refusals; write fails with 500 | e2e |
| E11 | E | 401 before validation: no token, garbage token (`session_expired`: existing `test/session-guard.e2e-spec.ts`) | e2e |
| E12 | E | 500 for a Workspace without a timezone entry | e2e |
| Constraints | `R/infrastructure/prisma-reflection-answers-repository.int-spec.ts` | refuses a Tuesday, version 0, a second row of the week | int |
| Contract | `test/openapi.e2e-spec.ts` | describes reading and saving the answers of a week… | e2e |
| D-08-09 | `scripts/move-test-account-back.int-spec.ts` | moves every listed column N weeks earlier… (`MOVED` gains the table) | update, int |
| D-08-09 | same file | moves the answers of two neighbouring weeks by one week | int |
| Revision trigger | `src/modules/workspaces/infrastructure/workspace-revision-triggers.int-spec.ts` | existing catalog case, not edited | int |
| Command: listed | `scripts/move-test-account-back.command.int-spec.ts` | "are all either moved or listed as having no week (AC-7)", not edited | int |

The last two rows pass now (no table yet) and fail once the table is created without its trigger or
without its entry in the command.

Test support (hashed below): shared vectors `reflectionAnswerVectors` and their export; new
`test/support/reflection-answers-fixtures.ts`; `cleanIdentity()` deletes the answers rows;
`addWeekData` adds one. The fixtures and the delete do nothing while the table is missing.

## Stubs

| File (`R/`) | Content |
| --- | --- |
| `domain/week-answers.ts` | `WeekAnswers`, `MAX_ANSWER_LENGTH`; `assertAnswersWithinLimit` throws |
| `domain/errors.ts` | added `StaleAnswersWriteError`, `AnswerTooLongError` |
| `application/reflection-answers-repository.ts` | the port and `StoredAnswers`, as planned |
| `application/save-week-answers.ts` | `execute` rejects. Constructor order the tests use: `UnitOfWork`, `CallerWorkspace`, `ReviewableWeek`, `WeekLock`, `ReflectionAnswersRepository` |
| `infrastructure/prisma-reflection-answers-repository.ts` | the three methods reject |
| `presentation/save-week-answers.request.dto.ts` | the four fields, no decorator |

No schema, migration, module, controller, `GetWeekAnswers` or `MOVED_COLUMNS` change.

## Red run

After `pnpm --filter @archipelago/shared build` and `pnpm db:up`; int and e2e one after the other.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/api test` | 1 | 81 failed (all new), 3912 passed |
| `pnpm --filter @archipelago/api test:int` | 1 | 10 failed, 1106 passed |
| `pnpm --filter @archipelago/api test:e2e` | 1 | 28 failed, 1451 passed |

| Failing tests | Where they fail |
| --- | --- |
| D, 36 accept cases and 2 version bounds | promise rejected `validation_failed` instead of resolving |
| D, 24 reject cases | `fieldErrors`: `{ <field>: ['max_length' / 'control_characters'] }` → `undefined` |
| D, 9 E3 cases | keys `['<field>']` → `[]` |
| D, E4, E5, E6 (6) | the expected `fieldErrors` of `version` / `workspaceId` → `undefined` / no keys |
| use case: 2,000 units | rejected `not implemented` (stub) instead of resolving |
| use case: 2,001 units (3) | instance of `AnswerTooLongError` → `Error: not implemented` |
| I: the three two-save cases and the save holding the lock | `not implemented` at the `SaveWeekAnswers` stub |
| I: save waits for a finalization | the save must wait: `true` → `false` |
| constraints (3) | code `23514` / `23505` → the relation does not exist |
| move: every listed column | `before.reflection_answers` not empty → `[]` |
| move: neighbouring weeks | two answers rows → `[]` |
| E: AC-1, AC-2, AC-4, AC-6, AC-7, and AC-3 / AC-5 cases that save first | status `200` → `404` (no route) |
| E: other AC-3, AC-5 cases, E11, E12 | status `409` / `400` / `401` / `500` → `404` |
| contract | `operationId` `getWeekAnswers` → `undefined` |

`pnpm turbo run typecheck lint` for api and shared passes with 0 warnings;
`node scripts/pattern-check.mjs --gate` finds nothing.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/scripts/move-test-account-back.int-spec.ts | 1fd1b10054af877a01737a6342a5c1e8f5043b7b76c147e9510a09b6708d7e1c |
| apps/api/test/openapi.e2e-spec.ts | ef6fdd4ff4dd1b9d3dd3680c2546986a1944fee414379dd203335b9217f84e4b |
| apps/api/test/support/account-rows.ts | 3d84ad053129e9d7259b28baa0ad146eee5f5c3ac658552e9c45d8cf2f1398e6 |
| apps/api/test/support/identity-fixtures.ts | 08b2cb45af3e9bd0f084c258e0aad3d4b29f5702273278e718f14674e9f07a95 |
| packages/shared/src/validation-vectors/index.ts | 2801926c8b6018eb7573860dfe9ceef9a2de75d596cb34fadaaeae03888c97c3 |
| apps/api/src/modules/reflections/application/save-week-answers.race.int-spec.ts | cb2d418b132426ee94458f696596a6902cd89c612efae8f4de8260d4af702936 |
| apps/api/src/modules/reflections/application/save-week-answers.spec.ts | e8929a50ae2cae186408d1b76e28b87bc7c07ae39e5b88797a521a567f73c216 |
| apps/api/src/modules/reflections/infrastructure/prisma-reflection-answers-repository.int-spec.ts | 23e1c4da4d8f266bbcc7e00ebc2d474eaf8c75927e7ca7fe2bf618ab812f0d2e |
| apps/api/src/modules/reflections/presentation/save-week-answers.request.dto.spec.ts | 0f2ea10c6778b0b85df6fc9f79767d3ae7f67688ebc8e3ace2fb55faf0421619 |
| apps/api/test/reflections-week-answers.e2e-spec.ts | 01038f50c8e33d76d21b3edb5a6fdad85164af063d3381bd00b03a18e4d2a190 |
| apps/api/test/support/reflection-answers-fixtures.ts | 54b89ce0b7ca287efb9f11da1747d502707f37b433cd8e32316c6d3a79350a2f |
| packages/shared/src/validation-vectors/reflection-answer.ts | edd8eca1e3cac0ec9fbe10fccc310868cfbd79d3108e331518d92a5dbbfcc414 |
