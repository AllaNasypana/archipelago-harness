---
artifact_type: specification_review
story: US-06-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T14:45:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-02-api — Specification review

## Verdict

PASS. Spec v2 fixes both blocking findings of v1 (F1, F2) and the fixes break nothing next to
them. F3 is still open as a choice for the human.

## Previous findings

| #   | Status       | Where fixed in spec v2                                                                                                                                                                                                                                  |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved     | AC-4 adds the Workspace clause. The repository int row (`createFirst` for B's `W` → version 1, A's rows unchanged) and the e2e row (B → `201`, A's rows unchanged) can fail a uniqueness or pre-check on `week_start` alone.                            |
| F2  | resolved     | AC-1 states that request order holds even when it is not ascending `goalId` order. Tests sorts three IDs as `a < b < c`, so it does not rely on insert timing. The int and e2e rows send `[c, a, b]` and assert the response order and each `position`. |
| F3  | open (human) | Option (a) kept and recorded under Open points. It needs a judgement, so it does not block.                                                                                                                                                             |
| F4  | resolved     | The e2e row says that the `week` cases send a valid body.                                                                                                                                                                                               |
| F5  | resolved     | Persistence names the two schema-only back-relations on `Goal`.                                                                                                                                                                                         |
| F6  | resolved     | The `goal-references.spec.ts` row adds a Goal under an archived Project and expects it not to be refused (C1).                                                                                                                                          |

## Findings

| #   | Severity     | Area       | Spec location         | Finding                                                                                                                                                                                            | Fix                                                                                                                                             |
| --- | ------------ | ---------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| F3  | non-blocking | Boundaries | `goals` `lockForPlan` | Carried over from v1. `lockForPlan` trusts the `projectId` of the caller's `GoalRef`s. This is safe only because a Goal never changes Project. R4 describes `goals` resolving the Projects itself. | (a) keep it, as the spec does; (b) take `goalIds` + `caller` and resolve, lock and compare inside `goals`, as `lock()` does. The human chooses. |

## Checked

- **Coverage:** Story AC-1…AC-5, D-06-09…12, C1–C3 and every Spec-checklist item are covered. AC-6 adds `401` and the week checks (R11). OK.
- **Testability:** The v2 clauses can each be observed and each has its own int and e2e row. F1, F2 and F4 are resolved. OK.
- **Context:** The other inputs did not change since v1 (story v2, context v1, clarification v1, dependency spec v2). The quote checks of v1 still hold: BR-019, BR-020 (D40, D41), ADR-011 Tests, ADR-012 and D-06-09…12. OK.
- **Faithfulness:** The Workspace clause follows NFR-002 and ADR-011. The order clause follows D41 and D-06-11. Nothing new is added. OK.
- **Boundaries:** v2 does not change them. F3 is still open (non-blocking).
- **Security:** Workspace scoping of the plan is now tested (F1). Authorization is unchanged. OK.
- **Contract:** `weeklyPlanVectors` and the OpenAPI regeneration are unchanged. OK.
- **Concurrency:** Unchanged from v1. OK.
- **Design (web), Ops:** N/A.
- **Conventions:** Nothing new. OK.
- **Size and quality:** Still one endpoint and four tables. OK.
- **Risk:** `high` = D-06-01. OK.
