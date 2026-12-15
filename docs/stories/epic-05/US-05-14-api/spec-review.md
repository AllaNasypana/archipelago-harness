---
artifact_type: specification_review
story: US-05-14-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-14T16:04:33Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-14-api — Specification review

## Verdict

PASS — both blocking findings of version 1 are fixed, the fixes broke nothing next to them, and
the spec stays faithful to D-05-16, D-05-26 and D-05-27.

## Previous findings

| #   | Status              | Where fixed                                                                                                                                                                                                                                                       |
| --- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved            | Tests made wrong → "Added (AC-3)": new `lockForExisting` `it.each` case Project archived + Goal Completed → `GoalProjectArchivedError`, no history read; mapped under Test levels → AC-3. Mirrors the existing `lockForNew` case (`goal-references.spec.ts:108`). |
| F2  | resolved            | Test levels → AC-4 maps the rewritten Completed-then-Reopened unit/int cases: `422` side ("revalidates…", "refuses a Completed Goal on a date it was Completed all day…"), `200` side, and Delete date null.                                                      |
| F3  | open (non-blocking) | Carried to Open points for REVIEW's Promote list; owner's choice, unchanged below.                                                                                                                                                                                |

## Findings

| #   | Severity     | Area        | Spec location                                                   | Finding                                                                                                                                                                                                                                                                                                    | Fix                                                                                                                                                                                               |
| --- | ------------ | ----------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F3  | non-blocking | Context     | Open points (module map)                                        | The module map `goals` line describes `summariesOf` as "id, name, archived"; D-05-27 adds `completed`, which C1 does not name.                                                                                                                                                                             | Owner's choice: add it to REVIEW's Promote list with the C1 set, or leave it to the code.                                                                                                         |
| F4  | non-blocking | Testability | Tests made wrong → `goal-references.int-spec.ts` date-null case | The int case "runs no date check for date null: a Completed Goal with no Active day in its history is accepted" is to be rewritten "with a Goal Completed then Reopened". A Reopened Goal has Active spans, so a date check would accept it too: the case no longer proves that date null skips the check. | Planning may instead give an Active Goal a history that a date check would refuse (an archived span, as the unit "runs no date check for date null" does). Test-design choice, not a spec defect. |

## Checked

- Coverage: OK — story AC-1..AC-5, D-05-26, D-05-27, C1 and every Spec-checklist item (refusal
  orders, JSDoc of `lockForExisting` / `DeleteContribution` / `UpdateContribution`, race (b)
  inverted, revision not bumped, OpenAPI `409` descriptions, regenerated client, tests made wrong
  named, Promote list) are in the spec.
- Testability: OK (F4 non-blocking). Every AC-3 precedence pair now has a named test; the e2e
  `goal_completed` over `goal_not_active_on_date` is feasible like the existing "goal_archived
  wins over goal_not_active_on_date" (`contributions-update.e2e-spec.ts:590`).
- Context: OK — re-verified against source: D-05-16 (epic-05 `decisions.md`:273), D-05-26 (:414),
  D-05-27 (:426), BR-014 incl. (cont., D24) (BRD:215). The D24 conflict is known Drift, decided by
  D-05-16 and owned by C1; nothing else next to them binds the story.
- Faithfulness: OK — nothing beyond D-05-16/26/27; Create unchanged (CON-AC-15, D-04-24).
- Boundaries: OK — `contributions` → `goals` contracts only; `GoalSummary` a plain read model; no
  Prisma type in DTOs; `app` schema; no workflow needed.
- Security: OK — authorization unchanged and stated (ADR-011); `404`/`403` precede lifecycle
  refusals; no new logging.
- Contract: OK — `ContributionGoalDto.completed` required; `toApiError` already maps
  `GoalCompletedError`; no shared vectors (ADR-004, R8).
- Conventions: OK — ADR-008, ADR-011, ADR-012, ADR-016 followed.
- Size and quality: OK — small; code claims re-checked (`lock(ref, refuseCompleted, tx)` at
  `goal-references.ts:118`, Completed check after both archived checks; race (b) waits on the lock
  then expects acceptance; `summariesOf` reads no `status`).
- Risk: OK — `high`, two backend modules (`goals`, `contributions`).
