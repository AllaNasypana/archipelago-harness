---
artifact_type: test_report
story: US-06-25-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-20T16:46:16Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
---

# US-06-25-api — Tests

## Tests

| AC   | Test file                                                           | Test name                                                                  | Level |
| ---- | ------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----- |
| AC-1 | apps/api/src/modules/focus/domain/weekly-plan.spec.ts               | `planLimitsRefusalOf`: 8 `it.each` rows (0, 6 Goals; 1 and 100; 5 at 100; 101; 300; count wins) | unit  |
| AC-2 | apps/api/src/modules/focus/application/confirm-first-plan.spec.ts   | rejects no Goal / six Goals / a total of 101 before any port is called     | unit  |
| AC-3 | apps/api/src/modules/focus/application/save-plan-changes.spec.ts    | rejects no Goal / six Goals / a total of 101 before any port is called     | unit  |
| AC-4 | existing suites named in plan.md (unchanged, no new test)           | passes with no expectation changed                                         | n/a   |

AC-2 and AC-3 assert the `PlanLimitsBrokenError` class, its `reason`, and an empty shared call log (no `uow.begin`, no port).

## Stubs

- `apps/api/src/modules/focus/domain/errors.ts`: `PlanLimitsBrokenError` (complete as planned; the constructor is its whole body).
- `apps/api/src/modules/focus/domain/weekly-plan.ts`: `planLimitsRefusalOf` throws `not implemented`.

The use cases are not stubbed: `execute` has no check yet, so the AC-2 and AC-3 tests fail at their assertion.

## Red run

`pnpm exec vitest run` on the three spec files in `apps/api`: exit 1, 14 failed | 60 passed (existing).

- weekly-plan.spec.ts, 8 `planLimitsRefusalOf` rows: fail at the stub call, `Error: not implemented`.
- confirm-first-plan.spec.ts, 3 AC-2 rows: fail at `expect(error).toBeInstanceOf(PlanLimitsBrokenError)`, received `'resolved'`.
- save-plan-changes.spec.ts, 3 AC-3 rows: same assertion, received `'resolved'`.

`node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file                                                         | SHA-256                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| apps/api/src/modules/focus/domain/weekly-plan.spec.ts             | b85c1bdcc48a015ec63830e7bde9e0d00de4834aaf3516347562ffe0759645b6 |
| apps/api/src/modules/focus/application/confirm-first-plan.spec.ts | a8a8303df62de601120bbe1b054d3f93b927627f39e52af3dee653540e5e07b8 |
| apps/api/src/modules/focus/application/save-plan-changes.spec.ts  | 4bfa3cd0490a39070e6558bc42f6f81501372a378fe3694f7fb9be4f5cc6df18 |
