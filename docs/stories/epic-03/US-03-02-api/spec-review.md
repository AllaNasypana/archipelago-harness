---
artifact_type: specification_review
story: US-03-02-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-03T11:06:39Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-02-api — Specification review

## Verdict

PASS. The spec covers every story AC, both clarification decisions (D-03-17) and every Spec checklist item. It stays inside the `goals` / `projects`-contract boundary and invents no convention. Three non-blocking findings are for the plan.

## Findings

| #   | Severity     | Area                | Spec location                                             | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Fix                                                                                                                                                                                                                                                                                                   |
| --- | ------------ | ------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Boundaries/Security | Domain rules, the last paragraph; Persistence `summaryOf` | The spec says a Goal and its Project "always share a Workspace (Create checks it; FK)". The FK `goals_project_id_fkey` is on `project_id` only (migration `20261202215027_add_goals`), so it does not enforce the same Workspace. Only Create's check holds the invariant. Also, `summaryOf` is a published contract that returns a Project's name for any `projectId` with no Workspace check, while ADR-011 asks for load-then-check on a resource loaded by ID. | Remove "FK" from the justification. Better, the plan has `summaryOf` take `caller` and run `assertWorkspaceResource({ resourceType: 'project', … })`, as `lockForNewChild` does, so a future caller cannot leak another Workspace's Project. The plan decides and records how a mismatch is answered. |
| F2  | non-blocking | Quality             | Response DTO ("`GoalResponseDto` is unchanged")           | The docstring of the existing `GoalResponseDto` says "D-03-15: the one Goal shape of every Goal endpoint". Under D-03-17 that is no longer true (root AGENTS.md §5: keep comments aligned with behavior).                                                                                                                                                                                                                                                          | The plan lists a comment-only change to `goal.response.dto.ts`: the base shape of Create, with the details shape in `GoalDetailsResponseDto`.                                                                                                                                                         |
| F3  | non-blocking | Testability         | AC-4                                                      | AC-4 bundles four outcomes (403 with warn, 404, 400, 401) and adds "a rejected read changes nothing". A read has no write path, so that clause is not observable.                                                                                                                                                                                                                                                                                                  | The plan's AC → test matrix gives each error outcome its own row. The "changes nothing" clause is dropped, or tested only as "the Goal row is unchanged after a 403".                                                                                                                                 |

## Checked

Packet sources checked against their originals: D-03-15 and D-03-17 (`docs/stories/epic-03/decisions.md`), BR-010 and BR-011 (BRD §8), epic §2.3 item 12, §2.4, GOAL-AC-22, 37 and 39, and ADR-011 "A single resource by ID". Every quote matches its source, and nothing next to them binds the story. D-03-17 is newer than the context packet: it is recorded in the clarification and `decisions.md`, and the spec cites it.

- Coverage: OK. Story AC-1 to AC-4 → spec AC-1 to AC-5 (no-delete split into AC-5). Q1 and Q2 (D-03-17) are met. Every Spec checklist item appears, including the extended `insertGoal`, the OpenAPI regeneration and the module-map Promote as an open point.
- Testability: OK, with F3. Each state of R11 (Active, Completed, Active at 100%, Archived, under an Archived Project) has an e2e `200`.
- Context: OK. BR-010, BR-011, NFR-002, epic §1.2, §2.1–2.4, §3, §6, §7, GOAL-AC-22/37/39, PRJ-AC-025, ADR-005, 006, 008, 011 and 012 are met. D-03-03 and D-03-05 are named Out of scope. No context gap.
- Faithfulness: OK. Nothing is added beyond the ACs and decisions. `createdAt` comes from D-03-15 (R9). The status is never derived from progress (BR-010, epic §2.2).
- Boundaries: OK, with F1. The Project is read through `projects/contracts`, with no `app.projects` join, no Prisma types in the DTOs, its own `GoalIdParamDto`, no side effects and no schema change.
- Security: OK, with F1. `SessionGuard` is on the endpoint. The Workspace comes from `CallerWorkspace.of`. The 403 carries no detail, and the warn log carries `userId`, the type and the ID only (ADR-011, ADR-007).
- Contract: OK. There is no request body and no mirrored field, so no Shared vectors set is needed. `ApiErrorBody` is on 400/401/403/404, and the OpenAPI drift test and `api-client` regeneration are named.
- Conventions: OK. ADR-005, 006, 008, 011 and 012 are followed, and no new convention is introduced.
- Size and quality: OK. The story is small: one endpoint, one contract method, one repository read. There is no speculative option and no copied rule text.
- Risk: OK. `normal` in the spec matches the story's `risk`.
