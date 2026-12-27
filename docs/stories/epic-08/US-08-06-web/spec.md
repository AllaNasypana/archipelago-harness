---
artifact_type: specification
story: US-08-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T18:06:33Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T18:04:01Z, from: SPEC_REVIEW, key: changes_required }
risk: high
---

# US-08-06-web — Write the reflection answers with autosave

## Summary

The page of a pending past week ends with Your Reflection: three optional answers that save
themselves. The heading shows the state of the save, and a failed save can be retried.

Terms: **waiting** text = changed and not yet sent; **unsaved** text = waiting, being saved, or of a
failed save; **opening** = the time from the week page being shown until it is left.

## Acceptance criteria

- **AC-1** Given a pending week, with or without a plan, then Your Reflection is the last section of
  the page and has the three approved questions as optional fields, each with its count against 2,000.
  At 2,000 the field takes no more and says so; a refused control character is dropped on entry and
  the caret stays where the text was entered. _(WR-AC-19, 20, 21, BR-031, FR-051, C6)_
- **AC-2** Given a changed answer, when one second passes without typing or the field loses the focus,
  then all three answers are saved, one save at a time; text typed during a save goes out next. The
  heading reads Saving… from the change, and Saved only when the server has confirmed all the text.
  _(WR-AC-22, 24, FR-042, C1)_
- **AC-3** Given a failed save, then the heading reads Save Failed with Retry and the text stays. Only
  Retry or a new change saves it. A save the server already holds counts as saved; answers changed
  elsewhere are never overwritten and leave Save Failed. When Retry disappears with the focus on it,
  the focus goes to the section heading. _(WR-AC-24, 25, NFR-003, ADR-016 §6, C1, C3, C4, C7)_
- **AC-4** Given saved answers, when the week is opened again, by a link, Back or a reload, then the
  latest answers are shown; inside the app also when a save sent on leaving is still running, for up to
  5 s. Given they cannot be read, then the section shows an error with Try again and no fields, and the review stays.
  _(WR-AC-23, D-08-14, C5)_
- **AC-5** Given unsaved text, when the page re-reads its data, then text and caret stay, also when
  that re-read fails. Given none, then newer answers are shown in place. _(D-05-19, D-05-22, C5, R13)_
- **AC-6** Given waiting text, when the user leaves by a link, Back, the language, Log out or closing
  the tab, then it is sent without a question, for Log out before the session ends. Text of a failed
  save is not sent. Because saves go one at a time (C1), text waiting behind a running save **is lost** when
  the tab closes before that save ends. Log out waits at most 5 s for the saves, then signs out all the
  same: text not saved by then can be lost. _(FR-050, ADR-016 §6, C1, C2)_
- **AC-7** Given the week was finalized elsewhere, when a save is refused for it, then the fields are
  read-only with the text kept, under a warning banner and without Retry. A week that opens finalized
  has no Your Reflection section. _(C3)_

## Out of scope

| What | Where it belongs |
|---|---|
| The version conflict banner, read-only fields and Load the latest answers (D31, WR-AC-43, the reload of FR-042, §10.1) | US-08-07-web |
| The answers of a finalized week as text (D-08-15) | US-08-09-web |
| Finalize Week, disabled while text is unsaved (D08, D20, BR-031, WR-AC-26) | US-08-09-web |
| A toast, Discard Changes, the Unsaved Changes dialog, a time of the last save; unsaved text kept after a session end | none: FR-049, FR-050, FR-042, R9 of the api story; R10 |
| The pass in real Safari (D-08-01, D65); the review of the `uk` texts (D68) | US-08-01-ops; EPIC-11 |

## Design — web

### Route

- `/[locale]/(protected)/reflection?week=`, no new page. `WeekReviewGate` renders the client component
  `YourReflection` (`week`, `status`: the review's or `null`) after its two branches, as their stable sibling.
- New BFF route `/api/reflections/weeks/[week]/answers`: `GET` and `PUT` (`params` is a promise:
  `03-api-reference/03-file-conventions/route.md`).
- The answers are read in the browser with TanStack Query, never in the gate as well: C4 needs a
  browser read, and the answers change in place after a mutation (ADR-019).

| `status` | Your Reflection |
|---|---|
| `pending` | shown |
| `finalized` | not shown; a section already on the page stays while it holds unsaved or locked text |
| `null`, the review failed | not shown on a first load; kept under the Load error after a failed re-read |

A section that goes while it holds the focus sends the focus to the page title (`focusPageTitle`).

### Components

`FR` = `features/reflections`.

| Role | File under `src/` | Job |
|---|---|---|
| component | `FR/components/reflection-view/your-reflection.tsx` | the card: heading row, line, one of loading, load error, fields |
| component | `…/reflection-view/answer-field.tsx` | `Field` + `Textarea` + count |
| component | `…/reflection-view/save-status.tsx` | status text and Retry |
| hook | `FR/hooks/use-week-answers.ts` | the read of an opening; Try again |
| hook | `FR/hooks/use-answers-autosave.ts` | fields, state, timer, leaving, hold |
| util | `FR/utils/answers-autosave.ts` | the save states below, testable without rendering |
| util | `FR/utils/answer-text.ts` | drops control characters and unpaired surrogates; CR + LF and CR to LF |
| request | `FR/requests/{get,put}-week-answers.ts` | one BFF call each, failures as values |
| schema | `FR/schemas/save-answers-body-schema.ts` + `utils/parse-save-answers-body.ts`, exported by a new `server.ts` | the BFF body |
| adapter | `lib/api/{get,save}-week-answers.ts` | the NestJS calls |
| store | `lib/utils/running-saves.ts` | the running saves, their wait, "signing out"; module state |

Changed: `week-review-gate.tsx`; `features/auth/hooks/use-log-out.ts`, `…/requests/post-sign-out.ts` (Leaving); `ReflectionLoadError`
gains an optional `inline`, passed to `StateBlock`; `DescriptionField` (Design).

### Form

No `<form>`, no submit, no React Hook Form: Enter is a new line and Ctrl+Enter does nothing (R7).

Fields: `wentWell`, `didNotGoAsPlanned`, `willChangeNextWeek`; labels under the same keys (Strings).

- **Limit:** `maxLength={2000}` on the textarea, which cuts what is entered, never the text already
  there. Half of an emoji left by a cut (an unpaired surrogate) is dropped: the api would store another
  character. The count is `value.length`, raw.
- **Control characters:** every `\p{Cc}` except tab, LF and CR is removed on input.
- **Kept as typed:** no trim, no `null`; blank and spaces only are saved as changes (R9).
- **Line breaks:** answers read are held with LF, as a textarea gives them. This alone starts no save, and
  C4 compares the texts in this form.
- **BFF schema** (mirrors the api spec → Request DTO; `reflectionAnswerVectors`): each answer a string
  (`is_string`), `.length` ≤ 2000 (`max_length`), `control_characters`; `version` an integer
  0–2147483647.

### Save states

A save sends the three answers and the **base version**: the `version` of the answers taken from a read
or confirmed by a save.

| State | Heading | Fields | Page re-read held |
|---|---|---|---|
| Untouched | nothing (R1) | editable | no |
| Waiting | Saving… | editable | yes |
| Saving | Saving…; with Retry, busy, when Retry started this save | editable | yes |
| Saved | Saved, until the next change (R3) | editable | no |
| Failed | Save Failed, Retry | editable | yes |
| Locked | nothing; the banner stands in place of the line under the title | read-only, text kept | no |

| Event | In state | Result |
|---|---|---|
| the user changes a field | Untouched, Saved, Failed, Waiting | Waiting; its second starts again |
| the user changes a field | Saving | the text waits, with its own second; no second request |
| the second ends, or a field loses the focus | Waiting | Saving: one request |
| the same | Saving, with waiting text | that text goes out as soon as the running save ends |
| the same | any other | nothing |
| Retry | Failed | Saving at once; a press while busy does nothing |
| `200` | Saving | base version = the answer's; Saved, or Waiting when text waits |
| any failure not named below | Saving | Failed, or Waiting when text waits: that text is a new change (C1) |
| `409 stale_write` | Saving | the answers are read once more, within the same save (next table) |
| `409 week_finalized` | Saving | Locked, also when text waits; the review is read again (`useRefreshTransition`, not offline) |
| `session_*`, of the save or of its read after `stale_write` | Saving | the page is replaced (R10; redirects: BFF and data). Signing out: as "any failure" |
| a read brings a higher `version` | Untouched, Saved | fields and base version take it in place; the heading stays |
| the same | Waiting, Saving, Failed, Locked | nothing: the next save is then refused |
| a read brings any other `version`, or fails | any | nothing |

| The read after `stale_write` | Result |
|---|---|
| equals any save sent with this base version (the refused one, or an earlier one whose answer was lost) | base version = its `version`; Saved when the fields still equal it, else their text is saved at once (C4) |
| differs | the conflict of C3: base version unchanged, then as "any failure" |
| `session_*` | the event table |
| fails otherwise | the same as "differs"; Retry goes through the refusal and this read again |

The new `version` (ADR-012 → Web) is taken only when the read equals a save of this page; after a real
conflict the old one stays, so nothing is overwritten (C3). After a match with an earlier save the
refused text is sent again without an action: its refusal applied nothing (C4).

### Leaving

- **The page is left** (link, Back, language, another week): one effect cleanup, which runs when
  Activity hides the page and when it unmounts (`02-guides/preserving-ui-state.md`), sends waiting text
  at once, or right after the running save. They keep their own copy of the text; their result is
  not shown, except `session_*`, which replaces the page then open.
- **The document goes away:** `pagehide`, and `visibilitychange` to hidden, send waiting text; with a save
  running they send nothing. A hidden document lives on, so the text follows that save; a closed one
  loses it (AC-6). Every save is a `fetch` with `keepalive`, so a running one survives.
- **A new document** may read the answers before a save of the old one lands. The text then appears only
  with a later page re-read (return to the tab, or a later Workspace change); an edit made before
  that ends in Save Failed.
- **When the page is left the opening ends** (a hidden tab changes nothing here): the section drops its
  texts and state. A later opening, also by Back, shows the loading state until a read made for it has
  ended, never older cached answers or a failed text.
- **`running-saves.ts`** holds each running save with the text that goes out after it. **Its wait** ends
  when none is left, whatever their results, and at the latest 5 s after it began (a constant of the
  store), for save, read after `stale_write` and follow-up together. It never rejects.
- **The answers read** of an opening waits so before its request; at the limit it reads anyway,
  and a save that lands later is as under "A new document".
- **Log out:** `useLogOut` sets its lock and "signing out", waits so, then sends the sign-out; with no save
  running, at once, as today. Opening the menu moves the focus to its first option (§9a), so the field's
  text is sent by then. `pagehide` ends the wait: the sign-out goes at once, so its
  `fetch` gets `keepalive`. While signing out no save redirects; the route answers `204` also without a
  session (`signOutSession`). A failed sign-out shows its toast, as today, and clears "signing out".
- **During the wait nothing new is shown** and a second Log out does nothing, as during today's request;
  an open week page reads Saving….
- The leave guard is not armed.

### UI states

| State | Shows |
|---|---|
| Loading | heading; `role="status"` with `common.loading` and three skeleton bars |
| Load error | heading; `ReflectionLoadError inline` with Try again, busy while it reads. Only while this opening has read no answers |
| At the limit | count darker (`font-medium text-foreground`), then " · The limit is reached." No error |
| Locked | `Banner tone="warning"` above the fields |

### Design

- Mockup `02-reflection-week.html`: panels 02, 05 / 06, 06, Answer at the limit, 07. README → EPIC-08: One
  page, Autosave status. Departures: Retry stays, busy, during its own save (C7); Locked and the
  section's load error are not drawn (C3, C5).
- Reused: `card section-card`, `.section-heading-row`, `.section-title`, `.skeleton`, `Field`, `Textarea`
  (`rows={3}`), `Banner`, `Button variant="outline" size="sm" keepFocus`. Status icons: spinner,
  `CircleCheck text-success`, `CircleAlert`; Save Failed is `text-destructive`.
- New class `.field-counter` (`components.css`: `text-right text-xs text-muted-foreground`), used with
  `numeric` here and in `DescriptionField` (§9).

### Strings

Under `reflections.week.answers`:

| Key | `en` | `uk` |
|---|---|---|
| `title` | Your Reflection | Ваша рефлексія |
| `description` | Every answer is optional and is saved as you type. You can leave and come back to it. | Кожна відповідь необов’язкова й зберігається, поки ви пишете. Можна піти й повернутися до неї пізніше. |
| `wentWell` | What went well? | Що вдалося? |
| `didNotGoAsPlanned` | What didn't go as planned? | Що пішло не за планом? |
| `willChangeNextWeek` | What will I change next week? | Що я зміню наступного тижня? |
| `saving` | Saving… | Збереження… |
| `saved` | Saved | Збережено |
| `saveFailed` | Save Failed | Не вдалося зберегти |
| `retry` | Retry | Повторити |
| `limitReached` | The limit is reached. | Ліміт досягнуто. |
| `loadErrorTitle` | Couldn't load your answers | Не вдалося завантажити ваші відповіді |
| `finalizedDescription` | It was finalized in another tab or on another device, so your last change was not saved. You can still copy your text from here. | Його фіналізовано в іншій вкладці або на іншому пристрої, тому вашу останню зміну не збережено. Текст звідси ще можна скопіювати. |

Reused: `focus.page.finalizedBanner.title` (This week is finalized / Цей тиждень фіналізовано),
`reflections.overview.loadError.text` and `.retry`, `fields.descriptionCounter` with `formatInteger`,
`common.loading`.

### BFF and data

| Call | Success | Failure |
|---|---|---|
| `GET /api/reflections/weeks/{week}/answers` → `getWeekAnswers` | `200` the three answers and `version`, `Cache-Control: no-store` | `bffErrorResponse`; the client leaves on `session_*` through `useSessionClearRedirect`, also for the read after `stale_write` (§7: a `GET` ends no session); else Load error |
| `PUT` the same, body the three answers and `version` → `saveWeekAnswers` | `200 { version }` | `withSameOrigin`; a refused body is `400 { code: 'validation_failed' }` with no NestJS call; else `sessionFailureResponse`; the client leaves on `session_*` through `useSessionEndedRedirect` |

- The adapters expect `401 session_invalid` / `session_expired` and, for the save, `409 stale_write` and
  `week_finalized`. The rest, a `200` of another shape included, is `unexpected`.
- Query key `['reflections', 'answers', week]`; it takes part in the page re-read. A save invalidates
  nothing: the answer carries the new `version`.
- The save, with its read after `stale_write`, is one `useMutation`, which resets the revision poll and
  holds the refresh. `useRereadHold` holds it in Waiting and Failed too. No `reportDashboardSave()` (R11).
- No answer text in a log, an error or a URL (NFR-004). The web computes no week (ADR-014).

### Accessibility

- Tab order: … Goal Progress → Retry, when shown → the three fields.
- The status text is an always mounted `role="status"`, with Retry beside it, not in it. It changes with
  the state, not per key. Icon and text, never colour alone (NFR-005).
- The count is joined by `aria-describedby`. The limit text is its own always mounted `role="status"`
  inside it.
- The section is named by its `h2`, which has `tabIndex={-1}`. **Exception to web-patterns §9a (C7):**
  when Retry goes after a success, a focus still on it moves to this `h2`, not to the page title; a focus
  elsewhere stays. This spec extends it to every other way Retry goes (Locked, waiting text). Try again keeps the §9a
  rule (`useRetryButton`).
- Locked fields are `readOnly`, not disabled, so they keep the focus. At 320 px the heading row wraps.

## Tests

| Case | Level | The test asserts |
|---|---|---|
| AC-1: section | component | a pending week, with and without a plan: after Goal Progress, three named fields with the stored answers, `en` and `uk` texts, no status |
| AC-1: count and limit | component | "1,204 / 2,000"; at 2,000 the limit text is in the status region and typing changes nothing; at 1,999 it is gone; spaces and line breaks count |
| AC-1: limit in the middle | browser | a paste in the middle of an almost full field is cut and the end of the old text stays |
| AC-1: half of an emoji | unit | an unpaired surrogate is dropped, a whole emoji stays |
| AC-1: control characters | component | a paste with NUL and DEL loses them, keeps tab and line break; the caret stands after the pasted text |
| Form: `reflectionAnswerVectors` | unit | for each answer, the body schema accepts and keeps every accept value and refuses every reject value; `version` −1, 1.5, 2147483648, a string and a missing key are refused |
| Form: stored CR + LF | component | no save starts on opening or on blur without a change |
| Save states: every row of the three tables | unit | the state, the requests sent with their `version`, and the text kept |
| AC-2: timer and blur | component | no request before 1 s, one after it, one at once on blur and none later; Saving… from the first key; Saved only after the `200` |
| AC-2: kept as typed (R9) | component | an answer emptied, and one made spaces only, each start a save that sends exactly `""` and the spaces |
| AC-2: one at a time | component | text typed during a save waits, goes out with the new `version`, and Saved is not shown between |
| AC-3: failure | component | `500` and a network error: Save Failed, Retry, text kept, no toast; no request without an action; Retry and a new change each send all three answers |
| AC-3: lost answer | component | save A fails after the server took it, B is typed and refused: the read gives A, and B is saved with A's `version`; without B, Retry ends in Saved |
| AC-3: conflict | component | the read gives other answers: Save Failed, text kept, the next save sends the old `version` |
| AC-3: Retry focus | component | Retry is busy and focused during its save; then the `h2` has the focus after `200`, the busy state ends and Retry keeps it after `500`; a focus elsewhere stays |
| AC-4: opened again | component | in `<Activity>` hidden → visible: loading, then the answers of a new read; no older or failed text; the read is sent only after the running save has ended, and at 5 s when it never ends |
| AC-4: load error | component | title, text, Try again, no fields, the review stays; Try again shows the fields and the page title has the focus |
| AC-5: hold | component | no page refresh in Waiting, Saving, Failed; one after the text is saved |
| AC-5: re-reads | component | a failed answers read and a failed review re-read keep fields and text; a refresh begun before the typing does too; a newer `version` appears in place with the focus kept, an older one does not |
| AC-5: caret | browser | text typed during a page re-read: text and caret stay |
| AC-6: leaving | component | hide, unmount, `pagehide` and hidden visibility each send waiting text once, with `keepalive`; text typed during a save follows it after hide, unmount and hidden visibility, and `pagehide` then sends no second request; failed text is not sent; a `500` after the page was left shows nothing |
| AC-6: Log out | hook | the sign-out request waits for a running save and its follow-up, is sent also when they fail, and at once when none runs; with a save that never ends it is sent once, at 5 s, and at once on `pagehide`, with `keepalive`; two calls send one |
| AC-6: real exits | browser | a link, Back, the language, Log out and a full navigation right after typing, no dialog: the week opened again shows the text; after the full navigation and Log out the test first waits until the BFF `GET` gives it |
| AC-7: locked | component | read-only fields with the text, banner in `en` and `uk`, no status, no Retry, no request; one review refresh, none offline; the section stays when the review then says finalized; with Retry pressed the `h2` has the focus |
| AC-7: finalized | component | no section and no answers request on a finalized week; a re-read to finalized with nothing unsaved removes it, a focus in it goes to the page title |
| Session | component | `session_expired` and `session_missing` of the read and of the save each leave by their own redirect; of the read after `stale_write` by the clear redirect, with no Save Failed; of a save whose page was left, too; while signing out no save navigates, and after a failed sign-out the heading reads Save Failed |
| BFF `GET` | route handler | `200` with `no-store` and four fields; `401` without ending the session; another shape is `500 unexpected` |
| BFF `PUT` | route handler | `200 { version }`; foreign `Origin` `403`; a refused body `400` with no NestJS call; both `409` codes pass; `session_expired` ends the session; an unknown code is `500 unexpected`; no response or log line holds the text |
| NFR-005: keyboard | browser | the Tab order above, with and without Retry; Enter on Retry, then the focus on the `h2`; Enter in a field adds a line |
| NFR-006: 320 px, `en`, `uk` | browser | no horizontal scroll in Loading, Load error, Saving…, Saved, At the limit, Failed, Locked |

## Feedback addressed

Round of 2026-12-27T18:04:01Z, `spec-review.md` version 1.

| Finding | Change |
|---|---|
| F1 | The clear redirect: save tables, BFF and data, Session row |
| F2 | AC-6 names the loss and its cause; Leaving: hidden and closed document |
| F3 | Leaving: 5 s limit, what is shown, no redirect while signing out; rows Log out, AC-4, Session |
| F4 | Row "AC-2: kept as typed (R9)"; Session row: page left |
| F5–F8 | F5: option (a); F6: "A new document"; F7: named; F8: split |

## Open points

- **Risk raised to `high`:** Log out waits for running saves (`story_rules.risk.high_when`, sessions).
- **For the owner:** the text AC-6 lets be lost; the 5 s (technical choice).
- For planning: how an opening tells its own read from cached data. An observer that subscribes again
  gives the cached data first (query-core `queryObserver.ts`, `onSubscribe`).
- The browser rows of Locked, Failed and Load error stub the BFF route.
- Existing tests touched: `context.md` → Existing code, last trap.
- At acceptance: the `reflections` row of the module map, and the line on Log out in web-patterns §11.
