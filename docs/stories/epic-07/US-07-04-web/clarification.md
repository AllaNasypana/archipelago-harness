---
artifact_type: clarification
story: US-07-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T17:33:14Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
---

# US-07-04-web — Clarification

## Questions

### Q1 [states] — The link with no eligible Goal or a failed form read

- **Status:** answered
- **Question:** The link is followed (an old tab, a bookmark) when no Goal can receive a
  Contribution, or when the read of the form data failed. Does the dialog open?
- **Why it matters:** AC-1 opens it always, but the button is not offered in either case (README →
  EPIC-04 Empty states; FR-038). The dialog would have no Goal to choose, and after a failed read
  no date either, so it could not be saved.
- **Recommended:** No dialog. The list is shown with its delivered blocks, as if the page had been
  opened without the link, and the parameter leaves the URL.
- **Answer:** "No dialog (Recommended)"
- **Decision:** With no Goal that can receive a Contribution, or after a failed read of the form data, the
  link opens no dialog: the list shows its delivered blocks and the parameter leaves the URL.

### Q2 [navigation] — Back then Forward while the dialog is open

- **Status:** answered
- **Question:** The dialog opened by the link is open and unchanged, and the user presses Back, then
  Forward. Is it open again?
- **Why it matters:** AC-2 speaks only of a dialog "saved or closed". By the code, the hidden page
  keeps its state, so the dialog would come back open, also when the button opened it.
- **Recommended:** It comes back closed, whichever way it was opened: leaving the page closes it.
  A changed form still asks first (FR-050).
- **Answer:** "Comes back closed (Recommended)"
- **Decision:** Leaving the page closes an unchanged Add Contribution dialog, whether the link or the button
  opened it; after Back and Forward it is closed. A changed form asks first (FR-050), as delivered.

### Q3 [acceptance] — How AC-1 is accepted before a page shows the link

- **Status:** answered
- **Question:** No page shows the link until US-07-05-web. How is AC-1 accepted here?
- **Why it matters:** It decides the test level and what the owner can try at acceptance.
- **Recommended:** Here a unit test of the link's address, and browser checks that arrive both by a
  client navigation and by opening the address. The click on a real Dashboard link is checked by
  US-07-05-web and US-07-06-web. No temporary link is added.
- **Answer:** "Tests only (Recommended)"
- **Decision:** AC-1 is accepted by a unit test of the link's address and by browser checks that arrive by a
  client navigation and by opening the address; no temporary link.

## Decisions

- C1 (Q1): the link opens the dialog only when the form data are read and hold at least one Goal;
  otherwise the list is shown as without the link and the parameter leaves the URL.
- C2 (Q2): an unchanged Add Contribution dialog is closed when the page is left, however it was
  opened; it does not come back open on Back or Forward. This changes the delivered behaviour of
  the dialog opened by its button.
- C3 (Q3): acceptance by a unit test of the link's address and browser checks on both ways of
  arriving; the click on a real Dashboard link belongs to US-07-05-web and US-07-06-web.

## Assumptions

- A1 (Q2): C2 was asked and answered for Add Contribution only. Other form dialogs (Edit
  Contribution, Update Progress) keep their delivered behaviour unless the shared hook makes the
  same change the simplest one; the spec says which and why.

## Out of scope

- The Dashboard links that use the address (US-07-05-web, US-07-06-web).
- A temporary link on any page.
- A preselected Goal or Project, new texts, a new state inside the dialog.

## Needs an ADR

- None.

## Spec checklist

- The name and the value of the URL parameter, and the exported link builder other features import
  (web patterns 3, 4).
- Where the parameter is read (inside a `<Suspense>`, below the owner) and how it opens the one
  delivered dialog; an opening on every use of the link, not only on the first mount (Activity).
- How the parameter leaves the URL — after opening, for an unknown value, and for C1 — with the
  filters kept; the mechanism chosen against Drift 1 of the context, any departure from web
  pattern 13 named, and the saved line (CON-AC-11) not cleared by it.
- Focus: Project on open; the page title after a close or a save (`forgetOpener`).
- C2: how leaving the page closes the unchanged dialog, the changed form still guarded (FR-050),
  and the scope of A1.
- No dialog again on refresh, Back or Forward after a save or a close.
- Tests: unit test of the address; component tests of opening, C1 and the unknown value; browser
  checks (ADR-021) by client navigation and by opening the address, after a re-read, with keyboard
  use and 320 px.

## Story changes

Edits to story.md, applied after confirmation (confirmed: "yes"):

- AC-1 changed to: Given the link other pages use for Add Contribution and a Goal that can receive
  a Contribution, when it is followed, then `/contributions` opens with the Add Contribution dialog
  open over the list of the current week. _(AD-AC-51; FR-022, FR-038; D57)_
- AC-3 changed to: Given an unknown value in the part of the URL that opens the dialog, or no Goal
  that can receive a Contribution, or a failed read of the form data, then the list is shown
  without a dialog, its filters are kept and that part leaves the URL. _(EPIC-04 §5; FR-038; D71)_
- AC-4 added: Given the Add Contribution dialog open with unchanged values, opened by the link or
  by its button, when the user leaves the page and comes back by Back or Forward, then the dialog
  is closed; a changed form asks first. _(FR-050; D35)_
