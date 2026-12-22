---
artifact_type: review
story: US-06-25-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T16:54:06Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-25-api — Review

## Verdict

PASS — every check passes, AC-1..AC-4 are covered by passing tests, the diff matches spec v2 and plan v1, no blocking finding.

## Checks

Base `6fb05e9`; diff: 7 files under `apps/api/src/modules/focus/` (+131 / −2), nothing under `packages`, `infra`, `.github`.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (7 cached); api lint "Found 0 warnings and 0 errors" (the 3 warnings are in untouched web files) |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1059 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 58 files, 1377 tests passed (incl. focus-plans, focus-plan-save, openapi) |
| `node scripts/pattern-check.mjs 6fb05e9` | 0 | 7 files checked, 0 lines to fix |
| `git diff --stat 6fb05e9 -- packages` | 0 | empty (client not regenerated or edited) |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `domain/weekly-plan.spec.ts` → `planLimitsRefusalOf`, 8 rows: 0 and 6 Goals, 1 and 5 Goals, totals 1, 100, 101, 300, both broken → `goal_count` | yes |
| AC-2 | `application/confirm-first-plan.spec.ts` → "without the request DTO", 3 rows: class, `reason`, call log empty (`PassThroughUnitOfWork` logs `uow.begin`, so a check inside the transaction would fail it) | yes |
| AC-3 | `application/save-plan-changes.spec.ts` → same 3 rows; log empty (no `uow.begin`, `findCurrent`, `addVersion`, `reorder`) | yes |
| AC-4 | existing DTO specs, confirm/save int and race int-specs, `focus-plans`, `focus-plan-save`, `openapi` e2e: unchanged files, passing; `packages/api-client` untouched | yes |

Test hashes: all three spec files match `tests.md`; no test repair, none recorded.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `focus/domain/weekly-plan.ts:9`, `focus/domain/errors.ts:6` | The literal union `'goal_count' \| 'total_above_max'` is written twice in `domain/` (and in the test tuples). It follows the module's own precedent: `planningRefusalOf` (`domain/planning-range.ts`) returns an inline union too, and `focus/domain` names no refusal type. | Optional: one exported `PlanLimitsRefusal` type in `weekly-plan.ts`, used by the error and the tests. Owner's preference. |

Reviewed with no finding:

- Correctness: `planLimitsRefusalOf` checks count before total and reuses `MIN/MAX_FOCUS_GOALS`, `MAX_TOTAL_PLANNED_ATTENTION` and `planTotalsOf` — one home for the limits (D-06-34, `apps/api/AGENTS.md` → Data access and concurrency). Both `execute` are `async` and throw before `unitOfWork.run`; the body inside the transaction is unchanged, so the D-06-14 / D-06-17 order holds.
- Boundaries: `domain/` takes plain numbers and imports nothing from `application/`; no Prisma, NestJS or HTTP in the domain; no cross-module import.
- Errors (pattern 07, ADR-008): no `toApiError` mapping, per spec → Errors; over HTTP the DTO answers first (AC-4 suites pass), a leak would surface as `500 internal_error`.
- Unit of Work (pattern 01): the pure check holds no transaction; nothing that needs `tx` moved.
- Concurrency / data access: no query, lock or write added; a refused plan reaches no port. Two requests, a retry or another Workspace's ID meet the unchanged transaction body.
- Security: no authorization, logging or input-boundary change; DTO validation stays the first line.
- Test design (pattern 03): each case once at the lowest level; the empty-log assertion fails if the check moves inside the Unit of Work or after a port call.
- Scope: only the four planned source files and three spec files.

## Promote

None. The story adds no module contract or cross-module workflow: `planLimitsRefusalOf` and `PlanLimitsBrokenError` are internal to `focus` and unmapped, i.e. how the feature works; "an invariant has one home in `domain/`" is already in `apps/api/AGENTS.md`.

## For the human

- Look at: `confirm-first-plan.ts` and `save-plan-changes.ts` — the `async` change and the throw before `unitOfWork.run`; callers already `await`.
- Residual risk: `PlanLimitsBrokenError` is unmapped by design (spec F2, option a); if a future endpoint or workflow calls these use cases without the DTO, the refusal answers `500 internal_error`. A mapping would then be that story's decision.
- Optional module-map note (owner's choice, not a promotion): the api `focus` row could add, after "US-06-07-api;", the clause: the confirm and the save refuse 0 or more than 5 Goals or a total above 100 before the Unit of Work (planLimitsRefusalOf, PlanLimitsBrokenError, not mapped to HTTP), US-06-25-api; and D-06-34 among its decisions.
- No deferred manual checks.
