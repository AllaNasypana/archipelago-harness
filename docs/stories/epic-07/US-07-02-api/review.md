---
artifact_type: review
story: US-07-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T10:32:22Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-02-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-02-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, and there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`, same for `web` | 0, 0 | clients generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks (7 cached; api lint, typecheck and test replayed from cache). api 3771 tests, web 13839. api lint: 0 warnings; web lint: 3 warnings, in files outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1072 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 59 files, 1401 tests, the `openapi.json` drift check included |
| `node scripts/pattern-check.mjs fa221db` | 0 | nothing found |
| SHA-256 of the 22 files in `tests.md` | — | all equal; no other test file changed; no test repair |
| `pnpm --filter @archipelago/api openapi:generate` (plan → Checks) | 0 | `openapi.json` and `src/generated/**` byte-identical before and after |
| `git status` for `week-attention.ts`, `week-attention.response.dto.ts`, `apps/api/prisma/` (plan → Checks) | 0 | no change |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `analytics-dashboard.e2e-spec.ts`: four Goal states with own priority and progress; values of now for the previous week. `prisma-goal-repository.priorities.int-spec.ts`: P1–P3, 0 and 100. `goal-references.spec.ts`. `openapi.e2e-spec.ts` | yes |
| AC-2 | `analytics-dashboard.e2e-spec.ts`: exact body of both versions, `minutes` 0 included, no new field on `unplannedGoals` | yes |
| AC-3 | `analytics-dashboard.e2e-spec.ts`: finalized first week of use, dates before and after it, both versions; a plan without tracked time. `prisma-contribution-repository.minutes.int-spec.ts`: all dates, all Goal states. `get-dashboard.spec.ts`: one read each for the union | yes |
| AC-4 | `analytics-dashboard.e2e-spec.ts`: whole body equal except that Goal's `progress` in both versions | yes |
| AC-5 | both int files: own and foreign Goal ID asked, only the own one answered | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/analytics/application/get-dashboard.ts:118` | `focusGoalsOf` answers a function that maps a version, not Focus Goals; the doc comment has to explain it | Optional: a name that says so, such as `dashboardMapperOf` |
| F2 | non-blocking | Readability | `apps/api/src/modules/contributions/infrastructure/prisma-contribution-repository.ts:73,91` | `minutesByGoal` and `allTimeMinutesByGoal` repeat the grouped `SELECT` and the row mapping; only the `WHERE` differs. The two port methods are a plan decision and stay | Optional: one private helper that takes the terms. Not blocking: it would rewrite `minutesByGoal`, which this story does not change, and the plan chose a second query modelled on it |

What was checked and gave no finding:

- **Workspace.** Both new queries filter by `workspace_id` from `CallerWorkspace.of`; no ID comes from the request.
- **Data access.** Two more queries with a plan, none without one, whatever the number of Goals.
  Both run in the existing transaction, without a lock; the story writes nothing.
- **Other routes.** `WeekAttention`, `GoalSummary` and `prioritiesOf` are unchanged, so the
  attention route, `GET /contributions` and Expected Attention keep their body and queries.
- **Contract.** Three required, non-null fields, on `DashboardFocusGoalResponseDto` only.

## Promote

No new pattern. Three rows of `docs/architecture/module-map.md` → Backend modules, each replacing the present row:

```text
| `goals` | Goals, their lifecycle history, progress value and Progress Events; `GoalReferences.latestCompletionsOf` (latest `completed` transition per Goal, Workspace-scoped, no lock, US-06-20-api); `GoalReferences.unarchivedOfProject` (the Project's Goals not archived, any status, `[]` for an archived Project, 404/403 through `ProjectReferences.stateOf`, no lock, US-06-21-api); `GoalArchiving.archiveWithProject` / `restoreWithProject` in `contracts/` (the Goals of one Project of the caller's Workspace, the caller holding the Project row; `version + 1` and one `archived` / `restored` transition each; returns the IDs changed; mark `archived_with_project`, cleared by any Restore, US-06-22-api); `GoalReferences.priorityAndProgressOf` (each Goal's own priority and progress now, any state, no lock, a missing or foreign ID throws, US-07-02-api) | delivered | EPIC-03, 05, 06, 07 | ADR-012, ADR-014, ADR-015 |
| `contributions` | Contributions: Create `POST /contributions` with a stored `requestId` and its repeat (ADR-016 §3), List `GET /contributions` (keyset, the current week when no date), Total `GET /contributions/total` (computed on read), Edit `PATCH /contributions/:id`, Delete `DELETE /contributions/:id` (hard delete); `ContributionGate` in `application/` is the lock-check-write step every mutation runs: `weeks` `assertOpen`, then the `goals` lock, then the write in one transaction (D-04-12); refusal orders: D-04-24, D-04-30, D-04-31; a Completed Goal refuses Edit and Delete (D-05-16, D-05-26); `ContributionMinutes.byGoal({ workspaceId, from, before }, tx)` in `contracts/`: minutes per Goal over a date range, any Goal state, Workspace-scoped (US-06-11-api); `ContributionMinutes.allTimeByGoal({ workspaceId, goalIds }, tx)`: the sum of all Contributions of each asked Goal, no date bound, any Goal state, no row for a Goal without any, Workspace-scoped (D73, US-07-02-api) | delivered | EPIC-04, 06, 07 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D-04-12, D-04-24, D-04-30, D-04-31, D-05-16 |
| `analytics` | The attention calculation: `WeekAttention.of({ caller, week }, tx)` in `contracts/` (`week` is a `WeekRef` the caller resolved through `WeekCalendar`; one week per call, caller's `tx`): tracked minutes, each Goal's minutes and, per Original (number 1) and Current (number = plan `version`), Focus / Unplanned minutes and unrounded shares; `null` versions without a plan, `null` shares at 0 tracked; live Goal state through one `summariesOf`; stores nothing; the read `GET /analytics/weeks/{week}/attention` (`200` any Monday, `no-store`, no `403`/`404`), US-06-11-api; the Dashboard read `GET /analytics/dashboard?period=current\|previous` on top of it: finalization (`null` for the current week, `outside_reflection` before the first week of use), read before the minutes so that `finalized` comes with final minutes, and unrounded deviations per Focus Goal, US-07-01-api; each Focus Goal also has its priority, progress and all-time minutes as they are now, read once for the Goals of both versions, only in the Dashboard read and not in `WeekAttention`, US-07-02-api; US-07-03-api extends it | delivered | EPIC-06, 07 | ADR-011, ADR-014, ADR-017, D-06-23, D-07-01, D69, D73 |
```

## For the human

- **Look at:** `GetDashboard.focusGoalsOf`, where the three values join each Focus row.
- **No index for the all-time sum (accepted in the plan).** It reads the Workspace's whole
  Contribution history on each Dashboard read with a plan. The plan measured about 6 ms at 5,200
  rows (five years of the D67 rate); this review did not repeat the measurement. EPIC-11 measures
  NFR-010; an index on `(workspace_id, goal_id)` can be added then without a code change.
- **Accepted in the spec:** a change committed between two statements can, for one answer, give an
  all-time value below the week's minutes; the next read agrees again.
- No deferred manual checks.
