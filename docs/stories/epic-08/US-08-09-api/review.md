---
artifact_type: review
story: US-08-09-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T19:30:10Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-09-api/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/tests.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
---

# US-08-09-api — Review

## Verdict

PASS — every check passes, every AC of spec v3 has a passing test, and there is no blocking finding.

Version 1 had no blocking finding. Since then the owner removed the Goal of a Contribution from AC-1
and AC-3; the CONF case for it is gone and the other cases are there.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`, same for web | 0, 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (11 cached); api 3993 tests, web 14318; api lint 0 warnings; 3 web lint warnings, no web file is in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 109 files, 1137 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 65 files, 1533 passed (one less than in version 1: the removed case) |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | `git diff -- packages` is the same before and after |
| `pnpm typecheck` | 0 | 6 of 6 tasks |
| `node scripts/pattern-check.mjs 05430b1`, and `--gate` | 0, 0 | 0 lines to fix |
| `grep -rn "workflows/" apps/api/src/modules` | 1 | no match |
| SHA-256 of the test files against `tests.md` | – | 10 of 10 equal; no test repair |

After both suites `archipelago_test` holds 0 users, 0 weeks and 0 Progress Events.

## AC coverage

CONF = `reflections-week-finalize-confirmation.e2e-spec.ts`, RACE = `week-finalization.race.int-spec.ts`,
FIN = `reflections-week-finalize.e2e-spec.ts`, INT = `week-finalization.int-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | CONF: 11 shown changes, a Goal that enters by an Event, 2 saves of the answers, nothing stored, another user's week | yes |
| AC-2 | CONF: old versions refused twice, new ones finalize; two equal reads; `reflections-week-review.e2e-spec.ts`, `openapi.e2e-spec.ts` | yes |
| AC-3 | RACE: 6 changes, each in both orders | yes |
| AC-4 | RACE: the update in both orders; FIN: "changes no Goal, Progress Event, Contribution, plan or answers row" | yes |
| AC-5 | RACE: the save in both orders | yes |
| AC-6 | CONF: 4 unshown changes, a bare week | yes |
| AC-7 | CONF: 11 malformed bodies, an array, a finalized week, order of validation; FIN: unknown field; INT: two calls at once; `openapi.e2e-spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `week-finalization.race.int-spec.ts` | The sequence hold, start, wait for the lock, release is written out in each of the six race tests. Each one is readable alone and no rule is broken | Optional: one local helper, when US-08-10-api or US-08-11-api adds more races |

What was examined without a finding:

- **Concurrency.** The comparison runs after `FOR UPDATE` under `READ COMMITTED`, so it sees each
  committed change of the week, and no writer that takes `WeekLock.assertOpen` can commit before the
  mark. Compared before the lock, the "change first" races would finalize and fail. A repeat finds the
  stored time and compares nothing. A refusal leaves `run`, so a week row made by the lock is rolled back.
- **Same data, same version.** Read in the code, down to the queries: equal minutes are ordered by Goal
  ID, Event-only Goals by ID, plan Goals by position, days by date. The Goal and Project summaries hold
  only ID, name and states, so no priority, row version or live progress is hashed. The extra runtime
  fields in `progress` are figures `attention` already shows. No false refusal follows from any of them.
- **Move of the calculation.** `week-review.ts` equals the code removed from `get-week-review.ts`; the
  status is still read before the minutes.
- **Security.** `SessionGuard` and `CallerWorkspace` are unchanged, each read uses the resolved
  Workspace, both fields are validated, and no version or answer is logged or put in the error.
- **Data access.** One review read and one answers row under the lock, no statement per Goal.

## Promote

No pattern. Two rows of `docs/architecture/module-map.md` replace the present ones.

`P1` — Backend modules, row `reflections`:

| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; US-08-01-api; the review read `GET /reflections/weeks/{week}`: one past week from the first week of use with its status and, in `attention`, the figures of `WeekAttention.of` with deviations by `deviationOf`, no formula of its own; the status is read before the minutes, so `finalized` comes with final minutes; later parts of the review go beside `attention` (D-08-11); `ReviewableWeek` in `application/` is the one check that a Monday is reviewable; it throws `WeekNotReviewableError` otherwise (D-08-12); US-08-02-api; `progress` beside `attention`: Start, End and Change of the planned Goals, or without a plan of those with time or a Progress Event, from the Events and the bounds of `WeekCalendar.pastWeek`, read after the status, US-08-03-api; `weeklyAttention` beside them: the minutes of each Goal with time on the seven days, from the rows `WeekAttention.of` read and never a second read, Goals of the Current Plan first, then the others by minutes (D-08-13), US-08-04-api; the answers of a past week: `GET` and `PUT /reflections/weeks/{week}/answers` on `app.reflection_answers`, one row per Workspace and week with one `version`, `0` before the first save; stored exactly as sent; a save takes `WeekLock.assertOpen`, and the row stays the week's answers after the finalization, with no state of the week in it (D-08-14, D-08-15), US-08-06-api; `contracts/` publishes `ReviewableWeek`, `WeekNotReviewableError`, `WeekReviewParamsDto`, `PastWeekResponseDto` and `PastWeekItem` for `week-finalization`, US-08-08-api; `WeekConfirmation.assertCurrent` in `contracts/`, only for an open week under its exclusive lock: compares the confirmed versions of the review and of the answers with the week as it is now and throws `WeekReviewChangedError`; the version of the review is a hash of the whole read that `WeekReview` gives to both the endpoint and the comparison, so a part added to the review later is covered without a list, US-08-09-api; depends on the `identity`, `workspaces`, `weeks`, `analytics` and `goals` contracts; finalizing is the workflow `week-finalization`, and this module writes nothing in it (D-08-16)) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D59, D60, D61, D62, D-05-02, D-06-23, D-08-05, D-08-10, D-08-11, D-08-12, D-08-13, D-08-14, D-08-15, D-08-17 |

`P2` — Workflows, row `week-finalization`:

| `week-finalization` | Finalize a past week (`POST /reflections/weeks/{week}/finalize`): in one Unit of Work `ReviewableWeek.of` (`reflections` contract, before any week row is created), then `WeekFinalization.lock` (`weeks` contract) and, only for an open week, `WeekConfirmation.assertCurrent` (`reflections` contract), then `WeekFinalization.mark`; the comparison follows the lock, so no writer of the week can commit between it and the mark, and a refusal rolls back a week row the lock created (US-08-09-api); the only writer of the finalized state; `reflections` writes nothing, the saved answers row is the finalized Reflection; a repeat or a concurrent second call answers the first time and writes nothing; the workflow reads no clock (US-08-08-api) | delivered | EPIC-08 | BR-028, BR-029, ADR-014, ADR-016, D-08-05, D-08-15, D-08-16, D-08-17 |

## For the human

- **Look at:** `finalize-week.ts` (order: lock, compare, mark), `week-confirmation.ts` and
  `review-fingerprint.ts`.
- **Names and states.** Renaming, completing or archiving a Goal or Project takes no week lock. A change
  that commits after the comparison read it counts as made after the finalization (D-08-17).
- **US-08-10-api** must keep the very read that was compared; `assertCurrent` returns nothing today.
- **Releases.** A release that changes the shape of the review read refuses, once, the confirmations
  read before it. The user reviews again.
- **Test database.** The `test:int` failure reported in `implementation.md` version 2 did not recur here.
  Which earlier run left the row is still unknown; if it returns, look for an interrupted test run first.
- **Old wording.** `spec.md` → Open points still says that `story.md` names the Goal of a Contribution; it no
  longer does. `clarification.md` (Q1, Story changes) still does. Neither changes the contract.
