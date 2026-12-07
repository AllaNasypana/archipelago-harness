---
artifact_type: review
story: US-03-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T15:41:06Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-04-api — Review

## Verdict

PASS — every check is green, all seven ACs have passing tests, and the diff follows the spec, plan D1–D6 and patterns 01/03/07/08/10. There are no blocking findings.

## Checks

Base `b3add7d`. Run from the repo root, one after the other.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 91 files / 1780 tests, web 321 files / 5107 tests |
| `pnpm --filter @archipelago/api test:int` | 0 | 44 files / 451 tests |
| `pnpm --filter @archipelago/api test:e2e` (1st run) | 1 | 543/544; `auth-google-link.e2e-spec.ts` AC-7 timed out (`Test timed out in 5000ms`). The test is in EPIC-01 and the story does not touch it (finding 2) |
| `pnpm --filter @archipelago/api test:e2e auth-google-link` | 0 | 6/6 |
| `pnpm --filter @archipelago/api test:e2e` (re-run) | 0 | 28 files / 544 tests, including `goals-list` and the `openapi` drift check |
| Plan check 4 (grep) | — | no `app.projects` in non-test `goals/`; no `goals` import in `projects/` |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 archive view; the Project's state never filters | `prisma-goal-repository.list.int-spec.ts` filters; `goals-list.e2e-spec.ts` default view and shape, plus the active Goal of an archived Project | yes |
| AC-2 filters alone and ANDed under each view | `prisma-goal-repository.list.int-spec.ts` `describe.each(VIEWS)`; e2e "ANDs view, status, priority and projectId" | yes |
| AC-3 order, `uk-x-icu`, keyset, `limit`/`nextCursor` | int order and paging (ADR-018 row, byte-identical names by `id`, take 1/2/5); `goal-cursor.spec.ts`; `list-goals.spec.ts`; e2e `limit=1` walk | yes |
| AC-4 details shape; one batch `summariesOf` | `list-goals.spec.ts` (one call, unique IDs); `project-references.spec.ts`; `find-summaries.int-spec.ts`; `list-goals.int-spec.ts`; e2e shape and OpenAPI | yes |
| AC-5 foreign Workspace / `projectId` → empty `200` | int Workspace scope; `list-goals.int-spec.ts`; e2e other user, foreign and unknown `projectId` | yes |
| AC-6 invalid values → `400` `fieldErrors.<param>` | `list-goals.query.dto.spec.ts`; e2e invalid input (19 values plus unknown keys) | yes |
| AC-7 `401` | e2e authentication (`session_invalid`, `session_expired`) | yes |

Test repairs: all 17 hashes in `tests.md` match the working tree, and `implementation.md` lists no repairs.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | non-blocking | Readability | `apps/api/src/modules/goals/application/list-goals.ts:10` | The doc comment cites `FR-013` (the Projects list). The Goals list is FR-017 (context.md). | Change it to `FR-017`. |
| 2 | non-blocking | Checks | `apps/api/test/auth-google-link.e2e-spec.ts` (AC-7) | The 5 s test timed out once in the full e2e run. It passed alone and in a full re-run. It is outside this story's diff and looks like Mailpit timing. | Watch it at EPIC_REVIEW. If it recurs, raise its timeout in a separate fix. |

Verified with no finding:

- **Boundaries.** `goals` reads Project data only through `ProjectReferences.summariesOf` from `projects/contracts`. The query never joins `app.projects` (D-02-02, C1). One `UnitOfWork.run` per read (§1). No Prisma type appears in a DTO.
- **Security.**
  - Every query binds `workspace_id`, and `findSummaries` filters by the caller's Workspace (ADR-011).
  - The use case makes no `403` and no `warn`; D1 is justified.
  - `SessionGuard` is on the route. Inputs are validated before SQL. Only bound `Prisma.sql` parameters are used.
  - Nothing is logged.
- **Contract.** The OpenAPI drift test is green, so the client was regenerated, not hand-edited. `listGoals` documents `GoalPageResponseDto` and returns `400`/`401` as `ApiError`. No shared vectors are needed (spec).
- **Patterns.** §10 is followed: `pageOf`, a goals-owned cursor over `src/common/cursor.ts`, `invalidCursor`, `limit + 1`, an expanded-`OR` keyset with `COLLATE "uk-x-icu"`, and defaults applied in the controller. §7 is followed: `digitsToNumber`, `IsUUID`, `IsIn`.
- **Scope.** All changes are in `apps/api` and `packages/api-client`. The `projects` changes are the ones the plan lists (rows 5–7, 9–10).

## Promote

- **P1** — `apps/api/docs/patterns/07-http-errors.md`, query-DTO bullet (line 22). Replace "uses `@Transform` that turns only `/^\d+$/` strings into a `Number`" with: "uses `@Transform(digitsToNumber)` (`src/common/digits-to-number.ts`), which turns only `/^\d+$/` strings into a `Number`". The index row is unchanged.
- **P2** — `docs/architecture/module-map.md`, the `projects` contract line (line 32). Append to the end of the line: "; `summariesOf` reads a page's Projects' id, name and archived state in one query, filtered by the caller's Workspace; a missing ID is an invariant breach (`500`), never `403` (D-03-22, US-03-04-api)."

## For the human

- **Look at:**
  - `PrismaGoalRepository.list`: the view, status, project and priority fragments and the keyset.
  - `ProjectReferences.summariesOf`: plan D1 deliberately drops `assertWorkspaceResource`, so a foreign or missing Project ID is a `500`, never a `403`.
- **Wire contract for the web stories:** `priority` is `P1`–`P3` on the wire, and the archive view is `view` (`active`/`archived`/`all`). US-03-05-web and US-03-10-web must map the URL `1`–`3` to it and send only known values (D-03-20).
- **Residual risk:** there is no index on `app.goals` for the list (ADR-018 Index, MVP). This is acceptable at 100 rows per Workspace.
