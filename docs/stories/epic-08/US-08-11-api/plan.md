---
artifact_type: implementation_plan
story: US-08-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T21:19:13Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-api/spec.md, version: 2 }
---

# US-08-11-api — Plan

## Approach

One new e2e file builds W and W0 as `spec.md` → Order of the setup says, finalizes both over HTTP and
probes the delivered refusals and reads (spec → Errors, E1 to E4). Every case gets a fresh account from one
builder in the file; only "after all requests" runs the whole sequence on one account. Fixtures and
snapshots already exist in `test/support/`, so nothing is added there and no production code changes.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `apps/api/test/reflections-week-locked.e2e-spec.ts` (create, by TEST_FIRST) | the story's only deliverable: the builder, the refused-request tables and the cases of the matrix | AC-1..5 |

IMPLEMENTATION changes no file of the repository besides its own artifact: it runs the checks. A request that
does not answer as the spec states is `BLOCKED` (story Notes), never a fix or a changed expectation.

### What the file holds (#1)

- **App and clock:** `createE2eApp({ clock, hasher: new FakePasswordHasher() })`, `cleanIdentity` after each case.
- **Dates:** W0 = `2026-03-02`, W = `2026-03-09`, current week `2026-03-16`; clock in W `2026-03-11T12:00Z`,
  then `2026-03-18T12:00Z`. The clock is set to the date in W before `weekCaller(app)` signs in.
- **Data:** `seedGoals(workspaceId, 2)`, both in both plan versions. The first ID is the comparison Goal (the
  Contribution that is edited, deleted and moved, the progress updates, Archive / Restore); the second only has
  time in W and gets no current-week write.
- **Step 1:** `POST` then `PUT /focus/plans/{W}` with changed Planned Attention; one Contribution in W per
  Goal; two progress updates of the comparison Goal.
- **Step 2:** move the clock, sign in again (a local helper, as `focus-plan-independence` does inline); create
  the current-week Contribution to be moved into W (dated `2026-03-17`); take `confirmationOf` (the
  **outdated** one, `answersVersion: 0`), then `PUT` the answers.
- **Steps 3 and 4:** as the spec; W0 is finalized with its own `confirmationOf`; W with a second
  `confirmationOf`, kept as the **first** confirmation.
- **Step 5:** Archive and Restore through `postGoalAction`; then `accountRowsOf` and the Dashboard again.
- Token life is 900 s by default: before a repeated Finalize the clock is advanced by about a minute.
- Before each progress update the Goal's current `version` is read; refused writes send the current plan and
  answers `version`, a valid body and a date not after the fake today (spec → Order of the setup).
- Guards against an empty pass: `finalization` is `not_finalized` before and `finalized` after; the review is
  `finalized`; two plan versions; the Events, Contributions and answers rows are not empty.

## Impact

- No existing test changes expectation or setup; the seeded-week e2e tests and
  `week-finalization.race.int-spec.ts` stay as they are.
- The tests pass on their first run; `tests.md` says so and no stub forces a red run (context R1).
- No query, transaction, concurrency or contract change; OpenAPI and `packages/api-client` are untouched.
- `spec-review.md` v2 has no open finding.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 3 | Test levels and files | e2e file in `test/`, serial, on `archipelago_test`; every user through `weekCaller` so `cleanIdentity` removes it, Events included; sign-in sends `uniqueClientIp()`; clock set before signing in: #1 |
| 4 | Project-wide conventions | finalized state through the app, not SQL (ADR-014, D-08-18); a repeated Finalize is `200` with no effect (ADR-016 §4): #1 |
| 7 | HTTP pipeline and errors | the app runs through `configureApp`; each refusal is asserted as exact status and body `{ code }` (ADR-008), absent routes as `404 route_not_found`: #1 |

## Migration

None.

## Decisions

No library, pattern or ADR is introduced.

## AC → test matrix

Spec → Tests gives each assertion; its levels are kept.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | e2e | `apps/api/test/reflections-week-locked.e2e-spec.ts` | each E1, rows and Dashboard unchanged: add, edit inside W, delete, move out, move in; after Archive (`archived: true`) and Restore (`false`): edit inside, delete |
| AC-2 | e2e | `apps/api/test/reflections-week-locked.e2e-spec.ts` | Event rows equal across Finalize and each W history item differs only in `finalized`; current-week update `200`, new Event `finalized: false`, W rows and items unchanged (items picked by `weekStart`) |
| AC-3 | e2e | `apps/api/test/reflections-week-locked.e2e-spec.ts` | each E2: `POST` W, `PUT` W, `POST` W0; rows and Dashboard unchanged; plan and versions of W as read before Finalize |
| AC-4 | e2e | `apps/api/test/reflections-week-locked.e2e-spec.ts` | `period=previous` differs across Finalize only in `finalization`, two versions present; after a current-week Contribution and progress update only the comparison Goal's `allTimeMinutes` and `progress` differ, exact values, in `original` and `current`. "After every refused request" is asserted inside the AC-1, AC-3 and AC-5 refusal cases |
| AC-5 | e2e | `apps/api/test/reflections-week-locked.e2e-spec.ts` | answers save → E3, rows, answers and Dashboard unchanged; Finalize repeated with the first and with the outdated confirmation → `200`, first `finalizedAt`, rows unchanged; `DELETE` of the week, `/answers`, `/finalize` → E4, rows and Dashboard unchanged; OpenAPI paths under `/api/v1/reflections` and their methods are exactly those of the spec; after all requests, review and answers equal the reads right after Finalize |

The "after all requests" case runs on one account, in this order: the AC-1 refusals, Archive and Restore, the
edit and delete refusals, the AC-3 refusals, the accepted progress update (the Goal is active again), then the
AC-5 save, repeats and `DELETE`s. Review and answers have the one baseline of step 4.

## Checks

- `pnpm db:up`, then `pnpm --filter @archipelago/api test:e2e reflections-week-locked`.
- `pnpm --filter @archipelago/api test:e2e` (whole suite).
- `pnpm turbo run lint typecheck test --filter=@archipelago/api`, `pnpm format:check`,
  `node scripts/pattern-check.mjs --gate`.
