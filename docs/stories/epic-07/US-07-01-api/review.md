---
artifact_type: review
story: US-07-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:25:48Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/implementation.md, version: 1 }
---

# US-07-01-api — Review

## Verdict

PASS — every check passes, every AC has a test that asserts it, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `prisma:generate` (api, web) | 0, 0 | clients generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (7 cached); api lint 0 warnings, api 3768 tests passed; web 13839 tests passed, 3 lint warnings in web files outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1068 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 59 files, 1397 tests passed |
| `openapi:generate` run again | 0 | diff of `packages/` unchanged (same hash); `openapi.json` 241 insertions, 0 deletions |
| `node scripts/pattern-check.mjs 8872a21`, and `--gate` | 0, 0 | nothing found, 0 lines to fix |
| SHA-256 of the 9 test files | — | all equal `tests.md`; no test repair |

The web typecheck of `plan.md` → Checks ran inside the turbo command. The whole `test:int` and
`test:e2e` ran on the final code, after the `satisfies` edit that the implementor's whole runs preceded.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `week-calendar.spec.ts` (`relativeWeek`), `get-dashboard.spec.ts` (finalization, one-read cases, finalized before minutes), `analytics-dashboard.e2e-spec.ts` (periods, finalized without plan, `400`, `401`), `openapi.e2e-spec.ts` | yes |
| AC-2 | `dashboard.spec.ts`, `week-attention.spec.ts`, `analytics-dashboard.e2e-spec.ts` (v1/v2 exact body, live name and state); attention route: `analytics-week-attention.e2e-spec.ts`, unchanged | yes |
| AC-3 | `dashboard.spec.ts` (`null`), `analytics-dashboard.e2e-spec.ts` (no plan after a planned week, plan without Contributions) | yes |
| AC-4 | `week.spec.ts` (`firstWeekOf`), `get-dashboard.spec.ts` (first week, before it), `analytics-dashboard.e2e-spec.ts` (`outside_reflection`) | yes |
| AC-5 | `analytics-dashboard.e2e-spec.ts` (edited Contribution, second user) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/analytics/presentation/dashboard.response.dto.ts:90` | `versionOf` maps the Focus rows, then the mapper replaces `goals` with rows mapped again. The result is correct and the plan chose this reuse (#9, #10) | Optional: leave it, or export a mapper of the version without `goals` when US-07-02-api changes these rows |

Accepted deviation: `plannedGoalOf` and `versionOf` use `satisfies` instead of a return
annotation, as the neighbouring mappers do; the attention body and its schema are unchanged.

Concurrency: the diff adds no write. The reads share one transaction; the finalized state is read
before the minutes, and the week comes from one history read and one `Clock` read.

## Promote

- `P1` — `docs/architecture/module-map.md`, backend modules, replace the `weeks` row:

| `weeks` | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, the week and owning timezone of each instant (`WeekCalendar.weeksOfInstants`, one history read per call, D-05-07, US-05-01-api), the instants of a local day (`dayBounds`, US-04-03-api), week rows and the `assertOpen` lock, the current week's Monday–Sunday (`WeekCalendar.currentWeek`) and the unlocked finalized read `WeekStatus.finalizedOf` (no lock, no row created; a week without a row is open, US-04-05-api), and the reads `GET /weeks/today` and `GET /weeks/of` in `presentation/`; the position of a week (`WeekCalendar.positionOf`: Monday, Sunday, owning zone, kind current/past/future and the current Monday from one history read), `WeekCalendar.weekAfter` (Monday + N calendar weeks) and `isMonday` in the contract (US-06-01-api); the `IsMonday` validator and `LAST_WEEK_START` in the contract (US-06-11-api); `WeekCalendar.weekEndOf` (the Sunday of a Monday) and `FIRST_WEEK_START` (`0001-01-01`) in the contract (US-06-18-api); `WeekCalendar.relativeWeek(workspaceId, weeksFromCurrent, tx)`: the week N weeks from the current one with its Sunday, owning zone and the first week of use (the earliest timezone entry, A2), from one history read and one `Clock` read (US-07-01-api); EPIC-08 adds "mark finalized") | delivered | EPIC-03, 04, 05, 06, 07 | ADR-014, ADR-017, D-03-03, D-04-08, D-05-07 |

- `P2` — `docs/architecture/module-map.md`, backend modules, replace the `analytics` row:

| `analytics` | The attention calculation: `WeekAttention.of({ caller, week }, tx)` in `contracts/` (`week` is a `WeekRef` the caller resolved through `WeekCalendar`; one week per call, caller's `tx`): tracked minutes, each Goal's minutes and, per Original (number 1) and Current (number = plan `version`), Focus / Unplanned minutes and unrounded shares; `null` versions without a plan, `null` shares at 0 tracked; live Goal state through one `summariesOf`; stores nothing; the read `GET /analytics/weeks/{week}/attention` (`200` any Monday, `no-store`, no `403`/`404`), US-06-11-api; the Dashboard read `GET /analytics/dashboard?period=current\|previous` on top of it: finalization (`null` for the current week, `outside_reflection` before the first week of use), read before the minutes so that `finalized` comes with final minutes, and unrounded deviations per Focus Goal, US-07-01-api; US-07-02-api and US-07-03-api extend it | delivered | EPIC-06, 07 | ADR-011, ADR-014, ADR-017, D-06-23, D-07-01, D69 |

- `P3` — `apps/api/docs/api-patterns.md` §4, replace the Week row:

| Week       | [ADR-014](../../../docs/adr/ADR-014-weeks-module.md) | `weeks` module: per-week timezone fixed at week start, finalized state, lock taken by every mutation | timezone history and "today": done (US-03-11-api); week rows, finalized state, `weekOf`, `assertOpen` lock: done (US-04-01-api, §1); week of an instant (`weeksOfInstants`, D-05-07): done (US-05-01-api); week position, `weekAfter` and `isMonday` (US-06-01-api); `weekEndOf` (Sunday of a Monday) and `FIRST_WEEK_START` beside `LAST_WEEK_START` (US-06-18-api); `relativeWeek` (week by offset from the current one, with the first week of use) (US-07-01-api); mark finalized: EPIC-08 |

- `P4` — `apps/api/docs/patterns/07-http-errors.md`, insert after the bullet "A nullable nested object in a
  response DTO…" (existing topic, no new index row):

- A nullable enum in a response DTO is `@ApiProperty({ type: String, enum: [...VALUES, null], nullable: true })`: the client generator adds `null` to the type only when the enum list holds it; `openapi.e2e-spec.ts` asserts the emitted enum (US-07-01-api).

## For the human

- Look at `get-dashboard.ts`: the order of the finalization rule and of the reads is the core of the
  story.
- `WeekAttention.of` now takes the resolved week (`WeekRef`), not `weekStart`; EPIC-08 calls it this way.
- The finalized state is proven on seeded weeks only; EPIC-08 proves it on a really finalized one (D-07-02).
- Response time was not measured (NFR-010, EPIC-11). The number of queries is fixed.
- No deferred manual check.
