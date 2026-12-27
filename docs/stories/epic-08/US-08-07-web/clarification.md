---
artifact_type: clarification
story: US-08-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T19:47:28Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
---

# US-08-07-web — Clarification

## Questions

### Q1 [states] — A refused save whose answers cannot be read (blocking)

- **Status:** answered
- **Question:** A save is refused with `stale_write`, but the answers cannot be read after it. Conflict banner or Save Failed?
- **Why it matters:** AC-1 asks for the banner when a newer draft exists. Without that read the page cannot tell a real conflict from its own save whose answer was lost (context R5), and the banner would make the user replace text that is already saved.
- **Recommended:** Save Failed with Retry, as today. Retry is refused and reads again: the banner comes only when a read shows other answers.
- **Answer:** "Save Failed + Retry (Recommended)"
- **Decision:** A `stale_write` refusal whose following read fails shows Save Failed with Retry, as today; the conflict banner appears only when a read shows other answers.

### Q2 [states] — Load while it reads and when it fails (blocking)

- **Status:** answered
- **Question:** What does the page show while Load the latest answers reads, and when that read fails?
- **Why it matters:** Neither the mockup nor the ACs show it. A failed press must not lose the typed text or leave the user without a way on.
- **Recommended:** While it reads, the button is busy and the banner, the text and the read-only fields stay. When it fails they stay too, the button can be pressed again, and an error toast says that the latest answers could not be loaded (FR-049). New texts: "Couldn't load the latest answers. Try again." / «Не вдалося завантажити останні відповіді. Спробуйте ще раз.»
- **Answer:** "Busy button, toast on failure (Recommended)"
- **Decision:** While Load reads, its button is busy and the banner, the typed text and the read-only fields stay. When the read fails they stay, the button can be pressed again, and an error toast says "Couldn't load the latest answers. Try again." / «Не вдалося завантажити останні відповіді. Спробуйте ще раз.» (FR-049).

### Q3 [states] — The week is finalized during the conflict (blocking)

- **Status:** answered
- **Question:** The conflict banner is shown and the week is then finalized elsewhere. What does the page show?
- **Why it matters:** AC-3 starts from a save, and during the conflict none is sent. The banner would go on offering to load answers that can no longer be edited.
- **Recommended:** The page goes on re-reading its data during the conflict. When the review says Finalized, the banner of a finalized week from US-08-06-web replaces the conflict banner: the text stays, read-only, and there is no Load. If Load is pressed before the page knows, the next save is refused and AC-3 applies.
- **Answer:** "Finalized banner replaces it (Recommended)"
- **Decision:** The page goes on re-reading its data during the conflict. When the review says Finalized, the finalized-week banner of US-08-06-web replaces the conflict banner: the text stays, read-only, with no Load. A Load pressed before the page knows is followed by a refused save and AC-3.

### Q4 [a11y] — Focus after Load succeeds

- **Status:** answered
- **Question:** Where does the focus go when Load succeeds and its button disappears?
- **Why it matters:** Web-patterns §9a sends it to the page title, the top of a long page. US-08-06-web made an exception for Retry: the heading Your Reflection.
- **Recommended:** The same heading. The three fields follow it in the Tab order. A focus that is elsewhere stays.
- **Answer:** "Heading Your Reflection (Recommended)"
- **Decision:** When Load succeeds and the focus was on its button, the focus moves to the heading Your Reflection; a focus that is elsewhere stays.

### Q5 [acceptance] — AC-3 already delivered by US-08-06-web

- **Status:** answered
- **Question:** Does AC-3 stay in this story, since US-08-06-web already delivers it (context R12)?
- **Why it matters:** The same behaviour would be specified and tested twice.
- **Recommended:** Keep AC-3, covered by the tests that exist; new work and tests only for Q3.
- **Answer:** "Keep, existing tests cover it (Recommended)"
- **Decision:** AC-3 stays, traced to the existing tests of US-08-06-web (its AC-7); new work and tests only for the Q3 case.

## Decisions

- C1 (Q1): A `stale_write` refusal whose following read fails is Save Failed with Retry, as today; the
  conflict banner appears only when a read shows other answers.
- C2 (Q2): While Load reads, its button is busy and the banner, the typed text and the read-only fields
  stay. When the read fails they stay, the button can be pressed again and an error toast says
  "Couldn't load the latest answers. Try again." / «Не вдалося завантажити останні відповіді.
  Спробуйте ще раз.» (FR-049).
- C3 (Q3): The page goes on re-reading its data during the conflict. When the review says Finalized,
  the finalized-week banner of US-08-06-web replaces the conflict banner: the text stays, read-only,
  with no Load.
- C4 (Q4): After a successful Load the focus moves from the button to the heading Your Reflection; a
  focus that is elsewhere stays.
- C5 (Q5): AC-3 stays and is covered by the existing tests of US-08-06-web; no second copy of them.

## Assumptions

- None.

## Out of scope

- Finalize Week during the conflict and the answers of a finalized week as text (US-08-09-web).
- The finalization conflict and its text (US-08-10-web, epic §10.1).
- A confirmation before the typed text is replaced, and any Discard Changes action (context R4; FR-050,
  epic §6).

## Needs an ADR

- None.

## Spec checklist

- Save states: the new conflict state beside those of US-08-06-web — what enters it (a refusal whose
  read shows other answers), what does not (C1; context R5), and what leaves it (Load, the week
  finalized).
- The banner: place (context R2), tone, title, text and button from the mockup, `en` + `uk`; no
  status and no Retry in the heading (R1); no toast for the conflict (R3).
- Fields read-only with the typed text kept; text typed during the refused save is not sent; leaving
  sends nothing and asks nothing (R8).
- Load: reads the answers again (R6, D-08-14), hands the result to the store itself, busy state, the
  failure toast and its two texts (C2), session ended (R11), heading empty after it (R7), a new
  conflict after it (R9).
- The page re-read during the conflict and the switch to the finalized banner (C3); the section stays
  shown.
- Accessibility: the banner is announced; the keyboard path and the focus after Load (C4); 320 px in
  `en` and `uk` for the conflict state (ADR-021).
- Tests: AC-3 traced to the existing tests (C5); the existing tests this story makes wrong (context,
  Traps); no answer text in a log, an error or a URL (NFR-004).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a save refused because a newer draft is on the server, when the answers read
  after it differ from what this page saved, then a warning banner in Your Reflection says so and
  offers Load the latest answers; the fields keep the typed text and are read-only, and nothing is
  overwritten. When that read fails, the page shows Save Failed with Retry, as before.
  _(WR-AC-43; WR-15)_
- AC-4 added: Given the banner, when Load the latest answers cannot read the answers, then the banner,
  the typed text and the read-only fields stay, an error toast says so and Load can be pressed again.
  _(WR-AC-43; FR-049)_
- AC-5 added: Given the banner, when the week is finalized elsewhere, then the banner of a finalized
  week replaces it: the text stays read-only and Load is no longer offered. _(WR-AC-34)_
