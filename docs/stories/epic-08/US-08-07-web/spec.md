---
artifact_type: specification
story: US-08-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-27T21:06:21Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-27T19:58:19Z, from: SPEC_REVIEW, key: changes_required }
  - at: 2026-12-27T21:04:46Z
    from: HUMAN_ACCEPTANCE
    comment: >-
      F5: замінити conflict.description на: en "Your last change was not saved, because a newer version of the answers exists (another tab or device). Loading it replaces all the text here, including your unsaved change. Copy anything you want to keep first." uk "Вашу останню зміну не збережено, бо існує новіша версія відповідей (інша вкладка чи пристрій). Завантаження замінить увесь текст тут, разом із вашою незбереженою зміною. Спершу скопіюйте те, що хочете зберегти." Перевірити, що текст у полях під банером можна виділити й скопіювати.
risk: normal
---

# US-08-07-web — Load the latest answers after a draft conflict

## Summary

When a save is refused because the answers were changed elsewhere, Your Reflection says so in a warning
banner, keeps the typed text read-only and offers Load the latest answers. Today the page shows Save
Failed with a Retry that can never succeed.

This spec states only what changes in `US-08-06-web/spec.md` ("the base spec"); its terms (waiting,
unsaved, opening, base version) and everything not named here stay. **Conflict** is the new save state.

## Acceptance criteria

- **AC-1** Given a save refused with `stale_write`, when the answers read after it equal no save
  that this page sent with its present base version, then a warning banner in Your Reflection says that
  the answers were changed somewhere else and offers Load the latest answers. The fields keep all typed text, also what was typed during that save,
  and are read-only, and their text can be selected and copied; the heading shows no save state and no Retry; nothing more is sent, also on leaving.
  When that read fails, the page shows Save Failed with Retry, as before. _(WR-AC-43, WR-15, D31, FR-042,
  NFR-003, C1, R1, R4, R5, R8, owner at HUMAN_ACCEPTANCE)_
- **AC-2** Given the banner, when Load the latest answers is pressed, then the button is busy while the
  answers are read again. Then the server's three answers replace the text, the banner goes, the fields
  can be edited and the next save is accepted; if the answers have changed once more by then, the banner
  comes back. A focus on the button goes to the heading Your Reflection; a focus elsewhere stays.
  _(WR-AC-43, D-08-14, ADR-012, C2, C4, R6, R9)_
- **AC-3** Given the week was finalized elsewhere, when this page saves, then the page shows the week as
  Finalized and offers no way to save. Delivered by US-08-06-web (its AC-7). _(WR-AC-34, D10, C5)_
- **AC-4** Given the banner, when Load cannot read the answers, then the banner, the typed text and the
  read-only fields stay, an error toast says so and Load can be pressed again. _(WR-AC-43, FR-049, C2)_
- **AC-5** Given the banner, when a re-read of the page says that the week is finalized, then the banner
  of a finalized week replaces it: the text stays, read-only, and Load is no longer offered, also when a
  Load was running. _(WR-AC-34, D-05-18, C3)_

## Out of scope

| What | Where it belongs |
|---|---|
| Finalize Week, disabled during the conflict too (epic §6, BR-031), its confirmation dialog (§12); the answers of a finalized week as text (D-08-15) | US-08-09-web |
| The finalization conflict: another error with its own texts (epic §10.1) | US-08-10-web |
| A question before the text is replaced, Discard Changes, keeping or merging the typed text | none: FR-042, FR-050, epic §6, R4 |
| The pass in real Safari (D-08-01, NFR-005); the review of the `uk` texts (BR-032) | US-08-01-ops; EPIC-11 |

## Design — web

### Route

No new page, route handler or Next.js API. The week page `/[locale]/(protected)/reflection?week=` and its
Client Components stay as they are.

### Components

`FR` = `src/features/reflections`, `RV` = `FR/components/reflection-view`.

| Role | File | Job |
|---|---|---|
| component (new) | `RV/draft-conflict.tsx` | `Banner tone="warning"` with the Load button as its `action`; flat, as `reflection-answers.tsx` is its only importer (§8) |
| hook (new) | `FR/hooks/use-load-latest.ts` | one press: the read, the busy state, the toast, the focus |
| util | `FR/utils/answers-autosave.ts` | the Conflict state: how it starts, Load, the lock by the review |
| hook | `FR/hooks/use-week-answers.ts` | also gives a read of the answers whose result goes to its caller |
| hook | `FR/hooks/use-answers-autosave.ts`, `use-your-reflection.ts` | pass Load on; tell the store that the review says Finalized |
| component | `RV/reflection-answers.tsx` | shows the banner; fields read-only in Conflict and Locked |
| types | `FR/types.ts` | `AutosaveStatus` gains `conflict` |

Reused: `Banner`, `Button`, `useRetryButton` (`focusTarget` = the section heading), `useErrorToast`.

### Form

The three fields of the base spec; no new field, rule or schema. In Conflict they are `readOnly`, not
disabled, so they keep the focus and the text can be selected and copied. Enter stays a new line where the
fields are editable (FR-051).

### Save states

New row of the state table:

| State | Heading | Fields | Page re-read held |
|---|---|---|---|
| Conflict | nothing | read-only, text kept | no |

The hold of D-05-19 ends here although the text is unsaved: C3 asks for the re-read, the leave guard is not
armed, the refresh keeps the text, and nothing in Conflict can still be sent.

The read after `stale_write`: the last two rows replace "differs" and "fails otherwise" of the base
spec.

| The read | Result |
|---|---|
| equals a save sent with this base version | as in the base spec: that save counts as done (ADR-016 §1) |
| equals none of them | Conflict. Waiting text is no longer waiting: it stays in the fields and is not sent, also when it was to follow at once |
| fails, not with `session_*` | as "any failure" of the base spec: Failed, or Waiting when text waits (C1). A later save or Retry is refused and reads again, and may then find the conflict |

Events in Conflict:

| Event | Result |
|---|---|
| a change, the end of the second, blur, `pagehide`, hidden tab, the page is left | nothing is sent and nothing is asked. The week opened again shows the server's answers (base AC-4) |
| a page re-read brings answers of any `version`, or fails | nothing (D-05-22) |
| the review says `finalized`, before the conflict started or during it | Locked. The review is not read again for it |
| the re-read of the review fails | Conflict stays (D-05-22) |
| Load is pressed | the answers are read; a press while it reads does nothing |
| Load has read the answers | Untouched: texts and base version are those of the read, whatever its `version`; saves sent before no longer count as a match |
| Load fails | Conflict stays; the toast |
| Load meets `session_*` | the page is replaced; no toast |

The result of a Load, success or failure, **counts only while this Conflict is still shown**. After the
switch to Locked or after the page was left, it changes no text and shows no toast. `session_*` is the
exception: it replaces the page then open in every case, as for any read of the answers.

### How Load reads

- It reads the answers only (D-08-14), always anew: neither the read after the refusal nor an answer that
  a page re-read has cached meanwhile is used (R6).
- It refetches the query of the opening (`useWeekAnswers`) and hands the result to the store itself. The
  effect of `useAnswersAutosave` on `outcome` is not enough: a refetch with equal data keeps the same
  reference, so the effect does not run again.
- It is **not** a `useMutation`: in `use-page-reread.ts` a running mutation holds the page refresh, and a
  new one resets the revision baseline, so a week finalized just before could go unseen (AC-5).
- Its busy state is its own, not the query's `isFetching`, which is also true during a page re-read.
- Offline it fails at once (`networkMode: 'always'`) and shows the toast.

### UI states

| State | Shows |
|---|---|
| Conflict | heading without a status; the line "Every answer is optional…"; under it the banner; the three fields, read-only, with their counts |
| Conflict, Load reads | the same; the button is busy |
| Conflict, Load failed | the same, the button ready again; the toast |
| after Load | the server's answers, editable; no banner; the heading shows nothing (R7) |
| Conflict, then finalized | the Locked state of the base spec, with its texts |

No toast tells about the conflict itself (R3).

### Design

- Mockup `02-reflection-week.html`, state Draft version conflict (`reflection.js`: `reflection`,
  `saveStatus`), without its Finalize row. README → EPIC-08, Autosave status. The busy state and the toast
  are not drawn (C2). The banner text departs from the mockup and from `context.md`: the owner replaced it
  at `HUMAN_ACCEPTANCE` (Strings).
- The button: `variant="outline"`, default size, `RefreshCw` before the label, `keepFocus`, `isLoading`.
  In a narrow banner its label wraps and the button grows with it: `h-auto min-h-10` and vertical padding
  through `className`, as `skip-setup-link.tsx` does with its height. No new class, token or variant; the warning and
  destructive tones are the existing ones (NFR-007).
- A button in `action` of a `Banner` follows `components/ui/impact-error`.
- **Not `useStaleEdit` (§7):** it serves a form with Save, re-reads by itself and shows
  `errors.unexpected` for an unchanged `version`. Here the user starts the read. The rule behind it holds:
  no retry of the refused save, and saving stays locked until a new read ends (ADR-012, ADR-016 §6).

### Strings

New, under `reflections.week.answers`:

| Key | `en` | `uk` |
|---|---|---|
| `conflict.title` | These answers were changed somewhere else | Ці відповіді змінено в іншому місці |
| `conflict.description` | Your last change was not saved, because a newer version of the answers exists (another tab or device). Loading it replaces all the text here, including your unsaved change. Copy anything you want to keep first. | Вашу останню зміну не збережено, бо існує новіша версія відповідей (інша вкладка чи пристрій). Завантаження замінить увесь текст тут, разом із вашою незбереженою зміною. Спершу скопіюйте те, що хочете зберегти. |
| `conflict.load` | Load the latest answers | Завантажити останні відповіді |
| `conflict.loadFailed` | Couldn't load the latest answers. Try again. | Не вдалося завантажити останні відповіді. Спробуйте ще раз. |

Reused: the finalized banner's `focus.page.finalizedBanner.title` and `finalizedDescription`;
`common.loading` in the busy button.

### BFF and data

| Call | Success | Failure |
|---|---|---|
| `GET /api/reflections/weeks/{week}/answers` (US-08-06-web), by Load | `200`: the three answers and `version` | `session_*`: the page is replaced through `useSessionClearRedirect` (§7); anything else: the toast of AC-4 |

- The api contract and the `PUT` do not change. A stale save of a finalized week is `week_finalized`, never
  `stale_write` (R10), so a save after a Load on a week finalized meanwhile ends in AC-3.
- Toast: `tone: 'destructive'`, the text as its `title`. A press dismisses the toast of the press before
  it; it also goes with the banner (`useErrorToast` dismisses on unmount).
- No answer text in a log, an error or a URL (NFR-004). No `reportDashboardSave()`: a read saves nothing.

### Accessibility

- The banner is `role="alert"` (`Banner`), so it is announced when it appears; icon and text, never
  colour alone (NFR-005). The start of a conflict moves no focus: a focus in a field stays there. Only a
  pressed Retry, which goes, leaves its focus to the section heading (base spec, C7).
- Tab order: … Goal Progress → Load the latest answers → the three fields.
- While Load reads, and after it fails, the focus stays on the button.
- **Exception to web-patterns §9a (C4):** when the button goes with the focus on it, the focus moves to the
  `h2` Your Reflection, not to the page title. C4 decides this for a successful Load; the switch to the
  finalized banner does the same, as the base spec does for Retry.
- At 320 px nothing scrolls sideways (NFR-006).

## Tests

| Case | Level | The test asserts |
|---|---|---|
| AC-1: start of Conflict | unit | a read equal to no save of the present base version, one equal to a save of an older base version included, gives `conflict` with the text kept; text waiting or due to follow is kept and not sent |
| AC-1: nothing leaves Conflict | unit | a change, flush, Retry and leave send nothing and change no text; a read of a higher `version` changes nothing |
| AC-1: banner | component | in `en` and `uk`: title, text and button in an alert, the line above it still there; three read-only, enabled fields with the typed text; no save state, no Retry, no toast; after more than a second, a blur and a hide the server still has the other answers and no second `PUT` was sent |
| AC-1: focus at the start | component | the user is still in a field when its save is refused and the conflict starts: the field, now read-only, keeps the focus |
| AC-1: the text can be copied | browser | in Conflict, with the keyboard: select all in the field with the typed text, copy, paste into an editable field outside the section: it gets exactly the typed text; the read-only field keeps its text |
| AC-1: the read fails (C1) | component | Save Failed with Retry and no banner; Retry is refused, its read gives other answers: the banner, and the focus on the `h2` |
| AC-1: the read fails while text waits | unit | the state is `waiting`, and that text goes out next with the old base version |
| AC-1: a match is no conflict | component | covered: `your-reflection-saving.spec.tsx`, "counts a save the server already holds as saved on Retry (AC-3)" and "saves text refused after a lost answer with the version read (AC-3, C4)" |
| AC-2: Load in the store | unit | in `conflict` the read gives `untouched`, its texts and its `version` for the next save, also when that `version` is not higher; a save sent before is no match any more; in any other state Load's result changes nothing |
| AC-2: Load | component | the button is busy and focused, banner, text and read-only fields stay, a second press sends no request; then the three answers of the server, editable, no banner, no save state; the next change is sent with the loaded `version` and reads Saved |
| AC-2: after a page re-read | component | a page re-read has already read the newer answers and the text stayed; Load still sends a request and shows them; during that page re-read the button is not busy |
| AC-2: a new conflict (R9) | component | the answers change again after Load: the next save brings the banner back, with the new text kept |
| AC-2: focus (C4) | component | on the button: goes to the `h2`; elsewhere: stays |
| AC-3 | unit, component | covered: `answers-autosave.spec.ts`, "locks on a finalized week and sends nothing more (AC-7)"; `your-reflection-saving.spec.tsx`, "makes the fields read-only under a banner in %s, without Retry (AC-7)" (the lock and one re-read of the review); `week-review-gate.spec.tsx`, "shows in %s the dates and the status of a %s week (AC-1)" (Finalized in both locales) |
| AC-4 | component | `500`, a network error and offline: the toast in `en` and `uk`, banner, text and read-only fields stay, the button is ready and focused; the next press removes the toast and, when it succeeds, shows the answers |
| AC-5: the lock in the store | unit | the review says finalized, before or during the conflict: `locked`, the text kept, `onLocked` not called; a Load that ends later changes nothing |
| AC-5: re-read not held | component | a refresh that waited for the save runs once when the conflict starts; a return to the tab during the conflict runs one more |
| AC-5: the switch | component | the review turns finalized: the finalized banner instead of the conflict banner, no Load, the typed text read-only, the section stays; a focus on Load goes to the `h2`; the toast of an earlier failed Load goes; a review that fails (`null`) keeps the conflict |
| AC-5: Load was running | component | the review turns finalized, then the read ends, once with answers and once with `500`: the typed text and the finalized banner stay, no toast |
| The page is left while Load reads | component | the read then fails: no toast; the week opened again shows the server's answers and no banner |
| Session | component | `session_expired` of Load's read, ending in each of three situations: the conflict is still shown; the review has turned finalized (Locked); the page was left. Each time one replacement by the clear route, no toast |
| NFR-005: keyboard | browser | from the last link of Goal Progress: Tab to Load, then the three fields; Enter on Load, then the focus on the `h2`, and Tab to the first field, which takes text and reads Saved |
| NFR-006: 320 px, `en`, `uk` | browser | no horizontal scroll in Conflict, while Load reads and after Load failed (its `GET` stubbed) with the toast shown; the label stays inside the button, the toast inside the viewport |
| NFR-006: after Load; Conflict, then finalized | browser | covered: `no-horizontal-scroll.browser-spec.ts`, "Your Reflection has no horizontal scroll at 320 px in any state (…) (US-08-06-web NFR-006)", in both locales: its Saved state is the card after Load plus a save status, its Locked state is the one the conflict turns into |

The browser rows follow ADR-021; their past week comes from `moveBackWeeks` (D-08-04).

## Feedback addressed

Round of 2026-12-27T21:04:46Z, the owner's comment at `HUMAN_ACCEPTANCE`. F5 is the finding of `spec-review.md`;
`review.md` carries it under "For the human".

| Comment | Change |
|---|---|
| F5: new `conflict.description` | Strings: the owner's `en` and `uk` texts, word for word. Design names the departure from the mockup. The open point for the owner is closed |
| Check that the text under the banner can be selected and copied | AC-1 states it; new browser row "AC-1: the text can be copied" |

No behaviour changes: the fields are already `readOnly`, not disabled (Form).

## Open points

- For planning: `your-reflection-conflict.spec.tsx` reads the banner texts from the message files, so no test turns
  red for the new text; the change is in `en.json` and `uk.json` only.
- For planning: the copy row pins what the read-only field already does, so it is expected to pass before any code
  changes. The page has no editable field in Conflict; the test adds its own to paste into.
- For planning: a browser check stores the newer answers with `bffCall` (`PUT`) only once text on the page
  is unsaved. Before that, the revision poll would show them in place and no conflict would arise.
- For planning: `bffCall` fetches inside the page, so a `page.route` on the page's own `PUT` also meets that one.
- For planning: a store whose page was left still says `conflict`, so the state alone does not stop a late
  toast.
- No browser row for AC-5: the web has no way to finalize a week yet.
- For planning: the existing tests this story makes wrong are in `context.md` → Existing code, Traps.
- At acceptance: the `reflections` row of the web features in the module map, which calls the version
  conflict banner a later story; and the banner text in the mockup (`reflection.js`), which still has the old wording.
