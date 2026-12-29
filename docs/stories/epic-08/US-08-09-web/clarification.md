---
artifact_type: clarification
story: US-08-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T21:48:46Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
---

# US-08-09-web — Clarification

## Questions

### Q1 [states] — Finalize Week without readable answers or review

- **Status:** answered
- **Question:** What does Finalize Week show while the answers are still being read, when they could not be
  read, and when a re-read of the review failed?
- **Why it matters:** Then the page has no version of the answers or of the review to confirm. AC-1 and the
  mockup give a reason only for an unsaved, saving, failed or conflicting answer.
- **Recommended:** Answers being read or not read: the button is disabled with the line "Finalize Week is
  available when your answers are loaded." / «Фіналізувати тиждень можна, коли відповіді завантажено.»
  Review not read: no Finalize row, because the page shows no review to confirm.
- **Answer:** "yes, accept the recommendation"
- **Decision:** While the answers are being read or could not be read, Finalize Week is disabled with the
  line "Finalize Week is available when your answers are loaded." / «Фіналізувати тиждень можна, коли
  відповіді завантажено.»; when the review is not read, the page has no Finalize row.

### Q2 [states] — Refused or failed finalization until US-08-10-web

- **Status:** answered
- **Question:** Until US-08-10-web, what does the dialog say when the finalization is refused or fails, and
  what can the user do then?
- **Why it matters:** The Notes only say that the dialog reports the failure. After `409
  week_review_changed` the same confirmation can never succeed, and BR-029 asks for a new review first.
- **Recommended:** One error banner in the dialog for every failure: "The week could not be finalized" with
  "Close this dialog, check the week and your answers, and finalize it again." / «Не вдалося фіналізувати
  тиждень», «Закрийте це вікно, перевірте тиждень і свої відповіді та фіналізуйте ще раз.» Only Cancel
  stays. Before it speaks, the dialog stays busy while the review and the answers are read again: a week
  that turns out finalized (a lost answer) closes the dialog and is shown. Offline nothing is read again
  and the banner comes at once.
- **Answer:** "yes, accept the recommendation"
- **Decision:** Every refused or failed finalization shows one error banner in the dialog ("The week could
  not be finalized" / "Close this dialog, check the week and your answers, and finalize it again.", with
  the `uk` texts above) and leaves only Cancel. Before the banner the dialog stays busy while the review
  and the answers are read again; a week found finalized closes the dialog and is shown. Offline nothing is
  read again and the banner comes at once.

### Q3 [states] — Unsaved text on a week finalized elsewhere

- **Status:** answered
- **Question:** The week is finalized elsewhere while this page holds text that was not saved. AC-4 says that
  the answers of a finalized week are text. Which text is shown?
- **Why it matters:** US-08-06-web and US-08-07-web keep the typed text in read-only fields so that it can be
  copied. The stored answers would replace it. With the new page banner, "This week is finalized" would
  also stand twice.
- **Recommended:** The typed text stays as delivered until the page is left; the week opened again shows the
  stored answers as text. The banner in the section gets the title "Your last change was not saved" /
  «Вашу останню зміну не збережено» and the text "The week was finalized in another tab or on another
  device. You can still copy your text from here." / «Тиждень фіналізовано в іншій вкладці або на іншому
  пристрої. Текст звідси ще можна скопіювати.»
- **Answer:** "yes, accept the recommendation"
- **Decision:** Text typed and not saved when the week is finalized elsewhere stays in its read-only fields
  until the page is left; the week opened again shows the stored answers as text. The section banner then
  reads "Your last change was not saved" / "The week was finalized in another tab or on another device. You
  can still copy your text from here." (with the `uk` texts above), so "This week is finalized" stands once.

### Q4 [states] — Finalized, but the page cannot be read again

- **Status:** answered
- **Question:** The server has finalized the week, but the page cannot be read again. What is shown?
- **Why it matters:** AC-3 ends with the finalized page, which needs that read. An error in the dialog would
  say that a finalized week is not finalized.
- **Recommended:** The dialog stays busy until the re-read ends. If it fails, the dialog closes and the page
  shows its load error with Try again, as for any failed read of a week; the focus is on the title.
- **Answer:** "yes, accept the recommendation"
- **Decision:** After the server finalized the week the dialog stays busy until the page is read again; when
  that read fails, the dialog closes and the page shows its load error with Try again, the focus on the title.

### Q5 [copy] — Whitespace-only answer

- **Status:** answered
- **Question:** Does an answer of only spaces or empty lines count as blank?
- **Why it matters:** Answers are stored exactly as typed, so such an answer would show an empty box.
- **Recommended:** Yes: it reads "No answer.". The stored text does not change.
- **Answer:** "yes, accept the recommendation"
- **Decision:** On a finalized week an answer of only spaces or empty lines reads "No answer." / «Без
  відповіді.»; the stored text does not change.

## Decisions

- C1 (Q1): Answers loading or not loaded → Finalize Week disabled with "Finalize Week is available when
  your answers are loaded." / «Фіналізувати тиждень можна, коли відповіді завантажено.»; review not read →
  no Finalize row.
- C2 (Q2): Any refused or failed finalization → one error banner in the dialog, only Cancel stays; the
  review and the answers are re-read first (dialog busy), a week found finalized is shown as finalized;
  offline the banner comes at once without a re-read.
- C3 (Q3): Unsaved typed text on a week finalized elsewhere stays in read-only fields until the page is
  left; the section banner is retitled "Your last change was not saved" with the copy-your-text line; the
  reopened week shows the stored answers as text.
- C4 (Q4): Finalized but the re-read fails → the dialog closes and the page shows its load error with Try
  again, focus on the title; no error in the dialog.
- C5 (Q5): A whitespace-only answer of a finalized week reads "No answer."; stored text unchanged.

## Assumptions

- None.

## Out of scope

- The page states after a refused or failed finalization, Retry Finalization and the offline page state
  (US-08-10-web); until then the dialog banner of C2 is the only report.
- Changing how US-08-06-web and US-08-07-web keep typed text; only the section banner's title and text
  change (C3).

## Needs an ADR

- None.

## Spec checklist

- The Finalize row on the pending week's page: every state of the button and its line (ready, waiting or
  saving, failed, conflict, answers loading or not loaded — C1), `aria-disabled` with `aria-describedby`,
  and no row when the review is not read.
- The confirmation dialog: texts, the four locked items, focus on Cancel, Esc and click outside, the busy
  state, focus return (NFR-005).
- The BFF call: what is sent (`reviewVersion`, answers `version`), a repeated finalization as a success.
- Failure in the dialog (C2): the re-read before the banner, the banner texts, only Cancel, the week found
  finalized, offline.
- Success (AC-3): the re-read, the finalized page with focus on its title, no toast; the failed re-read (C4).
- The finalized page: banner with the time in the week's timezone, answers as text with line breaks, "No
  answer." for a blank or whitespace-only answer (C5), no Finalize Week and no Reopen.
- Unsaved text on a week finalized elsewhere (C3): fields kept, the new banner title and text, the existing
  specs that read `finalizedBanner.title`.
- Every new string with its `en` and `uk` key; browser checks for keyboard use and 320 px (ADR-021),
  finalizing through the page or the BFF.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a pending week, then Finalize Week is available also without a plan, time or
  answers, and is disabled with a line that says why while an answer is unsaved, being saved, failed to
  save or in conflict, and while the answers are being read or could not be read; when the review is not
  read, the page has no Finalize row. _(WR-AC-26, 36, 37, 38; Screen 09)_
- AC-3 changed to: Given the dialog, when it is confirmed, then it stays open as Finalizing… until the
  server answers and the page is read again; then the page itself shows Finalized with the focus on its
  title, and no toast. A refused or failed finalization shows one error banner in the dialog and leaves
  only Cancel; a finalized week whose page cannot be read again closes the dialog onto the page's load
  error. _(WR-AC-50; Screens 10, 11)_
- AC-4 changed to: Given a finalized week, then a banner gives the time of finalization, the review reads
  as it was, the answers are text with "No answer." for a blank or whitespace-only one, and there is
  neither Finalize Week nor Reopen. _(WR-AC-34, 35, 53; Screen 12)_
- Note added: Text typed and not saved when the week is finalized elsewhere stays in its read-only fields
  until the page is left; the banner of the section then reads "Your last change was not saved".
