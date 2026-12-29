---
artifact_type: specification
story: US-08-09-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T22:06:05Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-27T22:02:51Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-08-09-web — Finalize a week and see it read-only

## Summary

The page of a pending week gets **Finalize Week** with a confirmation dialog; then the same page is the
finalized week, with nothing to edit. A failure is reported in the dialog until US-08-10-web.

Terms: **review** = the server-read part of the page. **Row** = the Finalize card under Your
Reflection. **Confirmation** = `reviewVersion` of the review and `version` of the answers.
**Re-read** = the review and the answers read again. **Title** = the page `h1`.

## Acceptance criteria

- **AC-1** Given a pending week whose answers are loaded and hold no unsaved change, then the row offers
  Finalize Week, also without a plan, time or answers and whatever other weeks are pending. While an
  answer is unsaved, being saved, failed to save or in conflict, or the answers are being read or could
  not be read, the button is disabled and the line beside it says why. When the review is not read, there
  is no row. _(WR-AC-03, WR-AC-26, WR-AC-36, WR-AC-37, WR-AC-38, WR-10, WR-11, WR-14, BR-031, D20, C1)_
- **AC-2** Given an enabled Finalize Week, when it is pressed, then a dialog names the week, lists the four
  locked things and says that a finalized week cannot be reopened. The focus is on Cancel. Cancel, Esc and
  a click outside close it, send nothing and return the focus to Finalize Week.
  _(WR-AC-27, WR-AC-28, D09, D27, §7.1, NFR-005)_
- **AC-3** Given the dialog, when it is confirmed, then the confirmation taken when it opened is sent once,
  and the dialog stays open as Finalizing… until the server has answered and the re-read has ended. Then it
  closes, the page shows Finalized, the focus is on the title and there is no toast.
  _(WR-09, WR-AC-50, BR-029, FR-043, §7.2, §10.1, FR-049)_
- **AC-4** Given a finalized week, then a banner gives the time of finalization in the week's timezone, the
  review shows what the api gives, each answer is text with its line breaks, a blank or whitespace-only one
  reads "No answer.", and there is no Finalize Week, no Reopen and, except for the text of AC-7, no field.
  _(WR-AC-34, WR-AC-35, WR-AC-53, WR-13, D10, D-08-02, C5)_
- **AC-5** Given a confirmed dialog, when the finalization is refused or fails, then the dialog stays busy
  during the re-read, and then shows one error banner with only Cancel left. A week that the re-read finds
  finalized closes the dialog and is shown as in AC-3. Offline nothing is read again and the banner comes at
  once. Nothing is sent again without a new confirmation. _(C2, D24, BR-029, ADR-016 §4, §6, NFR-003)_
- **AC-6** Given the server has finalized the week, when the review cannot be read again, then the dialog
  closes, the page shows its load error with Try again and no error of the finalization, and the focus is on
  the title. Offline nothing is read: the dialog closes in the same way, and the review stays as last read,
  without Finalize Week, until the connection returns. Answers not read again are never shown as final: their
  place has the load error with Try again. _(C4, §7.2, D-05-22)_
- **AC-7** Given text whose save was refused because the week was finalized elsewhere, or that was in
  conflict when the review turned finalized, then it stays in read-only fields until the page is left, under
  a banner that says that the last change was not saved. Text of a failed save keeps its field and Retry
  until a save is answered. The week opened again shows the stored answers as text. _(C3)_

## Out of scope

| What | Where it belongs |
| --- | --- |
| Failure banners on the page, Retry Finalization, the offline page state (README → EPIC-08, §7.2, §10.1, §12, FR-043) | US-08-10-web |
| That the finalized review keeps its names and figures (WR-AC-53) | US-08-10-api, delivered |
| The refusal itself, atomicity, locks (BR-029, D-08-16, D-08-17) | US-08-08-api, US-08-09-api, delivered |
| Links from the Dashboard and Weekly Focus; an Updated notice (D-08-03) | US-08-11-web, US-08-12-web; none |
| How typed text is kept, saved and put in conflict | US-08-06-web, US-08-07-web; only the banner changes (AC-7) |
| The pass in real Safari (D-08-01) | US-08-01-ops |
| Removal with the account (D10) | the account deletion story |

## Design — web

### Route

| Item | Decision |
| --- | --- |
| Page | `/[locale]/reflection?week=<Monday>`, route group `(protected)`: no new page or redirect. The current week still shows the overview (`requireWeekReview`, WR-AC-03) |
| BFF | new `app/api/reflections/weeks/[week]/finalize/route.ts`; `params` is a promise (`01-app/03-api-reference/03-file-conventions/route.md`) |
| Re-read of the review | `router.refresh()` in `useRefreshTransition`; it keeps client state (`01-app/03-api-reference/04-functions/use-router.md`) |

### Components

Paths under `features/reflections/`; the parts are flat in `components/reflection-view/`.

| File | Role |
| --- | --- |
| `week-review-gate.tsx` (change) | draws `FinalizedBanner` between header and cards; passes `YourReflection` a `review` prop with `weekStart`, `weekEnd`, `status`, `reviewVersion` only, or `null` |
| `finalized-banner.tsx` (new, server) | `Banner` (info) with the time; drawn when `finalizedAt` is not `null` |
| `your-reflection.tsx`, `reflection-answers.tsx` (change) | pass the prop on; `ReflectionAnswers` draws the section, as fields or as text, and beside it `FinalizeWeek`, always mounted |
| `final-answer.tsx` (new) | question as `h3`, answer as text or "No answer." |
| `finalize-week.tsx` (new) | the row, if any, and the dialog; one call of `useFinalizeWeek` |
| `finalize-dialog.tsx` (new) | `ConfirmDialog`, without a URL (pattern 03) |
| `hooks/use-finalize-week.ts` (new) | confirmation, call, re-read, outcome, focus on close |
| `hooks/use-your-reflection.ts`, `use-week-answers.ts` (change) | read the answers of a finalized week too; give the answers' `version`, a re-read, and a way to say that the server has finalized the week |
| `utils/finalize-state.ts` (new) | pure: review status, answers loaded or not, `AutosaveStatus` → a row state below |
| `requests/post-finalize-week.ts` (new) | the browser call → `finalized`, `session_ended` or `failed` |
| `schemas/finalize-week-body-schema.ts`, `utils/parse-finalize-week-body.ts` (new) | the BFF body; the parser is exported through `server.ts` |
| `lib/api/finalize-week.ts` (new), `lib/api/get-week-review.ts` (change) | see BFF and data |

- `FinalizeWeek` lives inside `ReflectionAnswers`, which `useOpening` keys: a page left comes back with
  the dialog closed.

### Form

None: the dialog has no field, and the api spec has no shared vectors.

### UI states

**The row.** The first match wins. The review status is that of the last read.

| State | When | Button | Icon, line |
| --- | --- | --- | --- |
| none | review `null` or finalized; the server has confirmed the finalization; autosave `locked` | no row | — |
| loading | no answers held: being read, or the read failed | disabled | `Info`, `loading` |
| saving | `waiting` or `saving`, a Retry included | disabled | `Info`, `saving` |
| failed | `failed` | disabled | `Info`, `failed` |
| conflict | `conflict` | disabled | `Info`, `conflict` |
| ready | `untouched` or `saved`; also while or after a background re-read of the answers fails | enabled | `Lock`, `ready` |

A row that goes while its button has the focus leaves the focus to the title.

**The dialog.** Opening it takes the confirmation and the dates of the week; later reads do not change them.

| State | When | Shows |
| --- | --- | --- |
| open | Finalize Week pressed | title, text with the week, list, Cancel, Finalize Week |
| closed by the page | open, not confirmed, and a running refresh brings a finalized or an unread review | closed; focus on the title; not opened again by itself |
| Finalizing… | from the confirm until the call and the re-read have ended | confirm with a spinner, Cancel disabled, the status `finalizing`; Esc, a click outside, a second press do nothing |
| error | see below | the same texts, the error banner, only Cancel; the focus moves to Cancel |

**After the confirm.** The re-read runs after every answer, except offline (`navigator.onLine` false when the
answer arrives: a refresh would load the whole page again, pattern 13) and on an ended session.

| Answer | Review after the re-read | Result |
| --- | --- | --- |
| finalized | finalized | dialog closed, finalized page, focus on the title |
| finalized | not read | dialog closed, load error of the page, focus on the title (AC-6) |
| finalized, offline | not asked | dialog closed, no banner, focus on the title; the review as last read, no row; the answers "not read" |
| failed | finalized | as the first row, no banner |
| failed | pending | error; Cancel returns the focus to Finalize Week, whose next press takes a new confirmation |
| failed | not read | error over the load error of the page; Cancel gives the focus to the title |
| failed, offline | not asked | error at once; Cancel returns the focus to Finalize Week |
| session ended, in the call or the re-read | — | the page is replaced; the dialog stays busy, no banner |

- A failure shows no toast (C2). The web does not tell `week_review_changed` apart here.
- Answers not read again change no row above. On a finalized week Your Reflection is then "not read", also
  under the load error of the page; after a failed call with the review pending or not read, the answers
  held stay.
- After an offline row `usePageReread` reads the review and the answers on `online`.
- Page left while finalizing (browser Back): the outcome moves no focus, shows nothing and refreshes no
  page; the queries below are still invalidated. A page brought back may say Pending; confirming again
  succeeds without effect.

**Your Reflection.** The week counts as finalized when the review says so or the server has confirmed the
finalization (AC-6). Under the busy dialog the section keeps what it shows until the re-read has ended.

| State | When | Shows |
| --- | --- | --- |
| fields | pending; or finalized while the autosave is `waiting`, `saving` or `failed` | as delivered, Retry included; a save refused with `week_finalized` → locked, a stored one → text |
| locked | autosave `locked` | read-only fields under the warning banner with its new title and text |
| text | finalized, autosave `untouched` or `saved` | title, three questions with their answers; no save status, "Every answer is optional…" line or count |
| none | the review was never read | no section, as delivered |
| text, being read / not read | the same, no answers held; not read also when the answers were not read again after a confirm, until a read succeeds | the delivered skeletons / the delivered load error with Try again, no answer |

A later background re-read that fails keeps the text (D-05-22). A field that holds the focus when the fields
become text leaves it to the title.

### Design

| Item | Decision |
| --- | --- |
| Mockups | `10-reflection-finalize.html` without its Conflict and Server Error; `02-reflection-week.html`: the row in each state |
| README | EPIC-08: Finalize Week, Finalized; Foundations: Dialogs, Actions, Messages. "No answer." has its full stop (context → Drift) |
| Row | `section` named by `label`: `card` with the mockup's flex classes, `.hint-line`, `.line-icon`; button `default` with `Lock`, full width below `sm` |
| Dialog | confirm `default` with `Lock`, not destructive; Cancel `outline`; `.consequence-list` under its heading; the banner is `destructive`, under the list |
| Answers | `.field-group`; text in `.readonly-field whitespace-pre-line wrap-anywhere`; "No answer." in `text-sm text-muted-foreground`. No new token or class |

### Strings

Under `reflections.week`. Reused: `focus.page.finalizedBanner.title` for the page banner,
`common.finalized`, `common.loading`, both `subtitle` texts.

| Key | `en` | `uk` |
| --- | --- | --- |
| `finalize.label` | Finalization | Фіналізація |
| `finalize.action` | Finalize Week | Фіналізувати тиждень |
| `finalize.ready` | Finalizing locks this week for good: its contributions, progress updates, plan versions and your answers. It cannot be undone. | Фіналізація блокує цей тиждень назавжди: його внески, оновлення прогресу, версії плану та ваші відповіді. Її не можна скасувати. |
| `finalize.loading` | Finalize Week is available when your answers are loaded. | Фіналізувати тиждень можна, коли відповіді завантажено. |
| `finalize.saving` | Finalize Week is available when your answers are saved. | Фіналізувати тиждень можна, коли відповіді збережено. |
| `finalize.failed` | Your last change is not saved. Retry the save to finalize the week. | Вашу останню зміну не збережено. Повторіть збереження, щоб фіналізувати тиждень. |
| `finalize.conflict` | Load the latest answers to finalize the week. | Завантажте останні відповіді, щоб фіналізувати тиждень. |
| `finalize.dialog.title` | Finalize this week? | Фіналізувати цей тиждень? |
| `finalize.dialog.description` | The week of {week} will be locked for good. A finalized week cannot be reopened. | Тиждень {week} буде заблоковано назавжди. Фіналізований тиждень не можна відкрити знову. |
| `finalize.dialog.locked` | These can no longer be changed: | Це більше не можна буде змінити: |
| `finalize.dialog.contributions` | The contributions of this week | Внески цього тижня |
| `finalize.dialog.progress` | The progress updates of this week | Оновлення прогресу цього тижня |
| `finalize.dialog.plan` | The weekly plan and its versions | Тижневий план і його версії |
| `finalize.dialog.answers` | Your reflection answers | Ваші відповіді рефлексії |
| `finalize.dialog.cancel` | Cancel | Скасувати |
| `finalize.dialog.finalizing` | Finalizing… | Фіналізація… |
| `finalize.dialog.errorTitle` | The week could not be finalized | Не вдалося фіналізувати тиждень |
| `finalize.dialog.errorText` | Close this dialog, check the week and your answers, and finalize it again. | Закрийте це вікно, перевірте тиждень і свої відповіді та фіналізуйте ще раз. |
| `finalizedDescription` | Finalized on {time}. Its contributions, progress updates, plan versions and answers are read-only. | Фіналізовано {time}. Його внески, оновлення прогресу, версії плану та відповіді доступні лише для перегляду. |
| `answers.noAnswer` | No answer. | Без відповіді. |
| `answers.finalizedTitle` (new) | Your last change was not saved | Вашу останню зміну не збережено |
| `answers.finalizedDescription` (new text) | The week was finalized in another tab or on another device. You can still copy your text from here. | Тиждень фіналізовано в іншій вкладці або на іншому пристрої. Текст звідси ще можна скопіювати. |

`{week}` = `formatCalendarRange`; `{time}` = `formatDateTime` with the `timeZone` of the review (ADR-020).

### BFF and data

| Part | Contract |
| --- | --- |
| `POST /api/reflections/weeks/[week]/finalize` | `withSameOrigin`; body `{ reviewVersion: string (opaque, form not checked), answersVersion: integer 0…2147483647 }`, rebuilt from the parsed fields; another body → `400 validation_failed` with no api call; success `204`; failure through `sessionFailureResponse` |
| `finalizeWeek(week, body)` | `POST /api/v1/reflections/weeks/{week}/finalize`; `200` whose `status` is `finalized` → ok; expected `401 session_invalid`, `401 session_expired`, `409 week_review_changed`; all else `unexpected` |
| `getWeekReview` | also returns `reviewVersion`, `finalizedAt`, `timeZone`; without a string `reviewVersion` the read is `unexpected` |

| BFF answer | Browser |
| --- | --- |
| `204` | `finalized`, also for a week finalized before (ADR-016 §4), whose stored answers may differ from those shown |
| `401` with `session_*` | `useSessionEndedRedirect` |
| `400`, `403`, `409`, `5xx`, network error | `failed` |

- When the call settles, except on an ended session: `PAST_WEEKS_QUERY_KEY` and
  `CONTRIBUTIONS_QUERY_KEY` are invalidated. `reportDashboardSave()` is not called (D-08-03).
- No version, answer or error is logged or put in a URL (NFR-004).

### Accessibility

| Rule | Decision |
| --- | --- |
| Keyboard path | last answer field → Finalize Week → Enter → Cancel → Tab → confirm → Tab → Cancel; Esc → Finalize Week. Confirm → title after a success; Cancel after a failure, then Enter → Finalize Week |
| Button | described by the line; disabled = `aria-disabled`, reachable |
| Announcements | `finalizing` in an always-mounted visually hidden `role="status"`; the error banner is `role="alert"`, the page banner `role="status"` |
| NFR-005, NFR-006 | every state has a text, not colour alone; no horizontal scroll at 320 px in any state, `en` and `uk` |

## Tests

Component tests mock `router.refresh()` and pass the next review; "re-read" there = one refresh and one new
`GET` of the answers.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: row states | unit | each combination of the row table gives its state |
| AC-1: row in `en`, `uk` | component | each state: its line, enabled or `aria-disabled` with the line as description; a press while disabled opens nothing |
| AC-1: ready without a plan, time or answers | component | enabled; the confirmation carries `answersVersion` 0 |
| AC-1: no row | component | unread review, finalized review, `locked`; a focus on the button goes to the title |
| AC-1: the current week | browser, existing | `reflection-week.browser-spec.ts`, `replaces ${name} with the overview, and Back leaves (AC-5)` |
| AC-2: texts | component | in `en` and `uk`: the week, the four items, "cannot be reopened" |
| AC-2: focus and closing | component | Cancel first, Tab and Shift+Tab wrap, the page behind hidden; Cancel, Esc and a click outside send nothing and return to Finalize Week |
| AC-3: what is sent | component | newer answers and a newer review under the open dialog leave the body with the versions of its opening; two presses send one request |
| AC-3: busy | component | until both the call and the re-read end: open, status text, Cancel disabled, Esc and a click outside without effect; the section unchanged |
| AC-3: end | component | dialog gone, answers as text, title focused, no toast; the overview and Contributions queries are invalidated |
| AC-3: a week finalized before | component | the re-read answers are the text |
| Dialog closed by the page | component | an idle dialog closes on a finalized and on an unread review, focus on the title, and stays closed when a pending review returns |
| AC-4: banner | component | `en` and `uk` time in the week's timezone, not the browser's; none on a pending week |
| AC-4: the review | component | a finalized one: badge, cards, comparison, Weekly Attention and Goal Progress have its values |
| AC-4: answers | component | line breaks kept; empty, spaces only and line breaks only read "No answer."; no textbox, save status, Finalize Week or Reopen |
| AC-4: reading | component | skeletons, then text; load error with Try again, then text; a background re-read that fails keeps it |
| AC-4: a week turns finalized under the user | component | saved fields become text; a focus in a field goes to the title |
| AC-5: `409`, `500`, network error | component | each: busy until the re-read ends, then one alert, no toast, only Cancel, focused → Finalize Week; one `POST` in all until a second confirmation, which carries the versions read |
| AC-5: found finalized | component | no alert at any time, dialog closed, focus on the title |
| AC-5: a failed re-read | component | review not read: the alert stays, Cancel → title; only the answers not read: the alert comes, the answers held stay |
| AC-5: offline | component | alert at once, no refresh, no `GET`, one `POST` in all |
| AC-6 | component | dialog closed, load error, no alert of the finalization, no field, focus on the title |
| AC-6: offline after `204` | component | dialog closed, no refresh, no `GET`, no alert of the finalization, no row, no field; the answers' load error; focus on the title; the next review and answers → the page of AC-4 |
| AC-6: answers not read | component | after `204`, and after a failed call found finalized: the answers' load error, none of the text held; Try again → the stored answers as text |
| AC-7 | component | `en` and `uk`: text kept in read-only fields, new title and text; with a finalized review "This week is finalized" stands once on the page; hidden and shown again: stored answers as text |
| AC-7: failed save, review finalized | component | field and Retry stay; Retry stored → text; Retry refused → read-only under the banner |
| Session ended, in the call and in the re-read | component | redirect once; no alert |
| Page left while finalizing | component | no refresh, no focus move; the overview and Contributions queries are invalidated; shown again: dialog closed |
| Request outcomes | unit | each row of the browser table |
| Route | route handler | foreign `Origin` `403`; each malformed field and no body `400` without an api call; extra fields dropped; `204` with no body; `409` passed on; `401` ends the session |
| `finalizeWeek` | unit | path, bearer, body, `no-store`; each expected failure; another status or body, a network error → `unexpected` |
| `getWeekReview` | unit | the three new fields; a missing `reviewVersion` → `unexpected` |
| NFR-005: keyboard path | browser | the path above, with a success and with a failed call, in Chromium, Firefox and WebKit |
| AC-3, AC-4: whole flow | browser | an older week pending, an answer saved, the week finalized: finalized page, the answer as text, also after a reload; the overview shows Finalized |
| NFR-006: 320 px | browser | `en` and `uk`: each row state; dialog open, busy, with its error; finalized page with an unbroken 2,000-character answer, and without plan and answers; the banner of AC-7 |

## Feedback addressed

- F1: AC-6, the offline row of After the confirm, a Tests row.
- F2: AC-6, "not read" of Your Reflection (also for a failed call found finalized), a Tests row.
- F3: `POST` counts in AC-5, a row for the review of AC-4, the queries in "Page left".
- F4: kept as delivered, for the human. F5: D31 dropped.

## Open points

- Existing tests that this story makes wrong: `context.md` → Traps, and the `status` prop in
  `src/test/your-reflection-harness.tsx` and `your-reflection.spec.tsx`.
- The hook has to join the end of the refresh (`useGoalState`) and of the re-read of the answers.
- Browser checks finalize through the page or the BFF, never by SQL (D-08-18).
