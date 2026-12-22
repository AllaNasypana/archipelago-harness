---
artifact_type: clarification
story: US-06-21-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-19T08:40:38Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
---

# US-06-21-api — Clarification

## Questions

### Q2 [rules] — Every week after the action, or only the newly marked ones

- **Status:** answered
- **Question:** Are the weeks named (a) every current or future week where the Goal is a cause after
  the action, or (b) only those where it becomes a cause because of the action?
- **Why it matters:** The rule is called once (after) or twice (before and after); the ACs and tests of
  a Goal that is already inactive differ.
- **Recommended:** (a): one call of the shared rule, as the story and FR-015/FR-020 say.
- **Answer:** "All after the action (Recommended)"
- **Decision:** Every current or future week whose Current Plan has the Goal as a cause after the
  action is named, also when the Goal already was one before it.

### Q1 [errors] — Unknown or foreign Project / Goal

- **Status:** answered
- **Question:** Is AC-4 ("refused as not found") reworded to ADR-011: `404` for an unknown ID, `403`
  for another Workspace's?
- **Why it matters:** The e2e of AC-4 and the web error mapping (US-06-21-web, US-06-22-web).
- **Recommended:** Yes: ADR-011 is Accepted and the Expected read (D-06-15) already does it.
- **Answer:** "Yes, follow ADR-011 (Recommended)"
- **Decision:** `404 project_not_found` / `404 goal_not_found` for an unknown ID, `403 forbidden` for
  another Workspace's; AC-4 is reworded.

### Q3 [rules] — A read for an action that would be refused or change nothing

- **Status:** answered
- **Question:** What do the reads answer for an archived Project or Goal, a Goal of an archived
  Project, or a completion of a Goal that is Completed or below 100%?
- **Why it matters:** Refusal codes in the spec and their tests.
- **Recommended:** No lifecycle refusal (as D-06-15); an archived Project counts 0 Goals. The action
  keeps its own refusals.
- **Answer:** "Answer anyway (Recommended)"
- **Decision:** The reads refuse nothing for the lifecycle state; they answer from the facts after the
  action, and an archived Project counts 0 Goals.

### Q4 [dependencies] — A checked Project read without a lock

- **Status:** answered
- **Question:** Does `ProjectReferences` gain a no-lock `404`/`403` read, called by the new
  `GoalReferences` read?
- **Why it matters:** The contract of a second module (`projects`) changes, in the allowed direction.
- **Recommended:** Yes: `lockForNewChild` would take a lock this read must not take (D45).
- **Answer:** "Yes, add it (Recommended)"
- **Decision:** `ProjectReferences` gains a checked read without a lock, called by a new
  `GoalReferences` read of the Project's Goals that are not archived.

### Q5 [response] — Routes and body

- **Status:** answered
- **Question:** One read per action in `focus`, with `weeks: [{ weekStart, weekEnd }]`, `goalCount` only
  for the Project and `staysInCurrentWeek` only for the completion?
- **Why it matters:** The OpenAPI client the two web stories call.
- **Recommended:** Yes: `GET /focus/impact/project-archive/{projectId}`, `/goal-archive/{goalId}`,
  `/goal-completion/{goalId}`; `weekEnd` because the web computes no week boundary (ADR-014).
- **Answer:** "One read per action (Recommended)"
- **Decision:** Three reads in `focus` with the routes above; `weeks: [{ weekStart, weekEnd }]` ascending,
  `goalCount` only for the Project, `staysInCurrentWeek` only for the completion.

## Decisions

- D-06-31 (Q2): every week with the Goal as a cause after the action is named — recorded in the
  epic's decisions.md.
- C1 (Q1): `404` for an unknown ID, `403` for another Workspace's (ADR-011).
- C2 (Q3): no refusal for the state of the Goal or Project; an archived Project counts 0 Goals.
- C3 (Q4): a new no-lock checked read on `ProjectReferences`, used by a new `GoalReferences` read.
- C4 (Q5): one read per action; the weeks are not paged (at most 5, BRD D40).

## Assumptions

- A1 (Q3): completing an already Completed Goal changes nothing (ADR-016 §4), so that read keeps its
  recorded completion instead of taking "now" as a new one.

## Out of scope

- The dialogs and their texts: US-06-21-web, US-06-22-web.
- The archive of a Project's Goals itself: US-06-22-api. This read already describes it.
- Any change to the archive and complete actions, their refusals, locks or `version`.

## Needs an ADR

- None.

## Spec checklist

- Three endpoints: routes, session guard, `Cache-Control: no-store`, body fields, `400` for a malformed
  ID, `404` / `403` (C1), no `409` (C2).
- How the Goals' facts after each action are built and passed to the one rule of US-06-20-api; no copy
  of the rule.
- Cases: completed this week then archived, reopened then archived (D-06-30), completed before the
  week then archived (D-06-31), an already Completed Goal (A1), an archived Project, no plans.
- `goalCount` counts every Goal not archived yet, also those in no plan.
- Current and future weeks only, Current Plan only, each week's own timezone; nothing written, no week
  row created.
- The new contract reads in `goals` and `projects`, both scoped to the Workspace.
- OpenAPI and the generated client.

## Story changes

- AC-2, added at the end: a week is named also when the Goal already was a cause there before the
  archive. (D-06-31)
- AC-4 changed to: Given nothing applies, then the count is 0 and no week is named; past weeks are
  never named; the read changes nothing and refuses nothing for the state of the Project or Goal; an
  unknown Project or Goal is refused as not found, one of another Workspace as forbidden.
- Notes, added: the `projects` contract gains a checked read without a lock.
- `epic_refs`: D-06-31 added.
