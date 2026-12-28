---
artifact_type: review
story: US-08-14-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-28T17:30:14Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
---

# US-08-14-api — Review

## Verdict

PASS — every check passes, every AC has a passing test that asserts it, and there is no finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 9 from the cache; api 4007 and web 15109 unit tests passed; api lint 0 warnings; 3 web lint warnings, no web file is in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 110 files, 1144 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 67 files, 1586 passed, OpenAPI drift checks included |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0 | the diff of both files is still the one description line each |
| `node scripts/pattern-check.mjs 90cd1b9`, `--gate` | 0 | 0 lines to fix |

Test files: the SHA-256 of all five equals `tests.md`; no repair was made and none is recorded. No other
test file changed.

## AC coverage

Files as abbreviated in `tests.md`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | RULE, both cases; REV "lists the Current Plan, then the other Goals with time, …" (exact list, Completed and archived Goals in it) | yes |
| AC-2 | REV, the same case: Original-only Goals with time and with an Event are in, the untouched one is not; all three in `original.goals` with figures | yes |
| AC-3 | RULE without a plan; REV "lists without a plan …", "carries the Start …", "answers the whole review, …" (a fall of 15) | yes |
| AC-4 | KEEP "keeps the old names in every place of a week with a plan, …", "keeps the dropped and the outside Event-only Goal as confirmed when both are archived", "shows after Finalize …"; E8 rows; UNIT kept values | yes |
| AC-5 | RULE (unsorted Events, repeats); REV mixed week, IDs chosen against each expected order; tie: `week-attention.spec.ts` | yes |
| AC-6 | CONF: first Event of an outside Goal, and eight changes of the outside Event-only and the dropped Goal or its Project; every row of the Workspace compared. Race: `week-finalization.race.int-spec.ts` | yes |

## Findings

None.

What was examined beyond the tests:

| Part | Result |
| --- | --- |
| Kept set | `current.goals` is in `progress`; `unplannedGoals` and `weeklyAttention` hold only Goals with time; so the three lists of `confirm` cover every Goal shown. The `Map` gives each once, as the unique constraint needs |
| Queries | one more read with a plan, one `summariesOf` only for outside Event-only Goals of a pending week; none per Goal |
| Concurrency | the reads in `confirm` follow the exclusive week lock; `UpdateGoalProgress` takes `assertOpen` first, whatever the plan; `insertAll` still inserts in ascending Goal ID; compare, keep and mark share one transaction |
| Workspace | `goalIdsWithProgressIn` filters Goals and Events by the caller's `workspace_id` |
| Boundaries, scope | the rule is pure in `domain/`; no contract, port, schema, endpoint or field changed; the old functions have no caller left; the diff follows the plan |

## Promote

No pattern. Module map, `docs/architecture/module-map.md` → Backend modules: replace the row
`reflections` (changed: the set and order of `progress`, the kept Goals, the decisions) with:

| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; US-08-01-api; the review read `GET /reflections/weeks/{week}`: one past week from the first week of use with its status and, in `attention`, the figures of `WeekAttention.of` with deviations by `deviationOf`, no formula of its own; the status is read before the minutes, so `finalized` comes with final minutes; later parts of the review go beside `attention` (D-08-11); `ReviewableWeek` in `application/` is the one check that a Monday is reviewable; it throws `WeekNotReviewableError` otherwise (D-08-12); US-08-02-api; `progress` beside `attention`: Start, End and Change of the Goals of the Current Plan in plan order, then of the other Goals with time (most minutes first, ties by Goal ID), then of those with only a Progress Event (by Goal ID); a Goal only in the Original Plan without either is not in it (D77, US-08-14-api); from the Events and the bounds of `WeekCalendar.pastWeek`, read after the status, US-08-03-api; `weeklyAttention` beside them: the minutes of each Goal with time on the seven days, from the rows `WeekAttention.of` read and never a second read, Goals of the Current Plan first, then the others by minutes (D-08-13), US-08-04-api; the answers of a past week: `GET` and `PUT /reflections/weeks/{week}/answers` on `app.reflection_answers`, one row per Workspace and week with one `version`, `0` before the first save; stored exactly as sent; a save takes `WeekLock.assertOpen`, and the row stays the week's answers after the finalization, with no state of the week in it (D-08-14, D-08-15), US-08-06-api; `contracts/` publishes `ReviewableWeek`, `WeekNotReviewableError`, `WeekReviewParamsDto`, `PastWeekResponseDto` and `PastWeekItem` for `week-finalization`, US-08-08-api; `WeekConfirmation.confirm` in `contracts/`, only for an open week under its exclusive lock: compares the confirmed versions of the review and of the answers with the week as it is now and throws `WeekReviewChangedError`; the version of the review is a hash of the whole read that `WeekReview` gives to both the endpoint and the comparison, so a part added to the review later is covered without a list, US-08-09-api; when current, it stores in the same `tx` the names and states of the Goals and Projects of that very read, a Goal that only the Original Plan shows included (`app.reflection_goals`, one row per Workspace, week and Goal, never updated; no foreign key on `project_id`, which would deadlock with Archive); the review of a finalized week shows only these kept values, and a Goal without them is a `500`, never a live name; `WeekAttention`, the Dashboard and Weekly Focus stay live, US-08-10-api; depends on the `identity`, `workspaces`, `weeks`, `analytics` and `goals` contracts; finalizing is the workflow `week-finalization`, in which this module stores the kept values and leaves the answers untouched (D-08-16, D-08-18)) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D59, D60, D61, D62, D-05-02, D-06-23, D-08-02, D-08-05, D-08-10, D-08-11, D-08-12, D-08-13, D-08-14, D-08-15, D-08-16, D-08-17, D-08-18, D-08-22, D77 |

## For the human

- Look at `reviewedGoalIdsOf` (`domain/goal-progress.ts`) and the three lists in `week-confirmation.ts`:
  they are the whole change of behaviour.
- Accepted effect (D-08-18, no backfill): a week with a plan that was finalized before this story and has
  a Goal outside the plan with only a Progress Event now answers `500`. Local data only; use a freshly
  finalized week in manual passes.
- A confirmation of a week with a plan that was read before the deployment can be refused once with
  `409 week_review_changed`; the page then asks for a new confirmation.
- Until US-08-14-web the delivered Goal Progress table shows the new set with its present texts.
