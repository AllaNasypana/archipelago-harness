---
artifact_type: test_report
story: US-07-01-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T09:15:06Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/plan.md, version: 1 }
---

# US-07-01-api — Tests

`A` = `apps/api/src/modules/analytics`, `W` = `apps/api/src/modules/weeks`, `T` = `apps/api/test`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-4 | `W/domain/week.spec.ts` | `firstWeekOf`: only entry; smallest of several in any order | unit, update |
| AC-1, AC-4 | `W/application/week-calendar.spec.ts` | `WeekCalendar.relativeWeek`: offsets 0 and −1 with first week; Kyiv Sunday/Monday boundary; old zone for the previous week; one history read in the caller tx; no entry rejects | unit, update |
| AC-2, AC-3 | `A/domain/dashboard.spec.ts` | `deviationOf`: positive, negative, −Planned, unrounded third, `null` | unit |
| AC-1, AC-4 | `A/application/get-dashboard.spec.ts` | finalization: current → `null` (even if marked finalized); previous: open, finalized, first week of use, before it, finalized before it | unit |
| AC-1 | `A/application/get-dashboard.spec.ts` | per period one history read and one `Clock` read; minutes not read before `finalizedOf` resolves | unit |
| AC-2 | `A/application/week-attention.spec.ts` | the week passed in is used, `weekOf` not called, 3 collaborator calls in the caller tx; zone of the passed week | unit, update |
| AC-2 | `A/application/get-week-attention.int-spec.ts` | contract case passes `week` from `weekCalendar.weekOf`; expectation unchanged | int, update (setup only) |
| AC-2 | `T/support/analytics-test-module.ts` | `new GetWeekAttention` gets `app.weekCalendar` | support, update (setup only) |
| AC-1 | `T/analytics-dashboard.e2e-spec.ts` | `period` missing / current / previous; finalized previous week without a plan; four `400` cases; two `401` cases | e2e |
| AC-2 | `T/analytics-dashboard.e2e-spec.ts` | v1/v2 comparison (exact body); live name and state of a Focus and an outside row | e2e |
| AC-3 | `T/analytics-dashboard.e2e-spec.ts` | current week without a plan after a planned one; plan without Contributions | e2e |
| AC-4 | `T/analytics-dashboard.e2e-spec.ts` | `outside_reflection` with Tracked Time | e2e |
| AC-5 | `T/analytics-dashboard.e2e-spec.ts` | edited previous-week Contribution; a second user's own empty week | e2e |
| AC-1, AC-2 | `T/openapi.e2e-spec.ts` | "describes reading the Dashboard: …" | e2e, update |

Existing, unchanged, green (matrix row "attention route unchanged"):
`T/analytics-week-attention.e2e-spec.ts` and the attention and drift cases of
`T/openapi.e2e-spec.ts`. The drift check turns red if IMPLEMENTATION does not regenerate
`openapi.json`.

## Stubs

| File | Stub |
| --- | --- |
| `W/domain/week.ts` | `firstWeekOf` throws `not implemented` |
| `W/application/week-calendar.ts` | type `RelativeWeek`; `relativeWeek` rejects `not implemented` |
| `W/contracts/index.ts` | exports `type RelativeWeek` |
| `A/domain/dashboard.ts` | `DASHBOARD_PERIODS`, `WEEK_FINALIZATIONS` and their types (final); `deviationOf` throws |
| `A/application/get-dashboard.ts` | read types; `GetDashboard` with the planned constructor, `execute` rejects. The constructor fields are public `readonly` only so the unused stub passes the checks; make them `private` |

No route stub: the e2e red is `404 route_not_found`. `WeekAttention`, `GetWeekAttention`, the module
and the client are untouched.

## Red run

Lint and `pattern-check --gate`: clean. `typecheck`: exit 2, exactly three errors from the pending
signatures of plan #5 and #6 (`week` in `get-week-attention.int-spec.ts` and
`week-attention.spec.ts`; 4 arguments in `analytics-test-module.ts`).

**Unit** — `pnpm test` (api), exit 1: 27 failed, 3741 passed.

| Failing tests | Where |
| --- | --- |
| `deviationOf` (5), `firstWeekOf` (2) | stub call: `not implemented` |
| `relativeWeek` (7) | stub: rejects `not implemented`; the no-entry case expects the `NO_ENTRY` message and gets it instead |
| `GetDashboard` finalization (6), one-read cases (2) | stub: `execute` rejects `not implemented` |
| `GetDashboard` finalized-before-minutes | `finalizedOf` called 1 time expected → 0 |
| `week-attention` "reads the week of the caller Workspace…", "reads one week per call…" | `weekOf` not called expected → called once |
| `week-attention` "answers the week and zone passed in…", "does not ask for summaries when there are no Contributions…" | `weekStart` expected the Monday → `undefined` (old input shape) |

**Integration** — `vitest run -c vitest.config.integration.ts src/modules/analytics`, exit 1: 14 of 14
failed, `this.attention.of is not a function`: the support module already passes the planned fourth
argument of `GetWeekAttention`. Setup-only change (plan → Impact); they go green with plan #5 and #6
and do not reach their assertions until then.

**E2e** — `vitest run -c vitest.config.e2e.ts` on `analytics-dashboard`, `openapi` and
`analytics-week-attention`, exit 1: 16 failed, 75 passed.

| Failing tests (e2e) | Assertion |
| --- | --- |
| periods; finalized without plan; v1/v2; name and state; current without plan; plan without Contributions; `outside_reflection` | status 200 → 404 |
| edited Contribution | first figures: tracked 40, deviation −15 → `undefined` |
| second user | owner body: tracked 25, version 1 → `route_not_found` |
| `400` (4) | status 400 → 404 |
| `401` (2) | status 401 → 404 |
| `openapi`: Dashboard case | `operationId` `getDashboard` → `undefined` |

The arrange steps and expected numbers of the e2e data cases were also run once against the
attention route through a temporary copy (removed afterwards), adding `deviation` in the test: all
data cases matched, including the `PATCH`; only the finalization and error cases differed, as they
must.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/api/src/modules/weeks/domain/week.spec.ts` | `48e3f5bdf8846aae9d4f4cad7c164d5b9879bc2c1fcbe9c5eb510638d3d849de` |
| `apps/api/src/modules/weeks/application/week-calendar.spec.ts` | `35b1830e9f94a2c18e76caac99fa996dd06f59935c8b0403875ea668432f7b34` |
| `apps/api/src/modules/analytics/domain/dashboard.spec.ts` | `4a548defe660aae3af8ee0cb89760d370653df43fd93c96392a0da1682618245` |
| `apps/api/src/modules/analytics/application/get-dashboard.spec.ts` | `8e307964e6e995faec32d9b1a3b84cd51e655b36b709541c04a9cc9fb69f97b5` |
| `apps/api/src/modules/analytics/application/week-attention.spec.ts` | `26d80b80d2fc2729bdd93cc96c1c305111691f8fb3b58680fdd041518af23101` |
| `apps/api/src/modules/analytics/application/get-week-attention.int-spec.ts` | `d8be2e1c32008bf98944910e3b3524059f888691cbdf91f298b996b7a0f21186` |
| `apps/api/test/support/analytics-test-module.ts` | `5a1133a5254b87b9050338bb86daf45d6bc02c414876e053dcf9c2bff849e864` |
| `apps/api/test/analytics-dashboard.e2e-spec.ts` | `5fe3ccb9b5515da3c9b02bb36be54bcdf783e8d995e201fb77a127bb1855de7a` |
| `apps/api/test/openapi.e2e-spec.ts` | `68a776c21690693bd4d6e413802c2ff0915ac736403197c1d4396aabfce4da3c` |
