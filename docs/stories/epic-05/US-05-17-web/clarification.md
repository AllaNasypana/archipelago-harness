---
artifact_type: clarification
story: US-05-17-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-14T20:05:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
---

# US-05-17-web — Clarification

## Questions

### Q1 [design] — Reason and action of a Completed-Goal row (D-05-25)

- **Status:** answered
- **Question:** What does a Completed-Goal row show as its reason, and does it get an action?
  (a) a `LockBadge` "Goal completed" (as "Goal archived"), no action; (b) the Goals feature's
  Completed `badge-info` with the check icon, no action; (c) a badge plus a **Reopen Goal**
  button in the row, as archived rows have Restore.
- **Why it matters:** decides the badge component, the `en`/`uk` keys, and whether the list needs
  a new mutation (Reopen through BFF, owned by `goals`) with its pending, error and focus rules.
  (a) departs from README → Badges, Goal statuses ("Completed `badge-info` with a check icon").
- **Recommended:** (b) without an action; Reopen keeps its confirmation and flow on Goal Details,
  reached through the Goal name link.
- **Answer:** "Completed badge, no action (Recommended)"
- **Decision:** D-05-25 — the row shows the Goal status badge Completed (`badge-info`, check
  icon), no Edit, no Delete, no row action.

### Q2 [design] — One badge or several for a row with more than one reason (AC-4)

- **Status:** answered
- **Question:** For a row that is Completed and also finalized or archived, is "one set of
  reasons" one badge (the strongest reason) or several badges in a fixed order? Which order?
- **Why it matters:** `contributionRestriction` returns one kind and the row shows one badge;
  several badges change its type and the table row.
- **Recommended:** one badge, by the api's refusal order (D-05-26): finalized > project archived /
  both archived > goal archived > goal completed; archived keeps Restore (Project first,
  CON-AC-27); finalized has none (CON-AC-28).
- **Answer:** "One badge, strongest (Recommended)"
- **Decision:** D-05-25 — one badge per row: Finalized > Project archived / both > Goal archived >
  Completed; Restore unchanged.

### Q3 [copy] — Completed text in the Edit and Delete locked states

- **Status:** answered
- **Question:** The locked texts ("Its week was finalized, or its goal or project was archived.")
  lack Completed. (a) widen the one sentence; (b) a text per refusal, Completed naming Reopen.
- **Why it matters:** (b) makes `not_editable` / `not_deletable` carry a reason and adds keys per
  dialog; (a) changes two strings only.
- **Recommended:** (b) for Completed only; other codes keep today's text.
- **Answer:** "Own Completed text (Recommended)"
- **Decision:** C1 — `goal_completed` gets its own locked text in each dialog that names Reopen
  (e.g. "Its goal was completed. Reopen the goal to change it."); the other refusals keep today's
  text.

### Q4 [design] — Waive "mockup first" (D-05-21 item 4)

- **Status:** answered
- **Question:** The mockups were not updated: waive "mockup first" for this story as for D-05-13 /
  D-05-14, the owner updating `docs/design/` later?
- **Recommended:** waive; the spec draws from the answers to Q1–Q3.
- **Answer:** "Waive, update design later (Recommended)"
- **Decision:** C2 — "mockup first" is waived for this story; the spec draws the Completed row and
  the dialog states from D-05-25 and C1. The owner's design update (D-05-21 item 4) stays an open
  owner action.

## Decisions

- D-05-25 (Q1, Q2): a Completed-Goal row shows the Goal status badge Completed (`badge-info`, check
  icon), no Edit, no Delete, no row action; one badge per row in the order Finalized > Project
  archived / both > Goal archived > Completed; Restore unchanged — recorded in the epic's
  decisions.md (v18).
- C1 (Q3): a Completed-specific locked text in the Edit and Delete dialogs that names Reopen; other
  refusals keep today's text.
- C2 (Q4): "mockup first" waived for this story.

## Assumptions

- A1 (Q3): the exact `en` wording is proposed by the spec (the example in C1 is a direction, not
  the final copy); the `uk` wording is proposed by the spec and confirmed at HUMAN_ACCEPTANCE.
- A2 (Q2): the one-badge order follows D-05-26, so the badge names the same reason the server would
  refuse with first.

## Out of scope

- A Reopen Goal action on the Contributions List (D-05-25).
- Goal Details row actions and restrictions (US-05-18-web, US-05-19-web; they reuse this story's
  restriction).
- Create Contribution: `goal_completed` stays a `goalId` field error (CON-AC-15, R7).
- Updating `docs/design/` (owner action, D-05-21 item 4) and the BRD / EPIC-04 amendment for
  D-05-16 (owner action, Drift in context.md).

## Needs an ADR

- None.

## Spec checklist

- Adapter: `ContributionRow.goal.completed` mapped and guarded in `list-contributions.ts`.
- `updateContribution` / `deleteContribution` `expected` gain `[409, 'goal_completed']`; BFF route
  passes it through (route-handler tests).
- `isEditableContribution` reads `goal.completed` (row actions, `toReloadedRow`).
- `contributionRestriction` gains a Completed kind at the lowest priority (D-05-25 order), with a
  unit test per combination, including Completed + finalized and Completed + archived.
- Row component: the Completed badge (reuse the Goals `GoalStatusBadge` through
  `features/goals/index.ts` or move it to `components/ui`, per web AGENTS rules); no action;
  Restore unchanged for archived rows.
- Edit outcome `not_editable` and Delete outcome `not_deletable` carry the refusal reason; the
  locked state shows the Completed text for `goal_completed`, today's text otherwise; focus as
  today (Close / Cancel).
- `en` + `uk` keys for the Completed locked texts (both dialogs) and the row badge label, with the
  string specs updated.
- Reopen lifts the lock after a re-read (`completed: false` → Edit and Delete again).
- Accessibility: badge label carries the meaning (not color alone, NFR-005).
- Mockups waived (C2): states described in the spec instead.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a row whose Goal is Completed, then it has no Edit and no Delete and shows
  the Goal status badge Completed under the Goal, with no row action; a row whose Goal is reopened
  has Edit and Delete again. _(D-05-16; D-05-25; EPIC-04 CON-AC-18, CON-AC-26, CON-AC-33)_
- AC-2 changed to: … then the dialog shows the "No longer editable" state (one warning, fields
  disabled, Close only) with the Completed text that names Reopen; other refusals keep today's
  text. _(D-05-16; C1; EPIC-04 CON-AC-32; design README → EPIC-04 → Edit)_
- AC-3 changed to: … then the dialog shows the refusal inside it with the Completed text that names
  Reopen, and the row stays. _(D-05-16; C1; EPIC-04 CON-AC-32; FR-049)_
- AC-4 changed to: Given a row that is Completed and also finalized or archived, then it shows one
  badge, the first of Finalized, Project archived (or both), Goal archived, Completed, and an
  archived row keeps its Restore action as today. _(D-05-25; D-05-26; EPIC-04 CON-AC-26,
  CON-AC-27, CON-AC-28)_
- UI line: add "Mockup first waived (C2); the Completed row and texts follow D-05-25 and C1."
- Notes: replace "Before this story starts … unless the design update answers it." with "D-05-25
  decided at CLARIFICATION; the design update (D-05-21 item 4) and the D-05-16 amendment of the
  product documents remain owner actions."
