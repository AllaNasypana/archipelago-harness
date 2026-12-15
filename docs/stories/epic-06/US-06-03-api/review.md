---
artifact_type: review
story: US-06-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T18:11:09Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-03-api — Review

## Verdict

PASS: F1 is resolved (one `goalKeyset`), every check passes, every AC is covered, and two
non-blocking findings remain for the human.

## Checks

Base `e174ed1`, branch `epic/06-weekly-focus-planning`, from the repo root.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings, 0 errors; api unit 144 files, 3308 passed; web 608 files, 11053 passed (3 web lint warnings, none in the diff); build ok |
| `pnpm --filter @archipelago/api test:int` (run 1) | 1 | 859 passed, 1 failed: `infrastructure/outbox/outbox-delivery.int-spec.ts` "locale uk" timed out at 5000 ms (Mailpit); outside the diff, passes alone (3/3) |
| `pnpm --filter @archipelago/api test:int` (run 2) | 0 | 87 files, 860 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 49 files, 1155 passed (openapi drift check included) |
| `node scripts/pattern-check.mjs e174ed1` | 0 | nothing found |
| plan Checks: grep for `goals`/`projects` internals under `focus` | 1 (no match) | only `contracts/` imports |
| Test hashes vs `tests.md` | — | all 34 files match; `implementation.md` → Test repairs: none |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `focus-plan-read.e2e-spec.ts` "a week without a confirmed plan" (4 Mondays, exact keys, `no-store`, no plan or week rows); `get-weekly-plan.spec.ts`, `.int-spec.ts`; `weekly-plan.response.dto.spec.ts`; `findCurrent` int | yes |
| AC-2 | e2e "Current version with exactly its keys… [c, a, b]", "same body as the 201", "without a Goal that version 2 dropped", Europe/Kyiv; `focus-plans.e2e-spec.ts` `201`; `confirm-first-plan.spec.ts` / `.int-spec.ts`; openapi | yes |
| AC-3 | e2e "says a Completed, an archived and an archived-Project Goal"; `get-weekly-plan.int-spec.ts` live flags and live rename; `confirm-first-plan.int-spec.ts` archived case | yes |
| AC-4 | e2e eligible (only eligible, order `uk-x-icu`, paging, in-plan Goal listed); `prisma-goal-repository.eligible.int-spec.ts`; `find-active.int-spec.ts`; `goal-references` unit + int; `list-eligible-goals.spec.ts` | yes |
| AC-5 | e2e other Workspace → `plan: null` and empty eligible list; `findCurrent` int; `get-weekly-plan.int-spec.ts`; eligible repository int (foreign Goal/Project) | yes |
| AC-6 | e2e `401` ×2 per read, `400` `week` codes, `limit`/`cursor` codes; `eligible-goals.query.dto.spec.ts`; `eligible-goal-cursor.spec.ts`; openapi `400`/`401` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Readability | `goals/infrastructure/prisma-goal-repository.ts:82`, `:120`, `:351` | The duplicated keyset block now lives in one private `goalKeyset(after)` (`Prisma.empty` for `null`), which `eligibleIn` and `list` both use. The SQL is unchanged, and the Goals List and eligible tests pass with unchanged hashes. | none |
| F2 | non-blocking | Correctness | `goals/application/goal-references.ts` `eligibleForPlan`; `focus/application/weekly-plan-assembler.ts` `assemble` | Non-null assertions (`byId.get(...)!`, `summaries.get(...)!`) rest on invariants: `eligibleIn` filters by the passed Project IDs, and `summariesOf` throws on a missing ID (spec Errors: plain `Error`, `500`). Sound today. | Optional: a named throw instead of `!` if a later story loosens either invariant. |
| F3 | non-blocking | Readability | `focus/application/eligible-goal-cursor.ts` | Near-exact copy of `goals/application/goal-cursor.ts` (plan Decisions: `focus` does not import `goals` internals). Folding it touches `goals` beyond this story's need, so not blocking. | Human's choice: (a) keep two copies; (b) a follow-up moves the `[priority, name, id]` tuple codec to `src/common/` beside `cursor.ts` (two concrete uses now exist, `apps/api/AGENTS.md` `common/`). |

Boundaries: `focus` → `goals` → `projects` only through `contracts/` (`GoalReferences`,
`ProjectReferences`); no Prisma types in DTOs; `app` schema only; each read is one
`UnitOfWork.run` with `CallerWorkspace.of` first and no lock; no `assertOpen` on the read
(pattern 01, ADR-014). Persistence (pattern 06): `week_start` via `to_char`, `::date` in;
`Prisma.sql` fragments. Lists (pattern 10): `pageOf`, `limit` 1–100 default 100 in the controller,
`limit + 1`, expanded-`OR` keyset with `COLLATE "uk-x-icu"`, `invalidCursor` validator. Security:
`SessionGuard` + `@CurrentPrincipal()` on both reads (pattern 08); every query filters by the
caller's `workspace_id`; no log call added; no secret. Contract: `openapi.json` and
`src/generated` regenerated (index export list and `types.gen.ts` only), `plan` emitted as
`allOf` + `nullable: true`; no shared vectors (spec: none). Scope: `apps/api` and the regenerated
client only.

## Promote

- **P1** — `docs/architecture/module-map.md`, the full `focus` row (replaces the current one):

  ```markdown
  | `focus` | Weekly Plans and their versions: the D40 planning range (`PLAN_HORIZON_WEEKS` = 4, `isPlannable`, `PlanningRange.from`) and `GET /focus/planning-state?week=<Monday>` (US-06-01-api); confirm the first plan `POST /focus/plans/{week}` (`version: 0`; tables `weekly_plans`, `weekly_plan_versions`, `weekly_plan_version_goals`, `weekly_plan_goal_positions`; order in position rows apart from versions, D-06-11; `weeks` `assertOpen`, then `goals` `lockForPlan`, then the insert in one transaction; an existing plan or a lost race → `409 stale_write`; Needs Review derived, not stored), US-06-02-api; the plan read `GET /focus/plans/{week}` (`{ weekStart, timeZone, plan \| null }`: the Current version's Goals in position order with stored allocations and live name, Completed, archived and Project state through `GoalReferences.summariesOf`; zone from `WeekCalendar.weekOf`, no week row, no lock; the confirm's `201` has the same body, D-06-13) and `GET /focus/eligible-goals` (`Page`, keyset Goal priority, name `uk-x-icu`, id), US-06-03-api; later EPIC-06 stories add refusals and new versions | delivered | EPIC-06 | ADR-012, ADR-013, ADR-014, ADR-016, ADR-017, ADR-018, D-06-08, D-06-09, D-06-11, D-06-12, D-06-13 |
  ```

- **P2** — `module-map.md`, `projects` bullet: append "`activeOf` lists the caller's Active
  Projects with id, name and priority, no lock, unpaged (US-06-03-api)."
- **P3** — `module-map.md`, `goals` bullet: append "`eligibleForPlan` lists, without a lock, the
  Active, non-archived Goals of the caller's Active Projects (`ProjectReferences.activeOf`), keyset
  (priority, name `uk-x-icu`, id), each with its Project and priority (BR-022, US-06-03-api)."
- **P4** — `apps/api/docs/patterns/07-http-errors.md`, after the OpenAPI bullet (the first nullable
  nested object in a response DTO; every later one must emit the same form):

  ```markdown
  - A nullable nested object in a response DTO is `@ApiProperty({ type: () => XDto, nullable: true })`, which emits `allOf: [{ $ref }]` beside `nullable: true` (a bare `$ref` would drop the flag under OAS 3.0); `openapi.e2e-spec.ts` asserts the emitted form (US-06-03-api).
  ```

  Index line: none (topic 07 already listed).

## For the human

- **Breaking body of `POST /focus/plans/{week}`** (spec AC-2, D-06-13): `version`, `confirmedAt`,
  `goals` and totals moved under `plan`, `timeZone` added, rows gain live `name`, flags and
  `project`. No web caller exists yet; US-06-03-web consumes the new shape.
- No top-level `version`: a web write sends `0` when `plan` is `null` (spec Open points), as
  decided in D-06-13.
- The eligible read takes no lock; a Project archived between `activeOf` and the Goal query can
  show one stale row, which the write refuses once US-06-04-api lands (spec Open points).
- `eligibleIn` passes the Active Project IDs as one `uuid[]` parameter; fine for one Workspace's
  bounded Projects; a keyset by Project is the follow-up if that changes.
- F3 needs your choice (a or b).
- `test:int` is flaky outside this story: an outbox or `identity` mail test times out waiting for
  Mailpit, a different test each run (also seen in `implementation.md` v3). It passes alone and on
  a full re-run. This is a follow-up for the test timeouts, not for this story.
- No deferred manual checks (`tests.md` has none).
