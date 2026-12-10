---
artifact_type: context
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T13:49:10Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: e493a51aa9c2 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 608e095458ef }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 0c5ecc808d0a }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-10-web — Context

## Story in one line

The delivered Add Contribution dialog (US-04-04-web, `features/contributions`) gets a non-blocking
warning above its actions. It shows as soon as the chosen Date's existing total plus the entered
Duration is more than 24 hours. The day's total is read from the delivered
`GET /api/contributions/total` with `from = to = <Date>`: every Goal, no other filter (US-04-06-api).

- Save is never blocked or changed by the warning.
- An unreadable total means no warning.
- The Edit dialog's warning is US-04-18-web (D-04-13). The Goal Details dialog (US-04-12-web)
  reuses this form.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-012 — Contribution duration and note

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### FR-022 — Add Contribution (day total)

> - Given the day total would exceed 24 h, then a warning is shown and saving is still allowed.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — A failed action

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — Success and inline status

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050 — Unsaved changes in create and edit forms

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051 — Enter in create and edit forms

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005 — Requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 Daily total

> The total across Contributions on one calendar day may exceed 24 hours; display a warning, **do not block saving**.

#### §6 Create Contribution dialog — warning

> - If daily aggregate exceeds 24 hours, display a warning but permit Save.

#### §6 Create Contribution dialog — closing

> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### CON-AC-09

> - **CON-AC-09:** Daily aggregate over 24 hours triggers warning without blocking Save. It applies to Add and to Edit; in Edit the day's total counts the entry with its new values, not its stored ones (owner, 2026-12-08).

#### Mobile release gate

> Responsive web, no native app. Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/design/README.md

#### EPIC-04 — Daily total over 24 h

> - **Daily total over 24 h** (CON-AC-09) is a warning above the actions that appears as soon as
>   the Date and the Duration give more than 24 hours; it never blocks the save.

#### EPIC-04 — Form dialog

> Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
> with a close control in the title row, one column, Cancel left of the one primary button; at
> 320 px it fills the width with a 16 px margin and scrolls inside.

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
> under its text

#### EPIC-04 — Formats

> Dates, ranges and durations follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 23 – 29, 2026", "2 h 30 min" /
> "2 год 30 хв".

### docs/stories/epic-04/decisions.md

#### D-04-13 — The daily-total warning in Edit Contribution

> - **Decision:** The warning when a day's total exceeds 24 hours (CON-AC-09, BR-012) is shown in
>   Edit Contribution too, not only in Add. In Edit the day's total counts the edited entry with its
>   new values and not its stored ones, so the day's total read (US-04-06-api) can leave out one
>   Contribution. The Edit dialog shows the warning in its own web story, US-04-18-web, which
>   depends on that read and extends the Edit dialog (US-04-07-web) with the warning of Add
>   (US-04-10-web). It never blocks the save.

#### D-04-27 — A failed save of a form dialog is shown inside the dialog

> - **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
>   error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
>   the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
>   `requestId` on the next save; no toast, which a modal dialog would hide.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Numbers and durations

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

## Existing code

| What                                  | Where                                                                                                                                                                         | Use                                                                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Total read (dependency, US-04-06-api) | NestJS `GET /api/v1/contributions/total` (`from`, `to`, `projectId`, `goalId`, `excludeId`) → `{ from, to, totalMinutes, count }`; `400 validation_failed`, `401`             | `from = to = <Date>`, no other key = that day across every Goal (its spec AC-2). Add sends no `excludeId` (Edit, US-04-18-web)             |
| Server adapter                        | `apps/web/src/lib/api/get-contribution-total.ts` → `Result<{ totalMinutes, count }>`; sends only the four filters                                                             | reuse as is; no `excludeId` needed here                                                                                                    |
| BFF route                             | `apps/web/src/app/api/contributions/total/route.ts` (`GET`, parses `contributionFiltersSchema`, `from <= to` check, `Cache-Control: no-store`, `bffErrorResponse` on failure) | reuse; `from === to` passes `isDateRangeOrdered`                                                                                           |
| Browser request                       | `features/contributions/requests/get-contribution-total.ts` → `{ kind: 'total' \| 'failed' \| 'session_ended' }`, takes `redirectIfEnded`                                     | reuse; see Q1 for the session case                                                                                                         |
| Query options                         | `features/contributions/utils/contribution-total-query.ts`: key `['contributions','total',<filters>]` under `CONTRIBUTION_TOTAL_QUERY_KEY`                                    | a day key such as `{ from: d, to: d }` falls under `CONTRIBUTIONS_QUERY_KEY`, which the form's mutation already invalidates in `onSettled` |
| List total hook                       | `features/contributions/hooks/use-contribution-range-total.ts` (`keepPreviousData`, `useSessionClearRedirect`)                                                                | not reused as is: a previous Date's total must never drive the warning (R5)                                                                |
| Add form                              | `components/contribution-form.tsx` (renders), `hooks/use-contribution-form.ts` (`useWatch` of `date`, `hours`, `minutes`; `today` of the opening)                             | extend: the warning sits after the Note field and before `.form-actions`, where the `saveFailed` banner is                                 |
| Duration                              | `utils/to-duration-minutes.ts` → `{ ok, minutes }` (empty counts as 0; 1–1440) or `{ ok: false, code }`                                                                       | reuse for the entered minutes                                                                                                              |
| Formatters                            | `@/features/i18n`: `formatCalendarDate(locale, isoDate)`, `formatDuration(locale, totalMinutes)`, `formatMessage`                                                             | the warning text (ADR-020)                                                                                                                 |
| Banner                                | `components/ui/banner.tsx`: tones `info` (`role="status"`), `warning` (`role="alert"`, `border-warning bg-warning-soft`, `TriangleAlert`), `destructive`; title is an `h2`    | see Q2                                                                                                                                     |
| Messages                              | `features/i18n/messages/{en,uk}.json` → `contributions.form` (no warning key yet)                                                                                             | add one `en` + `uk` key                                                                                                                    |
| Query client                          | `providers/query-provider.tsx`: reads `retry: false`, `refetchOnWindowFocus: false` (D-03-42)                                                                                 | a failed day read stays failed until the Date changes                                                                                      |

ADR-021 (browser checks) is `Proposed`, not binding: 320 px and keyboard checks stay manual (stage
contract → Manual checks). No new Next.js API, file convention or config is expected. A stage that
uses one cites `apps/web/node_modules/next/dist/docs/`.

## Answered by the repository

| #   | Question                                                   | Answer                                                                                                                                                                                                                                             | Source                                                                               |
| --- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| R1  | Which Contributions make the day's total?                  | Every Contribution of the Workspace on that calendar date, of any Goal, plus the entry being added. The chosen Goal does not narrow it                                                                                                             | mockup 06 note "of any Goal"; US-04-06-api spec AC-2; BR-012                         |
| R2  | Threshold?                                                 | Strictly more than 24 h: day total + entered minutes > 1440. Exactly 1440 shows no warning                                                                                                                                                         | BR-012 ">24 h"; story AC-2 "24 hours or less removes it"; CON-AC-09                  |
| R3  | Does the warning block or change Save?                     | No. Save, its validation, `requestId` and outcome are unchanged                                                                                                                                                                                    | CON-AC-09, FR-022, epic §2, story AC-2                                               |
| R4  | Where is it placed?                                        | Above the actions, inside the dialog form                                                                                                                                                                                                          | design README → Daily total over 24 h; mockup 06 `notice` slot                       |
| R5  | When does it appear?                                       | As soon as Date and Duration give the total, with no submit. The day's total is read per chosen Date. The Duration is local, so typing needs no request. While a newly chosen Date's total is loading, no warning; never the previous Date's total | story AC-1; mockup 06 note "from the day total the dialog reads for the chosen date" |
| R6  | Unreadable total (5xx, timeout, network, malformed body)?  | No warning and no error text; saving unaffected                                                                                                                                                                                                    | story AC-3; epic §2                                                                  |
| R7  | Copy                                                       | From mockup 06, state `day-total` (see Mockups). Date via `formatCalendarDate`, total via `formatDuration`                                                                                                                                         | mockup 06; ADR-020                                                                   |
| R8  | Does the web compute the day?                              | No. It sends the chosen `YYYY-MM-DD`; the api buckets it                                                                                                                                                                                           | ADR-014 → Web                                                                        |
| R9  | Goal Details dialog?                                       | It is the same `ContributionForm`, so US-04-12-web inherits the warning; nothing to build here                                                                                                                                                     | story Notes                                                                          |
| R10 | New BFF route or api change?                               | None. The existing total route and adapter suffice for Add                                                                                                                                                                                         | Existing code                                                                        |
| R11 | After a successful save?                                   | The dialog closes (US-04-04-web). The existing `['contributions']` invalidation also refreshes any day-total key                                                                                                                                   | `use-contribution-form.ts` `onSettled`                                               |
| R12 | Other decisions naming US-04-06-api (D-04-04, 06, 25, 26)? | They govern list and Goal Details ranges, not this warning                                                                                                                                                                                         | decisions.md                                                                         |

## Questions for the human

### Q1 [bff] — blocking

- **Question:** If the day-total read answers "session ended" (`401 session_invalid` /
  `session_expired` / `session_missing`), does the dialog redirect, or does it treat the read as
  unreadable (no warning)?
- **Why it matters:** Pattern 07 says a BFF `GET` read that answers `session_*` replaces the page
  through `useSessionClearRedirect`, and the list total hook does so. In an open dialog, a
  background read would then throw away the typed values without the FR-050 question. Story AC-3
  says an unreadable total means no warning and saving is unaffected. The answer decides whether
  `redirectIfEnded` is passed and how the hook's tests are written.
- **Recommended:** The warning read never redirects and treats the session end as unreadable. The
  Save already handles an ended session (`useSessionEndedRedirect` in `use-contribution-form.ts`),
  so the user learns of it on Save, as today.

### Q2 [a11y] — blocking

- **Question:** Is the warning `role="status"` (polite) or `role="alert"`? Is it the shared
  `Banner`?
- **Why it matters:** The approved mockup 06 note says "it is a status, not an alert". It draws
  `role="status"` with `border-warning bg-warning-soft p-3 text-sm`, a triangle icon and one
  sentence. The built `Banner tone="warning"` is `role="alert"` with an `h2` title and `p-4`. An
  alert re-fires on each change of Hours or Minutes while the text changes.
- **Recommended:** `role="status"`, one sentence with the warning icon, as the mockup draws. The
  spec chooses between a role option on `Banner` and a small element whose style lives where
  pattern 09 puts it. No new tone colour.

### Q3 [states]

- **Question:** Does an invalid or empty Duration count? Examples: Hours empty and Minutes empty
  (0 min), Minutes `60`, `24 h 01 min`.
- **Why it matters:** CON-AC-04 makes these field errors on submit. With a large day total they
  could also produce a warning that names a duration the form will refuse.
- **Recommended:** Warn only when `toDurationMinutes` is `ok` (1–1440). An invalid Duration shows
  no warning. Its error still appears only on submit, as built.

### Q4 [states]

- **Question:** When the warning applies and a save has failed (`saveFailed` banner, D-04-27), are
  both shown?
- **Why it matters:** Mockup 06 draws one `notice` at a time (warning or failure). The form can be
  in both states at once.
- **Recommended:** Both, warning first, then the failure banner, both above the actions. The
  failure clears at the next submit as built. The warning follows the values.

## Needs an ADR

None.

## Drift

None. PRD CT-08 ("A daily total above 24 hours produces a nonblocking warning.") agrees with
BR-012.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/06-add-contribution.html`, state **09 Daily total over
  24 h** (`day-total`): Date 2026-11-27, 23 h 30 min. Above the actions is a `role="status"` box
  with a triangle icon. Copy (plain text, not a source quote):
  - `en`: "With this entry, {date} adds up to {total} — more than 24 hours. You can still save it."
  - `uk`: "Із цим записом за {date} набирається {total} — це більше ніж 24 години. Зберегти його
    все одно можна."
  - `{date}` is the chosen Date (ADR-020 medium). `{total}` is the day's total including this
    entry ("2 h 30 min" style).
- Same file, states **Filled** (no warning), **Server error** (the failure banner in the same slot),
  and **Saving**. `contributions.js` → `form()` (`notice` slot above the actions).
- Check at 320 px: the dialog scrolls inside and the warning wraps with no horizontal scroll
  (NFR-006).
