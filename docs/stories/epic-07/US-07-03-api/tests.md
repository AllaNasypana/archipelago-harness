---
artifact_type: test_report
story: US-07-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T11:33:06Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-api — Tests

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives without tracked time and with a plan … (2 cases: under 100, of 100) | unit |
| AC-1, AC-3 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives no Missing Activity for a Goal at 0 minutes in a tracked week, only its deviation with Actual 0 | unit |
| AC-2 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives Underallocated Plan with 100 minus the Planned total of 40 + 30 + 20 | unit |
| AC-2 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives Unplanned Attention with the unrounded share …, and no Underallocated Plan for 100 | unit |
| AC-3 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives a deviation at exactly 10 pp above and below … | unit |
| AC-3, AC-5 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives nothing at 9.99 pp below and above | unit |
| AC-5 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives an empty list for a version of 100 … | unit |
| AC-4 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | gives only the first four, the deviations by absolute value descending | unit |
| AC-4 | `apps/api/src/modules/analytics/domain/insights.spec.ts` | orders equal distances by Goal ID where the float deviations differ | unit |
| AC-2, AC-3, AC-5 | `apps/api/test/analytics-dashboard.e2e-spec.ts` | compares the same Tracked Time with the Original and the Current version … | e2e, update |
| AC-1 | `apps/api/test/analytics-dashboard.e2e-spec.ts` | gives each Planned value and null shares … (AC-3) | e2e, update |
| AC-3, AC-5 | `apps/api/test/analytics-dashboard.e2e-spec.ts` | answers the new values after a Contribution of the previous week is edited | e2e, update |
| AC-5 | `apps/api/test/analytics-dashboard.e2e-spec.ts` | answers 200 no-store for no period, current and previous … (AC-1) | e2e, existing, unchanged |
| AC-2–AC-5 | `apps/api/test/openapi.e2e-spec.ts` | describes the Dashboard insights: … a oneOf of four schemas told apart by kind | e2e |
| AC-2–AC-5 | `apps/api/test/openapi.e2e-spec.ts` | keeps the committed generated types current with openapi.json | e2e |
| AC-2–AC-5 | `apps/api/test/openapi.e2e-spec.ts` | generates the Dashboard insights as the union of the four types … | e2e |

`get-dashboard.spec.ts` is unchanged: its matches are partial.

## Stubs

| File | Content |
| --- | --- |
| `apps/api/src/modules/analytics/domain/insights.ts` | `type DashboardInsight` (the four shapes); `insightsOf(trackedMinutes: number, version: VersionFigures): DashboardInsight[]` throws `not implemented`. IMPLEMENTATION fills it and adds `MAX_INSIGHTS` |

## Red run

`pnpm --filter @archipelago/api test`: 10 failed, 3771 passed (169 files, only `insights.spec.ts` fails). All 10 stop at the stub call in `insightsOf` (`not implemented`):

| Unit test | Fails at |
| --- | --- |
| under 100: Missing Activity, then Underallocated Plan; of 100: Missing Activity only | stub |
| Goal at 0 minutes; 40 + 30 + 20; Unplanned Attention; exactly 10 pp; 9.99 pp; empty list | stub |
| first four; equal distances by Goal ID | stub |

`pnpm --filter @archipelago/api test:e2e analytics-dashboard.e2e-spec openapi.e2e-spec`: exit 1, 5 failed, 79 passed.

| E2e test | Fails at (expected → received) |
| --- | --- |
| compares the same Tracked Time … | exact body: `insights` of both versions → absent |
| gives each Planned value and null shares … | exact body: `missing_activity`, `underallocated_plan` 60 → absent |
| answers the new values after a Contribution … | first `figures()`: the three insights before the edit → `undefined` (the after-edit assertion is not reached yet) |
| describes the Dashboard insights … | `required` includes `insights` → it does not |
| generates the Dashboard insights as the union … | the four type names → `undefined` |

Green before the code, by design (plan → AC → test matrix):

- no confirmed plan: `original` and `current` are `null`;
- generated types are current, and the `openapi.json` drift check. That the former can fail was checked once: the generator run on a scratch `openapi.json` with a renamed field gives a `types.gen.ts` that differs from the committed one. The test writes only to a temporary directory. The patterns of the union test were checked to match what the generator gives for a scratch `openapi.json` with the four schemas and the `oneOf`.

Also run: api `typecheck` and `lint` clean; `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/analytics/domain/insights.spec.ts` | `aebe3823d86da5c386bfa9bc3d8bee28ee1a7ebc003ae65ca97261241fcb7417` |
| `apps/api/test/analytics-dashboard.e2e-spec.ts` | `8f4207891a9fe3e71b756c18d937c6462f9b08e0d0cedd22905b72ca6e3ff1e4` |
| `apps/api/test/openapi.e2e-spec.ts` | `be7b75e618c510cadc4387d7095e612460aee7f4f12717d26d8309789a52dd12` |
