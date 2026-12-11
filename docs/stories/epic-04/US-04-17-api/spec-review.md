---
artifact_type: specification_review
story: US-04-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-11T07:24:43Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-17-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-17-api — Spec review

## Verdict

PASS — every story AC and clarification decision (C1–C5) is covered by a testable AC and a
scenario row; the design adds no endpoint, rule or production code, and the planned seeds work
against the delivered gate and fixtures. Four non-blocking findings for PLANNING.

## Findings

| #   | Severity     | Area        | Spec location                              | Finding                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                         |
| --- | ------------ | ----------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Design → Request DTO; rows 9, 12           | Goal / Project `PATCH` body is given as `{ name, …, version }`. `UpdateGoalRequestDto` requires `name`, `priority` and `version` (`description`, `deadline` optional); `UpdateProjectRequestDto` requires `name`, `priority`, `version`. A body without `priority` answers `400`, not 2xx. | Plan states the full body: new `name`, the current `priority`, `description`/`deadline` as stored (seed `deadline: null` avoids BR-008), current `version`. |
| F2  | non-blocking | Testability | AC-4 vs paragraph under the scenario table | AC-4 says "every operation … compared once per AC"; the table text says rows 1, 5, 10 "at minimum". The two readings test different things.                                                                                                                                                | Plan picks one and the AC→test matrix states it (C5 asks for once per AC: rows 1, 5, 10 suffice).                                                           |
| F3  | non-blocking | Testability | Test file and helpers, open-week seed      | "`insertWeek(…, false)` if the delete spec does so" is conditional; `contributions-delete.e2e-spec.ts` does not seed the open week (only `contributions-list.e2e-spec.ts` does). A missing `weeks` row is already an open week there.                                                      | Plan decides plainly (seed nothing or seed `false`), no condition left.                                                                                     |
| F4  | non-blocking | Context     | Out of scope                               | `context.md` → Sources quotes NFR-003 (D30) and ADR-016 §4 (a repeated transition is a no-op); the spec neither uses nor names them Out of scope. They are owned and tested by the Goal / Project transition stories.                                                                      | Add one Out of scope line: repeated transitions (NFR-003 D30, ADR-016 §4) — owned by EPIC-02 / EPIC-03 transition stories.                                  |

## Checked

- **Coverage** — OK — story AC-1..3 → spec AC-1..3; C1 (Edit Goal/Project: rows 9, 12), C2 (whole rows, new full-row helper), C3 (open + finalized, row 11 `409 week_finalized` ×2), C4 (one e2e file), C5 (AC-4); every Spec-checklist item present (scenario table, snapshot definition, seeds, CON-AC-28 pointer, helpers, first-run pass).
- **Testability** — OK with F1–F3 — each row is seed → call (2xx asserted) → deep-equal; error case (row 11) has its own assertion. Verified feasibility: `GoalReferences.lock` checks history only when `day.end > goal.createdAt`, and `insertGoal` defaults `created_at` to DB `now()`, so March 2026 dates under `FakeClock` 2026-03-18 are accepted; Completed Goal Edit/Delete passes `lockForExisting`.
- **Context** — OK with F4 — quotes for GOAL-AC-36, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041, CON-AC-28, CON-AC-31, D-04-10, D-02-04 checked against EPIC-03, EPIC-02, EPIC-04 and both `decisions.md`: verbatim, and neighbouring rules (GOAL-AC-26, CON-AC-27, CON-AC-29/30, PRJ-BR-020) add nothing binding beyond the packet.
- **Faithfulness** — OK — AC-4 traces to C5; no new limit, field or rule; Progress Events deferred to EPIC-05 per D-04-10.
- **Boundaries** — OK — HTTP only, no cross-module import; test-support helper is additive (`contributionRowsOf` untouched); `app` schema only.
- **Security** — OK — authorization unchanged; existing cross-Workspace `403` tests per endpoint (ADR-011, R8); bystander Workspace guard; no logging change.
- **Contract** — OK — no validation rule, no shared vectors needed; driven DTO fields exist (`CreateContributionRequestDto`: `goalId`, `date`, `durationMinutes`, `note?`, `requestId`).
- **Conventions** — OK — no new convention; ADR-012 (transitions carry no `version`), ADR-014 / D-04-10 (seeded finalized week) followed.
- **Size and quality** — OK — one test file plus one helper; no code beyond signatures.
- **Risk** — OK — `normal` in story, spec and D-04-12 item 5.
