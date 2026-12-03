---
artifact_type: specification_review
story: US-03-07-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T20:02:44Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-07-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-07-api — Specification review

## Verdict

PASS — every story AC, clarification decision (D-03-07, D-03-27, C1) and Spec-checklist item is
in the spec, testable and faithful to the quoted rules; the findings below are non-blocking
clarifications for PLANNING.

## Findings

| #   | Severity     | Area        | Spec location                         | Finding                                                                                                                                                                                                                                                                                                                                     | Fix                                                                                                                                                    |
| --- | ------------ | ----------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Testability | AC-4                                  | AC-4 bundles two cases: the target-state repeat and the concurrent-loser re-read. They need different test levels (e2e vs int race) and can pass or fail independently.                                                                                                                                                                     | PLANNING gives the concurrent-loser case its own matrix row (int test), separate from the repeat rows (e2e, Project Active and archived, both routes). |
| F2  | non-blocking | Boundaries  | Persistence                           | Pattern 01 names `updateMany` for a payload-free transition; the spec uses one raw `UPDATE … RETURNING`. Justified by pattern 06 (the `deadline` date column is read only through raw SQL) and the existing `update` adapter, and the semantics (start-state `WHERE`, `version + 1`, 0 rows → `null`) match pattern 01.                     | None needed; the plan states the reason so REVIEW does not flag it.                                                                                    |
| F3  | non-blocking | Testability | Domain rules step 5, clarification C1 | C1 says "0 rows → re-read, decide again"; step 5 always answers `200`. This is correct: the Project row is held `FOR SHARE` from step 3, so its state cannot change, and a 0-row conditional write means the Goal already left its start state, i.e. it is at the target. The spec does not say why the second decision collapses to `200`. | Optional one-line note in the plan so the implementor does not add an unreachable `409` branch.                                                        |
| F4  | non-blocking | Contract    | Endpoints                             | The spec gives `operationId`s and Swagger style but does not say that `packages/api-client/openapi.json` and the generated types are regenerated and committed (pattern 07; Spec checklist "OpenAPI for both routes").                                                                                                                      | The plan lists `openapi:generate` and the `openapi.e2e-spec.ts` drift check.                                                                           |
| F5  | non-blocking | Coverage    | AC-5, Out of scope                    | Story AC-5's "nothing but the Goal and its history changes" (GOAL-AC-36) is cited on spec AC-5, whose text covers only refusals; the success-side proof is in Out of scope ("tests prove only that the Goal row and its history change"). Acceptable, as no other module's data exists yet (D-03-05).                                       | The matrix names the test that asserts the history row count and the Goal row for a successful transition as GOAL-AC-36's coverage in this story.      |

## Checked

- Coverage: OK — story AC-1..AC-5, D-03-07, D-03-27, C1 order, every Spec-checklist line (routes,
  use cases, `Clock`, conditional write, history table + composite FK + no backfill, errors,
  test list) are in the spec; F4, F5.
- Testability: OK — each AC observable via status, body, `version`, history rows; error cases in
  AC-3 and AC-5; F1, F3.
- Context: OK — every quote under Sources is met or named Out of scope (FR-020 Weekly Focus
  warning → EPIC-06, BR-014 → EPIC-04, GOAL-AC-36 → D-03-05). Verified against source: BR-011
  and BR-010 (BRD), epic §2.3 (items 2, 3, 5, 10 not quoted: UI, other stories or EPIC-06; item
  10 is BR-011's order), GOAL-AC-27..41 (28, 29, 31, 32 belong to web/other stories), epic §7
  lifecycle history, ADR-016 §4, D-03-07 and D-03-27 in decisions.md. No context gap.
- Faithfulness: OK — nothing beyond rules or decisions; the extra enum kinds `completed` /
  `reopened` follow epic §7 (all four transitions) and save US-03-08-api a migration.
- Boundaries: OK — module `goals` only; `projects` read through `ProjectReferences`
  (`lockOfChild`, `summaryOf`) per pattern 08; `workspaces/contracts` for scoping; no Prisma type
  in DTOs; history written in the same transaction; `app` schema; cross-module FK to
  `workspaces` per pattern 06; lock order (Project share lock, then Goal row) matches `UpdateGoal`,
  so no new deadlock path; F2.
- Security: OK — `SessionGuard` on both routes, load-then-check 404 → 403 inside the Unit of Work
  (ADR-011), one `warn` from the helper with allowlisted fields only; no new log call.
- Contract: OK — no input rule a web form mirrors, so no Shared vectors set (ADR-004 n/a); F4.
- Design (web): n/a. Ops: n/a.
- Conventions: OK — ADR-005 id, ADR-006 `Clock` instant (one for `archived_at` and
  `occurred_at`, `now()` only for audit columns), ADR-008 codes, ADR-011, ADR-012, ADR-016 §4;
  nothing new invented.
- Size and quality: OK — two small use cases, one additive migration; no copied rule text or code
  bodies.
- Risk: OK — `normal`; additive migration flagged for REVIEW per AGENTS.md §7.
