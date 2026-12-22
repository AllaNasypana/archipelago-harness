---
artifact_type: review
story: US-06-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-15T19:59:04Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-05-api — Review

## Verdict

PASS — every check is green, every AC has a passing test, the diff follows the spec and plan, and
there is no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings 0 errors; api unit 3386 passed (148 files); web unit 11053 passed (608 files); web lint 3 warnings, none in this diff (no `apps/web` change) |
| `pnpm --filter @archipelago/api test:int` | 0 | 892 passed (91 files) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 1194 passed (50 files), including the `openapi.e2e-spec.ts` drift check |
| `node scripts/pattern-check.mjs 6a676ee` | 0 | nothing found (40 files checked for comment width) |
| plan Checks → `openapi:generate` | not run | It writes outside this stage's output. The read-only drift assertion in `openapi.e2e-spec.ts` passed, and the generated diff only adds things: 1 operation, 2 schemas, the export line |
| Test hashes vs `tests.md` | — | all 12 SHA-256 values match |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `expected-attention.spec.ts` (BR-023 example 50/23/27); `get-expected-attention.spec.ts` (request order); e2e "answers 200 with exactly its keys, no-store and 50, 23, 27" | yes |
| AC-2 | domain spec (reversed 27/23/50, 34/33/33, 43/43/14, 20×5, sweep over 1–5 Goals of 9 kinds); `goal-references.spec.ts` and `project-references.spec.ts` `prioritiesOf`; the two `*.priorities.int-spec.ts`; int "counts a Goal of an archived Project, an archived Goal and a Completed Goal"; e2e archived-Project, archived and Completed cases | yes |
| AC-3 | int "uses the current priorities after a plan was confirmed and leaves every plan row as it was" (four plan tables equal); e2e "follows a changed Project and Goal priority and leaves the plan as it was" (48/52, `GET /focus/plans/{week}` equal) | yes |
| AC-4 | `expected-attention.query.dto.spec.ts` (`is_array`, `array_min_size`, `array_max_size`, `array_unique` across letter case, `is_uuid`, `fieldErrors` keys `['goalId']`); e2e `400` × 4; `openapi.e2e-spec.ts` query schema | yes |
| AC-5 | `get-expected-attention.spec.ts` (`404`/`403` stop the read, first refused ID wins); int `404` and `403` with exactly one `warn`; e2e `404 goal_not_found`, `403 forbidden` + one warn line | yes |
| AC-6 | e2e `401 session_invalid` (no or garbage token); `no-store` on `200` (e2e + OpenAPI header). `session_expired` is covered by the shared `SessionGuard` e2e (`tests.md` Notes) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `focus/presentation/focus.controller.ts:48-49` | The two `./expected-attention.*` imports sit between `confirm-weekly-plan` and `eligible-goal`, out of alphabetical order. No lint rule enforces it. | Optional: put them after `./eligible-goals.query.dto.js` |

Reviewed with no finding:
- **Boundaries.** `focus` imports only `goals/contracts` and `workspaces/contracts`, and `goals` calls `ProjectReferences`, never a repository. The domain function is pure. `GetExpectedAttention` runs in one `UnitOfWork.run` (pattern 01). There are no Prisma types in the DTOs. SQL uses only the `app` schema, scoped by `workspace_id`.
- **Security.** `SessionGuard` and `@CurrentPrincipal()` are in place, the Workspace comes from `CallerWorkspace` (ADR-011, pattern 08), and `refOf` runs before any priority read. The query is validated by the global pipe. No secrets and no new log lines.
- **Contract.** `openapi.json` and `src/generated` were regenerated with no hand edits. `explode` is absent (the OAS default `true`), which the spec allows, and the plan deviation is recorded. No shared vectors are needed (R7).
- **Test repairs.** The 14 repaired fakes each add only a `prioritiesOf()` or `findPriorities()` stub that rejects with `unused`. All are listed in `implementation.md`, and none changes an expectation.

## Promote

- **P1 — `docs/architecture/module-map.md`, row `focus`.** The full row (Owns gains the last
  clause before "later EPIC-06 stories add new versions"):

  ```text
  | `focus` | Weekly Plans and their versions: the D40 planning range (`PLAN_HORIZON_WEEKS` = 4, `isPlannable`, `PlanningRange.from`) and `GET /focus/planning-state?week=<Monday>` (US-06-01-api); confirm the first plan `POST /focus/plans/{week}` (`version: 0`; tables `weekly_plans`, `weekly_plan_versions`, `weekly_plan_version_goals`, `weekly_plan_goal_positions`; order in position rows apart from versions, D-06-11; `weeks` `assertOpen`, then `goals` `lockForPlan`, then the insert in one transaction; an existing plan or a lost race → `409 stale_write`; Needs Review derived, not stored), US-06-02-api; the plan read `GET /focus/plans/{week}` (`{ weekStart, timeZone, plan \| null }`: the Current version's Goals in position order with stored allocations and live name, Completed, archived and Project state through `GoalReferences.summariesOf`; zone from `WeekCalendar.weekOf`, no week row, no lock; the confirm's `201` has the same body, D-06-13) and `GET /focus/eligible-goals` (`Page`, keyset Goal priority, name `uk-x-icu`, id), US-06-03-api; the confirm refuses, after `404`/`403`, a week before the current one (`422 week_in_past`) or more than 4 weeks after it (`422 week_beyond_planning_range`) through `positionOf` + `planningRefusalOf`, before any lock or week row; then a finalized week (`409 week_finalized`, `assertOpen`); then each Goal that `lockForPlan` refuses (`409 project_archived` / `goal_archived` / `goal_completed`, code of the first in request order, `fieldErrors` `goals.<i>.goalId` for each); then `409 stale_write` (D-06-14), US-06-04-api; Expected Attention `GET /focus/expected-attention?goalId=…` (1–5 distinct Goals in order → `{ items: [{ goalId, expectedAttention }] }`; BR-023 in `domain/expected-attention.ts` from the current priorities, integer weights, largest remainder, tie to the earlier Goal; `refOf` per Goal, then `GoalReferences.prioritiesOf`; any Goal state, no lock, no week, stores nothing, D-06-15), US-06-05-api; later EPIC-06 stories add new versions | delivered | EPIC-06 | ADR-012, ADR-013, ADR-014, ADR-016, ADR-017, ADR-018, D-06-08, D-06-09, D-06-11, D-06-12, D-06-13, D-06-14, D-06-15 |
  ```

- **P2 — `module-map.md`, `projects` bullet.** Append: `prioritiesOf` returns the priority of the
  given Projects keyed by ID, Workspace-scoped, any archive state, no lock; a missing ID is an
  invariant breach (`500`) (US-06-05-api).
- **P3 — `module-map.md`, `goals` bullet.** Append after the `eligibleForPlan` sentence:
  `prioritiesOf` returns each given Goal's Goal and Project priority (one
  `ProjectReferences.prioritiesOf` for the distinct Projects), any state, no lock,
  Workspace-scoped; a missing ID is an invariant breach (`500`), so callers run `refOf` first
  (US-06-05-api).
- **P4 — `apps/api/docs/patterns/07-http-errors.md`, new bullet after the query-DTO bullet**
  (no index line; §7 exists):

  ```text
  - A query parameter holding an ordered list of IDs is a repeated key (`?goalId=a&goalId=b`): one property `string[]` with `@Transform` turning a lone string (Express 5 `simple` parser) into a one-item array, then `@IsArray`, `@ArrayMinSize`/`@ArrayMaxSize`, `@ArrayUnique` and `@IsUUID(undefined, { each: true })`; a missing key fails `is_array`. `@ApiProperty` cannot take `explode`; leave it absent (OAS default `true`) (US-06-05-api).
  ```

## For the human

- No deferred manual checks (`tests.md`: none).
- The read takes no lock (spec Open points): a priority changed between two reads moves only
  the next answer. The web asks again when the selection or order changes (D-06-07).
- `explode` is not emitted, only implied by the OAS default. A client generator that does not
  apply the default could comma-join the IDs. US-06-05-web should check that the BFF call
  sends a repeated `goalId`.
- F1 is cosmetic. Fix it at acceptance or leave it.
