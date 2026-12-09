---
artifact_type: specification_review
story: US-04-06-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-09T20:09:14Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-06-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-06-api — Spec review

## Verdict

PASS. The spec covers story AC-1 to AC-4, every clarification decision (C1–C3, D-04-26) and every
Spec-checklist item. It stays inside the `contributions` module and its contracts. No blocking
finding.

## Findings

| #   | Severity     | Area        | Spec location             | Finding                                                                                                                                                                                                                                                                                                                                                                 | Fix                                                                                                                                                                         |
| --- | ------------ | ----------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Contract    | Out of scope; Open points | The spec says the generated client is refreshed "if the plan finds it checked in" and puts "client regeneration beyond what the build already generates" out of scope. `packages/api-client/openapi.json` is checked in. Pattern 07 requires `openapi:generate` and a commit of both `openapi.json` and `src/generated`, and `test/openapi.e2e-spec.ts` fails on drift. | The plan lists `pnpm --filter @archipelago/api openapi:generate` and the two generated files under Changes. It does not treat regeneration as optional.                     |
| F2  | non-blocking | Testability | Design → Domain rules     | The `goalIds` `[]` short-circuit is written as `{ totalMinutes: 0, count: 0 }`. AC-4 requires the applied range in that answer too. If the short-circuit follows the list's `empty` constant, it could drop `from` and `to`.                                                                                                                                            | The short-circuit returns the resolved `from`/`to` along with 0/0. The unit and e2e rows for a foreign `goalId` and for a mismatched `projectId`/`goalId` assert the range. |
| F3  | non-blocking | Testability | AC-1                      | AC-1 depends on the existing `@IsDateRangeOrdered` and the current-week default. It has no row for a week boundary (a row on Sunday of the current week counts, a row on the next Monday does not).                                                                                                                                                                     | Add one boundary e2e or integration row so the inclusive range on both ends is proven.                                                                                      |

## Checked

- **Coverage:** OK. Story AC-1→AC-1, AC-2→AC-2, AC-3→AC-3 (C1), AC-4→AC-4/AC-6. The `400` cases are split out as AC-5. C2 (`excludeId`), C3 (endpoint and shape) and D-04-26 (no "all dates" mode) are all present.
- **Testability:** OK, with F2 and F3. Each error and edge case has its own AC. AC-3 can be proven before Edit and Delete exist, per C1.
- **Context:** OK. Opened and confirmed against the sources: CON-AC-09, CON-AC-30, CON-AC-35 (epic, lines 216/241/248), D-04-13 and D-04-26 (decisions.md), BR-012 (BRD), ADR-013 `totalCount`, and the design README "Range and total" and "From Goal Details". Each quote matches its source, and none of the adjacent text (CON-AC-29/31, BR-013 Example) binds this story beyond what the packet already holds. Epic §2/§5/§6/§11 and NFR-002 are met. §13 item 5 is settled as computed on read.
- **Faithfulness:** OK. Nothing beyond the story, the decisions or the quoted rules. R1 (finalized and archived rows count) matches the list.
- **Boundaries:** OK. Goal resolution goes through `GoalReferences.idsOfProject`, the week through `WeekCalendar.currentWeek` (ADR-014/017), and the Workspace through `CallerWorkspace` (pattern 08). No Prisma type appears in a DTO, and the read stays in `unitOfWork.run` (pattern 01). Extracting the filter resolution and the base query DTO has two concrete users (apps/api AGENTS.md).
- **Security:** OK. `SessionGuard` gives `401`. The Workspace is resolved only on the server, and every term filters `workspace_id`. A foreign `goalId`/`projectId`/`excludeId` gets no `403`/`404` (ADR-011 lists). Nothing is logged.
- **Contract:** OK, with F1. `excludeId` is not a user-entered rule, so there is no new vector set. `dateRangeVectors` is reused (ADR-004).
- **Conventions:** OK. ADR-005 (`IsUUID`), ADR-006 (date strings), ADR-008 (`validation_failed`) and ADR-013 (not a list endpoint, per the pattern 10 precedent `GET /goals/counts`) are followed. No new convention is introduced.
- **Size and quality:** OK. One endpoint and one repository method; no code and no copied rule text.
- **Risk:** OK. `normal` in the story and the spec.
