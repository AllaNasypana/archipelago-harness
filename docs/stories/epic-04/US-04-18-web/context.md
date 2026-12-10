---
artifact_type: context
story: US-04-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T21:21:51Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: cd3b3c5b84dd }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-18-web — Context

## Story in one line

The Edit Contribution dialog (US-04-07-web, US-04-13-web) shows the day-total warning of Add
(US-04-10-web) when the chosen Date's other entries plus the entered Duration exceed 24 hours;
the day's total is read with the edited entry left out (`excludeId`, US-04-06-api), so its stored
values are never counted; the warning never blocks Save, and an unreadable total shows nothing
(CON-AC-09, BR-012, D-04-13, D-04-28).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### FR-022 — day total

> - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.

#### FR-024

> - **Acceptance criteria:** Goal locked; Date/Duration/Note editable; cross-week move only if both weeks open, else whole update rejected.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — success and inline status

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-09

> - **CON-AC-09:** Daily aggregate over 24 hours triggers warning without blocking Save. It applies to Add and to Edit; in Edit the day's total counts the entry with its new values, not its stored ones (owner, 2026-12-08).

#### §2 — daily total

> The total across Contributions on one calendar day may exceed 24 hours; display a warning, **do not block saving**.

#### §2 — Duration UI, total

> - Convert to total minutes and validate `1 <= total <= 1440`.

#### §2 — Duration UI, Edit

> - Edit prepopulates both inputs from the stored duration.

#### §6 — Create dialog, daily aggregate

> - If daily aggregate exceeds 24 hours, display a warning but permit Save.

#### §6 — Edit dialog, prefill

> - Prepopulate existing Goal (read-only), Date, Hours, Minutes, Note.

#### §6 — Edit dialog, cross-week and failure

> - Show explanatory state when changing Date crosses weeks.
> - On failure, preserve original persisted record and dialog input; show error.

#### CON-AC-23

> - **CON-AC-23:** Edit dialog is prefilled with stored values.

#### §12 — QA

> - [ ] Warn but permit daily aggregate >24h.

### docs/stories/epic-04/decisions.md

#### D-04-13

> - **Decision:** The warning when a day's total exceeds 24 hours (CON-AC-09, BR-012) is shown in
>   Edit Contribution too, not only in Add. In Edit the day's total counts the edited entry with its
>   new values and not its stored ones, so the day's total read (US-04-06-api) can leave out one
>   Contribution. The Edit dialog shows the warning in its own web story, US-04-18-web, which
>   depends on that read and extends the Edit dialog (US-04-07-web) with the warning of Add
>   (US-04-10-web). It never blocks the save.

#### D-04-28

> - **Decision:** The warning that a day's total exceeds 24 hours (CON-AC-09) in a Contribution form
>   dialog is a polite `role="status"` with one sentence and the warning icon, as mockup 06 draws it,
>   not an alert. It counts the entered Duration only when it is valid (1–1440 minutes); an empty or
>   invalid Duration shows no warning. Its day-total read never redirects: a session-ended answer is
>   treated as an unreadable total (no warning), and the Save handles the ended session as built.
>   When a save has failed (D-04-27), the warning and the failure banner are both shown above the
>   actions, the warning first.

#### D-04-27

> - **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
>   error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
>   the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
>   `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
>   their fields. Settles BRD FR-049 AC 1 (toast) against the design README → Form dialog and
>   mockup 06 for dialogs, as for the confirmations of EPIC-02/03; promoted to web pattern 07 at
>   the acceptance of US-04-04-web.

### docs/design/README.md

#### EPIC-04 — Daily total over 24 h

> - **Daily total over 24 h** (CON-AC-09) is a warning above the actions that appears as soon as
>   the Date and the Duration give more than 24 hours; it never blocks the save.

#### EPIC-04 — Edit

> - **Edit.** The Goal is text that cannot be changed. A Date in another week shows a status line
>   that names both weeks. An entry that stopped being editable while the dialog was open shows
>   one warning, the fields disabled and Close as the only action. A Contribution has a
>   `version` (owner, 2026-12-07; ADR-012 as amended): after `409 stale_write` the dialog stays
>   open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal;
>   nothing is retried. An entry deleted in another tab closes the dialog with the error toast.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — numbers and durations

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

## Existing code

| What                                                                                                                                                                                              | Where (`apps/web/src/`)                                                                        | Use                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useDayTotalWarning(date, hours, minutes)` — the warning text or `null`; no warning while loading, on a failed or session-ended read, or for an invalid Duration                                  | `features/contributions/hooks/use-day-total-warning.ts`                                        | reuse for Edit; today it has no `excludeId` input                                                                                                                                                                                                                   |
| `contributionDayTotalQueryOptions(date)` — key `['contributions','day-total',date]`, disabled for `''`, `getContributionTotal({ from: date, to: date }, () => false)` (never redirects)           | `features/contributions/utils/contribution-day-total-query.ts`                                 | Edit's read must carry `excludeId` and must **not** share Add's key: Add's cached total includes the edited entry. Any key under `['contributions']` is refreshed by the save's `invalidateQueries(CONTRIBUTIONS_QUERY_KEY)`                                        |
| `exceededDayTotal(dayTotalMinutes, duration)`, `toDurationMinutes`, `DAY_MINUTES = 1440`                                                                                                          | `features/contributions/utils/exceeded-day-total.ts`, `to-duration-minutes.ts`, `constants.ts` | reuse as is                                                                                                                                                                                                                                                         |
| `DayTotalWarning` — always-mounted polite `role="status"`, warning icon, `notice-line`                                                                                                            | `features/contributions/components/day-total-warning.tsx`                                      | reuse as is                                                                                                                                                                                                                                                         |
| `ContributionFormView` — shared Add/Edit markup; renders `DayTotalWarning` only when `state.dayTotalWarning !== undefined`, then `CrossWeekLine`, then the locked / stale / save-failed banner    | `features/contributions/components/contribution-form-view.tsx`                                 | no markup change expected; Edit only has to supply `dayTotalWarning`                                                                                                                                                                                                |
| `ContributionFormState` — doc comment "Edit holds neither (`dayTotalWarning` absent hides the warning)"                                                                                           | `features/contributions/types.ts`                                                              | the comment becomes wrong; update it                                                                                                                                                                                                                                |
| `useEditContributionForm(row, today, onDeleted)` — watches `date`, `hours`, `minutes`; `reload.current` is the row after a stale reload; `crossWeekLine: isLocked ? null : …`                     | `features/contributions/hooks/use-edit-contribution-form.ts`                                   | add `dayTotalWarning` here, with `reload.current.id` as `excludeId`                                                                                                                                                                                                 |
| Browser request `getContributionTotal(filters, redirectIfEnded)` — query from `contributionFilterParams` (four keys only)                                                                         | `features/contributions/requests/get-contribution-total.ts`, `utils/contribution-filters.ts`   | today it cannot send `excludeId`                                                                                                                                                                                                                                    |
| BFF `GET /api/contributions/total` — parses `contributionFiltersSchema` (four filters, malformed dropped, UUIDs lower-cased), `400 date_range_order` for a reversed pair, every other key ignored | `app/api/contributions/total/route.ts`                                                         | today it drops `excludeId`                                                                                                                                                                                                                                          |
| Server adapter `getContributionTotal(query)` — `QUERY_KEYS` four filters; a `400` is mapped with `fields: [...QUERY_KEYS]`                                                                        | `lib/api/get-contribution-total.ts`                                                            | today it never sends `excludeId`; a `400` on `excludeId` is `unexpected`                                                                                                                                                                                            |
| Generated client: `GetContributionTotalData.query.excludeId?: string`                                                                                                                             | `packages/api-client/src/generated/types.gen.ts:708`                                           | already generated; no regeneration needed                                                                                                                                                                                                                           |
| Messages `contributions.form.dayTotalOver` ("With this entry, {date} adds up to {total} — more than 24 hours. You can still save it." / uk)                                                       | `features/i18n/messages/en.json:589`, `uk.json:594`                                            | reuse; no new key expected                                                                                                                                                                                                                                          |
| Dependency US-04-06-api (`docs/stories/epic-04/US-04-06-api/spec.md`)                                                                                                                             | `GET /api/v1/contributions/total`                                                              | consumed: `from` = `to` = Date plus `excludeId`; AC-2 there: an unknown, foreign or out-of-range `excludeId` leaves nothing out and answers `200`; a malformed one is `400 validation_failed` with `fieldErrors.excludeId`; `401 session_invalid`/`session_expired` |

**Existing tests this story makes wrong** (each change is listed in the plan and `tests.md`;
the expectation they hold was the rule of the story that wrote them):

| Test                                                                      | Asserts today                                                                    |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `features/contributions/components/edit-contribution-dialog.spec.tsx:149` | Edit shows no day-total status and reads no total (US-04-07-web AC-2)            |
| `features/contributions/hooks/use-edit-contribution-form.spec.tsx:206`    | Edit reads no day total while saving a 24-hour entry                             |
| `app/api/contributions/total/route.spec.ts:82`                            | the route never forwards `excludeId` (Q2)                                        |
| `lib/api/get-contribution-total.spec.ts:42`, `:137`                       | the adapter never sends `excludeId`; a `400` on `excludeId` is `unexpected` (Q2) |
| `features/contributions/requests/get-contribution-total.spec.ts:46`       | the browser request never sends `excludeId` (Q2)                                 |

`features/contributions/components/contribution-range-total.spec.tsx:154` (a list URL carrying
`excludeId` is not forwarded by the range line) stays right: the page's filters never carry it.

## Answered by the repository

| #   | Question                                                              | Answer                                                                                                                                         | Source                                                                  |
| --- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| R1  | Which text, icon and role?                                            | The Add warning unchanged: `dayTotalOver` with the Date and the summed duration, warning icon, polite `role="status"`                          | D-04-28, story UI note, `day-total-warning.tsx`, mockup 10 Default note |
| R2  | When is the Duration counted?                                         | Only when valid (1–1440 min); empty or invalid → no warning                                                                                    | D-04-28, `exceededDayTotal`                                             |
| R3  | What when the total cannot be read (failure, session ended, loading)? | No warning, no redirect, Save unaffected (story AC-3)                                                                                          | D-04-28, `contributionDayTotalQueryOptions`                             |
| R4  | The Date moved to another day: is the stored entry counted there?     | No: it is not in that day; `excludeId` outside the range leaves nothing out and answers `200`                                                  | US-04-06-api spec AC-2                                                  |
| R5  | Does the total refresh after a save or a stale reload?                | Yes: every key under `['contributions']` is invalidated on settle                                                                              | `use-edit-contribution-form.ts`, `CONTRIBUTIONS_QUERY_KEY`              |
| R6  | Order above the actions?                                              | Warning, then cross-week line, then the locked / stale / save-failed banner, as the shared view renders; the warning before the failure banner | D-04-28, `contribution-form-view.tsx`                                   |
| R7  | New strings?                                                          | None expected: the Add sentence fits Edit ("those of Add Contribution", mockup 10); `en` and `uk` exist                                        | story UI note, BR-032                                                   |
| R8  | Is the warning a notification under FR-049?                           | No: an inline status of the dialog                                                                                                             | FR-049, D-04-28                                                         |
| R9  | Does a Completed (non-archived) Goal's entry get the warning?         | Yes: its edit is allowed (BR-014 D24) and the warning does not look at the Goal                                                                | BR-014, CON-AC-09                                                       |
| R10 | Real-browser checks?                                                  | ADR-021 is `Proposed`, not binding: NFR-005 / NFR-006 checks stay manual rows, as before                                                       | ADR-021 status                                                          |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** When the dialog opens with the stored values and the day's other entries plus the
  stored Duration already exceed 24 hours, is the warning shown at once, before anything is
  changed?
- **Why it matters:** AC-1 and CON-AC-09 count "the entry with its new values", and the design
  shows the warning "as soon as the Date and the Duration give more than 24 hours", so the
  prefilled values would show it on opening. AC-2's "the entry's stored values alone never raise
  it" can be read as "never on opening". The answer decides an AC and its tests.
- **Recommended:** Show it on opening. Read AC-2 as: the stored row is never added on top of the
  entered values (the read uses `excludeId`), so lowering the Duration of an over-counted day never
  warns falsely. The day really is over 24 hours, and showing it is consistent with Add. The spec
  rewrites AC-2's last clause in these words.

### Q2 [bff] — blocking

- **Question:** How does `excludeId` reach NestJS?
- **Why it matters:** The browser request, the BFF route and the server adapter all drop it today,
  and four existing tests assert that (Existing code). The plan must know which files and tests
  change.
- **Recommended:** An optional fifth key on the existing `GET /api/contributions/total`, the
  adapter and the browser request: accepted only as a UUID, lower-cased like `goalId` (ADR-005),
  dropped when malformed like the other keys, never part of the list page's URL filters
  (`contributionFiltersSchema` stays four keys); a NestJS `400` on `excludeId` stays `unexpected`
  in the dialog (no warning). The four tests are changed to the new rule. Alternative: a separate
  route for the day total — a second handler for the same read.

### Q3 [states] — non-blocking

- **Question:** Is the warning hidden while the dialog is locked (entry no longer editable), and
  shown again after a `stale_write` reload from the reloaded values?
- **Why it matters:** The cross-week line is hidden when locked (`crossWeekLine: isLocked ? null`);
  the warning has no rule yet for these states.
- **Recommended:** Hidden while locked (nothing can be saved; one warning only, design README →
  Edit); after a stale reload, computed from the reloaded Date and Duration with the same
  `excludeId`.

## Needs an ADR

None.

## Drift

None. PRD CT-08 ("A daily total above 24 hours produces a nonblocking warning.") agrees with BR-012.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/10-edit-contribution.html` — state **Default**: its
  note says "Validation, the daily total warning and the pending state are those of Add
  Contribution"; also **Cross-week change**, **Changed elsewhere**, **No longer editable**,
  **Server error** for the neighbours of the warning above the actions.
- `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — state **09 Daily total
  over 24 h**: the warning itself (above the actions, status not alert, Save enabled).
