---
artifact_type: clarification
story: US-05-14-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T16:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-14-api/story.md, version: 2 }
---

# US-05-14-api — Clarification

The human vetoed none of the repository answers R1–R9 in `context.md`.

## Questions

### Q1 [errors] — Place of `goal_completed` in the Edit and Delete refusal orders

- **Status:** answered
- **Question:** Where does `409 goal_completed` sit in the Edit and Delete refusal orders?
- **Why it matters:** AC-3 needs one answer when a Completed Goal is also archived, its Project is
  archived, or its week is finalized; tests pin the order.
- **Recommended:** The D-04-20 slot, as Create. Edit: `… week_finalized → project_archived →
goal_archived → goal_completed → goal_not_active_on_date → stale_write`. Delete: `…
week_finalized → project_archived → goal_archived → goal_completed → conditional delete`.
  `lockForExisting` refuses Completed exactly like `lockForNew`; no new code path.
- **Answer:** "D-04-20 slot (Recommended)"
- **Decision:** D-05-26: `goal_completed` comes after `goal_archived` and before
  `goal_not_active_on_date` (Edit) / the conditional delete (Delete); `stale_write` stays last.

### Q2 [response] — Shape of the AC-5 field

- **Status:** answered
- **Question:** `completed: boolean` or `status: 'active' | 'completed'` on `ContributionGoalDto`?
- **Why it matters:** US-05-17/18/19-web read it; DTO, OpenAPI and the generated client fix it.
- **Recommended:** `completed: boolean`, required, next to `archived`; `GoalSummary` gets the same
  field, read in the same query.
- **Answer:** "completed: boolean (Recommended)"
- **Decision:** D-05-27: required `completed: boolean` on `ContributionGoalDto` and `GoalSummary`.

### Q3 [scope] — What the D-05-16 amendment covers

- **Status:** answered
- **Question:** Confirm the amendment is promoted at this story's HUMAN_ACCEPTANCE (D-05-16) and also
  covers the D24 wording in epic-04 D-04-20 and D-04-31 and the module map `goals` line
  ("Completed (new only)").
- **Why it matters:** until then every later CONTEXT of the epic meets the same conflict; REVIEW's
  Promote list needs the full set.
- **Recommended:** Yes, all at HUMAN_ACCEPTANCE, the module map line included.
- **Answer:** "Yes, all at acceptance (Recommended)"
- **Decision:** C1: REVIEW's Promote list carries the full amendment, applied at HUMAN_ACCEPTANCE.

## Decisions

- D-05-26 (Q1): `goal_completed` in the D-04-20 slot of the Edit and Delete refusal orders.
- D-05-27 (Q2): `completed: boolean`, required, on the list row's Goal.
- C1 (Q3): the D-05-16 amendment is promoted at HUMAN_ACCEPTANCE and covers BRD BR-014 (cont.,
  D24), BRD §8.6 D24, FR-024, FR-025; EPIC-04 §3 Edit and Delete, CON-AC-26 (or a new AC),
  Q-04-2, §13 item 6, revision log; epic-04 `decisions.md` D-04-20 "(creating only, BR-014 D24)"
  and D-04-31 "a Completed Goal does not block"; the module map `goals` line "Completed (new
  only)". Until then the conflict with the BRD is known and accepted (D-05-16 is the owner's
  decision).

## Assumptions

- None.

## Out of scope

- Web display of the Completed state and the refusal message (US-05-17/18/19-web, D-05-25).
- Create Contribution: its Completed refusal and its repeat-`200` (D-04-24) are unchanged.
- Shared validation vectors: a lifecycle refusal is not a validation rule (ADR-004).
- Editing `docs/product/`, `docs/epics/` before acceptance: no stage writes them.

## Needs an ADR

- None.

## Spec checklist

- Edit (`PATCH`) and Delete Contribution: the full refusal orders of D-05-26, with
  `409 goal_completed` in the D-04-20 slot; one refusal answered when several apply (archived wins
  over Completed; finalized week wins over both).
- `GoalReferences.lockForExisting` refuses a Completed Goal like `lockForNew`; JSDoc of
  `lockForExisting`, `DeleteContribution` and `UpdateContribution` updated.
- Race: a Complete committed before the edit/delete is seen under the `goals` lock (`FOR SHARE`);
  `goal-references.race.int-spec.ts` (b) inverted.
- Reopen lifts the refusal (AC-4); Create's refusal unchanged.
- A refused Edit or Delete writes nothing and does not bump the Workspace revision.
- `ContributionGoalDto.completed: boolean` (required), `GoalSummary.completed`,
  `GoalRepository.summariesOf` reads Goal status in the same query; OpenAPI `@ApiConflictResponse`
  of `update` and `remove` list `goal_completed`; client regenerated.
- The existing tests `context.md` lists as made wrong by D-05-16, each named as changed by
  D-05-16 (not silent edits); `goals-progress-independence` keeps its §2.1 rule 9 intent with a
  new setup.
- Promote list for REVIEW: the C1 amendment set.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given a Contribution whose Goal is Completed and whose week is finalized, or
  whose Goal or Project is archived as well, when I edit or delete it, then exactly one refusal is
  answered, in the order of D-05-26 (`week_finalized` → `project_archived` → `goal_archived` →
  `goal_completed`), and a Goal Completed by a request that commits first is seen under the
  existing `goals` lock. _(BR-014, BR-015; EPIC-04 CON-AC-40, CON-AC-41; NFR-003; D-05-26)_
- AC-5 changed to: Given the Contributions list, then each row's Goal carries a required
  `completed: boolean` next to `archived`, the Project's `archived` and `weekFinalized` it already
  has, and the regenerated client carries the field. _(EPIC-04 CON-AC-33; D-05-16, D-05-27)_
- AC-1 and AC-2: "the Completed-Goal refusal code" → "`409 goal_completed`".
- `epic_refs` += D-05-26, D-05-27.
- Notes: the refusal code is `goal_completed` (R1); the amendment is promoted at HUMAN_ACCEPTANCE
  with the full set of C1.
