---
artifact_type: review
story: US-08-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T07:34:52Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-03-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up`; both `prisma:generate` | 0 | healthy; generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 9 cached; api lint 0 warnings; 3 web lint warnings, no web file in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 105 files, 1106 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 62 files, 1446 passed |
| `openapi:generate` | 0 | `openapi.json` and the generated types unchanged (same SHA-1 before and after) |
| `node scripts/pattern-check.mjs 12c4740`, `--gate` | 0 | nothing found |
| SHA-256 of the 18 test files | – | all equal to `tests.md`; no repair |
| Own check, not in the repository: `weekBoundsOf` against `weekOfInstant`, 400 random histories of 1–4 entries in 9 zones | 0 | 42,800 comparisons, 0 differences |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-references.progress-in-week.int-spec.ts` (boundaries, equal timestamps, several Goals); e2e "answers the whole review …"; `openapi.e2e-spec.ts` | yes |
| AC-2 | e2e "carries the Start of a Goal …" | yes |
| AC-3 | `goal-progress.spec.ts`; e2e "answers the whole review …" | yes |
| AC-4 | `goal-progress.spec.ts`; int "gives once each Goal …"; e2e "lists without a plan …", "answers zero Tracked Time …", "takes no plan … from another Workspace" | yes |
| AC-5 | `week.spec.ts` `weekBoundsOf`; `week-calendar.spec.ts` `pastWeek`; `reviewable-week.spec.ts`; e2e east and west | yes |
| Persistence, read order, refusal | `get-week-review.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Contract | `reflections/presentation/week-review.response.dto.ts:91` | The description of `progress` is incomplete, not false: it omits that the Goals only in the Original Plan come last, and the order without a plan. The order is fixed in spec AC-3 and AC-4 and tested | Name both orders (without a plan: time first, most minutes first, then Event-only by ID), regenerate the client; can go with the next change of this DTO (US-08-04-api) |

## Promote

- `P1` — `apps/api/docs/api-patterns.md` §4, ADR-014 row, last column: before "; mark finalized: EPIC-08" insert "; `pastWeek` (one past week with its boundaries as instants) (US-08-03-api)". No new index line.
- `P2` — `docs/architecture/module-map.md`, replace four rows of the backend modules table (the web-feature rows with the same names stay):

| `goals` | Goals, their lifecycle history, progress value and Progress Events; `GoalReferences.latestCompletionsOf` (latest `completed` transition per Goal, Workspace-scoped, no lock, US-06-20-api); `GoalReferences.unarchivedOfProject` (the Project's Goals not archived, any status, `[]` for an archived Project, 404/403 through `ProjectReferences.stateOf`, no lock, US-06-21-api); `GoalArchiving.archiveWithProject` / `restoreWithProject` in `contracts/` (the Goals of one Project of the caller's Workspace, the caller holding the Project row; `version + 1` and one `archived` / `restored` transition each; returns the IDs changed; mark `archived_with_project`, cleared by any Restore, US-06-22-api); `GoalReferences.priorityAndProgressOf` (each Goal's own priority and progress now, any state, no lock, a missing or foreign ID throws, US-07-02-api); `GoalReferences.goalIdsWithProgressIn` (the Workspace's Goals, any state, with a Progress Event in `[from, before)`) and `GoalReferences.startAndEndProgressOf` (each given Goal's progress just before two instants, `0` without an earlier Event, the greater ID of two Events with one timestamp; a foreign or unknown ID answers `0` / `0`), no lock, US-08-03-api | delivered | EPIC-03, 05, 06, 07, 08 | ADR-012, ADR-014, ADR-015, D-05-02 |
| `weeks` | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, the week and owning timezone of each instant (`WeekCalendar.weeksOfInstants`, one history read per call, D-05-07, US-05-01-api), the instants of a local day (`dayBounds`, US-04-03-api), week rows and the `assertOpen` lock, the current week's Monday–Sunday (`WeekCalendar.currentWeek`) and the unlocked finalized read `WeekStatus.finalizedOf` (no lock, no row created; a week without a row is open, US-04-05-api), and the reads `GET /weeks/today` and `GET /weeks/of` in `presentation/`; the position of a week (`WeekCalendar.positionOf`: Monday, Sunday, owning zone, kind current/past/future and the current Monday from one history read), `WeekCalendar.weekAfter` (Monday + N calendar weeks) and `isMonday` in the contract (US-06-01-api); the `IsMonday` validator and `LAST_WEEK_START` in the contract (US-06-11-api); `WeekCalendar.weekEndOf` (the Sunday of a Monday) and `FIRST_WEEK_START` (`0001-01-01`) in the contract (US-06-18-api); `WeekCalendar.relativeWeek(workspaceId, weeksFromCurrent, tx)`: the week N weeks from the current one with its Sunday, owning zone and the first week of use (the earliest timezone entry, A2), from one history read and one `Clock` read (US-07-01-api); `WeekCalendar.pastWeeks(workspaceId, { before, take }, tx)`: the past weeks from the first week of use, newest first, each with its Sunday and owning zone, and the Sunday of the first week of use, from one history read and one `Clock` read, and `WeekStatus.finalizedAtOf({ workspaceId, weekStarts }, tx)`: the time of finalization of each finalized week asked for, unlocked, no row created (US-08-01-api); `WeekCalendar.pastWeek(workspaceId, weekStart, tx)`: one past week from the first week of use on with its Sunday, its fixed timezone and bounds as instants, else `null`, from one history read and one `Clock` read; the bounds agree with `weeksOfInstants` also around a timezone change, where `dayBounds` of Monday and Sunday does not (US-08-03-api); EPIC-08 adds "mark finalized") | delivered | EPIC-03, 04, 05, 06, 07, 08 | ADR-014, ADR-017, D-03-03, D-03-33, D-04-08, D-05-07 |
| `analytics` | The attention calculation: `WeekAttention.of({ caller, week }, tx)` in `contracts/` (`week` is a `WeekRef` the caller resolved through `WeekCalendar`; one week per call, caller's `tx`): tracked minutes, each Goal's minutes and, per Original (number 1) and Current (number = plan `version`), Focus / Unplanned minutes and unrounded shares; `null` versions without a plan, `null` shares at 0 tracked; live Goal state through one `summariesOf`; stores nothing; the read `GET /analytics/weeks/{week}/attention` (`200` any Monday, `no-store`, no `403`/`404`), US-06-11-api; the Dashboard read `GET /analytics/dashboard?period=current\|previous` on top of it: finalization (`null` for the current week, `outside_reflection` before the first week of use), read before the minutes so that `finalized` comes with final minutes, and unrounded deviations per Focus Goal, US-07-01-api; each Focus Goal also has its priority, progress and all-time minutes as they are now, read once for the Goals of both versions, only in the Dashboard read and not in `WeekAttention`, US-07-02-api; each version also lists at most four insights (`missing_activity`, `underallocated_plan`, `unplanned_attention`, `deviation`), derived on each read by fixed rules in display order, the 10 pp threshold and the order judged from integer minutes, equal distances by Goal ID; the api gives kinds and values, the web the texts; only in the Dashboard read, US-07-03-api; `contracts/` also publishes the one deviation formula `deviationOf` (unrounded, `null` when Actual is) and the response classes of a Goal, a planned Goal and a version with their mappers, for `reflections`, US-08-02-api, and `liveGoalOf`, a Goal's live fields without minutes, US-08-03-api | delivered | EPIC-06, 07, 08 | ADR-011, ADR-014, ADR-017, D-06-23, D-07-01, D55, D69, D73 |
| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; US-08-01-api; the review read `GET /reflections/weeks/{week}`: one past week from the first week of use with its status and, in `attention`, the figures of `WeekAttention.of` with deviations by `deviationOf`, no formula of its own; the status is read before the minutes, so `finalized` comes with final minutes; later parts of the review go beside `attention` (D-08-11); `ReviewableWeek` in `application/` is the one check that a Monday is reviewable; it throws `WeekNotReviewableError` otherwise (D-08-12); US-08-02-api; `progress` beside `attention`: Start, End and Change of the planned Goals, or without a plan of those with time or a Progress Event, from the Events and the bounds of `WeekCalendar.pastWeek`, read after the status, US-08-03-api; no table yet, exports nothing; depends on the `identity`, `workspaces`, `weeks`, `analytics` and `goals` contracts; drafts and finalization come with later EPIC-08 stories) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, D59, D60, D61, D62, D-05-02, D-06-23, D-08-10, D-08-11, D-08-12 |

## For the human

- Look at `weekStartInstant` in `weeks/domain/week.ts` (the earlier of two local Mondays) and at the two
  queries at the end of `prisma-goal-repository.ts`; both filter by Workspace and take no lock.
- Accepted by the spec: `startAndEndProgressOf` answers `0` / `0` for a foreign ID instead of throwing, and
  a `pending` answer can carry values that became final during the read.
- No index was added. The Event-ID read probes once per Goal of the Workspace; the plan's timing was not
  repeated here.
- Until US-08-10-api, names and states in a finalized week's `progress` are live (D-08-02).
