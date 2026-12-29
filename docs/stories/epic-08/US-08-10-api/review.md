---
artifact_type: review
story: US-08-10-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T20:50:28Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
verdict: PASS
---

# US-08-10-api — Review

## Verdict

PASS — all checks pass, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0, 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks, 11 from the cache; api lint 0 warnings; 3 web lint warnings, no web file in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 110 files, 1144 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 66 files, 1555 passed |
| `pnpm --filter @archipelago/api openapi:generate` | 0 | no diff under `packages/` |
| `grep -rn assertCurrent` in `apps/api/{src,test}` | 1 | no match, as planned |
| `node scripts/pattern-check.mjs 33ea415` and `--gate` | 0, 0 | 0 lines to fix |
| SHA-256 of the 11 files in `tests.md` | – | all equal; no test repair |

## AC coverage

KEEP, RACE, INT, REPO, REV, FIN and CONF as in `tests.md`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | KEEP: three Project operations; every place, with and without a plan. REPO: Workspace and week scope | yes |
| AC-2 | KEEP: six Goal operations; every place; the live attention read. Unit: kept values read once, no Event-only summaries | yes |
| AC-3 | KEEP: the pending one of two past weeks. REV: live state (existing) | yes |
| AC-4 | KEEP: nine tables equal over review, save and Finalize. FIN: the finalization alone | yes |
| AC-5 | KEEP: same review before and after, with and without a plan. RACE: rename after the comparison; Archive held between its halves. REPO: constraints | yes |
| AC-6 | CONF: refusal (existing). INT: failure after the mark, then success. KEEP: a repeat after a rename | yes |
| AC-7 | KEEP: four `500` cases, each `200` once the missing values are kept; a week without Goals | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/reflections/application/week-review.ts:207` | in `plannedGoals`, which the story did not touch, the map `live` now also holds kept values of a finalized week | optional: rename it, as `activeGoals` did with `known` |

Concurrency, checked in the code:

| Question | Answer |
| --- | --- |
| Two calls, a retry | the second waits on the week row in `WeekFinalization.lock`, gets the stored time and never reaches `confirm` |
| A name or state changed since the comparison | `confirm` stores the read it hashed; there is no second read |
| Archive or Restore of a Project meanwhile | `cascade` locks Goals in ascending ID, and so does the insert's foreign key; no lock on the Project, so no cycle |
| Rename of a Goal meanwhile | the insert may wait for that one short transaction; the rename holds no week lock, so no cycle |
| A read during the finalization | the time is read first, so a read that sees it also sees the kept rows |
| Another Workspace | every statement carries the resolved `workspaceId`; the composite key refuses a foreign Goal |
| Failure halfway | one transaction holds the kept rows, the mark and a new week row |

## Promote

Patterns: none. Module map (`docs/architecture/module-map.md`), two rows to replace:

**P1** — Backend modules, row `reflections`:

| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; US-08-01-api; the review read `GET /reflections/weeks/{week}`: one past week from the first week of use with its status and, in `attention`, the figures of `WeekAttention.of` with deviations by `deviationOf`, no formula of its own; the status is read before the minutes, so `finalized` comes with final minutes; later parts of the review go beside `attention` (D-08-11); `ReviewableWeek` in `application/` is the one check that a Monday is reviewable; it throws `WeekNotReviewableError` otherwise (D-08-12); US-08-02-api; `progress` beside `attention`: Start, End and Change of the planned Goals, or without a plan of those with time or a Progress Event, from the Events and the bounds of `WeekCalendar.pastWeek`, read after the status, US-08-03-api; `weeklyAttention` beside them: the minutes of each Goal with time on the seven days, from the rows `WeekAttention.of` read and never a second read, Goals of the Current Plan first, then the others by minutes (D-08-13), US-08-04-api; the answers of a past week: `GET` and `PUT /reflections/weeks/{week}/answers` on `app.reflection_answers`, one row per Workspace and week with one `version`, `0` before the first save; stored exactly as sent; a save takes `WeekLock.assertOpen`, and the row stays the week's answers after the finalization, with no state of the week in it (D-08-14, D-08-15), US-08-06-api; `contracts/` publishes `ReviewableWeek`, `WeekNotReviewableError`, `WeekReviewParamsDto`, `PastWeekResponseDto` and `PastWeekItem` for `week-finalization`, US-08-08-api; `WeekConfirmation.confirm` in `contracts/`, only for an open week under its exclusive lock: compares the confirmed versions of the review and of the answers with the week as it is now and throws `WeekReviewChangedError`; the version of the review is a hash of the whole read that `WeekReview` gives to both the endpoint and the comparison, so a part added to the review later is covered without a list, US-08-09-api; when current, it stores in the same `tx` the names and states of the Goals and Projects of that very read (`app.reflection_goals`, one row per Workspace, week and Goal, never updated; no foreign key on `project_id`, which would deadlock with Archive); the review of a finalized week shows only these kept values, and a Goal without them is a `500`, never a live name; `WeekAttention`, the Dashboard and Weekly Focus stay live, US-08-10-api; depends on the `identity`, `workspaces`, `weeks`, `analytics` and `goals` contracts; finalizing is the workflow `week-finalization`, in which this module stores the kept values and leaves the answers untouched (D-08-16, D-08-18)) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D59, D60, D61, D62, D-05-02, D-06-23, D-08-02, D-08-05, D-08-10, D-08-11, D-08-12, D-08-13, D-08-14, D-08-15, D-08-16, D-08-17, D-08-18 |

**P2** — Workflows, row `week-finalization`:

| `week-finalization` | Finalize a past week (`POST /reflections/weeks/{week}/finalize`): in one Unit of Work `ReviewableWeek.of` (`reflections` contract, before any week row is created), then `WeekFinalization.lock` (`weeks` contract) and, only for an open week, `WeekConfirmation.confirm` (`reflections` contract: compares, then stores the names and states it compared, US-08-10-api), then `WeekFinalization.mark`; the comparison follows the lock, so no writer of the week can commit between it and the mark, and a refusal rolls back a week row the lock created (US-08-09-api); the only writer of the finalized state; the saved answers row, untouched, is the finalized Reflection; a repeat or a concurrent second call answers the first time and writes nothing; the workflow reads no clock (US-08-08-api) | delivered | EPIC-08 | BR-028, BR-029, ADR-014, ADR-016, D-08-05, D-08-15, D-08-16, D-08-17, D-08-18 |

## For the human

- Look at `WeekConfirmation.confirm` and `withKept` in `week-review.ts`: what is kept, and where it
  replaces the live values.
- The dev database was not migrated: `implementation.md` reports two pending migrations
  (`20261226103011_add_reflection_answers` and this one). Run `prisma migrate dev` there after
  acceptance; not checked in this review.
- A week finalized locally before this story, or by SQL, answers `500` on its review if it shows a
  Goal (D-08-18).
- For EPIC-09: account deletion must remove `reflection_goals` before `goals` and `workspaces`, since
  both foreign keys are `RESTRICT`.
