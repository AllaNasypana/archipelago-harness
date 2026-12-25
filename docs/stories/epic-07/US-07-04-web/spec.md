---
artifact_type: specification
story: US-07-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T17:46:30Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
feedback:
  - { at: 2026-12-23T17:44:08Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-04-web — Open Add Contribution on the Contributions page from a link

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Tests: the browser rows "by navigation", "by address" and "AC-2: saved" leave the page and return after the close and the re-read; the reload comes last |
| F2 | Tests: rows for the ended session, for saving and a failed save, and for the page before the form data came; Tab in the "by navigation" row; a later opening by the button in the component row on focus; the focus asserted in the AC-3 component row |
| F3 | UI states: the ended session is two states, with and without a session cookie; the second is also in Out of scope |
| F4 | AC-3 covers the link followed inside the application and the opened address |

## Summary

The Contributions page can be opened by a link with its delivered Add Contribution dialog already
open. The link works once per use: the part of the URL that asks for the dialog is removed at once.
An unchanged Add Contribution dialog no longer comes back open after the page was left.

"The link" is `/<locale>/contributions?dialog=add`; "the parameter" is `dialog`.

## Acceptance criteria

- **AC-1** Given a Goal that can receive a Contribution, when the link is followed inside the
  application or its address is opened, then the list of the current week is shown with the Add
  Contribution dialog open over it: the same empty form as by the button, the focus on Project.
  Every use of the link opens it, also when the page was visited before.
  _(AD-AC-51; FR-022, FR-038; D15, D57; D-04-05, D-04-41; C3)_
- **AC-2** Given the dialog opened by the link, when it is saved or closed, then the list is shown,
  the focus is on the page title, and the dialog does not open again on refresh, Back or Forward,
  also after the page re-read its data. The line for an entry saved outside the list appears and
  stays as after an opening by the button. _(NFR-005; D57; CON-AC-11, D-04-09)_
- **AC-3** Given an unknown value of the parameter, or no Goal that can receive a Contribution, or a
  failed read of the form data, when the link is followed inside the application or its address is
  opened, then no dialog opens, the list shows its delivered blocks, its filters are kept and the
  parameter leaves the URL.
  _(EPIC-04 §5; CON-AC-36, 37; FR-038; D71; C1)_
- **AC-4** Given an unchanged Add Contribution dialog, opened by the link or a button, when the user
  leaves the page and comes back by Back or Forward, then it is closed. A changed form asks Stay on
  Page / Discard Changes first; after Discard it is closed as well. _(FR-050; D35; C2)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| The Dashboard links and when they are shown (AD-AC-29, epic §5) | US-07-05-web, US-07-06-web, with the click on a real link; no temporary link here (C3) |
| A route for the dialog, a dialog on the Dashboard | EPIC-04 §5; D57 |
| A preselected Goal or Project, new texts | clarification → Out of scope |
| Fields, Enter rule, save, error banner, day-total warning, refusals, no success notification (FR-022, FR-049, FR-051, D-04-27, D-04-33) | delivered; the form does not change |
| Filters, columns, default week, "today" (FR-023, CON-AC-38, D47, ADR-014) | delivered; the web computes no date and the link carries none |
| Edit Contribution and Update Progress after the page was left | keep their behaviour, see Leaving the page (A1) |
| Keeping the link through Login for a browser without a session cookie | delivered redirect of `proxy.ts`, the same for every page; see UI states |
| Real Safari | US-07-01-ops (D-07-01) |

## Design — web

### Route

`(protected)/contributions/(list)`: `page.tsx` and `layout.tsx` do not change. No new route, redirect
or `searchParams` prop.

| URL | Result |
| --- | --- |
| `dialog=add` once | the dialog opens, if the form data hold a Goal |
| any other value, an empty one, the key repeated | unknown: no dialog |
| no `dialog` | nothing happens |

In the first two rows every `dialog` key is removed; all other parameters and the history entry
stay. A valid value beside filters opens the dialog over the filtered list.

### Components

`features/contributions/`:

| File | Change |
| --- | --- |
| `constants.ts` | the name and the value of the parameter, used by the next two |
| `utils/add-contribution-href.ts` | new: `addContributionHref(locale: Locale): string`; exported from `index.ts` for the Dashboard stories. No `client.ts`: no client file needs it |
| `schemas/add-contribution-link-schema.ts` | new: Zod, the one valid value, `.optional().catch(undefined)`; parses `searchParamsRecord(useSearchParams())`, so a repeated key is unknown |
| `hooks/use-add-contribution-link.ts` | new: `useAddContributionLink(canOpen: boolean): void`, see Opening |
| `components/contribution-form-gate/add-contribution-dialog.tsx` | calls it with "`form` is read and has a Goal". It is inside the `<Suspense>` of the dialog slot, below the owner, and rendered also with `form` `null` |
| `hooks/use-add-contribution-dialog.ts` | new: `useAddContributionDialog(): FormDialogValue`: `useFormDialogState()` that closes when the page is hidden, see Leaving the page |
| `hooks/use-add-contribution-state.ts` | new: `{ dialog, saved }` from the hook above and `useSavedContributionState()`, so that the owner calls one hook (§8) |
| `components/add-contribution/index.tsx` | uses it and passes `dialog` to `FormDialog` as `state`; still around `children` and the slot |
| `components/goal-contributions/goal-add-contribution.tsx` | passes `useAddContributionDialog()` as `state` |

The shared `FormDialog`, `useFormDialogState`, the form and the leave guard do not change.

### Opening

In one effect, when the parameter is present:

1. Valid value and `canOpen`: `forgetOpener()`, then `handleOpenChange(true)`. Without the first, a
   button used earlier would take the focus after the close (`restoreFocus`).
2. In every case: the parameter is removed with
   `window.history.replaceState(null, '', <address without it>)`.

- The effect decides on the value from `useSearchParams()`, not on `window.location`, and keeps no
  "already done" flag: Strict Mode runs effects twice on mount, and the second run must open again
  after the owner's cleanup closed the dialog. A flag would also stop the second use of the link.
- **Departure from web pattern 13**, which passes `window.history.state` through. Next.js 16.4.5
  ignores a `replaceState` whose state has `__NA` (`dist/client/components/app-router.js`); with
  `null` it copies its own keys and updates `useSearchParams`
  (`docs/01-app/01-getting-started/04-linking-and-navigating.md`, Native History API). Run in
  Chromium on the local app, after hydration: with `window.history.state` the parameter was back in
  the address after `router.refresh()` and on Forward; with `null` it was not.
- Not `router.replace` (§4): it asks the server again for a page that does not change, and the
  address changes later, so a quick edit could push the leave guard's entry with the parameter.
- The address and `useSearchParams` agree before the user can save, so the saved line, which
  compares them (`useContributionSavedLine`), is not cleared.

### Leaving the page

- A `useLayoutEffect` cleanup in `useAddContributionDialog` closes the dialog, as
  `useSavedContributionState` does for its line: Activity keeps the state of a hidden page
  (`docs/01-app/02-guides/preserving-ui-state.md`). It belongs to the owner, never to the form.
- It holds for both owners of Add Contribution, the list and Goal Details: C2 is about the dialog,
  however it was opened.
- It is not in the shared `useFormDialogState` (A1): while Edit re-reads a conflict its guard drops
  the history entry (`useEditContributionReload` → `dropSentinel`), so Back does not ask, and a
  shared close would lose that changed draft.
- A changed form is guarded as delivered; Discard closes the dialog before it leaves.

### UI states

| State | What is shown |
| --- | --- |
| Form data not read yet | the page as delivered, no dialog; the parameter waits in the URL. A filter change now drops it (`contributionListHref`), and no dialog opens |
| Form data with a Goal | the dialog; the URL without the parameter |
| No eligible Goal | the delivered list or no-Goal block, no dialog |
| Failed read of the form data | the delivered list without Add Contribution, no dialog; a later successful read opens none, the parameter is gone |
| Session ended, the browser still sends a session cookie | the delivered redirect to Session Expired; `returnTo` keeps path and query (`redirectBySession`, `redirectIfSessionEnded`), so the dialog opens after the sign-in there (R8) |
| No session cookie | the delivered redirect to Login: `redirectBySession` drops the query and gives no `returnTo`, so the link is lost and has to be used again after sign-in. R8 does not hold here |
| Dialog open, saving, failed save, closed | as by the button |

### Design

Mockup `06-add-contribution.html`, "06 Dialog default", as delivered; Project first and focused
(D-04-33, D-04-41) wins over it. No new markup, token, class or dependency; light theme (NFR-007).

### Strings

None.

### BFF and data

No route, request or read. `requireContributionForm` already serves the dialog slot.

### Accessibility

| Step | Focus |
| --- | --- |
| The link is followed or opened | Project, inside the dialog; Tab and Shift+Tab never leave it (delivered) |
| Esc, close control, outside click, Cancel or a save | the page title (`main h1`), as no control of this page opened it |
| A later opening by the button | returns to that button, as delivered |
| No dialog (AC-3) | not moved by this story |

At 320 px the page with the open dialog has no horizontal scroll (NFR-006).

## Tests

Browser rows run in Chromium, Firefox and WebKit (ADR-021). "By navigation" is a client navigation
from the Dashboard through the app's router; "by address" is a page load.

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: address of the link | unit | `/en/contributions?dialog=add` and `/uk/contributions?dialog=add` |
| URL table | unit | the schema accepts `add`; another value, an empty one, a repeated key and none give no value |
| AC-1, AC-2, Tab: by navigation | browser | the dialog is open with Project focused and no Goal or Project chosen; the URL is the bare list. Tab pressed past the last control, and Shift+Tab past the first: the focus is inside the dialog after every press. Esc closes it and focuses the title. After a page re-read (window `focus`, its request awaited): Back to the Dashboard, then Forward; then another page of the app, then Back. After the re-read and after each return the URL is bare and no dialog is open; a reload at the end opens none |
| AC-1, AC-2: by address | browser | the same opening, Esc, focus and re-read; then another page of the app, then Back: bare URL, no dialog; a reload at the end opens none |
| UI state "Form data not read yet" | component | the slot still suspended: no dialog, the parameter stays in the address; the data arrive with a Goal: the dialog opens and the parameter is gone |
| AC-1: page visited before | browser | `/contributions` visited without a Goal, then a Goal created, then the link by navigation: the dialog opens and offers that Goal |
| AC-1: every use | component | the parameter appears a second time after a close: the dialog opens again |
| AC-1: Strict Mode | component | owner and dialog mounted in `StrictMode` with the parameter: the dialog is open |
| No parameter, also when a filter change dropped it before the form data came | component | no dialog; the address is not rewritten |
| AC-2: focus after an earlier use of the button | component | opened and closed by the button, then opened by the link and closed: the title has the focus, not the button; opened by the button once more and closed: the button has it |
| AC-2: saved | browser | by address with `goalId` of one Goal, an entry saved for another: the dialog closes, the title has the focus, the saved line is shown and is still there after a page re-read; the URL keeps `goalId` only. Then another page of the app, then Back: no dialog, the URL still with `goalId` only |
| AC-2: closing by Esc, outside click, close control, Cancel | component, existing | `add-contribution/index.spec.tsx`, "closes an unchanged dialog by Escape, an outside click and the close control without a question (AC-6)", "Cancel closes without a question even with changed values (AC-6)": one dialog, however opened |
| Saving | component, existing | same file, "ignores Escape, an outside click, the close control and Cancel and keeps the focus on Add (AC-6)": one dialog, however opened |
| Failed save | component, existing | same file, "keeps the open dialog, its values and its requestId when the re-read no longer offers a trigger or Goal (AC-4, N2)" |
| AC-3: unknown value; `goals: []`; `null` | component | for each, with a filter and another parameter in the URL: no dialog, only `dialog` is gone from the address; the last two with the valid value; a later `form` with a Goal opens none; a control focused before keeps the focus |
| AC-3: unknown value and no eligible Goal | browser | by address with a valid `from` and `to`: no dialog, the dates stay in the URL and in the filter bar, `dialog` is gone also after a page re-read |
| Session ended, with a cookie | unit, integration and component, existing | `redirect-by-session.spec.ts`, "forwards the request path and query as x-return-to on a pass-through (AC-4)"; `redirect-if-session-ended.spec.ts`, "adds the encoded return path from x-return-to for %s (AC-6)"; `api/session/clear/route.int-spec.ts`, "ends a session NestJS refuses with %s: reason=%s, row deleted, cookie cleared (AC-2, AC-4)"; `session-recovery/index.spec.tsx`, "goes to returnTo with the current locale after sign-in (AC-3)" |
| No session cookie | unit, existing | `proxy.spec.ts`, "redirects %s without a session cookie to %s, dropping the query (AC-5)" |
| AC-4: unchanged, both owners | component | in `<Activity>`, opened by the button of the list and of Goal Details, hidden and shown again: no dialog; the button opens it again |
| AC-4: unchanged, link and button | browser | from the Dashboard, dialog open, Back, Forward: the list without a dialog |
| AC-4: changed | browser | opened by the link by navigation, a value typed, Back: the Unsaved Changes question; Discard goes to the Dashboard; Forward shows the bare list without a dialog |
| AC-4: changed, by the button | component, existing | `add-contribution/index.spec.tsx`, "asks on Back, and Discard closes the dialog and completes the Back (AC-6)" |
| 320 px, `en` and `uk` | browser | the dialog opened by the link: `scrollWidth <= clientWidth` of the page |

## Open points

- The probe under Opening ran after hydration. When the address is opened, the effect runs while the
  page hydrates. The dialog slot is a `<Suspense>` boundary, so its effect should come after the one
  that installs Next.js's `replaceState`; this is not observed yet. The "by address" row proves it.
- No page has the link, so the browser rows need the app router's own instance: `window.next.router`
  was there on the local dev app.
- Specs that render `AddContributionDialog` and mock `next/navigation` with `useRouter` only, such as
  `add-contribution/index.spec.tsx`, need `useSearchParams` in the mock. PLANNING lists them.
- WebKit: Tab takes Alt, as in the delivered keyboard checks. Radix does not wrap a Tab with Alt
  (`@radix-ui/react-focus-scope`, `isTabKey`), so the Tab row asserts only that the focus stays inside;
  `form-dialog/index.spec.tsx`, "wraps Tab and Shift+Tab inside the dialog (AC-7)", proves the wrap.
- For acceptance: web pattern 13 (`null`, not `window.history.state`, for a parameter that must stay
  removed) and the `contributions` web row of the module map. `use-google-sign-in-alert.ts` follows
  the old wording and is not touched.
