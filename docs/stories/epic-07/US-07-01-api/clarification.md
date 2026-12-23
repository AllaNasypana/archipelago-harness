---
artifact_type: clarification
story: US-07-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T08:49:10Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-01-api/story.md, version: 2 }
---

# US-07-01-api — Clarification

## Questions

### Q1 [response] — how the answer states the finalization of the week

- **Status:** answered
- **Question:** AC-1 and AC-4 need four cases: the current week (no status), and a previous week
  that is not finalized, finalized, or outside Reflection. One field for all of them, or separate
  flags?
- **Why it matters:** the shape of the contract that US-07-07-web and EPIC-08 read; two flags allow
  a combination that cannot occur (finalized and outside Reflection).
- **Recommended:** one nullable field with the values not finalized, finalized and outside
  Reflection, `null` for the current week. The names are chosen in the spec.
- **Answer:** "One nullable field (Recommended)"
- **Decision:** The response states finalization in one nullable field with three values (not
  finalized, finalized, outside Reflection); it is `null` for the current week.

### Q2 [validation] — a request without `period`

- **Status:** answered
- **Question:** Is a missing `period` the current week, or `400 validation_failed`? AC-1 refuses
  "another period value" and does not mention a missing one.
- **Why it matters:** one test and the OpenAPI parameter (optional with a default, or required).
- **Recommended:** the current week. FR-034 and AD-AC-02 make it the default, and the lists treat a
  missing `view` or `status` the same way.
- **Answer:** "Current week (Recommended)"
- **Decision:** `period` is optional and defaults to `current`; a present value other than
  `current` or `previous` is `400 validation_failed`.

### Q3 [scope] — minutes per Goal in a week without a confirmed plan

- **Status:** answered
- **Question:** Without a plan, does the answer hold Tracked Time only, or also the minutes of each
  Goal? Decision 18 and AD-AC-31 say "historical Contributions"; the §5 table gives that state a
  "Historical sum", AC-3 asks for Tracked Time, and the design README (EPIC-07) renders no Focus
  Goals section without a plan.
- **Why it matters:** `WeekAttentionRead.goals` already has these rows; publishing them adds a
  field that the web would have to show or ignore.
- **Recommended:** Tracked Time only, as AC-3 says. The Weekly Focus read keeps its Goal rows.
- **Answer:** "Tracked Time only (Recommended)"
- **Decision:** Without a confirmed plan the Dashboard read gives Tracked Time and no row per
  Goal; `GET /analytics/weeks/{week}/attention` is unchanged.

## Decisions

- C1 (Q1): one nullable finalization field with three values, `null` for the current week; the
  field and value names are chosen in the spec.
- C2 (Q2): a missing `period` is the current week; an unknown value is `400 validation_failed`.
- C3 (Q3): a week without a confirmed plan answers with Tracked Time only, no minutes per Goal.

## Assumptions

- None. The repository answers R1–R11 of `context.md` were shown to the human and none was vetoed.

## Out of scope

- Minutes per Goal in a week without a confirmed plan (C3).
- Further Goal details and recorded time (US-07-02-api), insights (US-07-03-api), texts and
  rounding (web), Review Week (EPIC-08).

## Needs an ADR

- None.

## Spec checklist

- Route under `analytics`, `SessionGuard`, `no-store`; the Workspace comes from the principal
  (ADR-011), so no `403` or `404`.
- Query `period`: optional, `current` | `previous`, default `current`; another value is
  `400 validation_failed` (C2), with the error code.
- Response: the week's Monday, Sunday and kind; the nullable finalization field with its three
  named values (C1); Tracked Time in minutes; `original` and `current` with version number, Focus
  and Unplanned minutes and shares, Focus Goals (name, state, minutes, Planned, Actual, deviation)
  and Goals outside with minutes and share; everything unrounded.
- Absent values as `null`: no confirmed plan (both versions `null`, no row per Goal, C3); a plan
  and no tracked minutes (Planned given; Actual, shares and deviations `null`).
- The new `weeks` read "first week of use" and the check of the previous week against it (AC-4):
  `finalizedOf` alone calls such a week open.
- Built on `WeekAttention.of`, the formula not copied; the response of
  `GET /analytics/weeks/{week}/attention` unchanged.
- One read of the timezone history and one of the `Clock` per request (`apps/api/AGENTS.md` →
  Queries; Monday 00:00).
- Tests: finalized weeks seeded (D-07-02); a first timezone entry later than the fixture default
  for AC-4; another user's Workspace; the OpenAPI drift check.

## Story changes

Edits to story.md, applied after the human's "yes":

- AC-1 changed to: Given the period `current` or `previous`, or no period (read as `current`),
  when the Dashboard is read, then the answer names that week (its Monday and Sunday in the
  timezone fixed for the week) and its kind, and for the previous week whether it is finalized;
  another period value is refused with `400 validation_failed`.
- AC-3 changed to: Given no confirmed plan, then Tracked Time is given and no share, Focus,
  Unplanned, deviation or minutes per Goal is, also when a carry-forward draft would exist; given
  a plan and no Contributions, then Planned is given and every Actual, share and deviation is
  absent, never 0.
