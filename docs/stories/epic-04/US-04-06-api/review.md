---
artifact_type: review
story: US-04-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T20:30:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/implementation.md, version: 3 }
verdict: PASS
---

# US-04-06-api — Review

## Verdict

PASS — every check is green, each AC has a passing test that asserts it, the diff follows the spec and plan, and no finding is blocking.

## Checks

| Command                                          | Exit | Result                                                                     |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | PostgreSQL + Mailpit up                                                    |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                  |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                  |
| `pnpm format:check`                              | 0    | clean                                                                      |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 2762 tests (122 files), web 7539 tests (426 files) passed |
| `pnpm --filter @archipelago/api test:int`        | 0    | 657 passed (65 files)                                                      |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 881 passed (39 files), `openapi.e2e-spec.ts` included (no OpenAPI drift)   |

Plan → Checks: `openapi:generate` was not re-run (it writes `packages/api-client`); drift is covered by `openapi.e2e-spec.ts`, which passed.

## AC coverage

| AC   | Test                                                                                                                                                                                                                                                                                                                               | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | e2e "sums and range (AC-1)": 30 rows → 300/30 with only four fields; current week via `FakeClock`, Sunday in, next Monday out; `to` alone → `from: null`; `from` alone → `to: null`. int: inclusive bounds, open sides, finalized week + archived Goal count. unit `contribution-filter.spec.ts`, `get-contribution-total.spec.ts` | yes     |
| AC-2 | e2e "one day and excludeId (AC-2)": day total across two Goals 150/2; `excludeId` → 90/1; unknown, foreign, out-of-range → 200, 150/2; any range; malformed → `400` `fieldErrors.excludeId = [is_uuid]`. int `excludeId` cases                                                                                                     | yes     |
| AC-3 | e2e "follows a create through POST, a direct update and a direct delete": 0/0 → POST 201 → 60/1 → UPDATE → 45/1 → DELETE → 0/0                                                                                                                                                                                                     | yes     |
| AC-4 | e2e "no match and isolation (AC-4)": 0/0 with the week range; `goalId` of another Project → 0/0 with range; foreign/unknown `projectId`/`goalId` → 200 0/0; other Workspace's rows not counted. int "never counts another Workspace's rows"; unit empty `goalIds` → repository not called, range kept                              | yes     |
| AC-5 | e2e "validation (AC-5)": `dateRangeVectors.reject` → `date_range_order` on `from` and `to`; bad date, non-UUID `projectId`/`goalId`; `limit`, `cursor`, `offset` → 400. unit `get-contribution-total.query.dto.spec.ts` iterates `dateRangeVectors` (ADR-004)                                                                      | yes     |
| AC-6 | e2e "answers 401 without a session and with an invalid token"                                                                                                                                                                                                                                                                      | yes     |

Test repairs: all 8 test-file SHA-256 values match `tests.md` v2; `implementation.md` lists none this round.

## Findings

| #   | Severity     | Part        | File:line                                               | Finding                                                                                                                                                                                                                                                         | Fix                                                                                                                      |
| --- | ------------ | ----------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Contract    | `presentation/contribution-total.response.dto.ts:21,24` | Spec → Response DTO says `totalMinutes` and `count` are `integer`. OpenAPI has `"type": "number"` (`type: Number`, as `goal-counts`), but the module's own DTOs use `type: 'integer'`. The generated TS type is `number` either way, so no consumer is affected | `@ApiProperty({ type: 'integer', minimum: 0 })` on both, then `openapi:generate` (a later Contributions story may do it) |
| F2  | non-blocking | Correctness | `test/contributions-total.e2e-spec.ts:413`              | AC-6 asserts only status `401`, not the `session_invalid` code                                                                                                                                                                                                  | assert `body.code` too                                                                                                   |
| F3  | non-blocking | Correctness | `test/contributions-total.e2e-spec.ts:399`              | The unknown-key cases assert `validation_failed` but not `fieldErrors.<key>` (`whitelist_validation`, pattern 07). The DTO unit spec covers the rejection                                                                                                       | assert the field code                                                                                                    |
| F4  | non-blocking | Readability | `application/contribution-filter.ts:11-13`              | `workspaceId` is passed both on its own and inside `caller`. The input is redundant but harmless                                                                                                                                                                | take `caller` only and read `caller.workspaceId`                                                                         |

Boundaries: `contributions` only. Goals go through `GoalReferences.idsOfProject` and the week through `WeekCalendar.currentWeek` (contracts). No Prisma type leaves the adapter, the read stays in the `app` schema, there is one `unitOfWork.run` with no lock or write (pattern 01), and nothing is logged. Security: `SessionGuard` + `@CurrentPrincipal()` (pattern 08). The Workspace comes from `CallerWorkspace.of`, and every SQL term starts with `workspace_id` (`termsOf`), so a foreign `excludeId`/`goalId` matches nothing (ADR-011, NFR-002). Raw SQL is fully parameterized through `Prisma.sql`. Pattern 10: this is not a list, so it uses no `Page<T>` or cursor. `GET /contributions` is unchanged: its spec, its DTO spec and its e2e pass untouched. The generated client was regenerated, not hand-edited (it matches `openapi.json`).

## Promote

No pattern: the shared filter helper and base query DTO are internal to `contributions`.

Module map — `docs/architecture/module-map.md`, replace the `contributions` row with:

`| `contributions`| Contributions (delivered: Create`POST /contributions`with a stored`requestId`and its repeat — the row found by`(workspace_id, request_id)`before any refusal answers`200`, ADR-016 §3, D-04-24; `ContributionGate`in`application/`, the lock-check-write step — future date, `weeks` `assertOpen`, `goals` `lockForNew`/`lockForExisting`, then the caller's write in one transaction — that Edit and Delete reuse, D-04-12; List `GET /contributions`— keyset`(date desc, id desc)`, current week when no date, `from`/`to`/`projectId`/`goalId`as a plain AND, each item with its Goal, Project and`weekFinalized`, D-04-02/04/06/25; Total `GET /contributions/total`— computed on read, the list's filters plus`excludeId`(a plain`id <>`, D-04-13), answers the applied range, `totalMinutes`and`count`, D-04-26; Edit, Delete: later EPIC-04 stories) | delivered | EPIC-04 | ADR-011, ADR-012, ADR-013, ADR-014, ADR-016, D-04-12, D-04-24 |`

## For the human

- No manual check in `tests.md`.
- In the diff, look at `infrastructure/prisma-contribution-repository.ts` (`termsOf` now shared by `list` and `total`) and `application/contribution-filter.ts` (the code moved out of `ListContributions`).
- Residual risk: the total is one unpaged `SUM`/`COUNT` per request. It is served by the `(workspace_id, date desc, id desc)` index, but an open-ended `to` range from Goal Details (D-04-26) scans every row of the Workspace up to that date. This is fine at MVP scale.
- Follow-ups: US-04-07-api and US-04-08-api assert the total after a real Edit and Delete (CON-AC-30, C1). F1 can be folded into the next story that touches the Contributions DTOs.
