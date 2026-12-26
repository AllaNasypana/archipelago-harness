---
artifact_type: clarification
story: US-08-10-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-26T19:48:08Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-10-api/story.md, version: 2 }
---

# US-08-10-api — Clarification

## Questions

### Q1 [data] — A finalized week with no kept names

- **Status:** answered
- **Question:** What does the review show for a finalized week for which no names were kept?
- **Why it matters:** Finalize cannot make such a week after this story; it exists only in local data
  (weeks finalized since US-08-08-api, and weeks finalized by SQL in tests and in step P-13 of
  `docs/runbooks/keyboard-verification.md`). The answer decides whether the code has a second path
  and what those tests must seed.
- **Recommended:** No special path: a Goal without its kept values is a broken invariant and the
  review answers `500 internal_error`, as a missing Goal does today. A fallback to live names would
  hide a real loss of kept data.
- **Answer:** "yes"
- **Decision:** No fallback: the review of a finalized week reads only kept values; a Goal of it
  without kept values is a broken invariant and answers `500 internal_error`. Tests that finalize by
  SQL seed kept values or finalize through the application.

### Q2 [terminology] — D-08-16 "reflections writes nothing"

- **Status:** answered
- **Question:** D-08-16 says that in the finalization transaction `reflections` writes nothing. May it
  be read as "nothing to the answers", so that `reflections` stores the kept names there?
- **Why it matters:** D-08-16 names this story under Affects and the module map repeats the sentence;
  taken literally it forbids what D-08-02 and D-08-17 ask of this story.
- **Recommended:** Yes. The title of D-08-16 speaks of the answers, ADR-014 lets the workflow store
  through `reflections`, and D-08-09 expects a table for the kept review. The module map rows
  `reflections` and `week-finalization` are corrected at acceptance.
- **Answer:** "yes"
- **Decision:** D-08-16 means "nothing to the answers": `reflections` stores the kept names and
  states in the finalization transaction, through its contract.

## Decisions

- D-08-18 (Q1, Q2): `reflections` stores the kept names and states in the finalization transaction;
  the review of a finalized week reads only kept values and answers `500 internal_error` for a Goal
  without them — recorded in the epic's decisions.md.

## Assumptions

- None.

## Out of scope

- A fallback to live names for a finalized week without kept values (Q1).
- The Dashboard and Weekly Focus: names and states stay live there (D-06-03, AD-AC-54).
- Keeping priority, description, deadline or live progress: the review does not show them (R5).
- Backfilling kept values for weeks finalized locally before this story.

## Needs an ADR

- None.

## Spec checklist

- No endpoint and no response field is added (R11): `GET` of the week review and Finalize keep their
  contracts; `reviewVersion` of a finalized week stays equal after any later change.
- Persistence: the `reflections` table of kept values, keyed by Workspace and week, with what is kept
  per Goal (name, completed, archived, Project id, name, archived); `workspace_id` with the composite
  foreign key rule (ADR-011), the revision trigger, an `id` column, `cleanIdentity()` and
  `move-test-account-back.ts` (pattern 06, D-08-09).
- The write: in the `week-finalization` Unit of Work, only on the path where the week was not yet
  finalized, with the very values `WeekConfirmation.assertCurrent` compared (D-08-17); a repeated
  Finalize writes nothing (ADR-016 §4); a failure after the write leaves the week Pending and
  nothing kept (WR-AC-32).
- The read: `WeekReview` of a finalized week takes names and states from the kept values in every
  place a Goal is shown; a pending week reads them live (AC-3); a missing kept value is
  `500 internal_error` (D-08-18). `WeekAttention.of` is unchanged for the Dashboard and
  `GET /analytics/weeks/{week}/attention`.
- Module boundaries: the kept values pass through the `reflections` contract; the lock order of
  ADR-014 holds.
- Tests: each Goal and Project operation of AC-1 and AC-2 against a finalized week (review and
  answers equal, `reviewVersion` included); AC-3; AC-4 across review, save and Finalize; the existing
  tests that finalize by SQL and the "changes no … row" test of `reflections-week-finalize.e2e-spec.ts`
  adjusted to the new table.
- The module map rows `reflections` and `week-finalization` to correct at acceptance.

## Story changes

Edits to story.md, applied after confirmation; the ACs are unchanged:

- `epic_refs`: add D-08-17 and D-08-18.
- Note "For CLARIFICATION, together with US-08-09-api: …" changed to: "A name or state changed after
  the review the user confirmed refuses the finalization (D-08-17, US-08-09-api); this story keeps
  the very values that were compared."
- Note "Weeks finalized by a developer … local data only." changed to: "A finalized week with no
  kept names exists only in local data (finalized between US-08-08-api and this story, or by SQL):
  its review answers `500 internal_error`, with no fallback to live names (D-08-18)."
- Note added: "`reflections` stores the kept names and states in the finalization transaction;
  D-08-16 speaks of the answers only (D-08-18)."
