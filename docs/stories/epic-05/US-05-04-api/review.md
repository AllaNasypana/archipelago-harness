---
artifact_type: review
story: US-05-04-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-12T15:10:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-04-api/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/tests.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-04-api — Review

## Verdict

PASS — every check passes, each AC is asserted by passing unit, int and e2e tests, the diff follows
spec v3 and plan v1, and no blocking finding remains.

## Checks

Base commit `4da8621`; run from the repo root in order.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api unit 131 files / 3053 passed; web 560 files / 9818 passed; api lint 0 warnings (the 3 web lint warnings are in files outside the diff) |
| `pnpm --filter @archipelago/api test:int` | 0 | 79 files / 785 passed |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 44 files / 1026 passed (incl. `goals-progress-events`, `openapi`) |
| `node scripts/pattern-check.mjs 4da8621` | 0 | nothing found; 26 files checked for comment width |

Test file hashes: 7 of 8 equal `tests.md`. `list-goal-progress-events.spec.ts` differs; reverting
the recorded repair (`>= 20` → `> 20`, line 104) reproduces the `tests.md` hash `9e9fe0c2…`, so it
is the only change. It fixes the fake's data (2026-03-20 is a Friday of the week of 2026-03-16,
which two existing assertions already expect); no expectation changed — technical. The nine
`progressEventPageOf` stubs in existing fakes are the setup plan → Impact and `tests.md` → Stubs
assign to IMPLEMENTATION; no expectation changed.

Generated client: `openapi.json`, `index.ts`, `types.gen.ts` add only `listGoalProgressEvents` and
the two schemas; `test/openapi.e2e-spec.ts` passes (no drift).

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | unit `list-goal-progress-events.spec.ts` (take = limit + 1, cursor of last kept, null on exact page, count pass-through, empty page); int `prisma-goal-repository.events.int-spec.ts` (order, ties by id DESC, keyset across equal instants, count whatever the cursor, empty Goal 0, cursor past last); int `list-goal-progress-events.int-spec.ts` (count on every page); e2e 10/10/5 with 25, `limit=3`, ties, real `PATCH` first, save between pages 12 → 13 | yes |
| AC-2 | e2e "Event fields" (all fields, `note: null`, no signed change / IDs); int field + ms precision row; unit item fields | yes |
| AC-3 | int use case (finalized seeded week + D-05-07 gap `UTC` + `America/New_York` in one page; no week row); e2e finalized + open, `weekRowsOf` unchanged; unit one `weeksOfInstants` / one `finalizedOf` per page | yes |
| AC-4 | unit 404/403 read no Event, lifecycle states; int 403/404; e2e Completed / Archived / archived-Project `200`, `403 forbidden`, `404 goal_not_found`, `401` ×2, `400` for `cursor=!!`, `limit` 0/101/x; DTO spec bounds and `invalid_cursor`; cursor spec rejects | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Patterns | `goals/infrastructure/prisma-goal-repository.ts:329` | The keyset is a row comparison `(occurred_at, id) < (…)`, where the other lists use the expanded `OR` form. Pattern 10 forbids the row form only for name order (collation); plan → Decisions and spec-review F4 chose it here. Correct and index-friendly. | None needed; keep unless the owner wants one form everywhere. |
| F2 | non-blocking | Readability | `goals/infrastructure/prisma-goal-repository.ts:358-362` | Three `!` assertions on nullable columns of the LATERAL row, guarded by `row.id === null`. Lint is clean; the invariant is local. | Optional: none. |

## Promote

None. The `totalCount` single-statement read is the EPIC-05 exception of ADR-013, not a rule another
module must follow; the module map's `goals` row already covers Progress Events and no contract
changed.

## For the human

- Look at `progressEventPageOf` (`prisma-goal-repository.ts`): one CTE + `LEFT JOIN LATERAL`
  statement gives page and `totalCount` in one snapshot (owner comment at spec approval); an empty
  page is one row with null Event columns.
- Residual: `weeksOfInstants` throws (`500`) if an Event predates every timezone entry — not
  reachable today (spec Open points). D-05-08 (eastward move) stays out of scope.
- Follow-up: US-05-04-web formats `occurredAt` in `timeZone` (ADR-020) and computes the signed
  change.
