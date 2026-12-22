---
artifact_type: specification_review
story: US-06-04-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T18:56:04Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-04-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-04-api — Spec review

## Verdict

PASS — both blocking findings of v1 are fixed, the fixes broke nothing next to them, and no new
blocking issue was found; one judgement (F4) is left to the human.

## Previous findings

| #   | v1 severity  | Status   | Evidence in spec v2                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | AC-6 orders `401` (guard) → `400` (pipe) → `404`/`403` → `422` → `409 week_finalized` → eligibility → `409 stale_write`, and says `401`/`400` are unchanged from US-06-02-api AC-2, AC-6. Matches the controller (`@UseGuards(SessionGuard)`, global pipe) and D-06-14.                                                                                                                                         |
| F2  | blocking     | resolved | Race file now overlaps both sides for finalize and each Goal/Project change: (1) confirm paused in `createFirst` holding its `FOR SHARE` locks while the change waits; (2) change held uncommitted on a held connection (as `uncommitted` in `goal-references.race.int-spec.ts`) while the confirm waits at `assertOpen` / `lockForPlan`, then refused after `COMMIT`. This proves R4 and ADR-014 under a wait. |
| F3  | non-blocking | resolved | e2e row sets the clock one week on before `weekCaller` signs in (pattern 03).                                                                                                                                                                                                                                                                                                                                   |
| F4  | non-blocking | open     | Kept option (a); recorded under Open points for the human. Unchanged below.                                                                                                                                                                                                                                                                                                                                     |

## Findings

| #   | Severity     | Area | Spec location                    | Finding                                                                                                                                                                                                                                                            | Fix                                                                    |
| --- | ------------ | ---- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| F4  | non-blocking | Size | Domain rules → `focus` / `goals` | Two types with the same three values: `GoalIneligibility` (focus domain) and `GoalRefusal` (goals contract). (a) keep both — the focus domain stays free of another module's contract; (b) `PlanGoalsNotEligibleError` in `focus/application` using `GoalRefusal`. | Human's choice at `HUMAN_SPEC_APPROVAL`; (a) is acceptable as written. |

## Checked

- Coverage: story AC-1..AC-4, C1, D-06-14 and every Spec-checklist item are in AC-1..AC-6 and
  Tests (order, two `422` codes, `409 week_finalized` mapping, all-Goals `fieldErrors`, carried =
  new, nothing stored incl. week row, OpenAPI, the `goal-references.spec.ts` C1 test, two race
  tests). OK.
- Testability: each AC has its unit/int/e2e rows; race rows now race (F2). OK.
- Context: every Sources quote met or Out of scope; quotes verified in v1 against source (BR-020
  incl. D40, BR-022, WF-AC-02/03/05/25/27/28) and D-06-14 re-read in `decisions.md` — the spec's
  order and codes match it. OK.
- Faithfulness: nothing beyond story, D-06-14, C1, ADR-008/011/014. OK.
- Boundaries: range in `focus` via `WeekCalendar.positionOf` (reads history, writes no week row —
  re-verified in `week-calendar.ts`) + `PlanningRange`/`isPlannable` (D-06-08); `assertOpen` locks
  `FOR SHARE` then checks finalized (`week-lock.ts`); eligibility from `lockForPlan`'s locked
  reads; one `goals` contract method changes; no cycle. OK.
- Security: authorization unchanged and first (ADR-011); body `{ code, fieldErrors }` only. OK.
- Contract: no shared vectors (state rules, no web form mirrors them). OK.
- Conventions: none new; statuses follow ADR-008/ADR-014 and existing `409` codes. OK.
- Size and quality: small; F4 only.
- Risk: `normal` matches story and D-06-01 item 2. OK.
