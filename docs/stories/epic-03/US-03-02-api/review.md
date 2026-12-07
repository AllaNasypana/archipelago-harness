---
artifact_type: review
story: US-03-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T11:15:48Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-02-api — Review

## Verdict

PASS. Every check passes, every AC is covered by a passing test, and there are no blocking findings.

## Checks

Base `b3a60a5`. Commands were run from the repository root.

| Command                                                  | Exit | Result                                                                                                                                                                                                                                                         |
| -------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                             | 0    | services up                                                                                                                                                                                                                                                    |
| `pnpm --filter @archipelago/api prisma:generate`         | 0    | generated                                                                                                                                                                                                                                                      |
| `pnpm --filter @archipelago/web prisma:generate`         | 0    | generated                                                                                                                                                                                                                                                      |
| `pnpm format:check`                                      | 0    | all files use Prettier style                                                                                                                                                                                                                                   |
| `pnpm turbo run lint typecheck test build`               | 0    | 12/12 tasks; api lint 0 warnings; api 88 files / 1686 tests; web 281 / 4210                                                                                                                                                                                    |
| `pnpm --filter @archipelago/api test:int` (first run)    | 1    | 399/400. Failure: `identity/.../verification-email-requested.handler.int-spec.ts` AC-6, "Test timed out in 5000ms". This is an outbox/Mailpit test in a module the story does not touch (`git diff b3a60a5 -- apps/api/src/modules/identity` is empty). See N3 |
| `pnpm --filter @archipelago/api test:int` (re-run)       | 0    | 41 files / 400 tests passed                                                                                                                                                                                                                                    |
| `pnpm --filter @archipelago/api test:e2e`                | 0    | 27 files / 503 tests passed (incl. OpenAPI drift)                                                                                                                                                                                                              |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0    | SHA-256 of `openapi.json`, `generated/index.ts` and `generated/types.gen.ts` are the same before and after, so the generated client was not hand-edited                                                                                                        |

Test repairs: all nine SHA-256 hashes in `tests.md` match the files. `implementation.md` lists no repairs.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                             | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| AC-1 | `goals-get.e2e-spec.ts` "own Goal": full body `toEqual`, no `name_key`, null Description/Deadline, row unchanged. `get-goal.spec.ts`: view + summary, order, same tx. `project-references.spec.ts` `summaryOf`. `prisma-goal-repository.int-spec.ts` `findById`. `openapi.e2e-spec.ts` `getGoal` | yes     |
| AC-2 | `goals-get.e2e-spec.ts` "status": Active at 100 → `active`, Completed → `completed`. `get-goal.spec.ts` "keeps stored status"                                                                                                                                                                    | yes     |
| AC-3 | `goals-get.e2e-spec.ts` "archive states": Archived Goal, and Goal under an Archived Project (`archived: false`, `project.archived: true`). int `findById` archived flag. unit `summaryOf` archived                                                                                               | yes     |
| AC-4 | e2e: 403 `{code:'forbidden'}` with one `warn` (`userId`, `goal`, id), no Goal data, row unchanged; 404 `goal_not_found` with no log; 400 `fieldErrors.id: ['is_uuid']`; 401 `session_invalid`. Unit: `get-goal.spec.ts` 404/403/membership; `goal-id.param.dto.spec.ts`                          | yes     |
| AC-5 | e2e: `DELETE` → 404 `route_not_found`, and the Goal is still readable afterwards. `openapi.e2e-spec.ts`: no `delete` under `/api/v1/goals*`                                                                                                                                                      | yes     |

## Findings

| #   | Severity     | Part        | File:line                                                               | Finding                                                                                                                                                                                                                                                                                                                         | Fix                                                                                |
| --- | ------------ | ----------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| N1  | non-blocking | Correctness | `projects/application/project-references.ts` `summaryOf`                | This departs from spec "Domain rules" ("No Workspace check is repeated in step 3"). `summaryOf` takes `caller` and runs `assertWorkspaceResource('project')`. The deviation is justified: spec-review F1 and plan #2 / Impact. It cannot fire through `GetGoal`. If it ever did, the warn would carry `resourceType: 'project'` | None. Accepted deviation                                                           |
| N2  | non-blocking | Readability | `goals/presentation/goal.response.dto.ts` `GoalDetailsResponseDto.from` | The spec asks for explicit copying. The method passes the whole `GoalDetailsView` to the base `from` (`Object.assign(…, view)`), then overwrites `project` with an explicit copy. The full-body `toEqual` in the e2e test shows that no extra key reaches the wire                                                              | Optional: pass the base fields only. Not needed now                                |
| N3  | non-blocking | Checks      | `identity/.../verification-email-requested.handler.int-spec.ts:65`      | This test timed out once at the 5 s default and passed on the re-run. The story does not touch the code it covers. It looks flaky under load (Mailpit round trip)                                                                                                                                                               | Follow-up outside this story: give that test an explicit timeout or polling budget |

Layering is as the plan says. `goals` reads the Project only through `projects/contracts` (`ProjectReferences`) and never joins `app.projects`; no Prisma type leaves infrastructure. `findById` loads by ID only and uses parameterized raw SQL (`${id}::uuid`) in the `app` schema. The read runs in one short `UnitOfWork.run` (pattern 01), takes no lock and writes nothing. Security is as the spec says: `SessionGuard` and `@CurrentPrincipal()`, the Workspace comes from the principal, and the ADR-011 load-then-check order and codes are followed (pattern 08). The 403 body has no detail and the warn logs IDs only. The patterns of 07 (error mapping with `ApiErrorException`, `ApiErrorBody` on 400/401/403/404, the generated client committed) and of 03 (unit fakes, int against the adapter, HTTP contract in e2e) are followed. The scope is only the files in plan Changes.

## Promote

- **P1** — `docs/architecture/module-map.md` line 32: replace the `projects` line with:
  `- \`projects\` publishes \`ProjectReferences\` (\`contracts/\`): \`lockForNewChild\` resolves and locks the parent Project of a new Goal (D-02-02, D-03-14); \`summaryOf\` reads a Goal's Project id, name and archived state without a lock, checked against the caller's Workspace (D-03-17, US-03-02-api).`
- **P2** — `apps/api/docs/patterns/08-authentication.md`: append to the last bullet ("A reference to another module's parent…"):
  `A read that shows the parent's state next to its child (Goal Details) calls a non-locking method of the same contract in the read's Unit of Work, which still runs \`assertWorkspaceResource\` and returns a plain read model (\`ProjectReferences.summaryOf\`, US-03-02-api).`Reason:`contributions → goals`and`focus → goals` (module map) will need the same parent read for display. The index line for §8 is unchanged.

## For the human

- No manual checks: `tests.md` lists none.
- What to look at in the diff:
  - `GetGoal` (`goals/application/get-goal.ts`) and `ProjectReferences.summaryOf`.
  - The new `GoalDetailsResponseDto` in the generated client. Web Goal Details stories will read this shape (D-03-17).
- Later single-Goal endpoints (Edit, Archive, Restore, Complete, Reopen) are to return `GoalDetailsResponseDto` in their own stories (spec Out of scope).
- Residual risk: the identity integration test that timed out once (N3). It is not related to this story.
