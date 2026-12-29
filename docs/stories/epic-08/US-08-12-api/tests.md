---
artifact_type: test_report
story: US-08-12-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T21:57:51Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/plan.md, version: 1 }
---

# US-08-12-api — Tests

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | W | "answers a %s week with its Sunday, zone and the current Monday" (3 cases; past `true`, current and future `false`) | unit, update |
| AC-1, AC-2 | W | "answers %s as Reflection does" (6 cases; each also against `pastWeek`) | unit |
| AC-2 | W | "turns reviewable when the clock moves into the next week" | unit |
| AC-1, AC-2 | W | "takes the first week of use from the earliest of several entries, not listed first: %s" (2 cases, both sides of the boundary) | unit |
| AC-3 | F | "answers exactly the twelve fields of the state" (was eleven) | unit, update |
| AC-1 | F | "answers a finalized past week as reviewable" | unit |
| AC-1 | F | "decides reviewable for a past week from one history read and one clock read" | unit |
| AC-2, AC-3 | E | "answers 200 with exactly the twelve fields for the current week" (was eleven) | e2e, update |
| AC-1, AC-2, AC-3 | E | "says whether Reflection reviews %s (%s): %s" (3 cases) | e2e |
| AC-3 | E | "names the neighbours of %s" (4 cases; only the shared `KEYS` list changed) | e2e, update |
| AC-3 | O | "describes the planning state of a week … twelve fields" (`reviewable` required, boolean, not nullable) | e2e, update |

Files (under `apps/api/`): W = `src/modules/weeks/application/week-calendar.spec.ts`, F =
`src/modules/focus/application/get-week-planning-state.spec.ts`, E =
`test/focus-planning-state.e2e-spec.ts`, O = `test/openapi.e2e-spec.ts`.

Other existing tests searched (`positionOf`, `WeekPosition`, `WeekPlanningState`, the route): none else
asserts the exact shape; `get-week-planning-state.int-spec.ts` uses `toMatchObject`.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/api test`: exit 1, 15 failed, 3990 passed. All fail at an assertion on the
missing `reviewable`:

| File | Failing test | Expected → received |
| --- | --- | --- |
| W | past, current, future week with its Sunday (3) | object with `reviewable` → object without it |
| W | as Reflection does: week before current, first week past, earliest entry week (3) | `reviewable: true` → absent |
| W | as Reflection does: before first week, current, first week while current, future; earliest-entry week before (5) | `reviewable: false` → absent |
| W | turns reviewable when the clock moves | `kind: current, reviewable: false` → `reviewable` absent |
| F | twelve fields | twelve-field object → eleven fields |
| F | finalized past week as reviewable | `finalized: true, reviewable: true` → `reviewable` absent |
| F | one history read and one clock read | `kind: past, reviewable: true` → `reviewable` absent |

The read counts of the last test already hold today; it is red on `reviewable` and guards the counts.

`pnpm --filter @archipelago/api test:e2e` (after `shared build`, `db:up`): exit 1, 9 failed, 1566 passed.

| File | Failing test | Expected → received |
| --- | --- | --- |
| E | twelve fields for the current week | body with `reviewable: false` → eleven fields |
| E | Reflection reviews: first week past / week before / current (3) | `reviewable: true` / `false` / `false` → absent |
| E | names the neighbours (4) | twelve keys → eleven |
| O | planning state, twelve fields | type `boolean` → `undefined` |

`pnpm --filter @archipelago/api lint`, `typecheck` and `node scripts/pattern-check.mjs --gate`: clean.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | ce5f40867cc2feac039b72efdf05b891840fdf779334f8f87b5adabfc30e5e71 |
| `apps/api/src/modules/focus/application/get-week-planning-state.spec.ts` | 0fad404b9cf01f1d0d0620d7250f4bc15d1ec6e2038fdec39073716fc2b7b0b5 |
| `apps/api/test/focus-planning-state.e2e-spec.ts` | f8e0673e351484e250b715cf4c80428121c71ead4b5cafe234e11d2ca83fc03d |
| `apps/api/test/openapi.e2e-spec.ts` | 114ab154ef0ffd83b8040fb7681d07ba3d2218f03e5d68c9b400777de924f504 |
