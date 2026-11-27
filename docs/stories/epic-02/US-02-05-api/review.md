---
artifact_type: review
story: US-02-05-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-11-27T19:53:43Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/implementation.md, version: 1 }
verdict: PASS
---

# US-02-05-api — Review

## Verdict

PASS. Every check passes. Each AC has a passing test at the unit, int and e2e levels. The diff follows the spec and the plan, and nothing blocks.

## Checks

Base `837936b`. Run from the repo root, in order. The working tree was the same after the run.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 82 files / 1505 tests, web 237 files / 3588 tests |
| `pnpm --filter @archipelago/api test:int` | 0 | 37 files / 375 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 25 files / 438 tests, OpenAPI drift test included |

Every check in plan → Checks is covered above: `api-client` typecheck and `build` ran inside the turbo run.

## AC coverage

Paths are relative to `apps/api/`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `archive-project.spec.ts` (written view; order, `Clock` instant, one tx); `prisma-project-repository.archive.int-spec.ts` archive (exact `archived_at`, `version`+1, other Projects of the same and another Workspace untouched); `archive-project.int-spec.ts` round trip; `test/projects-archive.e2e-spec.ts` AC-1 block (200 D-02-10 body, GET agrees, body ignored); `openapi.e2e-spec.ts` `archiveProject` | yes |
| AC-2 | `restore-project.spec.ts`; int restore cases; `test/projects-restore.e2e-spec.ts` AC-2 block (200, `archived_at` NULL, PATCH with the returned `version` → 200, other rows unchanged); `openapi.e2e-spec.ts` `restoreProject` | yes |
| AC-3 | unit: a repeat re-reads the Project, and the C3 race returns the re-read with no retry (both use cases); int: `null` from the repository and the row unchanged including `updated_at`, plus two concurrent archives bump `version` once; e2e: a repeat of either transition answers 200 and leaves the row unchanged | yes |
| AC-4 | `test/projects-archive.e2e-spec.ts` AC-4 block: after the Archive endpoint, creating `"  health "` or `"HEALTH"` and renaming another Project to `HEALTH` all answer 409 `project_name_taken` with `fieldErrors.name` | yes |
| AC-5 | unit: not-found and access-denied errors with no write; int: 403/404 for both use cases with the row unchanged; e2e (both files): 403 `forbidden` with one warn line and the row unchanged, 404 `project_not_found`, 400 `is_uuid`, 401 `session_invalid` | yes |

**Test repairs.** All 12 test files match their SHA-256 in `tests.md`. None changed after TEST_FIRST, and `implementation.md` lists no repairs.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `presentation/projects.controller.ts:230-312` | The `WorkspaceResourceNotFoundError` → 404 / `WorkspaceAccessDeniedError` → 403 `catch` block now exists four times: in get, update, archive and restore. | A later story touching the controller can extract one private mapper. Doing it here is optional. |
| F2 | non-blocking | Readability | `application/archive-project.ts:40`, `restore-project.ts:34` | The code is `(current ?? found)!.project`. `implementation.md` describes it as `found!.project`. The `?? found` fallback covers a row vanishing, which cannot happen because there is no Delete (PRJ-BR-006). | Either `found!.project` with the re-read dropped when the write returns a view, or keep the code and correct the note. Behavior is the same either way. |
| F3 | non-blocking | Readability | `infrastructure/prisma-project-repository.ts:190` | `setArchivedAt` derives the starting-state filter from whether the value is truthy (`archivedAt ? null : { not: null }`). This is correct, but the coupling is implicit. | Optional: name the intent with a short comment, or pass the starting state explicitly. |

Checked with no finding:

- **Boundaries.** Layering is respected. `workspaces` is used only through `contracts/`. DTOs carry no Prisma types. There is one `UnitOfWork.run` per transition, with no outbox and no side effect (R13).
- **Security.** `SessionGuard` is on both routes. The load-then-check happens inside the tx, before the write (ADR-011). The warn line comes from the shared helper. No secret is in the diff and nothing new is logged.
- **Contract.** `openapi.json` and `src/generated` were regenerated, not hand-edited. The drift test is green. There is no 409 and no request body, as the spec requires.
- **Patterns.** The diff follows §1 (conditional `updateMany`, re-read in the same `tx`), §3 (test levels and file names), §7 (`ApiErrorException` mapping in presentation, OpenAPI regenerated) and §8. No other index topic applies.
- **Scope.** Only `apps/api` and the regenerated `packages/api-client` changed. The `PROJECT_SELECT` extraction was planned (plan row 4) and does not change any query.

## Promote

- **P1** — `apps/api/docs/patterns/01-unit-of-work.md`, insert after the "An edit of a resource with a `version`" bullet:

  > - A payload-free state transition (archive, restore, complete, reopen) takes no `version`. It is one `updateMany({ where: { id, <start state> }, data: { <target>, version: { increment: 1 } } })` after the load-then-check. When the count is 0, the port returns `null` and the use case re-reads in the same `tx`. A Project at its target state, or one that a concurrent opposite transition moved, gets `200` with the re-read resource. A state the transition is not allowed from gets the resource's own `409` (ADR-016 §4). Neither case retries. The route is `POST /<resource>/:id/<verb>` with `@HttpCode(200)` (US-02-05-api).

- **P2** — `apps/api/docs/api-patterns.md` §4, the "Repeated mutations" row (ADR-016): change "First needed by" to `target-state success: done (§1, US-02-05-api); requestId: EPIC-04`. Leave the row in the table until EPIC-04 implements `requestId`.

## For the human

- No manual checks are planned (`tests.md`), so nothing needs to be done before accepting.
- **Look at:** `infrastructure/prisma-project-repository.ts` (`setArchivedAt` and the shared `PROJECT_SELECT`) and the two new controller routes.
- **Residual risk:** the C3 race (an opposite transition commits between the zero-row write and the re-read) is proven only by unit tests with a fake repository. This is what the spec intends (context Q3).
- **Follow-ups:** the Goal, Contribution and Weekly Focus effects of Archive and Restore belong to EPIC-03 to EPIC-06 (D-02-02, D-02-03, D-02-04). US-02-05-web consumes `archiveProject` and `restoreProject`. F1 can be handled when the controller is next touched.
