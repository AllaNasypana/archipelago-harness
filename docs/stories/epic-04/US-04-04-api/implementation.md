---
artifact_type: implementation_report
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T22:00:00Z
produced_by: nest-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/tests.md, version: 1 }
---

# US-04-04-api — Implementation

Paths under `apps/api/`; `<m>` = `src/modules/contributions`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `<m>/domain/contribution-date.ts` | `isAfterToday` filled (string compare, ADR-017) | 2, 4 |
| `<m>/application/contribution-gate.ts` | Gate: today, weekOf per date, one `assertOpen`, `lockForNew`/`lockForExisting`, write last | 2, 4-7 |
| `<m>/application/create-contribution.ts` | One UoW: Workspace, gate, insert; `projectId` from `GoalRef` | 1, 2 |
| `<m>/infrastructure/prisma-contribution-repository.ts` | Raw `INSERT … RETURNING`, `::date` in, `to_char` out, no catch | 1 |
| `<m>/presentation/create-contribution.request.dto.ts` | Five fields with the spec's validators | 3 |
| `<m>/presentation/contribution.response.dto.ts` (new) | Seven fields, `from(view)`, no `requestId` | 1 |
| `<m>/presentation/contributions.controller.ts` (new) | `POST /contributions`, `createContribution`, `201`; module-level `toApiError` mapping | 1, 3-6 |
| `<m>/contributions.module.ts` (new), `src/app.module.ts` | Wiring, registered after `WeeksModule` | all |
| `prisma/schema.prisma` | `Contribution` model, back-relations on `Workspace` and `Goal` (`prisma format` re-aligned neighbouring columns) | 1, 3 |
| `prisma/migrations/20261208215408_add_contributions/migration.sql` | Generated `--create-only`; hand-added `contributions_duration_minutes_check` | 1, 3 |
| `<m>/{application,domain,infrastructure,presentation}/.gitkeep` | Deleted; `contracts/.gitkeep` kept | — |
| `packages/api-client/openapi.json`, `src/generated/*` | Regenerated with `openapi:generate` | 1, 3 |

## Deviations from the plan

None. The migration was created against the dev database `archipelago` with `--create-only` only; it was not applied there (`migrate status` shows it pending); `test:int` applied it to `archipelago_test`. `toApiError` sits as a module-level function in the controller file (plan: private method), returning the error to throw so the controller `throw`s it.

## Green run

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm --filter @archipelago/shared build` | 0 | ok |
| `pnpm test` (api) | 0 | 115 files, 2497 passed |
| `pnpm test:int` (api) | 0 after repair | contributions: 2 files, 17 passed; full run 63 files, 618 tests (3 failures before the repair, below) |
| `pnpm test:e2e` (api) | 0 | 37 files, 787 passed (contributions e2e and 3 openapi cases incl. drift) |
| `pnpm lint`, `pnpm typecheck`, `pnpm build` (root) | 0 | all tasks successful |
| `pnpm format:check` | 0 | clean |

The full `test:int` was re-run only for `src/modules/contributions` after the repair (17 passed); the 3 failures in the first full run were only these three race cases.

## Test repairs

| Test file | What changed | Why it is technical |
| --- | --- | --- |
| `<m>/application/create-contribution.race.int-spec.ts` | Helper `createWaitingFor` returns `{ create }` instead of `create`; three call sites destructure `{ create }`; comment adjusted | An `async` helper that returns Create's promise awaits it, so `await createWaitingFor(...)` rejected with the domain error before `expect(create).rejects` could run. No expectation, case or count changed. |

## Notes for review

- Order of refusals (D-04-23) lives in `ContributionGate.run`; `date_in_future` is raised before any lock, so no `app.weeks` row appears for a future week (AC-4).
- A duplicate `requestId` surfaces as the repository's raw error, `500` (C3); untested by design.
- `prisma format` re-aligned columns in the `Workspace` and `Goal` models: whitespace only.
- Module-map, dependency line and gate promotion are left to HUMAN_ACCEPTANCE (spec → Open points).
- The dev database has not had the migration applied; the human applies it after acceptance.
