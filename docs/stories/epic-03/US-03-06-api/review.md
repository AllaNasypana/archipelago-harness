---
artifact_type: review
story: US-03-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T18:41:06Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-06-api — Review

## Verdict

PASS: every check is green, each spec AC has a passing test, and the diff follows the spec and plan. There are no blocking findings and one non-blocking contract nit.

## Checks

Run from the repo root against base `b7b12ca` plus the working tree.

| Command                                          | Exit | Result                                                                                                                                                   |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                                                                                                              |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                |
| `pnpm format:check`                              | 0    | clean                                                                                                                                                    |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 93 files / 1917 tests, web 346 files / 5477 tests                                                                                       |
| `pnpm --filter @archipelago/api test:int`        | 0    | 46 files / 467 tests                                                                                                                                     |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 29 files / 584 tests. This includes `openapi.e2e-spec.ts`, so there is no drift, and the `auth-google-link` timeout seen in IMPLEMENTATION did not recur |

## AC coverage

| AC                                                                                          | Test                                                                                                            | Passing |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 edit, `version`+1, other fields unchanged, NULL clearing                               | `update-goal.spec.ts` (AC-1), `prisma-goal-repository.update.int-spec.ts`, `goals-update.e2e-spec.ts` 200 cases | yes     |
| AC-2 whitelist keys, `version` bounds                                                       | `update-goal.request.dto.spec.ts`, e2e 400 cases                                                                | yes     |
| AC-3 field rules (shared vectors), `goal_name_taken`, own-name case change                  | DTO spec (`storedNameVectors`, `descriptionVectors`, `deadlineVectors`), int spec, e2e 409                      | yes     |
| AC-4 `project_archived` > `goal_archived` > `stale_write`, whatever the `version` (D-03-25) | `update-goal.spec.ts` refusal order, e2e combinations                                                           | yes     |
| AC-5 Project read `FOR SHARE` against a concurrent Archive                                  | `update-goal.archive-race.int-spec.ts` (a) and (b), `project-references.spec.ts` `lockOfChild`                  | yes     |
| AC-6 403 / 404 / 401 / non-UUID before any check or write                                   | `update-goal.spec.ts` authorization, e2e                                                                        | yes     |
| AC-7 a repeated edit is `stale_write`                                                       | unit replay, e2e replay                                                                                         | yes     |
| contract                                                                                    | `openapi:generate` output committed; `openapi.e2e-spec.ts` green                                                | yes     |

## Findings

| #   | Severity     | Part     | File:line                                          | Finding                                                                                                                                                                                                                                                                                                                                     | Fix                                                     |
| --- | ------------ | -------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| F1  | non-blocking | Contract | `goals/presentation/update-goal.request.dto.ts:13` | `@ApiProperty({ minimum, maximum })` has no `type: 'integer'`, so `openapi.json` publishes `UpdateGoalRequestDto.version` as `number`. The precedent `UpdateProjectRequestDto.version` is `integer`, and ADR-012 says "integer ≥ 1". Runtime `IsInt` still rejects `1.5` (DTO spec and e2e), and the TS client type is the same either way. | Add `type: 'integer'` and run `openapi:generate` again. |

Verified with no finding:

- **Test repairs.** The SHA-256 of all 7 hashed files matches `tests.md`. The three changed existing specs (`create-goal`, `get-goal`, `list-goals`) only gain a rejecting `update()` stub on their fakes. That change is listed under implementation Test repairs, is technical, and touches no expectation.
- **Boundaries.** `goals` reaches `projects` only through `projects/contracts` (`lockOfChild`, `summaryOf`). There is one Unit of Work. Prisma stays in the adapter. Only the `app` schema is used. There is no outbox and no side effect (spec: none).
- **Pattern 01.** There is one conditional raw `UPDATE … WHERE id AND version AND archived_at IS NULL RETURNING`. On `null` the use case re-reads in the same `tx`: archived gives `goal_archived`, anything else gives `stale_write`. There is no name pre-check. `updated_at = now()` is set explicitly, and status, progress, archive flag and project are never in the `SET`.
- **Pattern 07 / 08.** `ApiErrorException` mapping in `presentation/` only, with no `message`. `SessionGuard` + `@CurrentPrincipal()`. Load by ID, then `assertWorkspaceResource('goal')` runs before the lock and the write. The only log is the helper's `warn`.
- **Order.** The order is load, Workspace check, Project `FOR SHARE`, Project archived, Goal archived, write, re-read. This matches spec "Use case" steps 1–5 and D-03-25.
- **DTO.** `PickType(CreateGoalRequestDto, …)` reuses the decorators and transforms without copying them (plan row 6). The DTO spec proves that the transforms survived.
- **Security.** No secrets. A foreign Goal gives `403` with no detail (e2e asserts no leak).

## Promote

- **P1**: `docs/architecture/module-map.md`, the `projects` → `ProjectReferences` bullet (line 32). Replace it with:
  > - `projects` publishes `ProjectReferences` (`contracts/`): `lockForNewChild` resolves and locks the parent Project of a new Goal (D-02-02, D-03-14); `lockOfChild` locks `FOR SHARE` the Project of an existing Goal for a mutation that an archived Project refuses (BR-011). A missing Project is an invariant breach (`500`), and a foreign one is `403` (D-03-14, US-03-06-api). `summaryOf` reads a Goal's Project id, name and archived state without a lock, checked against the caller's Workspace (D-03-17, US-03-02-api). `summariesOf` reads a page's Projects' id, name and archived state in one query, filtered by the caller's Workspace; a missing ID is an invariant breach (`500`), never `403` (D-03-22, US-03-04-api).
- **P2**: `apps/api/docs/patterns/08-authentication.md`, last bullet, first two sentences. `contributions` → `goals` will need the same lock for a mutation of an existing child. Replace:

  > A reference to another module's parent in a create request (a `projectId` for a Goal) is resolved through the owner's contract inside the creating Unit of Work.

  with:

  > A reference to another module's parent, in a create request or in a mutation of an existing child that the parent's state can refuse, is resolved through the owner's contract inside the mutating Unit of Work (`lockForNewChild` for a new Goal, `lockOfChild` for an edit, US-03-06-api).

  The rest of the bullet stays as it is. No index change, because §8 already exists.

## For the human

- There are no manual checks.
- In the diff, look at `goals/application/update-goal.ts` (refusal order and re-read) and `prisma-goal-repository.ts` `update` (the guard is in the `UPDATE`).
- Residual risk: the Goal's archived flag comes from the unlocked read before the Project lock. A concurrent Goal archive is caught by the `UPDATE` guard plus the re-read (tests: unit, concurrent archive). Once US-03-07 adds Archive Goal, its own race test should confirm this.
- Follow-up: US-03-07/08 (Archive, Restore, Complete, Reopen) can reuse `lockOfChild` at their CLARIFICATION (D-03-14).
- The `auth-google-link` AC-7 e2e timeout that IMPLEMENTATION saw did not recur here. It is outside this story's scope.
