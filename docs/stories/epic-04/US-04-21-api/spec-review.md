---
artifact_type: specification_review
story: US-04-21-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-08T19:41:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-21-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-21-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-21-api — Specification review

## Verdict

PASS. The spec covers every story AC, C1, C2 and every Spec-checklist item. It keeps the rule in
the `goals` use cases with today from `WeekCalendar`, and its 422 choice follows ADR-008. There
are no blocking findings.

## Findings

| #   | Severity     | Area         | Spec location                    | Finding                                                                                                                                                                                                                                                                                                                                                                | Fix                                                                                                                                                              |
| --- | ------------ | ------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability  | AC-6, Open points                | AC-6 says a Workspace without a timezone entry "stays `500`" but does not say for which requests. The design reads today only when a Deadline is set or changed, so a `null`-deadline Create or an unchanged-deadline Update from such a Workspace answers 201/200. The Open points also leave an unconditional read open, which hands a behaviour choice to the plan. | Limit the `500` in AC-6 to requests that set or change a Deadline. Drop the alternative from the Open points (keep the conditional read).                        |
| F2  | non-blocking | Testability  | Tests to supersede, first bullet | When `1999-12-31` and `0001-01-01` move to a refusal case, the spec does not say what those cases assert. `0001-01-01` is D-03-16's lower format boundary: it passes format and must reach the use-case rule.                                                                                                                                                          | Make those cases assert `422 goal_deadline_before_today` with `fieldErrors.deadline`, not just "not 201". That keeps the format boundary proven to pass the DTO. |
| F3  | non-blocking | Size/quality | Endpoints, Open points           | The spec hedges "verify the verb in the controller". The delivered controller uses `@Patch(':id')`.                                                                                                                                                                                                                                                                    | State `PATCH /api/v1/goals/:id` and drop the hedge and its Open point.                                                                                           |
| F4  | non-blocking | Context      | AC refs                          | FR-018 and §7 "NestJS authority" are met (Update edits the four fields; the check runs server-side) but the spec never cites them.                                                                                                                                                                                                                                     | Optional: cite FR-018 on AC-3/AC-5.                                                                                                                              |

## Checked

- **Coverage:** OK. Story AC-1 maps to spec AC-1 and AC-2 (C2), AC-2 to AC-3 and AC-4 (C1), AC-3 to AC-5, AC-4 to AC-6, and AC-5 to AC-7. Every Spec-checklist item of the clarification is in the Design: the domain function beside `isOverdue`, the stored `null` → past case, the status and code, OpenAPI, the regenerated client, both orders, the boundary test, the superseded tests and vector wording, and the `500`.
- **Testability:** OK apart from F1 and F2. Each order case and each edge (today, stored `null`, past A → past B, unchanged past, `null`/absent clears) has its own AC.
- **Context:** OK apart from F4 (style). Sources quotes are met as follows:
  - BR-008, EPIC-03 §2.1/§2.5, GOAL-AC-06, GOAL-AC-20 and D-04-18: AC-1 to AC-5.
  - BR-018, D-04-14, ADR-014, ADR-017 and ADR-006 (Clock reached through `WeekCalendar`): AC-6.
  - D-04-17: AC-6.
  - ADR-008 and GOAL-AC-11: AC-7.
  - ADR-011, NFR-002 and GOAL-AC-39: Authorization.
  - ADR-012: AC-4.
  - D-03-16, D-03-25 and ADR-004: AC-2, AC-4, AC-7 and Shared vectors.
  - Named Out of scope: FR-021, BR-013 and FR-016.

  I opened four source sections, and each matches the packet with nothing adjacent binding more: BRD BR-008, EPIC-03 §2.5 and GOAL-AC-06, epic-04 `decisions.md` D-04-18, and ADR-008 Decision.

- **Faithfulness:** OK. Nothing is added beyond the story, C1/C2 and the rules. The `422` and the `fieldErrors.deadline` follow ADR-008 ("a business rule refusing a valid request"), and the story leaves the status to this stage. Precedents in the code: `422` in `identity/presentation/auth.controller.ts`, and the field-level `409 goal_name_taken` + `fieldErrors.name` in `goals.controller.ts`.
- **Boundaries:** OK.
  - The rule lives in `goals/domain` (pure) and `goals/application`, and the mapping in `presentation`.
  - Today comes only from the `weeks` contract (ADR-017). `WeeksModule` is already imported, so no new module edge is needed.
  - There is no Prisma type, migration or cross-module write.
- **Security:** OK. Authorization is unchanged: the refusal runs after `assertWorkspaceResource` / `lockForNewChild`, so an outsider gets `404`/`403` and learns nothing about the Deadline. The spec adds no logging.
- **Contract:** OK. No web Zod mirror and no new vector set (D-04-18, ADR-004). Only the `deadlineVectors` wording changes, and the plan checks whether its hash covers comments.
- **Conventions:** OK. No new convention: it relies on ADR-006, ADR-008, ADR-011, ADR-012 and ADR-014/017.
- **Size and quality:** OK apart from F3. The story is still small: two use cases, one pure function, one error and one mapping.
- **Risk:** OK. `normal`: no migration, no new endpoint, no cross-module write, the same as the story.
- **Code checks made:**
  - `update-goal.ts`: the new pre-check `found.goal.version !== command.version → stale_write` gives the same answers as the existing zero-row path, and the conditional write still guards a concurrent change.
  - `create-goal.ts`: the refusal slots in between `GoalProjectArchivedError` and `goals.create`.
  - The past deadlines seeded in `goals-list`, `goals-archive` and `goals-get` e2e go through `insertGoal` (a direct insert), so this story does not affect them.
