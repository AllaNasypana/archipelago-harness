---
artifact_type: review
story: US-08-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T10:39:44Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-06-api — Review

## Verdict

PASS — all checks pass, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (5 cached); api 3993 tests, web 14318; api lint 0 warnings; 3 web lint warnings, no web file is in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 107 files, 1116 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 63 files, 1479 passed |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | `openapi.json` and `types.gen.ts` unchanged by it |
| `node scripts/pattern-check.mjs ae7bcf7`, and `--gate` | 0 | 0 lines to fix |

## AC coverage

E = `test/reflections-week-answers.e2e-spec.ts`, I = `save-week-answers.race.int-spec.ts`,
D = `save-week-answers.request.dto.spec.ts`, U = `save-week-answers.spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | E "saving and reading": versions 1 and 2, exactly as sent, blank and unchanged | yes |
| AC-2 | E: nothing stored (no row created, `no-store`); after the finalization | yes |
| AC-3 | E "a stale save"; I: two first saves with and without a week row, two saves of one `version` | yes |
| AC-4 | D: `reflectionAnswerVectors` for each field, E3–E6; U: domain limit before any transaction; E: wiring | yes |
| AC-5 | E "a week that cannot be saved", precedence included; I: both orders against a finalization | yes |
| AC-6 | E: two Workspaces, the same week | yes |
| AC-7 | E "no answer text in the logs": `200`, refusals, `500` at the write | yes |
| E11, E12 | E "session and server errors" | yes |
| Constraints, contract, D-08-09 | repository int, `openapi.e2e-spec.ts`, `move-test-account-back.int-spec.ts`; existing catalog cases for the trigger and the command | yes |

All 12 test file hashes equal `tests.md`; there are no test repairs.

## Findings

No blocking finding.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Correctness | `presentation/save-week-answers.request.dto.ts`, `Answer` | An unpaired UTF-16 surrogate is accepted and stored as U+FFFD, so that text is not "exactly as sent". The spec states it (Open points) and excludes it from AC-1. Taken from the spec, not re-tested here | Owner's choice: (a) leave it, the `200` shows what was stored; (b) a new rule with its code and vectors, before US-08-06-web mirrors them |
| F2 | non-blocking | Patterns | `patterns/01-unit-of-work.md`, first create of a versioned resource | One `PUT` with `version` ≥ 0 departs from its letter (`@Min(0) @Max(0)`), as the owner decided in C3. Both of its statements and the `409` are used | Text under "For the human", if other modules may use this form |

**Concurrency, read in the code.** Two first saves: the unique key with `ON CONFLICT DO NOTHING`. Two
later saves: `version` in the `WHERE` of one `UPDATE`. A retry: `409`, applied once. Another Workspace:
every statement filters by the Workspace resolved in the transaction. A finalization: `FOR SHARE` on the
week row, taken before the write. A failure halfway: one transaction, which also rolls back a week row
`assertOpen` created.

## Promote

- **P1** — `docs/architecture/module-map.md`, replace the `reflections` row of the modules table with:

| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; US-08-01-api; the review read `GET /reflections/weeks/{week}`: one past week from the first week of use with its status and, in `attention`, the figures of `WeekAttention.of` with deviations by `deviationOf`, no formula of its own; the status is read before the minutes, so `finalized` comes with final minutes; later parts of the review go beside `attention` (D-08-11); `ReviewableWeek` in `application/` is the one check that a Monday is reviewable; it throws `WeekNotReviewableError` otherwise (D-08-12); US-08-02-api; `progress` beside `attention`: Start, End and Change of the planned Goals, or without a plan of those with time or a Progress Event, from the Events and the bounds of `WeekCalendar.pastWeek`, read after the status, US-08-03-api; `weeklyAttention` beside them: the minutes of each Goal with time on the seven days, from the rows `WeekAttention.of` read and never a second read, Goals of the Current Plan first, then the others by minutes (D-08-13), US-08-04-api; the answers of a past week: `GET` and `PUT /reflections/weeks/{week}/answers` on `app.reflection_answers`, one row per Workspace and week with one `version`, `0` before the first save; stored exactly as sent; a save takes `WeekLock.assertOpen`, and the row stays the week's answers after the finalization, with no state of the week in it (D-08-14, D-08-15), US-08-06-api; exports nothing; depends on the `identity`, `workspaces`, `weeks`, `analytics` and `goals` contracts; finalization comes with later EPIC-08 stories) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D59, D60, D61, D62, D-05-02, D-06-23, D-08-10, D-08-11, D-08-12, D-08-13, D-08-14, D-08-15 |

## For the human

- **Migration.** `20261226103011_add_reflection_answers` is applied to `archipelago_test` only. After
  acceptance run `pnpm --filter @archipelago/api exec prisma migrate dev` for the development database;
  until then both answers endpoints and `move-test-account-back` fail there. It only adds an empty table.
- **Look at:** `application/save-week-answers.ts` (order of the checks) and
  `infrastructure/prisma-reflection-answers-repository.ts` (the three statements).
- **F1:** choose (a) or (b).
- **F2, optional text** for the end of that bullet of pattern 01: "A resource always saved whole may use one
  `PUT` with `version` ≥ 0 instead: `0` runs this insert, any other value the conditional write above
  (US-08-06-api)."
- **For US-08-06-web:** a repeat after a lost answer is `409 stale_write`, also when the first attempt was
  applied, and every accepted save raises `version`, an unchanged one too.
- No deferred manual checks.
