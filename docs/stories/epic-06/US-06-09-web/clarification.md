---
artifact_type: clarification
story: US-06-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-19T23:27:21Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
---

# US-06-09-web — Clarification

## Questions

### Q1 [bff] — blocking

- **Status:** answered
- **Question:** The banner names the source week as a range ("Nov 23 – 29, 2026", mockup). The carry
  read gives only its Monday, and the web never computes a week boundary (ADR-014, ADR-017). Where
  does the Sunday come from? (a) the gate also calls the existing `GET /weeks/of` with the source
  Monday; (b) the banner names the week by its Monday only ("week of Nov 23, 2026"); (c) a small api
  story adds `weekEnd` to the carry response, as D-06-24 did for the planning state.
- **Why it matters:** an extra read and its failure state (a), a copy change against the mockup (b),
  or a new dependency (c).
- **Recommended:** (a): an existing adapter and endpoint, no api change, the mockup copy kept; its
  failure is handled as in Q2.
- **Answer:** "(a) GET /weeks/of (Recommended)"
- **Decision:** The server gate also calls the existing `GET /weeks/of` with the source Monday and labels the banner with its range ("Nov 23 – 29, 2026") via `formatCalendarRange`; no api change.

### Q2 [states]

- **Status:** answered
- **Question:** What does the Plan tab show when the carry read (or Q1's week read) fails?
- **Why it matters:** an Empty state would claim there is nothing to carry (WF-AC-26).
- **Recommended:** the Load error of the tab, as for a failed eligible-Goals read; a session end
  redirects as the other gate reads do.
- **Answer:** "Load error (Recommended)"
- **Decision:** A failure of the carry read or of the source-week read shows the Plan tab's Load error (as a failed eligible-Goals read), never the Empty state; a session end redirects as the other gate reads do.

### Q3 [states]

- **Status:** answered
- **Question:** After Start from Empty Plan, does leaving the page ask Unsaved Changes? Read
  literally, FR-050 says yes (no rows differ from the carried ones); the mockup only says the button
  itself asks nothing, and its "Started from empty" state is the one Create Weekly Plan opens.
- **Why it matters:** the opening the guard compares with, and a test.
- **Recommended:** it becomes the Create form, whose opening is no rows: it asks only once a row is
  added. Nothing is lost by leaving — the carried draft comes back on the next opening (R7).
- **Answer:** "As Create form (Recommended)"
- **Decision:** After Start from Empty Plan the form is the Create form: the leave guard compares with no rows and asks only once a row is added.

### Q4 [a11y]

- **Status:** answered
- **Question:** Where is the focus (a) when the page opens on the carried draft, (b) after Start from
  Empty Plan (the button disappears), (c) after Carry Forward Last Plan?
- **Why it matters:** the form focuses Add a goal on mount, built for a form opened by a click.
- **Recommended:** (a) no move: the page opens as any page; (b) Add a goal (Cancel when none is
  offered); (c) as Create Weekly Plan: Add a goal, or Cancel when five Goals or none is offered.
- **Answer:** "As recommended"
- **Decision:** (a) opening on the carried draft moves no focus; (b) after Start from Empty Plan and (c) after Carry Forward Last Plan focus goes to Add a goal, or to Cancel when none is offered.

## Decisions

- C1 (Q1): The source-week range comes from `GET /weeks/of` (source Monday), read in the server gate beside the carry read; banner copy as the mockup.
- C2 (Q2): Carry read or source-week read fails → the tab's Load error; never the Empty state; 401 redirects as other gate reads.
- C3 (Q3): Start from Empty Plan turns the form into the Create form (opening = no rows); the guard arms only once a row is added. An untouched carried draft asks nothing (D-06-32); any change to the carried rows, order included, asks.
- C4 (Q4): No focus move when the page opens on the carried draft; after Start from Empty Plan or Carry Forward Last Plan focus goes to Add a goal, or Cancel when none is offered.

## Assumptions

- None.

## Out of scope

- Any api change (no `weekEnd` on the carry response).
- Searching weeks older than the immediately preceding one (BR-021).
- Persisting a Cancel / Start from Empty choice across openings (R7).

## Needs an ADR

- None.

## Spec checklist

- Server gate: when the tab is Create (R2), the carry read and, when `plan` is not null, `GET /weeks/of` for the source Monday; server-only adapters, `require…` helpers; failure → Load error, 401 → redirect (C1, C2).
- Form states: carried draft (banner "Carried forward from {week} (v{version})" + text, Draft badge, Start from Empty Plan in the heading action), started-from-empty (Create form), after Cancel (Empty state with Create Weekly Plan + Carry Forward Last Plan, refilled from the held read), no source plan (Empty, Create only).
- Rows: Goals in the source order with stored allocations; Expected recomputed (R12); ineligible rows (R4) with badge, `form.refusedGoal` warning, blocking status, Confirm `aria-disabled`.
- Confirm unchanged: `version: 0`, refusals and error toast as US-06-02/04-web (R6, R13).
- Leave guard: opening = carried rows; untouched asks nothing; after Start from Empty opening = none (C3).
- Focus per C4; NFR-005 (banner `role="status"`, status not by colour alone).
- en + uk keys from R11; source week formatted via `formatCalendarRange` (ADR-020).
- Tests: adapter specs, gate/page spec per state, form spec (ineligible blocking, Start from Empty, Cancel → Carry Forward Last Plan, guard cases, focus), i18n key parity.

## Story changes

- AC-3 changed to: Given Start from Empty Plan, then every carried row is removed and the form behaves as Create Weekly Plan (leaving asks only once a Goal is added); given Cancel, then the Empty state offers Create Weekly Plan and Carry Forward Last Plan, and opening the week anew starts with the carried draft again. An untouched carried draft asks nothing on leaving. _(README → Carry Forward; WF-AC-21; FR-050; D-06-32)_
- AC-4 changed to: Given the previous week has no confirmed plan, then the Empty state is shown and no older week is carried; given the carry read or the source-week read fails, then the tab shows its Load error, not the Empty state. _(WF-AC-26; BR-021; FR-049)_
- Notes line added: the source week range comes from `GET /weeks/of` (C1).
