---
artifact_type: clarification
story: US-08-14-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T16:53:24Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-14-api/story.md, version: 2 }
---

# US-08-14-api — Clarification

## Questions

### Q1 [response] — Order of the Goals outside the Current Plan

- **Status:** answered
- **Question:** In what order does `progress` give the Goals outside the Current Plan?
- **Why it matters:** the web keeps the order of the api, so it is the order of the rows of Goal
  progress; it is also asserted by tests and hashed into `reviewVersion`. BR-030, D77 and epic §5.2
  give no order; D-08-13 orders Goals with time only. Today an Original-only Goal follows the Current
  Plan in the order of the Original Plan.
- **Recommended:** the Goals of the Current Plan in plan order; then the others with time, most minutes
  first, ties by Goal ID; then those with only a Progress Event, by Goal ID. An Original-only Goal has no
  place of its own. This is the order of the other views of Weekly Attention (D-08-13) and, without a
  plan, the delivered one (US-08-03-api), so one rule serves both cases.
- **Answer:** "Time, then Event-only (Recommended)"
- **Decision:** `progress` gives the Goals of the Current Plan in plan order, then the other Goals with
  time, most minutes first, ties by Goal ID, then the Goals with only a Progress Event, by Goal ID. An
  Original-only Goal has no place of its own. Without a plan the order is unchanged.

## Decisions

- C1 (Q1): order of `progress` with a plan: Current Plan in plan order; then the others with time, most
  minutes first, ties by Goal ID; then those with only a Progress Event, by Goal ID. One rule with the
  order without a plan (US-08-03-api) and with D-08-13.

## Assumptions

- None.

## Out of scope

- A backfill or a live fallback for weeks with a plan finalized before this story (context R6, D-08-18).
- Any change of `WeekAttention.of`, a new endpoint, field, table, error code or log line (context R8).
- The texts and the drawing of Goal progress in the web (US-08-14-web).

## Needs an ADR

- None.

## Spec checklist

- The Goal set of `progress` with a plan (Current Plan plus Goals with a Contribution or a Progress Event
  in the week, each once, any Goal state) and without a plan (unchanged).
- The order of `progress` (C1), stated as one rule for both cases; ties by Goal ID.
- An Original-only Goal: in `progress` only with activity; always in `attention.original.goals`.
- Which Goals the finalization keeps: every Goal the review shows anywhere, including an Original-only
  Goal without activity and an Event-only Goal outside the plan; each once (`insertAll`).
- A Progress Event or a new name of a Goal outside the plan refuses an earlier confirmation
  (`409 week_review_changed`, context R3); the existing e2e case that says otherwise is corrected.
- The description of `WeekReviewResponseDto.progress`, regenerated OpenAPI and client; no new field.
- The existing tests the new set makes wrong (context, "Existing tests the new set makes wrong").
- Weeks finalized before this story: `500` stays, no backfill (R6).

## Story changes

Edits to story.md, applied after confirmation:

- The note "Left to CLARIFICATION: …" changed to: "Order of `progress` (clarification C1): the Goals of
  the Current Plan in plan order; then the other Goals with time, most minutes first, ties by Goal ID;
  then those with only a Progress Event, by Goal ID. Without a plan the order is as delivered
  (US-08-03-api)."
- No AC changed.
