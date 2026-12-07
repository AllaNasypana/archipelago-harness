---
artifact_type: review
story: US-03-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-04T11:34:51Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-12-api/implementation.md, version: 1 }
verdict: PASS
---

# US-03-12-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, the diff matches spec and plan; no blocking finding.

## Checks

Base `2139164`; run from the repo root in order.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 102 files / 2088 tests, web 387 / 6615 |
| `pnpm --filter @archipelago/api test:int` | 0 | 56 files / 534 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 34 files / 671 tests (incl. `openapi.e2e-spec.ts` drift check) |

Counts equal `implementation.md` → Green run. Plan → Checks: no dependency-check script exists. Reading the imports shows that `goals` imports only `weeks/contracts` (plus `WeeksModule` in `goals.module.ts`), and nothing in `weeks` references `goals`.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `domain/overdue.spec.ts`; `get-goal.spec.ts` "overdue … under an archived Project", "reads today of the caller Workspace in the same transaction"; `goals-get.e2e` "answers overdue true" ×2 (Active / Archived Project) | yes |
| AC-2 | `overdue.spec.ts` false cases; `get-goal.spec.ts` five false cases; `goals-get.e2e` six false cases with `toHaveProperty('overdue', false)`; existing body `toEqual` with `overdue: false` | yes |
| AC-3 | `get-goal.spec.ts` "keeps status, archived flag and version"; `goals-get.e2e` "changes nothing": row equal before/after two reads, response equals stored values | yes |
| AC-4 | `get-goal.overdue.spec.ts`: real `WeekCalendar` + `FakeClock`, Tokyo, New York, Kyiv (both DST changes) −1/+1 min, Tokyo not-UTC-midnight; `goals-get.e2e` clock case | yes |
| AC-5 | `openapi.e2e`: `getGoal` → `GoalReadResponseDto`, `overdue` required boolean, absent from other Goal schemas, list + 5 mutations keep their refs; `goals-list.e2e` and `goals-archive.e2e` have no `overdue` key | yes |
| AC-6 | `get-goal.spec.ts` "reads no today for an unknown ID, another Workspace or a missing membership"; `goals-get.e2e` 403/404 for a Workspace without a timezone entry | yes |
| AC-7 | `get-goal.spec.ts` "rejects with the error of today"; `goals-get.e2e` `500 internal_error` with no Goal data | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Test repairs | `apps/api/test/goals-{archive,complete,reopen,restore,update}.e2e-spec.ts` (one case each) | These files were not in `tests.md`. The repair changes `toEqual(response.body)` to `toEqual({ ...response.body, overdue: false })`, which is an expectation change. It is listed under Test repairs and **does not loosen** anything: the GET-equals-mutation check stays, and the only difference is the one D-03-34 / spec AC-5 requires, now asserted explicitly. A `test_gap` loop-back would produce the same edit, so it is not sent back. TEST_FIRST missed these five files. | None. Note for TEST_FIRST: grep for existing tests that the changed response shape breaks. |
| F2 | non-blocking | Test repairs | `apps/api/test/goals-get.e2e-spec.ts` (AC-4 clock case) | The SHA-256 differs from `tests.md`. The only change is that `clock.set(23:59Z)` now runs before `caller()`, because the token had expired after the clock jump. Both instants and both expectations are unchanged, so this is technical and listed. | None. |
| F3 | non-blocking | Test repairs | `apps/api/src/modules/weeks/infrastructure/prisma-time-zone-history-repository.int-spec.ts` | `createUserWithWorkspace({ withTimeZone: false })` is now used in all six cases because of the new fixture default (plan #8). This is setup only, assertions are unchanged, and it is listed. | None. |

Other hashes match `tests.md`: `overdue.spec.ts`, `get-goal.spec.ts`, `get-goal.overdue.spec.ts`, `openapi.e2e`, `goals-list.e2e`, `project-fixtures.ts`, `goals-test-module.ts`. `goals-archive.e2e` differs only by F1.

Checked with no finding:

- **Boundaries:** `isOverdue` is pure and compares `YYYY-MM-DD` strings with no `Date` or `Temporal` (ADR-006, ADR-017). "Today" comes only from `WeekCalendar.today(workspaceId, tx)`, inside the same Unit of Work and after `assertWorkspaceResource` and `summaryOf` (ADR-014, pattern 01, pattern 08). There is no write, no migration and no cycle.
- **Security:** authorization order is unchanged. The `500` body carries no Goal data, and nothing new is logged.
- **Contract:** `openapi.json` gains only the `GoalReadResponseDto` schema (with `overdue` required) and the `getGoal` 200 `$ref`. `types.gen.ts` and `index.ts` were regenerated and match. No shared vectors are needed.
- **Readability:** the change is small and named after its rule. The `GoalReadResponseDto.from` override follows the existing `GoalDetailsResponseDto.from` style.
- **Scope:** `apps/api` and the regenerated `packages/api-client` only.

## Promote

- **P1** — `docs/architecture/module-map.md`.
  - **Dependencies list:** replace the line "- `contributions`, `goals` (progress), `focus`, `analytics` and `reflections` depend on `weeks`;" with "- `contributions`, `goals` (progress, Overdue), `focus`, `analytics` and `reflections` depend on `weeks`;". This is spec Open points and plan Impact F2.
  - **Module table:** in the `goals` row, change the last column from `ADR-012, ADR-015` to `ADR-012, ADR-014, ADR-015`. The rest of the row is unchanged, status `delivered`.
- **P2** — `apps/api/docs/patterns/03-tests.md`, appended to the bullet list (a test convention every later module that reads "today" relies on):
  > - `createUserWithWorkspace()` (`test/support/project-fixtures.ts`) gives the Workspace one timezone entry (`UTC` from Monday `2000-01-03`) so `WeekCalendar.today` answers; `{ withTimeZone: false }` gives a Workspace with none (the `500` path). An e2e test that moves the `FakeClock` past the access-token lifetime sets the clock before signing in (US-03-12-api).

  No new index row is needed (§3 already exists).

## For the human

- **What to look at in the diff:**
  - `goals/application/get-goal.ts`: "today" is read after the scoping checks.
  - `goals/presentation/goal.response.dto.ts`: `GoalReadResponseDto` is used only by `GET /goals/:id`. D-03-34 amends D-03-17 / D-03-22 for this field.
- **Residual risk:** if a Workspace has no timezone entry, Goal Details answers `500`. That is by design (AC-7, US-03-11-api AC-7), and the D-03-32 backfill gives every existing Workspace an entry. Confirm the backfill migration has run on any environment before this ships.
- **Follow-up:** US-03-12-web reads `overdue` from `getGoal` only; the list and mutation responses never carry it.
