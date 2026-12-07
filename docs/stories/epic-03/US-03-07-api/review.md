---
artifact_type: review
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:15:06Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-07-api — Review

## Verdict

PASS — every check is green, every AC has a passing test, the diff follows spec and plan, no test was changed after TEST_FIRST, and no blocking finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | services up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 95 files / 1941 tests, web 364 files / 6064 tests |
| `pnpm --filter @archipelago/api test:int` | 0 | 49 files, 483 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 31 files, 610 passed |
| plan: `pnpm --filter @archipelago/api openapi:generate` | 0 | SHA-256 of `openapi.json` and `src/generated/*` identical before and after: no drift |
| plan: migration parity, `prisma migrate diff --from-config-datasource` (`DATABASE_URL` → `archipelago_test`, migrated by `test:int`) `--to-schema prisma/schema.prisma --exit-code` | 0 | "No difference detected": the hand-assembled `migration.sql` matches `schema.prisma` |
| plan: read `migration.sql` | — | additive only: one enum, one table, one index, one unique index on `goals`, two FKs RESTRICT; no `DROP`, no data change (AGENTS.md §7) |
| Test hashes vs `tests.md` | — | all 13 files match; no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | e2e `goals-archive` "answers 200 with the Goal details, archived true, status and progress kept, version + 1, one archived history row…" (`it.each` Active, Completed), "agrees with GET and ignores a request body"; int `prisma-goal-repository.transition` archive case; unit `goal-transition-unit` (archive) transition, order and lock cases | yes |
| AC-2 | e2e `goals-restore` "answers 200 at once with archived false, status and progress kept…" (`it.each` Active, Completed), "archives then restores one Goal: two history rows…"; int "restore clears archived_at…"; unit (restore) mirror | yes |
| AC-3 | e2e "answers 409 project_archived … changes neither Goal nor history" (both routes), "keeps an independently archived Goal archived when its Project is archived and restored…"; int `archive-goal.archive-race` (Goal first / Archive Project first, both verbs); unit "refuses a real change under an archived Project…" | yes |
| AC-4 | e2e "repeat (AC-4)" `it.each` Project Active / archived on both routes (no write, same `version`), "second of two archives, with one history row"; int `archive-goal.race` (two archives, two restores, Archive vs Restore), repository repeat → `null`; unit "repeat on a Goal already … takes no lock and writes nothing", "answers the re-read Goal when a concurrent transition won…" | yes |
| AC-5 | e2e both routes: 403 + one `warn` + nothing changed, 404 `goal_not_found`, 400 `is_uuid`, 401 `session_invalid`, "has no delete route for a Goal"; `openapi.e2e-spec` documents both paths with 400/401/403/404/409; unit 404/403/membership cases | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/goals/presentation/goals.controller.ts:298`, `:348` | The 404/403/409 `catch` block is now repeated in `update`, `archive` and `restore`; US-03-08-api adds two more routes with the same mapping | Extract one private presentation mapper (e.g. `toGoalApiError(error)`) when US-03-08-api adds Complete/Reopen |
| F2 | non-blocking | Readability | `apps/api/src/modules/goals/application/archive-goal.ts`, `restore-goal.ts` | Near-identical classes (only the target predicate and port method differ); the spec asks for two classes, so accepted | When Complete/Reopen arrive, consider one shared private transition helper in `application/` |
| F3 | non-blocking | Readability | `apps/api/src/modules/goals/infrastructure/prisma-goal-repository.ts:66` | `goalColumns` is a fourth copy of the Goal column list (`findById`, `create`, `update` keep inline ones); refactoring them was out of scope | Reuse `goalColumns` in the next story that touches those queries |
| F4 | non-blocking | Readability | `apps/api/test/support/identity-fixtures.ts:391-393` | Two stacked "Guarded only because…" comments; the US-03-01-api one now sits above the `goal_transitions` block, not the `goals` block it describes | Move the US-03-01-api line down to the `goals` block |

No boundary, security or contract finding: `goals` reaches `projects` only through `ProjectReferences` (`lockOfChild` `FOR SHARE`, `summaryOf`) and `workspaces` through its contracts; no Prisma type leaves the adapter; `app` schema only; all SQL is parameterised (`Prisma.sql` fragment, bound values); no new log call; authorization is load-then-`assertWorkspaceResource` inside the Unit of Work before any lock or write (ADR-011, pattern 08); `Clock` supplies one instant for `archived_at` and `occurred_at` (ADR-006); history row written only on an effective write, in the same `tx` (ADR-016 §4); composite FK `(goal_id, workspace_id)` (ADR-011); no outbox needed (no side effect).

## Promote

- **P1** — `apps/api/docs/patterns/01-unit-of-work.md`, bullet "A payload-free state transition…": append at the end of the bullet:
  "A child whose parent's state can refuse the transition (a Goal under an archived Project) first answers a target-state repeat with the current resource, with no parent lock and no write, then takes the parent lock (`lockOfChild`, pattern 08) for a real change (D-03-27). A row with a raw-only column (pattern 06) writes the same guard as a raw `UPDATE … WHERE <start state> RETURNING`; a history row of the transition is inserted in the same `tx` only when a row came back (US-03-07-api)."
  No index change (existing topic §1).
- Module map: the `goals` row already reads "Goals, their lifecycle history, progress value and Progress Events | delivered"; no change. No new contract export (D-03-05, R11).

## For the human

- No manual check in `tests.md`; nothing to do before accepting.
- Look at: `prisma-goal-repository.ts` `transition` (conditional raw `UPDATE … RETURNING` + history `INSERT`), the target-state-first order in `archive-goal.ts` / `restore-goal.ts` (repeat under an archived Project answers `200`, D-03-27), and `migration.sql` (AGENTS.md §7 migration review; additive, parity verified above).
- The migration was applied only to `archipelago_test`; run `pnpm --filter @archipelago/api exec prisma migrate deploy` on the local dev database before using the new routes there.
- Follow-ups for US-03-08-api: F1–F3 (shared error mapper, transition helper, `goalColumns` reuse); the enum already carries `completed` / `reopened`, so no enum migration is needed.
- Residual risk: none found; the EPIC-04 history query contract is deliberately absent (D-03-05).
