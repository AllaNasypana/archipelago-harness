---
artifact_type: review
story: US-04-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T21:59:21Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-04-api/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-api/implementation.md, version: 1 }
verdict: PASS
---

# US-04-04-api — Review

## Verdict

PASS. Every check passes and every AC has a passing test. The diff matches the spec and the plan, and there are no blocking findings.

## Checks

| Command                                                                    | Exit    | Result                                                                                                                                           |
| -------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                                               | 0       | up                                                                                                                                               |
| `pnpm --filter @archipelago/api prisma:generate`                           | 0       | ok                                                                                                                                               |
| `pnpm --filter @archipelago/web prisma:generate`                           | 0       | ok                                                                                                                                               |
| `pnpm format:check`                                                        | 0       | all files clean                                                                                                                                  |
| `pnpm turbo run lint typecheck test build`                                 | 0       | 12/12 tasks; api 115 files / 2497 tests, web 426 / 7539. Also covers plan checks 1 (`shared build`) and 5 (`build`)                              |
| `pnpm --filter @archipelago/api test:int`                                  | 0       | 63 files / 618 tests. First full green after the race-spec repair (the implementor re-ran only the contributions files)                          |
| `pnpm --filter @archipelago/api test:e2e`                                  | 0       | 37 files / 787 tests, including the openapi drift case                                                                                           |
| `pnpm --filter @archipelago/api exec prisma migrate status` (plan check 2) | 1       | `20261208215408_add_contributions` is not applied on the dev DB `archipelago`. Tests migrate `archipelago_test` themselves (F1)                  |
| `pnpm --filter @archipelago/api openapi:generate` (plan check 4)           | not run | It writes into `packages/api-client`, and REVIEW may not change the tree. Drift is covered by the `openapi.e2e-spec.ts` drift case, which passed |

## AC coverage

| AC   | Test                                                                                                                                                                                                                         | Passing |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | e2e `create (AC-1)`: exactly seven keys, no `requestId`, row with `request_id` and Workspace, note normalization, duration 1 and 1440. Unit `create-contribution.spec.ts`. Int adapter round trip                            | yes     |
| AC-2 | e2e `dates (AC-2)` 2a–2d: same Goal and day twice, today, Auckland local today and +1, before Goal `createdAt`, `1999-12-27`. Unit `contribution-date.spec.ts`                                                               | yes     |
| AC-3 | e2e `validation (AC-3)`: 15 cases plus validation before date and Goal. Unit DTO spec iterates `contributionVectors.durationMinutes` and `.note` (with `stored`) and `deadlineVectors`. `openapi.e2e-spec.ts` request schema | yes     |
| AC-4 | e2e `a date after today (AC-4)`: body `{code}` only, no row, no week row, wins over an unknown or foreign Goal. Unit gate: refused before `weekOf` and `assertOpen`                                                          | yes     |
| AC-5 | e2e `a finalized week (AC-5)`: seeded week, wins over an unknown, foreign or archived Goal, an open neighbour week is accepted. Unit gate: no Goal lock or write                                                             | yes     |
| AC-6 | e2e `the Goal (AC-6)`: `project_archived`, `goal_archived`, both archived → project, `goal_completed`, `goal_not_active_on_date`, `404`, `403` (ADR-011), `401` × 2, no row                                                  | yes     |
| AC-7 | int `create-contribution.race.int-spec.ts` (a), (b) × 2, (c)                                                                                                                                                                 | yes     |

Test hashes: 11 of 12 match `tests.md`. `create-contribution.race.int-spec.ts` differs, and `implementation.md` → Test repairs lists the change. The helper now returns `{ create }` so that awaiting it does not await Create. The change is technical: no expectation, case or count changed. No stubs are left (`grep "not implemented"` finds nothing; the two `void` lines are intentional, in the race spec).

## Findings

| #   | Severity     | Part                 | File:line                                                       | Finding                                                                                                                                                                                                                        | Fix                                                                                                                     |
| --- | ------------ | -------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Correctness          | `prisma/migrations/20261208215408_add_contributions`            | Plan check 2 expects the migration applied, but the dev DB `archipelago` still has it pending. Tests are unaffected.                                                                                                           | The human applies it with `pnpm --filter @archipelago/api exec prisma migrate dev` after acceptance (see For the human) |
| F2  | non-blocking | Readability          | `apps/api/test/support/identity-fixtures.ts:406-409`            | The new block sits between the US-03-01-api comment ("History first, then Goals…") and the `goal_transitions` / `goals` code that comment describes. The old comment now heads the contributions block.                        | Move the two US-03-01-api comment lines down to just above the `goal_transitions` block                                 |
| F3  | non-blocking | Readability          | `src/modules/contributions/application/contribution-gate.ts:51` | `date!`: the input type allows `goalState: 'new'` with `date: null`, so the non-null assertion is not checked.                                                                                                                 | When Edit or Delete next touches the gate, make the input a union keyed by `goalState`, with `date: string` for `'new'` |
| F4  | non-blocking | Correctness (report) | `implementation.md` → Deviations                                | The report says "None", then describes one: `toApiError` is a module-level function, not a private method. The deviation is fine, because it is still the one mapping for every endpoint (D-04-20). Only the wording is wrong. | None needed                                                                                                             |

Boundaries, security and contract hold:

- `contributions` imports only the `contracts/` of `identity`, `workspaces`, `weeks` and `goals`, and the domain has no framework import.
- One UoW holds locks in the order week → Project → Goal → insert (ADR-014, pattern 01).
- The Workspace comes from `CallerWorkspace` (pattern 08). The `404` / `403` come from `lockForNew`.
- Nothing is logged, and the note never is (ADR-007).
- No Prisma type is in a DTO. `date` is raw SQL only (pattern 06).
- The composite FK is `RESTRICT`, and a CHECK limits duration to 1–1440.
- `requestId` is stored and never returned (ADR-016 §3).
- The vectors are at the ADR-004 location, carry rule IDs and are exported from `index.ts`.
- The generated client was regenerated, not hand-edited, and the drift case passed.

## Promote

- **P1** — `docs/architecture/module-map.md`, Modules table, row `contributions` replaced with:
  `| \`contributions\` | Contributions (delivered: Create \`POST /contributions\` with a stored \`requestId\`; \`ContributionGate\` in \`application/\`, the lock-check-write step — future date, \`weeks\` \`assertOpen\`, \`goals\` \`lockForNew\`/\`lockForExisting\`, then the caller's write in one transaction — that Edit and Delete reuse, D-04-12; List, Edit, Delete and the repeat of Create: later EPIC-04 stories) | delivered | EPIC-04 | ADR-011, ADR-012, ADR-014, ADR-016, D-04-12 |`
- **P2** — `apps/api/docs/api-patterns.md` §4, table row "Repeated mutations", column "Delivered / still to come": `target-state success: done (§1, US-02-05-api); requestId column and unique index: done (US-04-04-api); repeat of a create: US-04-16-api`.

Patterns otherwise: none. The gate belongs to the module, and every rule it follows is already in pattern 01 and 08.

## For the human

- **After accepting:** apply the migration to the dev DB with `pnpm --filter @archipelago/api exec prisma migrate dev` (F1). It is additive: one new, empty table.
- **Look at:**
  - `contribution-gate.ts`. Edit (US-04-07-api) and Delete (US-04-08-api) build on its signature.
  - The order of `toApiError` in `contributions.controller.ts`.
  - The hand-added CHECK in `migration.sql`.
- **Residual risk:** until US-04-16-api, a repeated `requestId` answers `500 internal_error` (C3, accepted). The epic must not merge before US-04-16-api is done (D-04-12 item 2).
- **Follow-ups:** F2 and F3 when the files are next touched.
