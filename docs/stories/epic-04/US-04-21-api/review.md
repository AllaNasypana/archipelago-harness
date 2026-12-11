---
artifact_type: review
story: US-04-21-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-08T20:04:21Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-21-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/implementation.md, version: 3 }
verdict: PASS
---

# US-04-21-api — Review

## Verdict

PASS — every check passes, each spec AC is asserted by a passing test, the diff follows spec and
plan, and F3 (doc-comment width in `create-goal.ts` / `update-goal.ts`) is fixed; no open finding
beyond the non-blocking F2.

## Checks

| Command                                                        | Exit | Result                                                                                                                           |
| -------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                   | 0    | PostgreSQL + Mailpit up                                                                                                          |
| `pnpm --filter @archipelago/api prisma:generate`               | 0    | generated                                                                                                                        |
| `pnpm --filter @archipelago/web prisma:generate`               | 0    | generated                                                                                                                        |
| `pnpm format:check`                                            | 0    | all files use Prettier style                                                                                                     |
| `pnpm turbo run lint typecheck test build`                     | 0    | 12/12 tasks; api 109 files / 2299 tests, web 426 / 7476                                                                          |
| `pnpm --filter @archipelago/api test:int`                      | 0    | 58 files / 556 tests                                                                                                             |
| `pnpm --filter @archipelago/api test:e2e`                      | 0    | 36 files / 738 tests (incl. `openapi.e2e-spec` drift check)                                                                      |
| plan Checks: `pnpm --filter @archipelago/api openapi:generate` | 0    | `openapi.json`, `types.gen.ts` SHA-256 unchanged after regeneration; only `packages/` diff is the client + `deadline.ts` comment |

## AC coverage

| AC                                                                                       | Test                                                                                                                                  | Passing |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 create refuses past; today/later/null/absent accepted; 422 + `fieldErrors.deadline` | `goal-deadline.spec.ts`; `create-goal.spec.ts` "CreateGoal Deadline before today"; `goals-create.e2e-spec.ts` "Deadline before today" | yes     |
| AC-2 create order 404/403 → `project_archived` → refusal → `goal_name_taken`             | `create-goal.spec.ts` C2 cases; `goals-create.e2e-spec.ts` order and name-taken cases                                                 | yes     |
| AC-3 update refuses changed past (stored null, A→B); nothing saved, version kept         | `goal-deadline.spec.ts`; `update-goal.spec.ts`; `goals-update.e2e-spec.ts` (row + version unchanged)                                  | yes     |
| AC-4 update order `project_archived` → `goal_archived` → `stale_write` → refusal         | `update-goal.spec.ts` (stale first, request-version comparison); e2e stale/archived/name-taken order cases                            | yes     |
| AC-5 same past date kept; `null`/absent clears                                           | `update-goal.spec.ts`; e2e same-date, `null` and absent cases                                                                         | yes     |
| AC-6 today from `WeekCalendar` in tx; non-UTC boundary on Create/Update; no tz → 500     | `create-goal.deadline.spec.ts`, `update-goal.deadline.spec.ts` (Tokyo, New York, Kyiv DST, ±1 min); e2e Tokyo and 500 cases           | yes     |
| AC-7 code in OpenAPI for both operations and client; malformed stays 400                 | `openapi.e2e-spec.ts` 422 on `createGoal`/`updateGoal`; e2e "malformed stays 400"; regeneration check                                 | yes     |

Test repairs: all 9 test-file SHA-256 values equal `tests.md`; `implementation.md` → Test repairs
is None. The TEST_FIRST change to `update-goal.spec.ts` "older version" (now expects no write)
follows spec AC-4, not a loosened test.

## Findings

Previous version: F1 resolved (v2); F3 resolved — no line over 99 characters in `create-goal.ts`,
`update-goal.ts`, `goal-deadline.ts` or `deadline.ts`.

| #   | Severity     | Part        | File:line                                                     | Finding                                                                                                                                                      | Fix           |
| --- | ------------ | ----------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| F1  | resolved     | Readability | `packages/shared/src/validation-vectors/deadline.ts:3`        | Header comment wrapped to the file's width                                                                                                                   | —             |
| F2  | non-blocking | Readability | `apps/api/src/modules/goals/application/update-goal.ts:64-74` | Outer guard `deadline !== null && deadline !== stored` repeats part of `isDeadlineRefused`; intentional, keeps the today read conditional (spec Open points) | None required |
| F3  | resolved     | Readability | `create-goal.ts:15-17`, `update-goal.ts:20-22`                | Doc comments re-wrapped to ≤ 99 characters; code unchanged                                                                                                   | —             |

Reviewed with no finding:

- **Boundaries:** pure rule in `goals/domain/goal-deadline.ts`; use cases import `weeks/contracts`
  only (the `goals → weeks` edge existed via `GetGoal`); no `forwardRef`, no Prisma type in DTOs,
  no migration; checks run in `unitOfWork.run` before any write (pattern 01); conditional
  `UPDATE … WHERE version` and its zero-row mapping kept (ADR-012).
- **Security:** refusal comes after `lockForNewChild` / `assertWorkspaceResource`, so a foreign
  Project or Goal still answers 404/403 (pattern 08, NFR-002; e2e covers 403 with a past
  Deadline); nothing new logged; no secret in the diff.
- **Contract / patterns:** domain error mapped only in `presentation/` with
  `ApiErrorException(422, code, fieldErrors)` and `@ApiUnprocessableEntityResponse` (pattern 07,
  ADR-008); DTO stays `IsCalendarDate()` format-only (D-03-16); client regenerated, not
  hand-edited; `deadlineVectors` values unchanged (ADR-004, D-04-18).
- **Scope:** only `apps/api` goals files, test support, the regenerated client and a comment in
  `packages/shared`, all in the plan.

## Promote

- `P1` — `docs/architecture/module-map.md`, dependency list (line 33): replace
  ``- `contributions`, `goals` (progress, Overdue), `focus`, `analytics` and `reflections` depend on `weeks`;``
  with
  ``- `contributions`, `goals` (progress, Overdue, a Deadline set or changed not before today), `focus`, `analytics` and `reflections` depend on `weeks`;``
  The `goals` api row stays as is.

No pattern to promote: the 422 + `fieldErrors` mapping follows ADR-008 and the `goal_name_taken`
precedent; reading today from `WeekCalendar` is ADR-014 / ADR-017.

## For the human

- Both comment-width comments (F1, F3) are addressed; no manual check is pending.
- Look at `update-goal.ts`: the stale pre-check (`found.goal.version !== command.version`) answers
  `stale_write` before the Deadline refusal (C1); the conditional write still guards a concurrent
  change.
- Residual: today is read only when a Deadline is set or changed, so a Workspace without a
  timezone entry answers `500` only on such requests (spec Open points, D-04-17).
- Follow-up: US-04-21-web consumes `422 goal_deadline_before_today` with `fieldErrors.deadline`
  through the regenerated client; the BFF adapters of create/update Goal need the new expected
  pair.
