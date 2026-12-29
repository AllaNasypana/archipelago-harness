---
artifact_type: clarification
story: US-08-09-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T12:10:24Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
---

# US-08-09-api — Clarification

## Questions

### Q1 [rules] — What the confirmation is compared with

- **Status:** answered
- **Question:** Does the confirmation compare what the page shows, or every change of the records
  behind it?
- **Why it matters:** BR-029 and epic D22 say a change of the week's Contributions; epic D32 says a
  relevant change; D-08-05 says the week as the page shows it. Three cases depend on it: an edit of
  only a Contribution's note; edits that cancel out (30 + 30 minutes become one of 60, same Goal and
  day); a change undone before Finalize. It decides between a value derived from the review and a
  stored counter that every writer of the week raises.
- **Recommended:** What the page shows (D-08-05): all three cases finalize. No migration, no change
  in the writers. AC-1 and AC-3 then mean a change of Goal, date or duration; in AC-2 the old
  confirmation is refused only while the week still differs from it. The answers are the exception:
  every save counts, through their `version` (BR-029 "draft revision").
- **Answer:** "What the page shows (Recommended)"
- **Decision:** The confirmation is compared with the review as the page shows it, derived from the
  values the review returns, plus the `version` of the answers. A change the review does not show
  (a Contribution's note), changes that cancel out and a change undone before Finalize do not
  refuse. No stored per-week counter, no migration, no change in the writers.

### Q2 [rules] — Names and states of Goals and Projects

- **Status:** answered
- **Question:** Does a new name or state (completed, archived) of a Goal or Project in the review,
  made after the user read it, refuse the finalization?
- **Why it matters:** BR-029, D32 and the approved conflict banner name only Contributions,
  progress, plan and answers. The page shows names and states, and US-08-10-api keeps them for good
  (D-08-02). The answer also binds US-08-10-api.
- **Recommended:** Yes: otherwise a name or state the user never saw is kept forever, and the rule
  stays "what the page shows". Cost: completing a Goal in another tab asks for one more
  confirmation; the banner text of US-08-10-web should mention Goals and Projects.
- **Answer:** "Yes, it counts (Recommended)"
- **Decision:** A new name or state of a Goal or Project shown in the review refuses the
  finalization like any other shown change. These writers do not take the week lock and need not:
  a change committed after the comparison read the Goal counts as made after the finalization,
  provided US-08-10-api keeps the values that were compared (D-08-17).

### Q3 [validation] — Confirmation required in every call

- **Status:** answered
- **Question:** Is the confirmation required in every call, a repeat included?
- **Why it matters:** US-08-08-api accepts a call without a body and finalizes whatever is stored.
- **Recommended:** Yes. Missing or malformed is `400 validation_failed`, also for a finalized
  week; well-formed but not matching is the `409`.
- **Answer:** "Yes, always required (Recommended)"
- **Decision:** Every Finalize call carries the confirmation. Missing or malformed is
  `400 validation_failed`, also on a finalized week; well-formed but out of date is the `409` on
  an open week and `200` on a finalized one (ADR-016 §4).

## Decisions

- D-08-17 (Q1, Q2): the confirmation covers the week as the page shows it, names and states of
  Goals and Projects included; every save of the answers counts — recorded in the epic's
  decisions.md.
- C1 (Q3): the confirmation is required in every call; missing or malformed is
  `400 validation_failed`, also on a finalized week.

## Assumptions

- None.

## Out of scope

- Keeping the confirmed names, states and figures for good (US-08-10-api).
- The conflict banner and its text (US-08-10-web).
- A stored per-week counter, a migration, any change in the writers of the week.

## Needs an ADR

- None.

## Spec checklist

- The request body of Finalize: the confirmation, its fields, form and validation; `400` when
  missing or malformed, also on a finalized week (C1); the order of the answers (context R11).
- Which responses carry the confirmation: the version of the review from the review read, derived
  from the values that same response returns (context R8), and the draft `version` from the
  answers read (D-08-14).
- What the version of the review covers (D-08-17): attention of both plan versions, Goal progress,
  time by Goal and day, week status, names and states of the Goals and Projects shown; what it
  leaves out (a Contribution's note).
- The `409` of its own code, distinct from `stale_write` and `week_finalized`; no list of what
  changed; the week stays pending and the week row a refused call created is rolled back.
- The comparison inside the Unit of Work, after the week lock, reusing the review read through the
  `reflections` contract, with no second copy of it.
- The races through the real workflow: Contribution create, edit, delete and cross-week move;
  progress update around the end of the week; draft save. No Progress Event changed by Finalize.
- The changed contract of US-08-08-api: OpenAPI, the e2e and integration tests that become wrong,
  the regenerated `packages/api-client`.
- No log line carries the confirmation or the answers (NFR-004).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given something the review shows changed since the review the user confirmed —
  the Goal, date or duration of a Contribution, the progress or plan state of the week, a name or
  state of a Goal or Project — or the draft was saved, when the week is finalized, then it is
  refused with its own `409` code, stays pending and nothing is stored. _(WR-AC-31, 44; EPIC-08
  D32; D-08-17)_
- AC-2 changed to: Given that refusal, when the review is read again and confirmed, then the week
  is finalized; the old confirmation is refused for as long as the week differs from it.
  _(WR-AC-45; D-08-17)_
- AC-3 changed to: Given a Contribution added, deleted, moved into or out of the week, or edited in
  its Goal, date or duration at the same moment, then either the change is stored and Finalize is
  refused, or the week is finalized and the change is refused. _(WR-AC-29; CON-AC-41; D-04-10)_
- Note "For CLARIFICATION: …" replaced by: A change the review does not show (a Contribution's
  note), changes that cancel out and a change undone before Finalize do not refuse; a new name or
  state of a Goal or Project does (D-08-17).
- Note added: Every call carries the confirmation; a missing or malformed one is
  `400 validation_failed`, also on a finalized week.
- `epic_refs`: D-08-17 added.
