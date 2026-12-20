---
artifact_type: review
story: US-06-26-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T21:27:58Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-26-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-26-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-26-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
---

# US-06-26-api — Review

## Verdict

PASS — every check passes, each of AC-1 to AC-6 has a passing test, the diff follows spec and plan, and no blocking finding remains.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (9 cached); api 166 test files, web 740; api lint 0 warnings; the 3 web lint warnings are in files outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1068 passed (both `focus` race int-specs included) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 58 files, 1381 passed (OpenAPI drift check included) |
| `node scripts/pattern-check.mjs 47877ff` | 0 | nothing found, 41 files checked |
| `node scripts/pattern-check.mjs --gate` (plan Checks) | 0 | nothing found |
| `openapi:generate` no further diff (plan Checks) | — | not re-run (it writes tracked files); the passing OpenAPI drift e2e proves `openapi.json` is current |
| Test hashes vs `tests.md` | — | 31/31 match; no changed test file unlisted; Test repairs: none, consistent |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `weekly-plan.spec.ts` bounds and `planLimitsRefusalOf` rows (0, 1, 6, 100, 101; total 101; 101 Goals → `goal_count` first) | yes |
| AC-2 | both request DTO specs (vectors, 101 `array_max_size`); `focus-plans.e2e-spec.ts` 100-Goal confirm `201` + stored rows, 101 and "no Goal" `400`; `focus-plan-save.e2e-spec.ts` 100-Goal save `200`, version 2, 100 rows; use-case 101 → `PlanLimitsBrokenError` | yes |
| AC-3 | `goal-references.spec.ts` (`refsOf` one read, request order, `[]` no read, 404/403 order; `lockForPlan` one `lockOfChildren` then one `findManyForShare`, also 100/100); `project-references.spec.ts` `lockOfChildren`; both repository int-specs (ascending ID, unknown absent, rows held); race int-specs unchanged and green; confirm/save use-case specs (one `refsOf` before `positionOf`, rejection stops all) | yes |
| AC-4 | `expected-attention.query.dto.spec.ts` (0, 100, 101); `get-expected-attention.spec.ts` (one `refsOf`, refusal reads no priority); `focus-expected-attention.e2e-spec.ts` 100 IDs `200` in request order; request-order 404/403 in `goal-references.spec.ts` | yes |
| AC-5 | `openapi.e2e-spec.ts` confirm/save `goals` `minItems: 1`, `maxItems: 100`; Expected `goalId` `maxItems: 100`; drift check against committed `openapi.json` (three `maxItems: 100` in the diff) | yes |
| AC-6 | `weeklyPlanVectors.goals` (accept 1, 2, 6, 100; reject `[]`, two repeats, 101) run by the three DTO specs; `total` untouched, no entry over 5 Goals; web plan-form test green | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| — | — | — | — | None. | — |

Review notes (no finding):

- Correctness: `refsOf` keys rows by `id::text` (lower case); every caller passes lower-cased IDs (both DTO `Transform`s, D-06-22), and only `FocusController` calls the three use cases, so no case mismatch can turn a known Goal into `404`.
- Concurrency: `ORDER BY id FOR SHARE` locks in sort order (the row-locking step runs above the sort), and UUID order equals the lower-case hex order the old `.sort()` used (ADR-005), so the D-06-14 lock order and the Archive/Complete race behaviour are unchanged; the race int-specs confirm it. Authorization (`assertWorkspaceResource` per ID, request order) still runs before any lock (ADR-011, §8).
- Data access: confirm/save now run 3 statements for N Goals (was 3N), Expected Attention 1 + 2 (was N + 2) — apps/api/AGENTS.md → Data access, AC-3. Reads are bounded by the DTO cap of 100.
- Boundaries: `focus` calls only `goals`/`projects` `contracts/`; the SQL lives in the owning repositories, `app` schema only; no Prisma type crosses a contract. No migration (context R1). Pattern topics 01, 03, 07, 08 hold: every read and lock takes the use case `tx` (01); unit/int/e2e levels as §3, vectors iterated; errors unchanged (07); Goals loaded by ID only, then `assertWorkspaceResource`, parents locked before children (08).
- Tests: the dropped "first refused Goal in request order" case of `get-expected-attention.spec.ts` now lives one level lower, in `goal-references.spec.ts` `refsOf` (§5.2 Tests: lowest level that observes it).

## Promote

None. Verified: the module-map rows for `goals`, `projects` and `focus` (`refsOf`, `lockOfChildren`, 1–100 Goals) are already on the branch (commit e0fa266); `refOf also serves focus` stays true (the impact reads `get-goal-archive-impact.ts`, `get-goal-completion-impact.ts` still call it); the lock order is D-06-14, not a new pattern.

## For the human

- Look at `goal-references.ts` `lockForPlan`/`refsOf` and the two `findManyForShare` queries: the ascending lock order now comes from the database `ORDER BY id`, no longer from a JS sort.
- Flake noted by IMPLEMENTATION, outside this story: `expected-attention.spec.ts` "every list of 5 Goals" runs near the 5 s Vitest timeout under parallel Turborepo load; it passed here. A later maintenance task may raise its timeout or shrink its input.
- US-06-26-web depends on this story (form limit, hints, D-06-38); the web plan-form test still fills only `total` entries of at most 5 Goals.
- Provenance, non-blocking: the module-map edit (plan #13, spec-review F5) reached the branch as commit e0fa266 before REVIEW, and `implementation.md` lists it as its change; its text matches the diff.
- No deferred manual checks.
