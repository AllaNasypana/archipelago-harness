---
artifact_type: clarification
story: US-08-12-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T13:16:30Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
---

# US-08-12-web — Clarification

## Questions

### Q1 [copy] — Texts of a past week before the first week of use

- **Status:** answered
- **Question:** For a past week before the first week of use the badge reads "Past week · Not
  finalized" and the banner says "The week is not finalized yet, so its time can still be corrected
  in Contributions." Such a week can never be finalized. Do these texts stay, only without the link?
- **Why it matters:** "yet" promises a step the user will not find. The Dashboard shows no
  finalization status for such a week (BRD D69); no source says this for Weekly Focus. A change adds
  a third banner text and badge in `en` and `uk`, with their tests.
- **Recommended:** Keep the texts. AC-2 asks only for no link, FR-032 names two labels for past
  weeks, and the sentence about correcting the time is true for that week.
- **Answer:** "Keep the texts (Recommended)"
- **Decision:** The badge and the banner text of a past week before the first week of use stay as
  delivered; the story only leaves the link out for it.

## Decisions

- C1 (Q1): A past week before the first week of use keeps the badge "Past week · Not finalized" and
  the delivered banner text; it has no link. No third badge or banner text is added.

## Assumptions

- None.

## Out of scope

- A separate badge or banner text for a week before the first week of use (C1).
- The Dashboard link (US-08-11-web), the Updated notice (US-08-13-web), the pass in real Safari and
  the runbook (US-08-01-ops), any change of the api or of the Reflection page.

## Needs an ADR

- None.

## Spec checklist

- The condition of the link: `kind` is `past`, `reviewable` is `true`, `finalized` is `false`;
  otherwise absent, not disabled (R3), also without a plan or time (R4), on every tab (R5).
- `reviewable` carried through `getWeekPlanningState` (type, shape check, result); a missing or
  non-boolean value is a malformed answer (R9); the fixture `weekView` and the spec `body` get it.
- The address from the api's `weekStart` through `reflectionWeekHref` of `reflections`; no date
  computed in the web (R6, R7); a plain link, no leave guard (R8).
- The link as the `action` of `Banner`: text link under the text, no icon (R2); label key beside
  `focus.page.pastBanner` in `en` and `uk` (R1).
- UI states: not finalized and reviewable (link), finalized (no link), before the first week of use
  (no link, texts unchanged — C1), failed read (as delivered, R10).
- Accessibility row and browser checks (ADR-021): the keyboard path to the link and its activation
  in the three projects; 320 px in `en` and `uk` for the banner with the link.
- Module map, row `focus` (web): the link named at acceptance.

## Story changes

- None.
