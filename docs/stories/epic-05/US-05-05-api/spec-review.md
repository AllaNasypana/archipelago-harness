---
artifact_type: specification_review
story: US-05-05-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-12T15:21:27Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-05-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-05-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-05-api/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
verdict: PASS
---

# US-05-05-api — Specification review

## Verdict

PASS. Spec v2 fixes every blocking finding of v1 and adopts both non-blocking ones. Each claim
about the test support and routes holds in the code.

## Previous findings

| # | Was | Status | Evidence in spec v2 |
| --- | --- | --- | --- |
| F1 | blocking | resolved | `progressEventFullRowsOf(workspaceId)` is the only name in every bullet. Its scope is the whole Workspace, with one Goal per seeded Workspace. |
| F2 | blocking | resolved | The preamble limits 2xx to AC-1–AC-3 and AC-4's `GET`. AC-4 does not use `expectUnchanged` and asserts `404` + `route_not_found` directly. |
| F3 | blocking | resolved | `SeedOptions` has `projectArchived` and `goalArchived`. Every AC-3 operation names its start state. |
| F4 | non-blocking | adopted | After `PATCH …/progress`, the earlier full rows are unchanged and exactly one new row follows them. |
| F5 | non-blocking | adopted | `buildOpenApiDocument(app)`. |

## Findings

None new.

## Checked

- **Coverage:** story AC-1…AC-4, C1 and every Spec-checklist item are in the spec: the operations
  per AC, whole-row capture, the new helper, the bystander, cleanup, first-run pass and R13 (new
  file).
- **Testability:** each AC has its own tests, and AC-3 has one test per operation. AC-1 changes the
  progress away from 50 (BR-016). Its new Event (clock 2026-03-18) sorts after the seeded
  2026-03-03 and 2026-03-10 Events, so "earlier rows, then one new row" holds in
  `occurred_at, id` order. AC-4 inserts the `2026-03-09` week row, which no other step of that
  test creates.
- **Context:** I checked these quotes against their sources and they match: PRG-AC-16, 25, 30, 33
  and 34 (EPIC-05 l.186–208), CON-AC-31 (EPIC-04 l.242), GOAL-AC-26 and 36 (EPIC-03 l.239, 252),
  PRJ-AC-028, 034 and 041 (EPIC-02 l.187–210) and D-05-04 (decisions l.74–80). The rules next to
  them bind other stories: PRG-AC-15, 17 and 35 → US-05-02-api, PRG-AC-24 → US-05-03-api, and
  GOAL-AC-35 → EPIC-03. Every Sources quote is either met or named Out of scope (EPIC-06, EPIC-08,
  US-05-08-api).
- **Faithfulness:** nothing is added beyond the story ACs and the quoted rules. Open-week Events in
  AC-3 rest on BR-017 (context Drift).
- **Boundaries:** the story adds only test files and changes no `apps/api/src`. The helper is
  additive in `test/support/goal-fixtures.ts`, and the existing `progressEventsOf` stays as it is.
  Cleanup is `cleanIdentity()` only, with no `TRUNCATE` (pattern 03, D-05-11).
- **Code claims verified:**
  - `insertGoal` takes `progress`, `status` and `archived`.
  - `insertProgressEvent` returns the Event `id`.
  - `insertWeek` and `finalizeWeek` exist in `week-fixtures.ts`.
  - `getWith` and `weekCaller` exist in `week-e2e.ts`.
  - `buildOpenApiDocument(app: INestApplication)` matches `src/openapi.ts:10`.
  - The `goals.controller.ts` routes are `@Get(':id/progress-events')` and `@Patch(':id/progress')`, with no route deeper than `:id/progress-events`. So `PATCH` and `DELETE …/progress-events/:eventId` answer `404 route_not_found` (`api-exception.filter.ts`, pattern 07).
  - In `openapi.json`, `/api/v1/goals/{id}/progress-events` has only `get`, and no other path key contains `progress-events`.
- **Security:** no endpoint changes. The bystander check is about data. ADR-011 `403` tests already exist per endpoint (R8).
- **Contract:** no validation rule, so no vector set (ADR-004). `GET …/progress-events` and its
  per-Event `finalized` field match US-05-04-api spec AC-3.
- **Conventions:** none invented.
- **Size and quality:** small and test-only. It copies no rule text and contains no code.
- **Risk:** `normal` = story `risk`.
