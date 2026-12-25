---
artifact_type: context
story: US-07-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T17:28:59Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 7fb603e2697f }
  - { path: docs/architecture/module-map.md, commit: 42c44cd8f8bd }
---

# US-07-04-web — Context

## Story in one line

A link can open `/contributions` with the delivered Add Contribution dialog already open; the
opening works once per use of the link, and nothing of the dialog, the list or its filters changes.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-022

>   - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).
>   - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.
>   - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").

#### FR-023

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### FR-038

> - **Acceptance criteria:** Distinct states for No Weekly Plan, No Actual Data, Empty, Previous·Not Finalized, Previous·Finalized; Add Contribution only when an eligible Goal exists.
>   - Given Add Contribution is chosen on the Dashboard, then `/contributions` opens with the Add Contribution dialog open; the Dashboard has no dialog of its own (D57).

#### FR-049

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Forms: the Tab order follows the visual order; Enter follows FR-051. Exception (D-06-41): in a Weekly Focus plan form row stacked below 400 px the Tab order stays handle, Planned Attention, Remove, as at every other width.

>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D15

> - **Decision:** D15 — `/contributions` without date parameters shows the current week (Mon–Sun, profile timezone); 25 rows per page. Affects FR-023. "Profile timezone" is superseded by D47 (2026-12-21): the current week is the latest week that has started, in its own timezone (BR-018).

#### D35

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### D47

> - **Decision:** D47 — "Today" everywhere (the Goal Deadline "not before today", Overdue, the default and the limit of a Contribution date, the `/contributions` default) is the date in the timezone of the current week, as BR-013, ADR-014 and the delivered code already have it (D-04-14, D-04-18). It differs from the profile timezone only between a timezone change and the end of that week. No code changes. Affects BR-008, BR-013, FR-021, D13, D15, EPIC-03, PRD CT-02.

#### D57

> - **Decision:** D57 — Add Contribution on the Dashboard navigates to `/contributions` with the Add Contribution dialog open. No dialog on the Dashboard. Affects FR-038, FR-022, EPIC-07.

#### D71

> - **Decision:** D71 — An invalid `period` shows Current Week and the parameter is dropped from the URL, as for other page URLs (D-03-20, D60). Affects FR-038, EPIC-07 §3.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §5 CTA eligibility correction

> **CTA eligibility correction (Screen 06):** Show **Add Contribution** only if there is an eligible Goal for contribution creation. **Add Contribution** navigates to `/contributions` with the Add Contribution dialog open; the Dashboard has no dialog of its own (BRD D57).

#### AD-AC-29

> - **AD-AC-29:** Add Contribution CTA appears only with an eligible Goal; otherwise offer relevant Project/Goal onboarding.

#### AD-AC-51

> - **AD-AC-51:** Add Contribution on the Dashboard opens `/contributions` with the Add Contribution dialog open; the Dashboard shows no Add Contribution dialog (BRD D57).

### docs/epics/EPIC-04_Contributions_Management.md

#### §5 Routes

> - `/contributions` — Contributions List and its Create/Edit/Delete dialogs.

> - No `/contributions/create`, `/contributions/[id]`, or `/contributions/[id]/edit` page in MVP.

#### §5 URL query parameters

> - URL query parameters are the source of truth for filter state.
> - Update filters client-side without a full reload; Refresh and Back/Forward restore them.
> - **Clear Filters** removes filter parameters.
> - Handle invalid or inconsistent parameters gracefully.

> - Without date parameters the list shows the **current week** (Monday–Sunday in that week's fixed timezone, BR-018); 25 rows per page (D15). The mockup preset "Last 7 days" is superseded.

#### §6 Create Contribution dialog

> - On success: close dialog, remain on originating page, refresh relevant data; no success notification (BRD FR-049).
> - On server error: keep dialog open, preserve entered data, show an error message.
> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### CON-AC-11

> - **CON-AC-11:** Successful Create stays on the originating page; no success notification is shown (BRD FR-049). When the saved Contribution is not in the list as shown (its date or Goal is outside the current filters), an inline status on the page says it was saved and links to its week (owner, 2026-12-08).

#### CON-AC-36…38

> - **CON-AC-36:** Filters are represented by URL query parameters.
> - **CON-AC-37:** Refresh and Back/Forward restore filters.
> - **CON-AC-38:** Clear Filters removes filtering parameters.

### docs/stories/epic-07/decisions.md

#### D-07-01, items 3 and 4

>   3. Web: the page with its period and cards, then one story per section in page order. The version
>      choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
>      Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
>      stories that use the link. Then the states without a plan, the Previous Week, the Updated
>      notice.
>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

### docs/stories/epic-04/decisions.md

#### D-04-05

> A dialog that holds a form is
>   `max-w-lg`, has a close control in the title row, opens with the focus on its first field that
>   needs input, and has 16 px padding below 360 px; first used by Add Contribution
>   (US-04-04-web).

#### D-04-09

> - **Decision:** A successful Create shows no success notification (BRD FR-049, D31): the dialog
>   closes, the page stays and its data refresh. On the Contributions List, when the Contribution
>   just added is not in the list as shown (its date outside the dates, or its Goal or Project
>   outside the filters), one inline status line under the filters says it was saved and links to
>   its week ("Show that week"), with Close; it disappears on the next change of a filter. An entry
>   that is in the list gets no line. The line is an inline status of the page, which FR-049 does
>   not count as a notification. Built by US-04-19-web.

#### D-04-27

> - **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
>   error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
>   the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
>   `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
>   their fields. Settles BRD FR-049 AC 1 (toast) against the design README → Form dialog and
>   mockup 06 for dialogs, as for the confirmations of EPIC-02/03; promoted to web pattern 07 at
>   the acceptance of US-04-04-web.

#### D-04-33

> - **Decision:** Placement by backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL. The Project
>   select offers the Projects of the Goals the dialog already offers (Goals that can receive a
>   Contribution, from the delivered full Goals read), so every Project in it has at least one Goal
>   to choose; it is the shared `Select` (D-03-46) placed above Goal, and nothing is chosen when the
>   dialog opens from the list. Its order and whether the dialog's first focus moves to it
>   (D-04-05: "the first field that needs input") are left to the story's clarification.

#### D-04-41

> - **Decision:** The Project select of a Contribution dialog lists its Projects in the API Project
>   order (P1→P3, then name; ADR-018), restricted to the Projects it offers (D-04-33); the web does
>   not sort them. Add Contribution opened from the Contributions List starts with the focus on
>   Project, its first field (D-04-05). A chosen Project alone is a changed value: closing by Esc,
>   an outside click or the close control asks Stay on Page / Discard Changes (FR-050, D35).

### docs/design/README.md

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### EPIC-04 — Empty states

> - **Empty states.** Current week with no row: "No contributions this week" with Add
>   Contribution, filters kept; filters with no result: "No contributions match these filters"
>   with Clear filters; no Goal that can receive a Contribution (Active, not archived, in an
>   Active Project): a block that says so, and Add Contribution is not offered.

#### EPIC-04 — Saved outside the list

> - **Saved outside the list** (owner, 2026-12-08; CON-AC-11). A success shows no notification (BRD
>   FR-049). When the Contribution just added is not in the list as shown (its date outside the
>   dates, its Goal or Project outside the filters), one inline status line under the filters says
>   it was saved and links to its week ("Show that week"); it has Close and disappears on the next
>   change of a filter. An entry that is in the list gets no line.

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 1, 2, 3

> 1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
>    `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
>    the locally started web app, api and database (like `test:int`: local only, not in CI).
> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

## Existing code

Paths are under `apps/web/src/`; `C/` is `features/contributions/`.

| What | Where | Use |
| --- | --- | --- |
| Owner of the open dialog, `AddContribution` | `C/components/add-contribution/`, placed in `app/[locale]/(protected)/contributions/(list)/layout.tsx` | the one owner; no second dialog. A layout gets no `searchParams`, and the owner stands outside any `<Suspense>`, so it cannot call `useSearchParams` itself (pattern 6) |
| `dialog` slot: `<Suspense fallback={null}>` around `ContributionFormGate` → `AddContributionDialog` | same layout; `C/components/contribution-form-gate/` | a client part below the owner and inside a `<Suspense>`; it has the server read `form` (`null` = a read failed; `goals: []` = no eligible Goal). The form mounts only while the dialog is open. `layout.spec.tsx` asserts this tree |
| `useFormDialogState`, `useFormDialogValue` | `hooks/` | `handleOpenChange(true)` opens without a trigger; `close`, `openerRef`, `forgetOpener`. `useFormDialog` gives only `isOpen` and `close` |
| Focus after a close | `components/ui/form-dialog/use-form-dialog-content.ts`, `lib/utils/restore-focus.ts` | with no opener the focus goes to `main h1` (AC-2). An opener remembered from an earlier click on the button is still connected and would win: `forgetOpener()` |
| Add Contribution button | `C/components/contribution-add-action/`, `contribution-list-empty-gate/` | rendered only when `form` is read and has a Goal |
| Form, save, leave guard | `C/hooks/use-contribution-form.ts` | unchanged. A changed form pushes a history entry with the current URL (`providers/leave-guard-provider/history-sentinel.ts`), so a parameter still in the URL then stands in two entries |
| `contributionFiltersSchema`, `useUrlContributionFilters` | `C/schemas/`, `C/hooks/` | strip unknown keys: one more parameter changes neither the query key nor the filters |
| `contributionListHref(locale, filters)` | `C/utils/contribution-filters.ts` | writes only the four filters, so every filter change drops another parameter. Not exported from `C/index.ts` |
| Saved line (CON-AC-11) | `C/hooks/use-saved-contribution-state.ts`, `use-contribution-saved-line.ts` | stamps `window.location.search` and compares it with `useSearchParams()`: a difference clears the line at once |
| A link builder used by another feature | `features/focus/utils/weekly-focus-href.ts`, exported from `features/focus/index.ts` | the model for the link US-07-05-web and US-07-06-web will import from `features/contributions` |
| Removing a one-time value from the URL | `features/auth/hooks/use-google-sign-in-alert.ts` (passes `window.history.state`); `use-verify-email.ts`, `use-reset-password.ts` (pass `null`) | the two delivered ways; they differ, see Drift 1 |
| Specs | `test/contribution-form-harness.tsx`; `C/components/add-contribution/index.spec.tsx` | the real owner, trigger, dialog and guard; behaviour by the button is proven there |
| Browser checks | `apps/web/e2e/`: `sign-up.ts`, `dashboard-data.ts` (makes a Project and a Goal), `no-horizontal-scroll.browser-spec.ts` | no check opens the Add Contribution dialog yet |

**Activity.** `cacheComponents` is on: a page left by a navigation stays mounted and hidden with its
state (`apps/web/node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`, "Dialog and
initialization logic"). `useFormDialogState` does not reset `isOpen` when hidden (Q2). The page may
also be shown again by a second use of the link, so an opening that runs only on the first mount is
not enough.

**Dependency.** US-07-03-web is delivery order only: this story consumes nothing of it, calls no new
endpoint and adds no BFF route.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does the dialog get a route of its own? | No: local state; the URL only says "arrive with it open" | EPIC-04 §5; web pattern 3; story Notes |
| R2 | Which list does the link show? | The bare list, the api's current week; the link carries no dates and the web computes none | D15, D47; ADR-014 |
| R3 | Do filters in the same URL survive the opening? | Yes: they are separate parameters and stay the source of filter state | EPIC-04 §5; CON-AC-36, 37 |
| R4 | What does an unknown value do? | No dialog, filters kept. The parameter also leaves the URL, as other page URLs drop an invalid value; the delivered filters only ignore theirs | AC-3; D71; web pattern 4 |
| R5 | Where is the focus on open and on close? | Open: Project, the first field. Close: the page title, since no control of this page opened it | D-04-41; NFR-005; README → Dialogs |
| R6 | Is a Goal or Project preselected? | No: the same empty form as by the button on the list | D-04-33; D57 names no Goal |
| R7 | New texts? | None | story, UI |
| R8 | A signed-out user follows the link? | `returnTo` keeps path and query, so the list opens with the dialog after sign-in | `features/auth/utils/redirect-by-session.ts`, `redirect-if-session-ended.ts` |
| R9 | Who may see the link? | The Dashboard stories decide: only with an eligible Goal | AD-AC-29; US-07-05-web AC-4, US-07-06-web AC-2 |

The name of the parameter and how it is cleaned are fixed at SPECIFICATION (story Notes).

## Questions for the human

### Q1 [states] — blocking

- **Question:** The link is followed (an old tab, a bookmark) when no Goal can receive a
  Contribution, or when the read of the form data failed. Does the dialog open?
- **Why it matters:** AC-1 opens it always, but the button is not offered in either case (README →
  EPIC-04 Empty states; FR-038). The dialog would have no Goal to choose, and after a failed read
  no date either, so it could not be saved.
- **Recommended:** No dialog. The list is shown with its delivered blocks, as if the page had been
  opened without the link, and the parameter leaves the URL.

### Q2 [navigation] — blocking

- **Question:** The dialog opened by the link is open and unchanged, and the user presses Back, then
  Forward. Is it open again?
- **Why it matters:** AC-2 speaks only of a dialog "saved or closed". By the code, the hidden page
  keeps its state, so the dialog would come back open, also when the button opened it.
- **Recommended:** It comes back closed, whichever way it was opened: leaving the page closes it.
  A changed form still asks first (FR-050).

### Q3 [acceptance] — not blocking

- **Question:** No page shows the link until US-07-05-web. How is AC-1 accepted here?
- **Why it matters:** it decides the test level and what you can try at acceptance.
- **Recommended:** Here a unit test of the link's address, and browser checks that arrive both by a
  client navigation and by opening the address. The click on a real Dashboard link is checked by
  US-07-05-web and US-07-06-web. No temporary link is added.

## Needs an ADR

None.

## Drift

1. **Web pattern 13 against Next.js 16.4.5.** The pattern says `replaceState` passes
   `window.history.state` through and that `useSearchParams` stays in sync. In
   `next/dist/client/components/app-router.js` the patched `replaceState` returns early when the
   given state has `__NA`, which Next's own state has: the address changes, the router's URL does
   not. The next router update, such as the `router.refresh()` of the page re-read, then writes
   the old address back, so a reload would open the dialog again (AC-2), and the saved line
   (CON-AC-11) is cleared at once. With `null` Next copies its own keys and syncs. That patch is
   installed in an effect of the router, so an effect that cleans the URL during the first
   hydration may run before it. Read in the source, not run: SPECIFICATION chooses the mechanism
   (`router.replace` of pattern 4 is the other one) and has a browser check prove it after a
   re-read, on both ways of arriving. A departure from the pattern's wording is named in the spec.
2. **Mockup 06** says the focus starts on Goal and draws no Project field; D-04-33 and D-04-41 win
   (README → EPIC-04 says so).
3. **FR-049** asks for a toast on a failed action; in this dialog the failure is a banner (D-04-27).
   Delivered, not changed.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — "06 Dialog default" only,
  for the look of the open dialog. Nothing new is drawn.

Pattern topics 9 and 9a are left out of `rules`: the story adds no markup, style or control. A later
stage that does add one opens them.
