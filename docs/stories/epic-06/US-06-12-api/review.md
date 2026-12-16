---
artifact_type: review
story: US-06-12-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-16T11:57:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-12-api/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-12-api — Review

## Verdict

PASS — every check passes, AC-1…AC-5 are each asserted by a passing e2e case, and the round-2
test changes (owner comments F4 and F2 at HUMAN_ACCEPTANCE, `tests.md` v2) are in the file and
only strengthen assertions and names.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | Type narrowing (`Body`, `GoalEntry`, `PlanRead`, `:32-38`) still in the file; no `any` |
| F2 | resolved | Test name takes the row's `ac` (`:401-403`, verbose run shows `… (AC-1)` etc.); the `operation.ac === 'AC-3'` branch is gone, replaced by the optional `check(base)` of the Progress update row (`:360-363`, called at `:438`) |
| F3 | open, non-blocking | Contribution `PATCH` still sends `version: 1` literally (`:380`, `:462`); see Findings |
| F4 (owner) | resolved | An operation without `live` now also compares the whole plan read and History bodies (`:418-421`): Project priority, Goal priority, Progress update, Contribution add/edit/delete; AC-3's "plan, its Goals, Expected and every version unchanged" is now asserted in full |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | All matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api lint 0 warnings 0 errors; api unit 158 files; web unit 608 files; web lint's 3 warnings are in files outside the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 97 files, 979 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 55 files, 1307 tests passed |
| `vitest run --config ./vitest.config.e2e.ts test/focus-plan-independence.e2e-spec.ts --reporter=verbose` | 0 | 32 passed |
| `node scripts/pattern-check.mjs fd7f0cc` | 0 | nothing found; 2 files checked for comment width |
| `shasum -a 256` of the two test files | — | both equal to `tests.md` → Test file hashes (`a10fd124…432a0`, `c87b60a9…561c`) |

## Test repairs

None this round (`implementation.md` → Test repairs), and none needed: both hashes equal
`tests.md` v2, so the file under review is exactly the test-writer's. The round-2 change versus v2
of this review is the test-writer's own (F4, F2), not an implementor repair; every v2 expectation
(Expected `[55,45]` → `[44,56]` / `[47,53]`, 3 Goal A entries, tracked +20 / +15 / −30, `409
week_finalized`, `404 route_not_found`, OpenAPI method sets, 32 cases) is unchanged.

## AC coverage

| AC | Test (`apps/api/test/focus-plan-independence.e2e-spec.ts`) | Passing |
| --- | --- | --- |
| AC-1 | `against the open week` / `against the finalized week (AC-4)` › Project archive, restore, priority … (AC-1) (6 cases): whole rows, bystander, stored parts (archive/restore) or full bodies (priority); live `project.archived` / Goal `archived`; Expected `[55,45]` → `[44,56]` | yes |
| AC-2 | same › Goal archive, restore, complete, reopen, name edit, priority edit … (AC-2) (12 cases): Goal A in the read and both History versions (3 entries) with live state; Expected → `[47,53]` | yes |
| AC-3 | same › Progress update … (AC-3) (2 cases): rows, full plan read, full History, Expected equal; Goal B progress 60 via `check` | yes |
| AC-4 | same › Contribution add, edit, delete … (AC-4) (6 cases; tracked +20 / +15 / −30, full bodies equal); `a Contribution dated in the finalized week W` › add / edit / delete → `409 week_finalized`, plan and Contribution rows equal (3 cases) | yes |
| AC-5 | OpenAPI: `/focus/plans` paths only `get`/`post`/`put`, `/versions` exactly `['get']`; `patch` / `delete` of `/focus/plans/W/versions/1` → `404 route_not_found`, rows equal (3 cases) | yes |
| all | bystander `planFullRowsOf` equal in every case (NFR-002) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Correctness | `…e2e-spec.ts:380`, `:462` | Contribution `PATCH` sends `version: 1` literally, not the version of the created row; correct today (fresh row), and a wrong value would fail as `409`, not pass silently | Optional: read `version` from the `POST` body; or leave as is |

Boundaries, security, contract, scope: no `src/`, Prisma, OpenAPI or client change (`git diff
--stat fd7f0cc -- apps packages infra .github` = the fixture only, plus the untracked e2e file).
`planFullRowsOf` is additive, Workspace-scoped (`workspace_id = $1` on all four tables) and
read-only. Pattern 03 holds: e2e level, `cleanIdentity` after each case, clock set before the
second sign-in, `uniqueClientIp()` on sign-in. Pattern 07 (ADR-008 `{ code, fieldErrors? }`):
refusals asserted by `code`. Spec case table rows 1–13, R1–R3, clocks, base and snapshot point
all match; plan has no deviation. Readability: the new `check` hook and the `live` doc comment are
short and name their job; the `toMatchObject(operation.live ?? {})` loop is a no-op for rows
without `live`, which the full-body equality above it now covers.

## Promote

None. The whole-row "unchanged" fixture follows the US-05-05-api precedent and is a test helper
of this feature; the story adds no module, contract or workflow, so no module-map row changes.

## For the human

- Your comments F4 and F2 are in: full-body equality for operations that change no live field,
  and each case named by its AC. Every case still passes against unchanged production code.
- The story closes the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04 (D-06-03); a regression
  in any listed operation turns a whole-row or whole-body equality red.
- The finalized cases use a week whose `finalized_at` the test sets (D-06-02); the real
  finalization workflow and its race with these operations are EPIC-08 (spec Out of scope,
  NFR-003).
- F3 is a judgement call on test robustness; it changes no expectation.
- No deferred manual checks (`tests.md` has none).
