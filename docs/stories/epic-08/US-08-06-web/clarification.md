---
artifact_type: clarification
story: US-08-06-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T17:47:53Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
---

# US-08-06-web — Clarification

## Questions

### Q1 [states] — When a save starts (blocking)

- **Status:** answered
- **Question:** When does a save start, and does typing after Save Failed start one?
- **Why it matters:** The epic leaves the moment to technical design (§12). ADR-016 §6 forbids repeating
  a failed save by itself, but the next save carries all three answers, the failed text included.
- **Recommended:** One second after the last keystroke, and at once when the field loses the focus; at
  most one save at a time. After Save Failed a new change starts a save as usual, because it is a new
  action of the user; without one, only Retry saves.
- **Answer:** "так"
- **Decision:** A save starts one second after the last keystroke and at once when the field loses the focus; at most one save runs at a time, and text typed during it goes out next. After Save Failed a new change starts a save as usual; without a change only Retry saves.

### Q2 [navigation] — Unsaved text on leaving (blocking)

- **Status:** answered
- **Question:** What happens to text not yet saved when the user leaves: another page, Back, the
  language, Log out, closing the tab?
- **Why it matters:** Nothing is asked (R5), so up to a second of typing, or all text since a failed
  save, can be lost. The line under the title promises "You can leave and come back to it".
- **Recommended:** Text still waiting is sent at once on leaving, also when the tab closes, as far as the
  browser allows; Log out sends it before the session ends. Text whose save has failed is not sent
  again on leaving (ADR-016 §6) and is lost without a question.
- **Answer:** "так"
- **Decision:** Text still waiting is sent at once on leaving (another page, Back, the language, closing the tab, as far as the browser allows); Log out sends it before the session ends. Text whose save has failed is not sent again on leaving and is lost without a question.

### Q3 [scope] — Saves that can never succeed (blocking)

- **Status:** answered
- **Question:** What does this story show when a save can never succeed: `stale_write` (newer answers
  exist) and `week_finalized` (the week was finalized elsewhere)? And what does a finalized week show?
- **Why it matters:** Retry cannot cure either, and AC-1 covers only a pending week. The conflict banner
  and the finalized answers belong to later stories.
- **Recommended:** `stale_write`: Save Failed with Retry, the text stays and nothing is overwritten, until
  US-08-07-web puts its banner there. `week_finalized`: the fields become read-only, the text stays so
  that it can be copied, and a warning banner says that the week is finalized and the last change was
  not saved; no Retry. A week that opens finalized has no Your Reflection section until US-08-09-web.
- **Answer:** "так"
- **Decision:** `stale_write`: Save Failed with Retry, the text stays, nothing is overwritten (US-08-07-web replaces this with its banner). `week_finalized`: the fields become read-only with the text kept, a warning banner says the week is finalized and the last change was not saved, no Retry. A week that opens finalized has no Your Reflection section until US-08-09-web.

### Q4 [states] — A save whose answer was lost (blocking)

- **Status:** answered
- **Question:** A save reaches the server but its answer is lost. Retry then gets `409 stale_write`
  against the user's own text. What happens?
- **Why it matters:** AC-3 says that Retry saves the text. Without a rule the user gets a conflict with
  themselves, and in US-08-07-web an offer to load answers "changed somewhere else" (ADR-016 §1).
- **Recommended:** After `stale_write` the web reads the answers again. If they equal the ones it sent
  last, that save counts as done: the web takes the new `version` and shows Saved, or saves the text
  typed since. Any difference is the conflict of Q3.
- **Answer:** "так"
- **Decision:** After `stale_write` the web reads the answers again; if they equal the ones it sent last, that save counts as done: it takes the new `version` and shows Saved, or saves the text typed since. Any difference is the conflict of Q3.

### Q5 [states] — Answers read fails

- **Status:** answered
- **Question:** The review of the week is read but its answers are not. Is the whole page the Load
  error, or only the section?
- **Why it matters:** The answers are a read of their own (D-08-14); the mockup draws only the Load error
  of the page.
- **Recommended:** Only the section: its title, an error text and Try again; the review stays readable.
  No empty fields are shown, since typing there could not be saved. A failed background re-read keeps
  the fields and their text (D-05-22).
- **Answer:** "так"
- **Decision:** A failed answers read shows the error in the section only (title, error text, Try again), with no fields; the review stays readable. A failed background re-read keeps the fields and their text.

### Q6 [validation] — Invisible control characters

- **Status:** answered
- **Question:** What happens to an invisible control character in pasted text, which the api refuses?
- **Why it matters:** The save fails with `400 control_characters` and Retry fails again. The user cannot
  see the character to delete it. Tabs and line breaks are allowed.
- **Recommended:** The field drops such characters as they are entered, as it drops what is over the
  limit. The rule of the BFF still refuses them, with the shared vectors.
- **Answer:** "так"
- **Decision:** The field drops control characters the api refuses as they are typed or pasted (tabs and line breaks stay); the BFF rule still refuses them, with the shared vectors.

### Q7 [a11y] — Focus after Retry

- **Status:** answered
- **Question:** Where does the focus go when Retry is pressed from the keyboard and disappears?
- **Why it matters:** Web-patterns §9a sends it to the page title when an action removes its control. Here
  that is the top of a long page, far from the answers.
- **Recommended:** Retry stays, busy, while the save it started runs. When it succeeds, the focus goes to
  the heading Your Reflection: an exception to §9a, named in the spec.
- **Answer:** "так"
- **Decision:** Retry stays, busy, while the save it started runs; when it succeeds the focus goes to the heading Your Reflection — an exception to web-patterns §9a that the spec names.

## Decisions

- C1 (Q1): Save one second after the last keystroke and on blur; one save at a time; after Save Failed a new change saves as usual, otherwise only Retry.
- C2 (Q2): Waiting text is sent on leaving and before Log out; text of a failed save is not resent on leaving and is lost silently.
- C3 (Q3): `stale_write` shows Save Failed with Retry and keeps the text; `week_finalized` makes the fields read-only under a warning banner, without Retry; a week that opens finalized has no Your Reflection section.
- C4 (Q4): A `stale_write` whose re-read equals the answers sent last counts as a done save (new `version`, Saved or the next save); otherwise it is the conflict of C3.
- C5 (Q5): A failed answers read is an error of the section only, with Try again and no fields; a failed background re-read keeps the fields.
- C6 (Q6): The field drops refused control characters on entry; the BFF still validates.
- C7 (Q7): Retry stays busy during its save; on success the focus moves to the heading Your Reflection (exception to §9a).

## Assumptions

- None.

## Out of scope

- The draft version conflict banner with Load the latest answers (US-08-07-web).
- The answers of a finalized week as text (US-08-09-web).
- Finalize Week and its disabled state (later story).

## Needs an ADR

- None.

## Spec checklist

- The section Your Reflection on a pending week: place in `WeekContent`, the three fields, the count, the limit (R6), dropped control characters (C6), texts in `en` and `uk`.
- The answers read and the BFF route of the save: body schema with the shared vectors (ADR-004), same-origin check, session errors, no answer text in logs (NFR-004).
- The save states and their transitions: when a save starts (C1), one save at a time, Saving… from the change (R2), Saved, Save Failed with Retry, a new change after a failure.
- Leaving: what is sent on navigation, tab close and Log out, and what is not (C2); no leave guard and no dialog (R5).
- Saves that cannot succeed: `stale_write` with the re-read and the comparison (C3, C4), `week_finalized` with read-only fields and its banner text (C3); a week that opens finalized has no section.
- The section's own load error with Try again (C5); a failed background re-read keeps the fields (D-05-22).
- Re-reads: `useRereadHold` while text is unsaved, no `key={version}`, newer answers from another tab shown in place (AC-5, R13).
- Accessibility: announcement of the status and the limit, the keyboard path with Retry and the focus exception to §9a (C7); browser checks at 320 px in `en` and `uk` (ADR-021).
- Existing tests the section touches (context.md → Existing code, last trap).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a pending week, then Your Reflection shows the three approved questions as optional fields, each with its count against 2,000; a field takes no more at the limit and says so, and drops control characters other than tabs and line breaks. _(WR-AC-19, 20, 21; Screen 05)_
- AC-2 changed to: Given a changed answer, when one second passes without typing, the field loses the focus or the user leaves the page, then it is saved without an action; the heading reads Saving… from the change and Saved only after the server confirms it. _(WR-AC-22, 24; Screen 06)_
- AC-3 changed to: Given a failed save, then Save Failed and Retry are shown and the typed text stays; Retry or a new change saves it, and a save the server already holds counts as saved. Given the week was finalized elsewhere, then the fields are read-only under a warning banner, with no Retry. _(WR-AC-24, 25; Screen 07)_
- AC-4 changed to: Given a saved draft, when the week is opened again, then its latest answers are shown; given the answers cannot be read, then the section shows an error with Try again and the review stays. _(WR-AC-23)_
- Notes, first bullet, last sentence replaced by: When a save starts, what is sent on leaving and what a save that cannot succeed shows are decided in clarification.md (C1–C4).
- Notes added: Out of scope — the version conflict banner (US-08-07-web), the answers of a finalized week (US-08-09-web; a week that opens finalized has no Your Reflection section here), Finalize Week.
