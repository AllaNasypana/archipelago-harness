---
artifact_type: test_report
story: US-06-12-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T11:52:34Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-12-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-16T11:50:51Z, from: HUMAN_ACCEPTANCE, comment: "F4: для операцій без live порівнювати plan і history повністю (AC-3); F2: показати AC операції в назві тесту і прибрати перевірку за operation.ac" }
---

# US-06-12-api — Test report

Test-only story (spec Summary, plan Approach): the behavior already holds (R1, R9), so the tests
pass on their first run, as in US-05-05-api. No production code or stub was added to force a red run.

## Tests

New `apps/api/test/focus-plan-independence.e2e-spec.ts` (e2e, 32 cases); `it.each` over the
operation table, run in `describe.each` for `open` and `finalized (AC-4)`. Each operation case is
named `<operation> leaves the stored plan equal and shows the live state (<its AC>)`.

| AC | Test name (prefix) | Level |
| --- | --- | --- |
| AC-1 | `against the open week` / `against the finalized week (AC-4)` › Project archive, Project restore, Project priority leaves the stored plan equal and shows the live state (AC-1) (6 cases) | e2e |
| AC-2 | same › Goal archive, restore, complete, reopen, name edit, priority edit … (AC-2) (12 cases) | e2e |
| AC-3 | same › Progress update … (AC-3) (2 cases): plan read and History equal in full; Goal B progress 60 through the operation's `check` | e2e |
| AC-4 | same › Contribution add, edit, delete … (AC-4) (6 cases: open dated W, finalized dated W + 1) | e2e |
| AC-4 | a Contribution dated in the finalized week W › add / edit / delete answers 409 week_finalized and changes nothing (AC-4) (3 cases) | e2e |
| AC-5 | the OpenAPI document offers only get, post and put under /focus/plans and only get on versions (AC-5) | e2e |
| AC-5 | patch / delete of a version answers 404 route_not_found and changes nothing (AC-5) (2 cases) | e2e |

An operation without `live` (Project priority, Goal priority, Progress update, Contribution add /
edit / delete) also compares the whole plan read and History bodies, live fields included; one with
`live` compares their stored parts and asserts the live fields. Every case also compares the bystander Workspace's `planFullRowsOf`. Expected values `[55, 45]`,
`[44, 56]`, `[47, 53]` match the runtime. `apps/api/test/support/weekly-plan-fixtures.ts`
(`update`, additive): `PlanFullRows`, `PlanTableRow`, `planFullRowsOf`; no test of its own (plan
Impact).

## Stubs

None.

## Red run

Round 2 (re-entry from HUMAN_ACCEPTANCE; production code is unchanged and none is needed):
`pnpm --filter @archipelago/api exec vitest run --config ./vitest.config.e2e.ts
test/focus-plan-independence.e2e-spec.ts` (local PostgreSQL): exit 0, 32 passed, 0 failed; the
verbose names end in the operation's AC (e.g. `Project archive … (AC-1)`).

Checks: `pnpm --filter @archipelago/api lint` (0 warnings, 0 errors), `typecheck` (clean), prettier
on the e2e file, `node scripts/pattern-check.mjs --gate` (0 lines to fix).

## Green on entry

All 32 cases, by design (test-only story, R1): AC-1 to AC-5 state invariants that US-06-02/06/07
(plan writes), US-05-xx (progress), US-04-xx (Contributions) and the weeks lock already keep. The
stronger full-body equality of round 2 holds because no operation without `live` changes a field
the plan read or History shows. A regression in any operation turns a whole-row or whole-body
equality red.

## Feedback addressed

| Item | Change |
| --- | --- |
| F4 | `it.each` › operation cases: when the operation has no `live`, `expect(after.plan).toEqual(before.plan)` and the same for `history`, besides `expectStoredPlanUnchanged`; `live`'s doc comment says so. R1–R3 and AC-5 probes unchanged (not operations of the table) |
| F2 | Test name takes the row's `ac` (`… (%s)`); the finalized `describe` is titled `… (AC-4)`; the `operation.ac === 'AC-3'` branch is replaced by an optional `check(base)` on the Progress update row (Goal B progress 60) |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/api/test/focus-plan-independence.e2e-spec.ts | a10fd12409570849461c86f82d254e995334c357e916f57d1443f4bc73e432a0 |
| apps/api/test/support/weekly-plan-fixtures.ts | c87b60a93203f284324c862fcbab3e0a3a87187ce257d8f2be03407225ae561c |
