---
artifact_type: review
story: US-04-08-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-10T20:08:38Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-08-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/implementation.md, version: 1 }
verdict: PASS
---

# US-04-08-api — Review

## Verdict

PASS — every check passes, each AC has a passing test, the diff follows the spec and plan, and there are no blocking findings.

## Checks

Base `a35ed0a`. The checks left the working tree unchanged.

| Command                                            | Exit | Result                                                                                                     |
| -------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                       | 0    | up                                                                                                         |
| `pnpm --filter @archipelago/api prisma:generate`   | 0    | generated                                                                                                  |
| `pnpm --filter @archipelago/web prisma:generate`   | 0    | generated                                                                                                  |
| `pnpm format:check`                                | 0    | all files use Prettier style                                                                               |
| `pnpm turbo run lint typecheck test build`         | 0    | 12/12 tasks; api lint 0 warnings; api 126 files / 2865 tests; web 9384 tests                               |
| (lint, web)                                        | 0    | 3 warnings, none in a diff file. They were already there (no web file changed)                             |
| `pnpm --filter @archipelago/api test:int`          | 0    | 71 files, 701 passed                                                                                       |
| `pnpm --filter @archipelago/api test:e2e`          | 0    | 41 files, 950 passed (the OpenAPI drift test is included)                                                  |
| plan → `openapi:generate` + `git diff --stat`      | —    | not run, because it writes to `packages/api-client`. The drift test in `openapi.e2e-spec.ts` (pattern 07) covers it, and the diff only adds `deleteContribution` (+79 json, +37 types, 1 index line) |

The SHA-256 of all 11 test files matches `tests.md`. `implementation.md` lists no test repairs, and none were needed.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                       | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| AC-1 | e2e `delete (AC-1)` (`204` with empty body, list and total exclude the row, Completed Goal, only the addressed row); int `deletes the row of an open week` and `Completed Goal`; unit gate args, delete input and tx; repo `removes only the row matching…` | yes     |
| AC-2 | e2e `refusals (AC-2)`: `week_finalized`, `project_archived`, `goal_archived` (row stays), finalized over archived, Project over Goal; int has the same cases plus finalized over archived (CON-AC-28); unit `lets a gate refusal through` | yes     |
| AC-3 | e2e repeat and unknown ID → `404`; race int: delete vs Edit that moved the date → `StaleContributionWriteError` with the row kept, two concurrent deletes → one ok and one not found; unit zero rows → stale / not found; repo `false` cases | yes     |
| AC-4 | e2e `403` (one warn log, row stays, foreign finalized week not revealed), `401` ×2, non-UUID `400`; race int: finalization waits for a running delete (CON-AC-41); repo wrong Workspace → `false`                                       | yes     |
| contract | `openapi.e2e-spec.ts` `deleteContribution` case plus the drift check                                                                                                                                                                         | yes     |

## Findings

| #  | Severity     | Part        | File:line                                                    | Finding                                                                                                                                                                                                                                         | Fix                                                                                                                       |
| -- | ------------ | ----------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| F1 | non-blocking | Readability | `contributions/presentation/contributions.controller.ts:280` | The `409` description cites `stale_write (ADR-016)`. Update, on the same controller at line 225, cites ADR-012, where `stale_write` is defined. The citation can be traced to spec AC-3, which cites ADR-016 §5, so it is a choice about consistency, not a defect. | Optional: cite ADR-012 as Update does. This changes `openapi.json`, so the client must be regenerated.                     |
| F2 | non-blocking | Correctness | `test/contributions-delete.e2e-spec.ts`                      | No e2e test sends `409 stale_write` over HTTP. It is covered by the race int test plus the shared `toApiError` mapping, which Edit's e2e tests already exercise. `tests.md` states this gap.                                                     | Accept as is, or add an HTTP-level race test in a later story.                                                             |

Checked with no finding:

- Boundaries: only `contributions` files changed. `weeks` and `goals` are reached through the gate and their contracts. No Prisma type is in the port, and the raw SQL touches only the `app` schema.
- Unit of Work (pattern 01): the delete runs in one `unitOfWork.run` and locks the week, then the Project and Goal, before the conditional write. It does not retry.
- Authorization (pattern 08): `SessionGuard` and `CallerWorkspace.of` are used, and `assertWorkspaceResource` runs before any lock.
- Errors (pattern 07): the controller reuses `toApiError`. There is no new log line and no outbox write.
- The load-check block is the same as in `UpdateContribution`. This is the established idiom (the spec says to mirror Update), so it is not reported as duplication.

## Promote

- **P1**: change the `contributions` row (api table, line 22) of `docs/architecture/module-map.md` to the following:

| `contributions` | Contributions (delivered: Create `POST /contributions` with a stored `requestId` and its repeat — the row found by `(workspace_id, request_id)` before any refusal answers `200`, ADR-016 §3, D-04-24; `ContributionGate` in `application/`, the lock-check-write step — future date, `weeks` `assertOpen`, `goals` `lockForNew`/`lockForExisting`, then the caller's write in one transaction — that Edit and Delete reuse, D-04-12; List `GET /contributions` — keyset `(date desc, id desc)`, current week when no date, `from`/`to`/`projectId`/`goalId` as a plain AND, each item with its Goal, Project and `weekFinalized`, D-04-02/04/06/25; Total `GET /contributions/total` — computed on read, the list's filters plus `excludeId` (a plain `id <>`, D-04-13), answers the applied range, `totalMinutes` and `count`, D-04-26; Edit PATCH /contributions/:id — date, duration and note, conditional on version and the stored date, both weeks locked through the gate (existing Goal, no Completed check), refusals in D-04-30 order with stale_write last, a row deleted meanwhile is 404 contribution_not_found; Delete DELETE /contributions/:id — 204 with no body and no version, the stored week locked through the gate (existing Goal, no Completed check), refusals week_finalized → project_archived → goal_archived, then a hard delete conditional on the stored date: a row gone is 404 contribution_not_found, a row whose date moved is 409 stale_write, D-04-31) | delivered | EPIC-04       | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D-04-12, D-04-24, D-04-30, D-04-31 |

- **P2**: `apps/api/docs/patterns/01-unit-of-work.md`, a new bullet after the "payload-free state transition" bullet. This is the first `DELETE` route in `apps/api`, and any later hard delete of a Workspace resource would follow it:

  `- A hard delete is DELETE /<resource>/:id with @HttpCode(204), no body and no version. After the load-then-check (and any locks), it runs one conditional DELETE … WHERE id AND workspace_id AND <column the locks depend on> = <value read> RETURNING. If no row comes back, re-read in the same tx: gone → 404 <resource>_not_found (ADR-016 §5), present → 409 stale_write. No retry (US-04-08-api).`

  No index entry is needed (topic §1 already exists). If no other module is expected to hard-delete, drop P2.

## For the human

- No manual checks are planned, so there is nothing to do before accepting.
- In the diff, look at `delete-contribution.ts` (it mirrors Update) and the raw `DELETE … RETURNING` in `prisma-contribution-repository.ts:160`.
- Residual risk: an Edit that changes the date within the same week also makes a concurrent Delete answer `409 stale_write` (D-04-31, plan Approach). US-04-08-web must reload on that code, and must treat `404` as "already deleted" (ADR-016 §5).
- Follow-ups: US-04-17-api will prove that Goal and Project are untouched by a delete; EPIC-05 will prove that Progress Events are untouched (CON-AC-31).
- F1 is your call: keep ADR-016, or switch to ADR-012 for consistency with Update.
