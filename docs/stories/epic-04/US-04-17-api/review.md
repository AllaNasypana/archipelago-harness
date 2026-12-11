---
artifact_type: review
story: US-04-17-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-11T07:38:25Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-17-api/implementation.md, version: 1 }
verdict: PASS
---

# US-04-17-api — Review

## Verdict

PASS — every check passes, all four ACs have passing tests, and both blocking findings of review v1 are resolved.

## Checks

Base `aac2a74`. Diff under `apps packages infra .github`: `apps/api/test/support/contribution-fixtures.ts` (+20, additive) and the new `apps/api/test/contributions-lifecycle.e2e-spec.ts`. No `src/`, `prisma/`, OpenAPI or `packages/` change.

| Command                                                                                           | Exit | Result                                         |
| ------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------- |
| `pnpm db:up`                                                                                      | 0    | up                                             |
| `pnpm --filter @archipelago/api prisma:generate`                                                  | 0    | generated                                      |
| `pnpm --filter @archipelago/web prisma:generate`                                                  | 0    | generated                                      |
| `pnpm format:check`                                                                               | 0    | all files formatted                            |
| `pnpm turbo run lint typecheck test build`                                                        | 0    | 12/12 tasks; api 126 files, web 548 files pass |
| `pnpm lint` in `apps/api` (uncached oxlint)                                                       | 0    | no output: no warnings in the two files        |
| `pnpm --filter @archipelago/api test:int`                                                         | 0    | 71 files, 701 passed                           |
| `pnpm --filter @archipelago/api test:e2e`                                                         | 0    | 42 files, 962 passed                           |
| `vitest run --config vitest.config.e2e.ts test/contributions-lifecycle.e2e-spec.ts` (plan Checks) | 0    | 12 passed                                      |
| `prettier --check` on the two changed files (plan Checks)                                         | 0    | clean                                          |

Test repairs: the SHA-256 of both test files equals `tests.md` v2 (`e88e9472…`, `c09e37c5…`); `implementation.md` lists none. Nothing to audit.

## Previous findings (v1)

| #   | Status   | Evidence                                                                                                                                             |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `contributions-lifecycle.e2e-spec.ts:310-323`: full-row snapshot taken after the restore, `toEqual` asserted after both `409 week_finalized` calls   |
| F2  | resolved | `snapshotOf` imported from `test/support/goal-transition-e2e.ts` (l. 11-15) and used for the user and the bystander; no local `goalSnapshot` remains |

## AC coverage

| AC   | Test (`contributions-lifecycle.e2e-spec.ts`)                                           | Passing |
| ---- | -------------------------------------------------------------------------------------- | ------- |
| AC-1 | scenarios 1–4 (create, edit, delete; Completed Goal edit then delete, BR-014 D24)      | yes     |
| AC-2 | scenarios 5–9 (Goal archive, restore, complete, reopen, edit)                          | yes     |
| AC-3 | scenarios 10–12 (Project archive; restore + 2× `409 week_finalized`, rows equal; edit) | yes     |
| AC-4 | bystander Goal row + history + Contribution full rows in every scenario                | yes     |

## Findings

None.

Reviewed with no finding:

- **Correctness:** `expectUnchanged` asserts 2xx before comparing, so a rejected call cannot pass as "unchanged" (spec Response DTO); open (2026-03-10) and seeded finalized (week 2026-03-02) Contributions per spec AC-2/AC-3 and D-04-10.
- **Fixture:** `contributionFullRowsOf` selects all 10 columns of `Contribution` (`schema.prisma`), `date` via `to_char` (ADR-006); `contributionRowsOf` untouched.
- **Patterns (03):** HTTP flow in `test/*.e2e-spec.ts`; shared helper only in `test/support/`; users via `weekCaller`, `cleanIdentity` after each test.
- **Boundaries:** no import from `src/modules/**`.
- **Security:** no new endpoint or log call, no secrets; ADR-011 403 tests exist per endpoint (context R8).
- **Deviations:** `priority: 'P3'` and the Edit body (`tests.md` Deviations) follow the DTOs.

## Promote

None. The story only adds tests: no module, contract, workflow or convention change; the module map needs no row.

## For the human

- No manual checks are planned.
- In the diff: `expectUnchanged` (2xx plus user and bystander before/after snapshots) and scenario 11, the only test of CON-AC-28 after a Project Restore.
- Hand-offs that stay open: CON-AC-31 with real Progress Events → EPIC-05 (D-04-10); repeated transitions (NFR-003 D30, ADR-016 §4) → EPIC-02 / EPIC-03 transition stories; Finalize racing a Contribution mutation → EPIC-08.
