---
artifact_type: review
story: US-08-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-25T20:10:45Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/implementation.md, version: 1 }
---

# US-08-01-api — Review

## Verdict

PASS — every check passes, every AC has a passing test that would fail if the behaviour broke, and the diff follows the spec, the plan and the patterns with no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks (10 from the cache); api 3865 and web 14318 unit tests passed; api lint 0 warnings (3 web warnings, no web file in the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 104 files, 1101 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 61 files, 1423 tests passed, OpenAPI drift test included |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0 | `packages/api-client` unchanged by the run |
| `node scripts/pattern-check.mjs 7edde32` | 0 | nothing found |
| SHA-256 of the ten files in `tests.md` | 0 | all match; no test repair, none recorded |

## AC coverage

Short names as in `tests.md`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | e2e: order without records, 25 + 1 default pages, `limit=2`; use case: page walk, exact fit, one more, read counts; week: first Monday 00:00 | yes |
| AC-2 | e2e: whole item of a finalized, open and missing row; week: timezone change; int: exact instants | yes |
| AC-3 | e2e: empty list with `firstWeekEnd`, same date on both pages; week: last millisecond of the first Sunday | yes |
| AC-4 | e2e: Contribution and finalized row before the first week; another Workspace's first week and finalized week | yes |
| AC-5 | e2e: plan `201`, Contribution `201`, progress `200` beside a pending week | yes |
| AC-6 | DTO: all E1–E4 values and the accepted edges; e2e: `limit=101`, Tuesday cursor | yes |
| AC-7 | week: three cursors at or after the current Monday, three at or before the first; e2e: a future and the first Monday | yes |
| E5, E6, header, contract | e2e: `401`, `500`, `no-store`; `openapi.e2e-spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/weeks/application/week-status.ts:5` | The class comment names `contributions` and `reflections` as the callers; `goals`, `focus` and `analytics` call it too. What it says of the behaviour is true, and plan #4 asked for this edit | Name no caller |
| F2 | non-blocking | Readability | `apps/api/src/modules/weeks/domain/week.ts:155` | `pastWeeksOf` writes the `{ weekStart, weekEnd, timeZone }` type twice, and `PastWeeks` states it again; the plan fixed both signatures | Optional: one named domain type |

## Promote

- **P1** — `docs/architecture/module-map.md`, Backend modules, replace the `reflections` row:

| `reflections` | Reflection drafts and finalized Reflections (delivered: the overview read `GET /reflections/weeks`: every past week from the first week of use, newest first, `pending` or `finalized` with its time of finalization, and the Sunday of the first week of use on every page; the weeks come from the `weeks` calendar and not from stored rows, so a week without any record is listed; no table yet, exports nothing; depends on the `identity`, `workspaces` and `weeks` contracts, US-08-01-api; drafts and finalization come with later EPIC-08 stories) | delivered | EPIC-08 | ADR-011, ADR-012, ADR-013, ADR-014, D59, D61, D62, D-08-10 |

- **P2** — `docs/architecture/module-map.md`, Backend modules, replace the `weeks` row:

| `weeks` | Per-week timezone, week identity and boundaries, "today", finalized state (delivered: timezone history per Workspace, "today", week of a local date, the week and owning timezone of each instant (`WeekCalendar.weeksOfInstants`, one history read per call, D-05-07, US-05-01-api), the instants of a local day (`dayBounds`, US-04-03-api), week rows and the `assertOpen` lock, the current week's Monday–Sunday (`WeekCalendar.currentWeek`) and the unlocked finalized read `WeekStatus.finalizedOf` (no lock, no row created; a week without a row is open, US-04-05-api), and the reads `GET /weeks/today` and `GET /weeks/of` in `presentation/`; the position of a week (`WeekCalendar.positionOf`: Monday, Sunday, owning zone, kind current/past/future and the current Monday from one history read), `WeekCalendar.weekAfter` (Monday + N calendar weeks) and `isMonday` in the contract (US-06-01-api); the `IsMonday` validator and `LAST_WEEK_START` in the contract (US-06-11-api); `WeekCalendar.weekEndOf` (the Sunday of a Monday) and `FIRST_WEEK_START` (`0001-01-01`) in the contract (US-06-18-api); `WeekCalendar.relativeWeek(workspaceId, weeksFromCurrent, tx)`: the week N weeks from the current one with its Sunday, owning zone and the first week of use (the earliest timezone entry, A2), from one history read and one `Clock` read (US-07-01-api); `WeekCalendar.pastWeeks(workspaceId, { before, take }, tx)`: the past weeks from the first week of use, newest first, each with its Sunday and owning zone, and the Sunday of the first week of use, from one history read and one `Clock` read, and `WeekStatus.finalizedAtOf({ workspaceId, weekStarts }, tx)`: the time of finalization of each finalized week asked for, unlocked, no row created (US-08-01-api); EPIC-08 adds "mark finalized") | delivered | EPIC-03, 04, 05, 06, 07, 08 | ADR-014, ADR-017, D-03-03, D-04-08, D-05-07 |

- **P3** — `apps/api/docs/api-patterns.md` §4, Week row, last cell: insert before `mark finalized: EPIC-08`:

```text
`pastWeeks` (a page of past weeks down to the first week of use) and `WeekStatus.finalizedAtOf` (times of finalization) (US-08-01-api);
```

## For the human

- **Look at:** `pastWeeksOf` in `weeks/domain/week.ts` (range, clamp and order of the list) and `list-past-weeks.ts` (the join with the finalization times). They hold the whole behaviour.
- **Shared contract:** `WeekRepository.finalizedAmong` now also returns the time, and `finalizedOf` answers from `finalizedAtOf`. Its callers in `contributions`, `goals`, `focus` and `analytics` keep the same result and query count; their suites pass.
- **Data access and concurrency:** three queries per request (two for an empty page), at most 101 weeks computed, no lock and no write. A finalization during the read gives `pending` or `finalized`; status and time come from one column, so they cannot disagree.
- **Your decision, not applied by approval** (spec, Open points F4): whether the `WeekStatus.finalizedOf` bullet of pattern 01 also names `finalizedAtOf`. Recommended: leave it out until a module other than `reflections` needs the time. Text if you want it: "A read that also needs the time of finalization calls `WeekStatus.finalizedAtOf({ workspaceId, weekStarts }, tx)` with Mondays, under the same guarantees (US-08-01-api)."
- **Until US-08-08-api** nothing in the product finalizes a week, so `finalized` is proven with seeded rows only.
- No deferred manual check.
