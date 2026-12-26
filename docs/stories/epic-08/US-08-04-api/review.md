---
artifact_type: review
story: US-08-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T09:33:10Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-04-api — Review

## Verdict

PASS — every check passes, every AC has a passing test that asserts it, and the diff follows the spec
and the plan with no finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 of 12 tasks (10 from the cache); api 3912 tests, web 14318; api lint 0 warnings; 3 web lint warnings, no web file is in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 105 files, 1107 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 62 files, 1451 passed, OpenAPI drift test included |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0 | `packages/api-client` unchanged by the run |
| `node scripts/pattern-check.mjs 88211ae` | 0 | nothing found |

## AC coverage

Paths under `apps/api/`; "e2e" = `test/reflections-week-review.e2e-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | e2e "gives the seven cells of each Goal with time…", "gives the cells of a finalized week"; int `prisma-contribution-repository.minutes.int-spec.ts` (rows per Goal and day, Goal states); unit `weekDaysOf`, `daysOf`; `test/openapi.e2e-spec.ts` "describes the time by Goal and day…" | yes |
| AC-2 | unit `get-week-review.spec.ts` "gives the Tracked Time, the Goal totals and the days… from the rows of one minutes read"; unit `minutesPerGoalOf`; e2e sums in "gives the seven cells…" | yes |
| AC-3 | unit `goalsWithTimeOf` (2); e2e "gives the seven cells…" (plan order against minutes and IDs, a Goal only in the Original last), "orders the Goals without a plan…" | yes |
| AC-4 | e2e "gives no Goal for a week with a plan and no time", "answers zero Tracked Time…", "takes no plan… from another Workspace"; int range edges and other Workspace | yes |
| AC-5 | e2e "answers the whole review…" (only `weeklyAttention` added); unchanged Dashboard and week-attention e2e files; unit `week-attention.response.dto.spec.ts` with a `dayMinutes` row | yes |

## Findings

None.

What was examined beyond the tests:

- **Test files:** the SHA-256 of all 16 equal `tests.md`; no repair was made or needed.
- **One source (AC-2):** one statement feeds the cells and the Tracked Time; `minutesPerGoalOf` runs before
  `weekAttentionOf`, so a Goal with time on several days is neither listed twice nor undercounted. The
  status is still read before the minutes.
- **Query:** parameterized, filtered by `workspace_id` and the date range, grouped by the `date` column, date
  out through `to_char` (pattern 06). Same number of reads as before, no query per Goal.
- **Leaks:** `goalDaysItemOf` names its fields; `dayMinutes`, `actual` and `plannedAttention` reach no body.
- **Boundaries and security:** guard and `CallerWorkspace` unchanged; no new module dependency; `Temporal`
  stays in `weeks/domain`; no log call. No write, so no concurrency question of a write arises.
- **Removal:** no caller of `byGoal` or `minutesByGoal` is left.

## Promote

No pattern. Rows to change, given as replacements because the four full rows do not fit the size limit.
Each main quoted text occurs once in its file; the column edits of P2 and P4 apply to that column of
the row only. The rest of each row, status `delivered` included, stays.

- **P1** — `docs/architecture/module-map.md`, row `weeks`: replace `EPIC-08 adds "mark finalized"` with
  ```text
  `WeekCalendar.weekDaysOf(weekStart)`: the seven dates of a week from its Monday, `RangeError` for another day (US-08-04-api); EPIC-08 adds "mark finalized"
  ```
- **P2** — same file, row `contributions`: replace ```` `ContributionMinutes.byGoal({ workspaceId, from, before }, tx)` in `contracts/`: minutes per Goal over a date range, any Goal state, Workspace-scoped (US-06-11-api) ```` with
  ```text
  `ContributionMinutes.byGoalAndDay({ workspaceId, from, before }, tx)` in `contracts/`: minutes per Goal and day over a date range, no row for a day without time, no order, any Goal state, Workspace-scoped (US-06-11-api, by day since US-08-04-api)
  ```
  and in its epics column `EPIC-04, 06, 07` with `EPIC-04, 06, 07, 08`.
- **P3** — same file, row `analytics`: replace `a Goal's live fields without minutes, US-08-03-api` with
  ```text
  a Goal's live fields without minutes, US-08-03-api; `WeekAttentionRead.dayMinutes`: the rows by Goal and day of the one minutes read behind every figure, so they add up to the tracked minutes; not in the answers of its two endpoints, US-08-04-api
  ```
- **P4** — same file, row `reflections`: replace `read after the status, US-08-03-api; no table yet` with
  ```text
  read after the status, US-08-03-api; `weeklyAttention` beside them: the minutes of each Goal with time on the seven days, from the rows `WeekAttention.of` read and never a second read, Goals of the Current Plan first, then the others by minutes (D-08-13), US-08-04-api; no table yet
  ```
  and in its decisions column `D-08-12` with `D-08-12, D-08-13`.
- **P5** — `apps/api/docs/api-patterns.md` §4, row Week: replace `(US-08-03-api); mark finalized: EPIC-08` with
  ```text
  (US-08-03-api); `weekDaysOf` (the seven dates of a Monday's week) (US-08-04-api); mark finalized: EPIC-08
  ```

## For the human

- **Look at:** `analytics/application/week-attention.ts` and `reflections/application/get-week-review.ts`: the
  Dashboard and the week attention now rest on the finer read too; their answers are unchanged.
- **For US-08-04-web and US-08-05-web:** the generated client types `days` as a tuple of seven, so a test
  fixture needs all seven days.
- **For US-08-10-api:** the names and states in `weeklyAttention` are live for a finalized week as well,
  until that story keeps them (D-08-02).
- **Residual risk:** a commit between two statements is not staged in a test (spec → Tests); the single
  minutes read is what guarantees AC-2.
- No deferred manual check.
