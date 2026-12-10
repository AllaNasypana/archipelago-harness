---
artifact_type: clarification
story: US-04-10-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T14:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
---

# US-04-10-web — Clarification

## Questions

### Q1 [bff] — Session end on the day-total read

- **Status:** answered
- **Question:** If the day-total read answers "session ended" (`401 session_*`), does the dialog
  redirect, or does it treat the read as unreadable (no warning)?
- **Why it matters:** Pattern 07 redirects a BFF `GET` read that answers `session_*`
  (`useSessionClearRedirect`); in an open dialog a background read would then drop the typed values
  without the FR-050 question. Story AC-3 says an unreadable total means no warning. Decides whether
  `redirectIfEnded` is passed and how the hook is tested.
- **Recommended:** No redirect; treat it as unreadable. Save already handles an ended session
  (`useSessionEndedRedirect`).
- **Answer:** "No redirect (Recommended)"
- **Decision:** The day-total read never redirects; a session-ended answer is an unreadable total (no warning). Save handles the ended session as built (D-04-28).

### Q2 [a11y] — Role and element of the warning

- **Status:** answered
- **Question:** Is the warning `role="status"` (polite) or `role="alert"`? Is it the shared `Banner`?
- **Why it matters:** Mockup 06 says "a status, not an alert" and draws a compact one-sentence box;
  the built `Banner tone="warning"` is `role="alert"` with an `h2` title. An alert re-fires on each
  Hours / Minutes change.
- **Recommended:** `role="status"`, one sentence with the warning icon, as the mockup draws; the spec
  chooses between a role option on `Banner` and a small element styled per pattern 09. No new colour.
- **Answer:** "role=status (Recommended)"
- **Decision:** The warning is a polite `role="status"`, one sentence with the warning icon and the existing warning colours, as mockup 06; not `Banner tone="warning"` as is (D-04-28).

### Q3 [states] — Invalid or empty Duration

- **Status:** answered
- **Question:** Does an invalid or empty Duration count (0 min, Minutes `60`, `24 h 01 min`)?
- **Why it matters:** These are field errors on submit (CON-AC-04); a warning could name a duration
  the form will refuse.
- **Recommended:** Warn only when `toDurationMinutes` is `ok` (1–1440).
- **Answer:** "Valid only (Recommended)"
- **Decision:** The entered Duration counts only when `toDurationMinutes` is `ok` (1–1440); an empty or invalid Duration shows no warning (D-04-28).

### Q4 [states] — Warning together with a failed save

- **Status:** answered
- **Question:** When the warning applies and a save has failed (D-04-27 banner), are both shown?
- **Why it matters:** Mockup 06 draws one `notice` at a time; the form can be in both states.
- **Recommended:** Both, warning first, then the failure banner, both above the actions.
- **Answer:** "Both, warning first (Recommended)"
- **Decision:** With a failed save, both are shown above the actions: the warning first, then the failure banner (D-04-28).

## Decisions

- D-04-28 (Q1–Q4): the warning's role, Duration rule, session handling and order with the failure
  banner — recorded in the epic's decisions.md; binds US-04-12-web and US-04-18-web too.

## Assumptions

- None.

## Out of scope

- The warning in Edit Contribution (US-04-18-web, D-04-13).
- Any api or BFF change: the delivered total route and adapter are reused (R10).
- A session-ended redirect from the warning read (Q1).

## Needs an ADR

- None.

## Spec checklist

- The day-total query: `from = to = <Date>`, no other filter, key under `CONTRIBUTIONS_QUERY_KEY`;
  no previous Date's total drives the warning (R5); no redirect on `session_*` (Q1); a failed read
  stays failed until the Date changes.
- The rule: day total + valid entered minutes > 1440 (R2, Q3); exactly 1440 shows nothing.
- The element: `role="status"`, icon, one sentence; where its style lives (pattern 09); position
  after the Note and before the actions, before the failure banner (Q2, Q4).
- `en` + `uk` copy from mockup 06 with `formatCalendarDate` and `formatDuration` (ADR-020).
- Save unchanged (validation, `requestId`, outcome) with the warning shown (R3).
- Tests: the pure rule (boundaries 1440 / 1441, invalid Duration), the hook (loading, failed,
  session-ended, Date change), the form component (shown / removed / save still works / both
  notices). Manual: 320 px wrap, screen-reader politeness.

## Story changes

- AC-1 changed to: Given the Add Contribution dialog, when the Date's total across every Goal plus
  a valid Duration (1–1440 min) is more than 24 hours, then a `role="status"` warning appears above
  the actions as soon as the values are entered, without a submit; an empty or invalid Duration
  shows none. _(CON-AC-09, BR-012, D-04-28)_
- AC-3 changed to: Given the day's total cannot be read — including an ended session — then no
  warning is shown, the dialog stays open and saving is not affected. _(epic §2, D-04-28)_
- AC-4 added: Given the warning applies and a save has failed, then both are shown above the
  actions, the warning first. _(D-04-27, D-04-28)_
