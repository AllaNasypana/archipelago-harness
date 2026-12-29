---
artifact_type: specification
story: US-08-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T09:29:00Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-28T09:27:29Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-10-web — Recover from a refused or failed finalization

## Summary

A finalization that did not succeed is reported on the week page, above the review, once the state of the
week is known: changed data asks for a new review and confirmation, any other failure offers **Retry
Finalization**, and offline the page says that it could not check. The error state of the dialog goes.

Terms: **review**, **row**, **confirmation**, **re-read**, **title** as in `US-08-09-web/spec.md`.
**Attempt** = the confirmation last sent and its answer: *refused* (`week_review_changed`) or *failed*
(anything else but success and an ended session). **Judged** = the review, then the answers, were read after
that answer arrived, and the outcome was decided from them.

## Acceptance criteria

- **AC-1** Given a confirmed dialog or a Retry, when the finalization is refused and the week is read as
  pending, then the dialog closes on the refreshed review under the conflict banner, the focus is on the
  title, and the button is Finalize Week, whose dialog takes a new confirmation. The banner stays, also when
  that dialog is opened and cancelled, until the new confirmation is sent.
  _(FR-043, BR-029, D22, D32, WR-12, WR-16, WR-AC-31, 44, 45, D-08-17, D-08-20, C4, C6)_
- **AC-2** Given any other failure, when the week is read as pending and nothing of the confirmation has
  changed, then the dialog closes, the error banner says that the week is pending and the answers are saved,
  the focus is on the title, and the one action of the row is Retry Finalization.
  _(D24, WR-AC-32, 33, §7.3, D-08-20, C6)_
- **AC-3** Given Retry Finalization, when it is pressed, then the error banner goes and the confirmation first
  sent is sent once more, without a dialog. Until the call and the re-read have ended the button is busy,
  "Finalizing…" is announced and the answers are read-only. Success shows the finalized page, a refusal AC-1,
  another failure AC-2 again, with the focus on the title each time. _(D23, WR-AC-30, §7.3, C4, ADR-016 §4)_
- **AC-4** Given a failed or refused call, then nothing is said before the re-read has ended. A week found
  finalized is shown as finalized, without a banner of a failure or a toast, and never with answers held from
  before (`US-08-09-web` AC-6). The page never sends the request again by itself, also not when the connection
  returns. _(§7.2, §12, NFR-003, ADR-016 §6, WR-AC-50)_
- **AC-5** Given the week cannot be read: offline, a warning banner says that the week could not be checked
  or, after a refusal, that its data changed; Finalize Week is disabled until the connection returns and the
  week is read. Online, only the load error with Try again is shown. In both cases the first read that
  succeeds shows what AC-1, AC-2, AC-4 or AC-6 says. _(§7.2, D-06-40, C1, C2)_
- **AC-6** Given a retry on offer, when an answer is edited, then the error banner goes and the button is
  Finalize Week with its dialog, enabled once the answer is saved. When a re-read brings a change made
  elsewhere, then the page shows the conflict of AC-1 at once; the focus stays where it is.
  _(§7.3, WR-AC-26, D20, D32, C3)_
- **AC-7** Given the week is read as pending but its answers are not: after a refusal, the conflict banner
  stands, Your Reflection shows its load error with Try again and Finalize Week is disabled until they are
  read; after another failure the answers held stay and AC-2 applies. _(D-08-05, D-08-14, C2)_

### What this replaces in `US-08-09-web/spec.md`

| Part | Now |
| --- | --- |
| AC-5: the error banner in the dialog with only Cancel; "After the confirm" rows *failed* + pending, not read, offline; dialog state *error* | replaced by this spec |
| AC-5: a week found finalized; nothing sent again without the user. Rows *finalized*, session ended, page left, closed by the page | stay as delivered |

## Out of scope

| What | Where it belongs |
| --- | --- |
| The confirmation, the finalized page, the BFF route and `lib/api/finalize-week.ts` | US-08-09-web, delivered, unchanged |
| The refusal, atomicity, locks, what counts as a change (BR-029, NFR-003, D-08-02, D-08-05, D-08-16, D-08-17) | US-08-08-api, US-08-09-api, US-08-10-api, delivered |
| The draft revision conflict and the autosave (BR-031, §10.1, ADR-012) | US-08-06-web, US-08-07-web, unchanged |
| Keeping an outcome after leaving or reloading the page (C4) | none: the week is read anew |
| Which record changed | not known |
| The pass in real Safari (D-08-01); review of the Ukrainian texts before launch (BR-032) | US-08-01-ops; EPIC-11 |

## Design — web

### Route

No new page, URL, BFF route or redirect. The re-read stays `router.refresh()` in `useRefreshTransition`, which
keeps client state (`01-app/03-api-reference/04-functions/use-router.md`), then the `GET` of the answers.

### Components

Paths under `features/reflections/`; the parts are flat in `components/reflection-view/`.

| File | Role |
| --- | --- |
| `week-review-gate.tsx` (change) | an empty slot between the header and what follows it, mounted for a read and an unread review; empty, it adds no gap |
| `finalize-outcome-banner.tsx` (new) | the `Banner` of an outcome |
| `finalize-week.tsx` (change) | the row with its Retry form, the status text of a retry, and the banner, rendered into the slot through a portal |
| `finalize-dialog.tsx` (change) | loses the error state and `cancelRef` |
| `hooks/use-finalize-week.ts` (change) | holds the attempt, sends a confirmation or a retry, re-reads, judges, moves the focus |
| `utils/finalize-outcome.ts` (new) | pure: attempt (sent versions, answer, offline, judged, answers read, edited since), review, version of the answers, autosave status → an outcome below |
| `utils/finalize-state.ts` (change) | the row states below |
| `requests/post-finalize-week.ts`, `types.ts` (change) | new outcome `refused` |
| `hooks/use-your-reflection.ts`, `reflection-answers.tsx` (change) | the additions under Your Reflection |

- The attempt lives where the dialog does, under the key of `useOpening`: leaving the page drops it. The
  review sections stay outside that key, so their view, filter and version are kept; hence the portal.
- The banner is computed from the attempt and what was read, never copied up by an effect (AGENTS.md → Rendering
  and data flow). The slot element is not looked up during render (pattern 13).

### Form

None.

### Judging

| Situation when the answer arrives | What leads to the judgement |
| --- | --- |
| online | the hook's own re-read; the dialog, or the busy button, stays until it has ended |
| offline (`navigator.onLine` false) | no refresh and no `GET`; the dialog closes at once. `usePageReread` reads the page on `online` |
| online, but the review is not read | Try again (`useRetryLoad`) or any later re-read of the page |

- In the last two rows the attempt waits for the next review that is read, whoever asked for it; the answers
  are then read and the attempt is judged once. An unchanged week has the same `reviewVersion`: a new read is
  recognised by the new `review` prop, not by its version.
- An answer edited while an attempt waits: its save holds the re-read of `usePageReread` as delivered
  (D-05-18, D-05-19), so the week is checked after that save. Try again is not held.

### UI states

**Outcome.** The first match wins.

| Outcome | When | Banner | Row |
| --- | --- | --- | --- |
| none | no attempt; review finalized; autosave `locked` (the week was finalized elsewhere); a new confirmation or a retry sent | none | as the row table |
| load error | the review is not read | none; the attempt is kept | none |
| unchecked | failed, not judged | offline: `unchecked`; otherwise none | `unchecked` |
| unchecked, refused | refused, not judged | offline: `changedOffline`; otherwise none | `unchecked` |
| conflict | refused, judged. A failed attempt with no edit here since the call counts as refused from the re-read on that has a `reviewVersion` or an answers `version` other than the confirmation | `changed` | Finalize Week |
| ended | failed, and an answer was edited since the call | none | Finalize Week |
| error | failed, judged, both versions as confirmed; answers that could not be read count as unchanged | `failed` | Retry Finalization |

- "Offline" in this table means: the answer arrived offline, and the load error has not been shown since. So the
  banner stays through a reconnect whose read succeeds, and never comes back after a load error: then only the
  disabled button with its line is shown until the judgement.
- An attempt that counts as refused stays so until a confirmation is sent, also when the change is undone or an
  answer is edited. An edit ends a retry for good: the saved text is never taken for a change made elsewhere.
- A background re-read that fails hides the banner with the review (D-05-22 is for
  queries); the next one that succeeds brings back what the table says.
- A finalization that commits late, after the week was read as pending, is found by the next re-read, or by
  Retry, which then succeeds without effect (ADR-016 §4).

**The row.** The first match wins; the review status is that of the last read.

| State | When | Button | Icon, line |
| --- | --- | --- | --- |
| retrying | from the press of Retry until its call and re-read have ended, also after a `204` | Retry Finalization, busy | `Lock`, `ready` |
| none | as delivered | no row | — |
| loading | as delivered; also answers "not read" after a refusal (see Your Reflection) | Finalize Week, disabled | `Info`, `loading` |
| saving, failed, conflict | as delivered (autosave) | Finalize Week, disabled | `Info`, as delivered |
| unchecked | see Outcome | Finalize Week, disabled | `Info`, `unchecked` |
| retry | outcome error | Retry Finalization, enabled | `Lock`, `ready` |
| ready | all else | Finalize Week, enabled | `Lock`, `ready` |

Two presses of Retry send one request, always with the confirmation of the attempt, never versions read since.

**Your Reflection.** As delivered, with these additions. The last two hold while the autosave is `untouched` or
`saved`: unsaved text, typed under the load error of the page for example, is never hidden, its field and save
state stay. Offline the answers stay as last read and can be edited.

| When | Shows |
| --- | --- |
| a retry runs | the fields read-only, no banner of their own |
| an attempt was judged without its answers, and it counts as refused or the week is then found finalized | "not read": the delivered load error with Try again instead of the answers, until a read succeeds |
| a waiting attempt, failed or refused, meets a finalized review (reconnect or Try again) | from the first render of that review nothing of the answers held: the delivered skeletons until the read of the judgement ends, then its answers as text; if it fails, "not read" until a read succeeds |

**Focus.**

| Event | Focus |
| --- | --- |
| dialog cancelled (button, Esc, click outside) | Finalize Week (NFR-005) |
| dialog closed by any outcome, offline and load error included | title |
| retry ended with any outcome | title |
| an outcome that appears or changes after a later re-read (return of the connection, poll) | not moved, except from a control that goes: title, as delivered; Try again of the load error goes to the title as delivered |

The page scrolls to the title; the banner is directly under it.

### Design

| Item | Decision |
| --- | --- |
| Mockup | `10-reflection-finalize.html` states 13 and 14 (`weekBanner`, `finalizeRow` in `reflection.js`), with the texts of C6. Offline, load error and a running retry are not drawn: C1, C2, C4 |
| README | EPIC-08 → Finalization conflict and server error: banners on the page, the exception to Foundations → Messages and to the dialog of ADR-016 §6. Foundations → Actions: one primary button in the row |
| Banner | `Banner`: `warning` for `changed`, `changedOffline`, `unchecked`; `destructive` for `failed`. No action in it, no toast (FR-049); orange is not the error colour (NFR-007) |
| Button | `default`, the classes of the delivered one; `RotateCw` before Retry Finalization; busy = `isLoading` with `keepFocus`, the label stays. No new token or class |

### Strings

Under `reflections.week.finalize`. Reused: `action`, `ready`, `loading`, `dialog.finalizing` (also the
status text of a retry). Removed: `dialog.errorTitle`, `dialog.errorText`.

| Key | `en` | `uk` |
| --- | --- | --- |
| `retry` | Retry Finalization | Повторити фіналізацію |
| `unchecked` | Finalize Week is available when the week has been checked. | Фіналізувати тиждень можна, коли його стан перевірено. |
| `outcome.changedTitle` (also offline) | The week was not finalized: its data changed | Тиждень не фіналізовано: його дані змінилися |
| `outcome.changedText` | Contributions, progress, the plan, a goal, a project or your answers changed after you opened the confirmation. The review below shows the latest data. Check it and finalize the week again. | Внески, прогрес, план, ціль, проєкт або ваші відповіді змінилися після того, як ви відкрили підтвердження. Огляд нижче показує останні дані. Перевірте його та фіналізуйте тиждень ще раз. |
| `outcome.changedOfflineText` | Contributions, progress, the plan, a goal, a project or your answers changed after you opened the confirmation. The latest data is shown when the connection returns. | Внески, прогрес, план, ціль, проєкт або ваші відповіді змінилися після того, як ви відкрили підтвердження. Останні дані зʼявляться, коли зʼєднання відновиться. |
| `outcome.failedTitle` | The week could not be finalized | Не вдалося фіналізувати тиждень |
| `outcome.failedText` | The week is still pending and your answers are saved. | Тиждень досі очікує рефлексії, а ваші відповіді збережено. |
| `outcome.uncheckedTitle` | We could not check whether the week was finalized | Не вдалося перевірити, чи тиждень фіналізовано |
| `outcome.uncheckedText` | You are offline. The week is checked again when the connection returns. | Ви не в мережі. Тиждень буде перевірено знову, коли зʼєднання відновиться. |

### BFF and data

The BFF call is the delivered one, for a confirmation and for a retry.

| BFF answer | Browser |
| --- | --- |
| `204` | `finalized` |
| `409` with `code: 'week_review_changed'` | `refused` |
| `401` with `session_*` | `session_ended`: the page is replaced, no banner |
| any other status or code, an unreadable body, a network error | `failed` |

- The code decides, not the status (pattern 07). No mutation retry (ADR-016 §6). Both queries are invalidated when
  a retry settles too, as delivered. No version, answer or error is logged or put in a URL (NFR-004).
- The web computes no week and no date (ADR-014).

### Accessibility

| Rule | Decision |
| --- | --- |
| Keyboard path | Finalize Week → Enter → Cancel → Tab → confirm → Enter → title (error banner) → Tab … → Retry Finalization → Enter → title. Conflict: title → Tab … → Finalize Week → Enter → Cancel → Esc → Finalize Week |
| NFR-005 exception | title instead of the opener after a refusal or failure (D-08-20) |
| Banner | `role="alert"`; a new node per outcome and per failed retry, inserted when the dialog no longer hides the page, so that it is announced |
| Retry | "Finalizing…" in an always-mounted visually hidden `role="status"` of the page; the button is described by its line and keeps the focus while busy |
| NFR-005, NFR-006 | every state has a text, not colour alone; no horizontal scroll at 320 px in any state, `en` and `uk` |

## Tests

Component tests use `src/test/finalize-week-harness.tsx`. "One `POST`" = one in all since the confirm.
Browser checks follow ADR-021; past weeks come from `moveBackWeeks` (D-08-04), never from SQL (D-08-18).

| Case | Level | The test asserts |
| --- | --- | --- |
| Outcome table | unit | each row, and its precedence; a changed review and changed answers each give the conflict; an edit then a newer answers version gives none; failed → conflict stays one after an edit and when the versions match again |
| Row table | unit | each new state, and its precedence with the delivered ones |
| BFF answers | unit | `409` with the code → `refused`; `409` with another code or no body, `400`, `403`, `500`, a network error → `failed`; one call each |
| AC-1: after the dialog | component | `en`, `uk`: dialog busy and no alert until the re-read ends; then one alert, a warning, between the header and the cards, with its texts; new figures shown; focus on the title; Finalize Week enabled; one `POST`; no toast |
| AC-1: refused, versions unchanged | component | the conflict banner all the same |
| AC-1: a new confirmation | component | the dialog opened and cancelled leaves the banner and returns the focus to Finalize Week; confirmed, the banner goes and the body has the versions read after the refusal |
| AC-2 | component | `en`, `uk`; `500` and a network error: no alert before the re-read ends, then one error alert, focus on the title, Retry Finalization, no Finalize Week, one `POST`, no toast |
| AC-3: sending | component | no dialog; the body equals the first one; two presses send one; the banner is gone |
| AC-3: busy | component | until the call and the re-read end, also after a `204`: the button is there with `aria-busy`, status text, fields read-only; afterwards on a pending week editable again |
| AC-3: ends | component | success → finalized page; refused → AC-1; failed → a new alert node and Retry; each with the focus on the title |
| AC-4: found finalized | component | after a failed and after a refused call, from the dialog and from Retry: no alert at any time, finalized page, focus on the title |
| AC-4: a waiting attempt meets a finalized week | component | failed and refused, by reconnect and by Try again, with other answers stored: once the review is there, skeletons, no field and none of the text held, also when a read begun before the review has ended; then the stored answers as text. That read fails: load error, none of the text held; Try again → the stored answers. No alert of the attempt |
| AC-5: offline, failed | component | `en`, `uk`, from the dialog and from Retry: at once the banner "could not check", focus on the title, button disabled with its line; no refresh, no `GET` |
| AC-5: offline, refused | component | `en`, `uk`: the conflict title with the offline text; the same button; after the reconnect the full text and Finalize Week enabled |
| AC-5: the connection returns | component | the banner stays until a finalized review is there or the re-read ends; then finalized page, error with Retry, conflict for a changed week, or load error; one `POST`; the focus does not move |
| AC-5: review not read | component | after a failed and a refused call: load error, no alert, no row, focus on the title; Try again → each outcome (finalized, error, conflict); a second failed read keeps the load error |
| AC-5: offline, then the review not read | component | failed and refused: offline banner; reconnect → load error, no alert; Try again → no alert and the button disabled with the `unchecked` line until the answers are read, then the error or the full conflict banner |
| AC-6: edit | component | at the first character the banner goes, Finalize Week disabled with the saving line; saved: enabled, opens the dialog, sends the new answers version; no conflict banner from the own save |
| AC-6: edit while offline | component | the "could not check" banner stays, the row has the line of the save; after the save and a pending read: no banner, Finalize Week |
| AC-6: a change elsewhere | component | a later re-read with a new review, and one with new answers only: the conflict banner replaces the error, Finalize Week, focus not moved |
| AC-7: refused | component | conflict banner, load error in Your Reflection, no answer text, button disabled with the loading line; Try again → answers, button enabled |
| AC-7: unsaved text | component | refused, review not read, text typed, Try again, answers not read: the text and its save state stay under the conflict banner |
| AC-7: failed | component | answers stay, error banner, Retry enabled; with a changed review: as after a refusal; then read as finalized, answers still not read: load error, none of the text held |
| Background re-read fails under `changed` and `failed` | component | load error, no alert; the next read brings the banner back |
| Week finalized elsewhere under a banner | component | finalized page, no alert of the attempt |
| Session ended in a retry and in its re-read | component | redirect once; no alert |
| Page left with a banner, and during a retry | component | shown again: no banner, Finalize Week; no refresh and no focus move by the hidden page; both queries invalidated |
| View, filter and plan version of the review | component | kept when a banner appears |
| NFR-005: keyboard path | browser | both paths above in Chromium, Firefox and WebKit; the failure made with `page.route`; the title is in the viewport after each outcome |
| AC-1: a real conflict | browser | a Contribution of the week is changed by a BFF call while the dialog is open; confirm → conflict banner and new figures; a new confirmation finalizes the week |
| AC-5: a real loss of connection | browser | the call is held with `page.route` and never reaches the api, then `context.setOffline` and the call aborted: banner, no document load; back online: error with Retry; Retry finalizes the week |
| NFR-006: 320 px | browser | `en`, `uk`: conflict, error, could not check, conflict offline, retry busy, conflict with answers not read |

## Open points

- For the human, derived from C3: an answer edited while "could not check" is shown leaves a week then read as
  pending with Finalize Week and no banner, because the retry has ended. If its save failed offline, it
  holds the re-read (`useRereadHold` in `use-answers-autosave.ts`): the offline banner stays after the reconnect
  until Retry of the save, as the line of the row says.
- R4: the dialog closes after the re-read, not before it as the word order of the story's AC-1 has it.
- Existing tests this story makes wrong: `context.md` → Traps. The browser check that opens the dialog before
  the change does so because the revision poll would otherwise re-read the page first.
- The answers read by `usePageReread` on `online` may end before the review does: the judgement needs a read
  that started after the new review arrived.

## Feedback addressed

- F1: AC-4, Your Reflection (last row), Focus, Tests "a waiting attempt meets a finalized week", "AC-7: failed".
- F2: "Offline" under Outcome, a Tests row "offline, then the review not read".
- F3: first open point. F4: Components. F5: not taken; PLANNING may add it.
