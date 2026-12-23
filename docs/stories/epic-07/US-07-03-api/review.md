---
artifact_type: review
story: US-07-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-23T11:45:43Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-api/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/implementation.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-api — Review

## Verdict

PASS — every check passes, every AC has a passing test, and F1, the one finding of the previous version, is resolved.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate`, same for `web` | 0, 0 | clients generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks, 11 from cache. api lint: 0 warnings; web lint: 3 warnings, no web file is in the diff |
| `pnpm --filter @archipelago/api test:int` | 0 | 101 files, 1072 tests |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 59 files, 1404 tests, drift check and generated-types tests included |
| `pnpm --filter @archipelago/api openapi:generate` (plan) | 0 | `openapi.json` and `src/generated` keep their SHA-256 |
| `pnpm turbo run lint typecheck test` for api, api-client, web (plan) | 0 | 9 tasks, all from cache |
| `node scripts/pattern-check.mjs d704334` | 0 | nothing found |
| SHA-256 of the three test files | – | equal to `tests.md`; no test repair |

## AC coverage

Unit: `domain/insights.spec.ts`. E2e: `analytics-dashboard.e2e-spec.ts`; the contract: `openapi.e2e-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | unit: no tracked time (plan under 100, of 100), a Goal at 0 minutes in a tracked week; e2e: "gives each Planned value and null shares …" | yes |
| AC-2 | unit: 40 + 30 + 20, unrounded Unplanned share with a plan of 100; e2e: "compares the same Tracked Time …" | yes |
| AC-3 | unit: exactly 10 pp above and below, 9.99 pp, Actual 0; e2e: "answers the new values after a Contribution …" (+10) | yes |
| AC-4 | unit: first four by absolute value, equal distances by Goal ID with input in the other order | yes |
| AC-5 | unit: empty list; e2e: Original and Current differ, new values after an edit, `null` versions without a plan; contract: union, `maxItems`, generated types | yes |

## Findings

None open. From the previous version:

| # | Was | File:line | Status |
| --- | --- | --- | --- |
| F1 | blocking (mechanical), a comment that stated something false | `apps/api/src/modules/analytics/domain/insights.ts:53` | resolved: the comment now names only the tie-break (D55), as asked; the code is right |

## Promote

- P1 — `docs/architecture/module-map.md`, backend modules: replace the `analytics` row with

| `analytics` | The attention calculation: `WeekAttention.of({ caller, week }, tx)` in `contracts/` (`week` is a `WeekRef` the caller resolved through `WeekCalendar`; one week per call, caller's `tx`): tracked minutes, each Goal's minutes and, per Original (number 1) and Current (number = plan `version`), Focus / Unplanned minutes and unrounded shares; `null` versions without a plan, `null` shares at 0 tracked; live Goal state through one `summariesOf`; stores nothing; the read `GET /analytics/weeks/{week}/attention` (`200` any Monday, `no-store`, no `403`/`404`), US-06-11-api; the Dashboard read `GET /analytics/dashboard?period=current\|previous` on top of it: finalization (`null` for the current week, `outside_reflection` before the first week of use), read before the minutes so that `finalized` comes with final minutes, and unrounded deviations per Focus Goal, US-07-01-api; each Focus Goal also has its priority, progress and all-time minutes as they are now, read once for the Goals of both versions, only in the Dashboard read and not in `WeekAttention`, US-07-02-api; each version also lists at most four insights (`missing_activity`, `underallocated_plan`, `unplanned_attention`, `deviation`), derived on each read by fixed rules in display order, the 10 pp threshold and the order judged from integer minutes, equal distances by Goal ID; the api gives kinds and values, the web the texts; only in the Dashboard read, US-07-03-api | delivered | EPIC-06, 07 | ADR-011, ADR-014, ADR-017, D-06-23, D-07-01, D55, D69, D73 |

Nothing for the pattern files: the `oneOf` with a discriminator is used by this field only (plan → Decisions).

## For the human

- Look at `domain/insights.ts`: all rules are there. The two non-null assertions on shares hold because both are used only when tracked minutes are above 0.
- No new query, write, route, parameter or error; the Workspace still comes from the signed-in user. `GET /analytics/weeks/{week}/attention` is unchanged.
- The answer gains a required field; no web code reads the Dashboard yet.
- For US-07-05-web: two insights with an equal distance can differ in the last float digits of `deviation`, so the web keeps the api's order and does not sort again.
- One e2e test now starts the client generator through `pnpm` (60 s limit). It writes only to a temporary directory. CI does not run e2e, so stale generated types are caught only locally.
- No deferred manual checks.
