---
artifact_type: specification_review
story: US-05-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T11:59:10Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-02-api — Specification review

## Verdict

PASS: spec v2 fixes the only blocking finding of v1 (F1). The fixes break nothing around them,
and the rest of the checklist still holds.

## Previous findings

| # | Status | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | Tests → e2e lists six AC-1 cases: 40→60 with no Note, 60→40, 99→100 with `active` kept, 100→30, `' x '`→`'x'` and `'   '`→`NULL`. Each case asserts the `200` body and reads back exactly one Event row through `progressEventsOf`, with `occurred_at` equal to the `FakeClock` instant. |
| F2 | resolved (non-blocking) | Open points: US-05-03-api places its refusals relative to step 2 (D-02-17). |
| F3 | resolved (non-blocking) | The e2e `400` cases assert that the Goal row is unchanged and no Event exists. The AC-6 int test asserts that `weekRowsOf` is empty. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Size and quality | Tests → e2e, `progressEventsOf` | The note "`[]` until the table exists" asks for a fixture that swallows a missing-table error. That branch would stay in `goal-fixtures.ts` after the migration. Before the migration it would let the "no Event" assertions pass vacuously. The repo's precedent is different: TEST_FIRST accepts a `42P01` failure before the table exists (US-01-11-web, US-04-01-api `tests.md`). | Optional: drop the clause and let the fixture query the table plainly. TEST_FIRST then records the expected `42P01` failure. Planning or TEST_FIRST can decide this without a spec change. |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK. Story AC-1…AC-5 map to spec AC-1…AC-7 (story AC-5 is split into AC-5 and AC-6; AC-7 is the lock order from Notes). C1–C5, D-05-05 and every Spec-checklist item are present. |
| Testability | OK, with F4 as a note. Each error case has its own AC and a named test. AC-4's concurrent loser is proven at int level, and AC-7's order by unit and int tests. |
| Context | OK. Every quote under Sources is either met or listed Out of scope: BR-010, §2.3 rule 4 and C14 go to US-05-03-api, FR-026's UI to US-05-06-web, D-05-08 has no entry here, and NFR-003 D30 is handled through `version`. I re-checked BR-016 and BR-017 in the BRD (the next rule, BR-018, belongs to `weeks` and US-05-01-api), PRG-AC-08, 21 and 22 in the epic, and ADR-016 Consequences. Each quote is verbatim. No gap. |
| Faithfulness | OK. `422 goal_progress_unchanged` with `fieldErrors.progress` follows `goal_deadline_before_today` (`goals.controller.ts` l.229, 305). `PATCH` for a request that carries `version` agrees with pattern 01, where `POST /:id/<verb>` is for payload-free transitions. |
| Boundaries | OK. Everything stays in `goals` and uses only contracts: `WeeksModule` exports `WeekCalendar`, `WeekLock` and `WeekStatus` (`weeks.module.ts` l.37), and `ProjectReferences.lockOfChild`/`summaryOf` are already used by `update-goal.ts`. No workflow, no Prisma type in a DTO, `app` schema only. |
| Security | OK. `SessionGuard`, then `CallerWorkspace`, then the unlocked load and `assertWorkspaceResource`, all before any lock or write. `403` and `401` e2e tests are planned. The Note and the body are never logged (NFR-004). |
| Contract | OK. `progressVectors` (`progress` numbers + `note` = `contributionVectors.note`) lives under the ADR-004 path and is re-exported from `validation-vectors/index.ts`. The transport cases sit beside the DTO, and OpenAPI and the client are regenerated. |
| Design (web) | N/A |
| Ops (ops) | N/A |
| Conventions | OK. The spec follows ADR-005, 006, 008, 011, 012, 014, 016 and 017. It invents no convention and needs no ADR. |
| Size and quality | OK, with F4 as a note. One endpoint, one table, one use case; no speculative layer, no copied rule text. |
| Risk | OK. `high` matches the cross-module locks in the `goals` transaction (D-05-01 item 2). |

Code claims I verified:
- `test/support/goal-fixtures.ts` exists with `insertGoal`, so `progressEventsOf` is a new function in an existing file.
- `FakeClock` exists.
- The `createUserWithWorkspace` UTC entry starts at `2000-01-03`, so `weeksOfInstants` resolves the `FakeClock` instants.
- `contributionVectors.note` is a `NormalizedVectorSet` with `stored`.
