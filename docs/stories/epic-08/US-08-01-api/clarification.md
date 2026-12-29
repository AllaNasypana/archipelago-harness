---
artifact_type: clarification
story: US-08-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-25T19:34:13Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
---

# US-08-01-api — Clarification

## Questions

### Q1 [response] — where the end of the first week stands in the answer

- **Status:** answered
- **Question:** The list and the empty case are one read (story Notes), but the ADR-013 envelope is
  `{ items, nextCursor }`. Is the date one extra field beside them, and is it always given or only
  when no past week exists?
- **Why it matters:** the contract US-08-01-web reads, and one more case to test if it is conditional.
- **Recommended:** one extra field, always given: the Sunday of the first week as `YYYY-MM-DD`, like
  `weekEnd` elsewhere. It is a fixed fact of the account, so no condition is needed; the web shows it
  only when the first page is empty. `totalCount` is the precedent for a field beside the envelope.
- **Answer:** "Always given (Recommended)"
- **Decision:** C1.

### Q2 [response] — the values of the status

- **Status:** answered
- **Question:** The Dashboard answers `not_finalized` / `finalized`; the epic calls the first state
  Pending Reflection. Which values does Reflection use?
- **Why it matters:** US-08-02-api returns the same status, and the web maps it to a badge.
- **Recommended:** `pending` / `finalized`, the epic's terms, with the time of finalization `null`
  while pending. The Dashboard field stays as it is: it also has `outside_reflection`, which cannot
  occur here.
- **Answer:** "pending / finalized (Recommended)"
- **Decision:** D-08-10.

### Q3 [validation] — a well-formed cursor that points outside the list

- **Status:** answered
- **Question:** An undecodable cursor is `400 validation_failed` (ADR-013, D-04-25). What about one
  that decodes to a date that is not a Monday, or to a Monday outside the caller's past weeks?
- **Why it matters:** a crafted cursor must not bring the current week, a future week or a week before
  the first week of use into the list (AC-1, AC-4).
- **Recommended:** not a Monday is `400` with `fieldErrors.cursor: ["invalid_cursor"]`, since no page
  ever gives it. Any Monday is accepted, and the page always stays within first week of use ≤ week <
  current week, so it may be empty.
- **Answer:** "400 non-Monday, clamp Mondays (Recommended)"
- **Decision:** C2.

## Decisions

- C1 (Q1): The answer carries one field beside `items` and `nextCursor`: the last day (Sunday) of the
  first week of use as `YYYY-MM-DD`. It is given on every page, with or without past weeks; the web
  shows it only when the first page is empty.
- D-08-10 (Q2): The reflection status of a past week is `pending` or `finalized`; the time of
  finalization is `null` while pending. The Dashboard keeps its own values. Recorded in the epic's
  decisions.md.
- C2 (Q3): A cursor that decodes to a date that is not a Monday is `400 validation_failed` with
  `fieldErrors.cursor: ["invalid_cursor"]`. A cursor of any Monday is accepted; the page always
  stays within first week of use ≤ week < current week, so it may be empty.

## Assumptions

- None.

## Out of scope

- Opening one week and `?week=` validation (US-08-02-api); drafts (US-08-06-api); setting
  `finalized_at` (US-08-08-api); the page and its texts (US-08-01-web).
- A Pending / Finalized filter, a total count and figures of the week in the list.

## Needs an ADR

- None.

## Spec checklist

- The endpoint, its guard and the Workspace resolution (ADR-011); no Workspace ID in the request.
- The query: `limit` 1–100, default 25; `cursor`; each malformed value as `400 validation_failed`
  with its `fieldErrors` (D-04-25), including the non-Monday cursor (C2).
- The response: `items`, `nextCursor` and the first week's end (C1); per week its Monday, end,
  fixed timezone, status `pending` / `finalized` and the time of finalization or `null` (D-08-10);
  dates and instants per ADR-006.
- Which weeks are listed: first week of use ≤ week < current week, newest first, from the calendar
  and not from `app.weeks` rows (R1–R5); a crafted Monday cursor never widens that range (C2).
- The wider `weeks` contract: a paged read of past weeks with the time of finalization, one history
  read and one bounded row read per page; dependency direction `reflections` → `weeks` (R7, R8).
- Tests: the first-week account (empty list, the date); a week without any record; weeks with
  different fixed timezones; a seeded finalized week (D-04-10); Contributions before the first week
  of use; another Workspace sees nothing of the caller's (ADR-011); AC-5 as a test without code (R9).
- The regenerated `packages/api-client` (R12).

## Story changes

Edits to story.md, applied after confirmation:

- AC-2 changed to: Given a past week, then its status is `pending` (Pending Reflection) until it is
  finalized and `finalized` afterwards, with the time of finalization, `null` while pending, and the
  timezone fixed for the week. _(WR-AC-04; BR-018; D-08-10)_
- AC-3 changed to: Given an account in its first week of use, then the list is empty and the answer
  gives the date the first week ends; the same date is given on every page of an account with past
  weeks. _(WR-AC-46; D59)_
- Note added: A cursor that is not a Monday is `400 validation_failed` with
  `fieldErrors.cursor: ["invalid_cursor"]`; a cursor of any Monday is accepted and the page stays
  within the first week of use and the week before the current one, so it may be empty.
