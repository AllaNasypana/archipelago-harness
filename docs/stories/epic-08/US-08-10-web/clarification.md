---
artifact_type: clarification
story: US-08-10-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T09:16:27Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
---

# US-08-10-web — Clarification

## Questions

### Q1 [states] — Offline when no answer arrives (blocking)

- **Status:** answered
- **Question:** The browser is offline when the finalization, or a Retry, gets no answer. What does the page
  say, and what can the user do?
- **Why it matters:** AC-4 wants the status read before anything is said, but offline the page must not be
  re-read (web pattern 13). "The week is still pending" would be a guess: the server may have finalized it.
- **Recommended:** The dialog closes and a warning banner says "We could not check whether the week was
  finalized" with "You are offline. The week is checked again when the connection returns." / «Не вдалося
  перевірити, чи тиждень фіналізовано», «Ви не в мережі. Тиждень буде перевірено знову, коли зʼєднання
  відновиться.» The button is disabled with the line "Finalize Week is available when the week has been
  checked." / «Фіналізувати тиждень можна, коли його стан перевірено.» When the connection returns the page
  is read again and shows the finalized week, or the error banner with Retry Finalization. Nothing is sent
  by itself. If the refusal had arrived before the connection was lost, the week is known as not finalized: the
  conflict banner, with "The latest data is shown when the connection returns." / «Останні дані зʼявляться,
  коли зʼєднання відновиться.» in place of its last two sentences, and the same disabled button.
- **Answer:** "yes"
- **Decision:** As recommended: offline with no answer, the dialog closes and a warning banner says the week could not be checked; the button is disabled with its line; on reconnect the page is read again and shows the finalized week or the error banner with Retry Finalization; nothing is sent by itself. A refusal received before the connection was lost shows the conflict banner with the offline sentence and the same disabled button. Texts as recommended, `en` and `uk`.

### Q2 [states] — The week or its answers cannot be read again (blocking)

- **Status:** answered
- **Question:** The browser is online, but after a refusal or failure the week, or only its answers, cannot be
  read again. What is shown?
- **Why it matters:** The dialog no longer holds the message. No status is known, and "The review below shows
  the latest data" would be false.
- **Recommended:** Week not read: only the page's load error with Try again, no banner, the focus on the
  title. Once a read succeeds, the page shows what it would have shown at first: the finalized week, the
  conflict banner after a refusal, otherwise the error banner with Retry Finalization. Only the answers not
  read after a refusal: the conflict banner, the load error with Try again in Your Reflection, and Finalize
  Week disabled until they are read. Only the answers not read after another failure: the answers stay and
  Retry Finalization is offered.
- **Answer:** "yes"
- **Decision:** As recommended: week not read → only the page load error with Try again, no banner, focus on the title; after a successful read the page shows the finalized week, the conflict banner (after a refusal) or the error banner with Retry Finalization. Only the answers not read after a refusal → conflict banner, load error with Try again in Your Reflection, Finalize Week disabled until they are read. Only the answers not read after another failure → the answers stay and Retry Finalization is offered.

### Q3 [states] — When a retry stops being valid (blocking)

- **Status:** answered
- **Question:** Retry Finalization is offered, and then the user edits an answer, or the page reads a change
  made elsewhere. Does the retry stay?
- **Why it matters:** Retry sends what was first confirmed, so after either change the server can only refuse
  it. After an edit "your answers are saved" may be false too.
- **Recommended:** No. At the first edit the error banner goes and the button is Finalize Week again, with its
  dialog, enabled once the answer is saved. When a re-read (the one after the failure, on
  the return of the connection, by Try again, or a later one) brings a change made elsewhere, the page shows the conflict of AC-1 at once. A change the page has not read yet is
  found by the server when Retry is pressed, with the same result (AC-3).
- **Answer:** "yes"
- **Decision:** As recommended: the retry does not stay. At the first edit of an answer the error banner goes and the button is Finalize Week again, with its dialog, enabled once the answer is saved. A re-read (after the failure, on reconnect, by Try again, or a later one) that brings a change made elsewhere shows the conflict state of AC-1 at once. A change not yet read is found by the server when Retry is pressed, with the same result (AC-3).

### Q4 [states] — The page during a retry, and how long banners stay (blocking)

- **Status:** answered
- **Question:** What does the page look like while a retry runs, and how long does each banner stay?
- **Why it matters:** No dialog covers the page then: an answer could be typed while the week is being locked.
- **Recommended:** The button is busy with a spinner until the answer and the re-read have ended, "Finalizing…"
  is announced and the answers are read-only meanwhile. The error banner goes when Retry is pressed and
  comes back, announced again, if it fails again. The conflict banner stays, also when the dialog is opened
  and cancelled, until the new confirmation is sent. Neither survives leaving or reloading the page.
- **Answer:** "yes"
- **Decision:** As recommended: while a retry runs the button is busy with a spinner until the answer and the re-read have ended, "Finalizing…" is announced and the answers are read-only. The error banner goes when Retry is pressed and comes back, announced again, if it fails again. The conflict banner stays, also when the dialog is opened and cancelled, until the new confirmation is sent. Neither banner survives leaving or reloading the page.

### Q5 [a11y] — Focus after a refusal or failure (blocking)

- **Status:** answered
- **Question:** Where does the focus go when the dialog closes on a refusal or failure, and after a failed retry?
- **Why it matters:** NFR-005 returns it to Finalize Week, at the bottom of a long page. The banner is at the
  top, so a person who sees the screen may notice no message at all.
- **Recommended:** To the page title, directly above the banner, in all these cases; the page scrolls there and
  the banner is announced. This is an exception to NFR-005 for this one dialog, because the review has to be
  read again. The alternative keeps the rule: focus on the button, and the banner may be off the screen.
- **Answer:** "yes" (to option A, the recommended one, of "A or B")
- **Decision:** Option A: the focus goes to the page title, directly above the banner, when the dialog closes on a refusal or failure and after a failed retry; the page scrolls there and the banner is announced. An exception to NFR-005 for this one dialog, recorded as D-08-20.

### Q6 [copy] — Banner texts

- **Status:** answered
- **Question:** May two approved banner texts change?
- **Why it matters:** D-08-17 says that the conflict banner mentions Goals and Projects; the mockup text does not.
  "Something went wrong on our side" is wrong when the user's connection was lost, and the page cannot
  always tell the two apart.
- **Recommended:** Conflict: "Contributions, progress, the plan, a goal, a project or your answers changed after
  you opened the confirmation. …" / «Внески, прогрес, план, ціль, проєкт або ваші відповіді змінилися після
  того, як ви відкрили підтвердження. …», the rest as in the mockup. Error: without its first sentence, "The
  week is still pending and your answers are saved." / «Тиждень досі очікує рефлексії, а ваші відповіді
  збережено.»
- **Answer:** "yes"
- **Decision:** Both texts change as recommended. Conflict: "Contributions, progress, the plan, a goal, a project or your answers changed after you opened the confirmation. The review below shows the latest data. Check it and finalize the week again." / «Внески, прогрес, план, ціль, проєкт або ваші відповіді змінилися після того, як ви відкрили підтвердження. Огляд нижче показує останні дані. Перевірте його та фіналізуйте тиждень ще раз.» Error: "The week is still pending and your answers are saved." / «Тиждень досі очікує рефлексії, а ваші відповіді збережено.» Titles and the button as in the mockup.

## Decisions

- C1 (Q1): Offline with no answer: "could not check" warning banner, button disabled until the week is checked, re-read on reconnect, never a resend by itself; a refusal already received shows the conflict banner with the offline sentence.
- C2 (Q2): A failed re-read of the week shows only the load error; the outcome banner appears once a read succeeds. A failed re-read of the answers after a refusal disables Finalize Week until they are read; after another failure the answers stay and Retry is offered.
- C3 (Q3): Retry Finalization is valid only for the review that was confirmed: an edit of an answer returns Finalize Week with its dialog; a re-read that brings a change shows the conflict state.
- C4 (Q4): During a retry: busy button, "Finalizing…" announced, answers read-only. The error banner is removed on Retry and returns on a new failure; the conflict banner stays until a new confirmation is sent; neither survives a reload.
- D-08-20 (Q5): After a refused or failed finalization, and after a failed retry, the focus goes to the page title (exception to NFR-005) — recorded in the epic's decisions.md.
- C6 (Q6): The conflict banner names a goal and a project (D-08-17); the error banner drops "Something went wrong on our side."

## Assumptions

- A1 (Q5): The answer "yes" to "A or B" was taken as option A, the recommended one; restated to the owner at close and confirmed ("yes").

## Out of scope

- The confirmation dialog, the finalized page and the BFF call (US-08-09-web); the refusal itself (US-08-09-api); the draft version conflict (US-08-07-web).
- Keeping the outcome across a reload or leaving the page (R10).

## Needs an ADR

- None.

## Spec checklist

spec.md must cover, for layer web:

- The outcome states of the page and what leads to each: conflict (`409 week_review_changed` on a
  week read as pending), error with Retry Finalization, unknown while offline, load error, finalized.
- The order: request → re-read of the status → the dialog closes → banner; nothing said before the
  status is known; no request repeated by the page itself.
- Banners: place, tone, texts `en` + `uk` (C1, C6), announcement, when each appears and goes (C4);
  no toast.
- The button: label, icon, busy and disabled states with their lines, for every state, including
  unsaved answers (R9) and offline (C1).
- Retry: the same request, no dialog, answers read-only meanwhile; what ends its validity (C3).
- Failed re-read of the week and of the answers only (C2).
- Focus and scroll after a refusal, a failure and a failed retry (D-08-20); a cancelled dialog as NFR-005.
- 320 px width; keyboard use; browser checks per ADR-021.
- What of `US-08-09-web/spec.md` AC-5 this story replaces.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given the week changed since the review, when the finalization is refused, then
  the review is read again, the dialog closes and a banner above the review says that the data
  changed; the focus is on the page title; the week stays pending, and finalizing needs the dialog
  and a new confirmation; the banner stays until that confirmation is sent. _(WR-AC-31, 44, 45;
  Screen 13; D-08-17, D-08-20)_
- AC-2 changed to: Given any other failure on a week that is read as pending, then the dialog closes,
  a banner says that the week is still pending and the answers are saved, the focus is on the page
  title, and the one primary action reads Retry Finalization. _(WR-AC-32, 33; Screen 14; D-08-20)_
- AC-3 changed to: Given Retry Finalization, when it is pressed, then the same request is sent
  without a second dialog, the button is busy and the answers are read-only until the outcome is
  known: success shows the finalized page, changed data the state of AC-1, another failure the
  banner of AC-2 again. An edit of an answer, or a re-read that brings a change, ends the retry:
  the button is Finalize Week with its dialog again. _(WR-AC-30; epic §7.3)_
- AC-4 unchanged.
- AC-5 added: Given the status cannot be read (the browser is offline, or the re-read fails), then
  the page does not say that the week is pending: offline, a banner says that the week could not be
  checked and Finalize Week is disabled until the connection returns and the week is read; online,
  the load error with Try again is shown and the outcome banner appears once a read succeeds.
  _(epic §7.2; web pattern 13; D-06-40)_
- The note "For CLARIFICATION: what the page does when the browser is offline" is removed (answered: AC-5).
