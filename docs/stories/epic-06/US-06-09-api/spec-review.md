---
artifact_type: specification_review
story: US-06-09-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T21:58:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-09-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-09-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-09-api — Spec review

## Verdict

PASS — F1 is resolved: every AC-5 case at unit and e2e level now seeds a confirmed plan in the
asked week's preceding week, so `plan: null` can only come from the scope rule; nothing else
changed in the design.

## Previous findings

| #   | Status                     | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved                   | Unit: planned asked week with its preceding week planned (source not read); current − 1, current, current + 4, current + 5 each with a plan for the preceding Monday → carried only for the middle two. E2E: current + 1 planned with current planned; current − 1 with current − 2 confirmed under `FakeClock` set to that week, then `clock.set(START)` (pattern used across `test/*.e2e-spec.ts`); current + 5 with current + 4 planned; current + 4 with current + 3 carries. `200`, `weekStart` = preceding Monday kept. |
| F2  | non-blocking, acknowledged | Named under Open points; no design change (C1). Remains a judgement for the human.                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## Findings

| #   | Severity     | Area         | Spec location                     | Finding                                                                                                                                                                    | Fix                                                             |
| --- | ------------ | ------------ | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| F2  | non-blocking | Faithfulness | AC-5, Domain rules 2, Open points | `week` = `0001-01-01` gives a source `weekStart` in year 0000 in a `200 plan: null` answer; checked in v1 that `weeks` parses it (no `500`) and the web never asks for it. | Option: leave as is (C1), as the spec now records, or restrict. |

## Checked

- **Coverage:** OK — story AC-1..AC-5 → spec AC-1..AC-5; AC-6 adds NFR-002 / ADR-011 / D-06-06.
  Clarification Q1, Q2, C1, A1 and the Spec checklist are in the spec (unchanged from v1).
- **Testability:** OK — F1 resolved; the added seeds make each AC-5 case discriminating and the
  past-week seed is feasible with the existing `FakeClock`.
- **Context:** OK — quotes verified in v1 (BR-021, FR-029, BR-020 D40, WF-AC-21..26, D-06-19);
  `context.md` unchanged at v1.
- **Faithfulness:** OK (F2 is a judgement).
- **Boundaries:** OK — unchanged: `focus/application/get-carry-forward.ts`, `weeks` only through
  `WeekCalendar`, reused `PlanningRange`, `isPlannable`, `WeeklyPlanAssembler`, `findCurrent`,
  `WeeklyPlanResponseDto`; no Prisma type in a DTO, `app` schema only.
- **Security:** OK — `SessionGuard`, `CallerWorkspace.of` (ADR-011, pattern 08), both reads
  filtered by `workspace_id`, other Workspace → `plan: null`, no logging, `no-store`.
- **Contract:** OK — no web-mirrored rule, no Shared vectors; `getCarryForward` asserted in
  `openapi.e2e-spec.ts`.
- **Conventions:** OK — ADR-006, ADR-012, ADR-014, ADR-017; nothing new.
- **Size and quality:** OK — one read, no migration.
- **Risk:** OK — `normal` per D-06-01 item 3.
