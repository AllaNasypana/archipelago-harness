---
artifact_type: context
story: US-04-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-09T22:14:59Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
feedback:
  - { at: 2026-12-09T22:14:23Z, from: SPEC_REVIEW, key: context_gap }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: d5360a13d18e }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: b9bd3cfd90e2 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d5360a13d18e }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: ab1c17ce6a51 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-04-04-web — Context

## Story in one line

The first form dialog: **Add Contribution** on `/contributions` (local state, no route) with Goal,
Date, Hours + Minutes and Note, Zod on the shared vectors, a save through a new BFF
`POST /api/contributions` with a per-dialog `requestId`, refusals under their fields, other
failures in the dialog, the Unsaved Changes guard on a dialog, no Add when no Goal can take one. Not in it: the daily-total
warning (US-04-10-web, CON-AC-09), the status line for an entry outside the list (US-04-19-web,
D-04-09), the Goal fixed from Goal Details (US-04-12-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-012

> - **Rule:** Integer minutes 1–1440 per entry (UI: Hours 0–24 + Minutes 0–59); Note optional ≤500; multiple entries per Goal per day allowed; daily total >24 h shows a non-blocking warning.

#### BR-013

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

#### BR-014 (current state, history)

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-022 — AC 1

> - Given an eligible Goal, when Goal/Date/Duration are entered in the dialog (from `/contributions` or Goal Details), then it is saved, the dialog closes, and aggregates refresh; no success notification (FR-049).

#### FR-022 — AC 3

> - Given a finalized week, a future date, or a historically inactive Goal, then specific errors appear ("Week finalized", "Future dates are not allowed", "Goal was not active on this date").

#### FR-049 — failure

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — success, inline status

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050 — AC 1, 2: leaving inside the app, tab close

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.

#### FR-050 — Cancel, unchanged values, dialog form (D35)

> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051 — AC 1–4

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 Duration UI

> - Two numeric inputs: **Hours** (0–24) and **Minutes** (0–59).
> - Convert to total minutes and validate `1 <= total <= 1440`.
> - `24h 00m` is valid; `24h 01m` and `0h 00m` are invalid.

#### §3 Create — current state

> - The current parent Project must be **Active** (not Archived).
> - The current Goal must be **Active** (not Completed or Archived).

#### §4 Items 1–3

> 1. The default Create date is **Today** in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); ADR-014.
> 2. Future dates are prohibited and show an inline validation error.
> 3. Historical entries may be added to earlier weeks only when those weeks are not finalized.

#### §4 Approved inline messages

> **Approved inline error messages / reasons** (copy may be polished without changing meaning):
>
> - `Week finalized`
> - `Goal was not active on this date`
> - `Future dates are not allowed`
>   Other failures should give actionable messages without exposing internal details.

#### §5 Routes

> - `/contributions` — Contributions List and its Create/Edit/Delete dialogs.
> - `/goals/[id]` — Goal Details; **Add Contribution** opens a dialog with Goal preselected.
> - No `/contributions/create`, `/contributions/[id]`, or `/contributions/[id]/edit` page in MVP.

#### §6 Create Contribution dialog — fields

> - Required: Goal, Date, Duration (Hours and Minutes).
> - Optional: Note, up to 500 characters.
> - Date defaults to Today in the timezone of the current week (§4).

#### §6 Create Contribution dialog — outcome and closing

> - On success: close dialog, remain on originating page, refresh relevant data; no success notification (BRD FR-049).
> - On server error: keep dialog open, preserve entered data, show an error message.
> - Closing the dialog with changed values (Esc, an outside click, the close control) asks Stay on Page / Discard Changes; Cancel closes it without a question (BRD FR-050). Enter moves between the fields and does not save (BRD FR-051).

#### CF-01

> 1. Open `/contributions`.
> 2. Select **Add Contribution**.
> 3. Choose eligible Goal, Date, Hours/Minutes, and optional Note.
> 4. Validate all rules; display warnings or inline errors.
> 5. Save; remain on List; no success notification (BRD FR-049).

#### CF-06

> 1. Choose an earlier date, including a prior week or a date before Goal creation.
> 2. Check that week is open and current Goal/Project are Active; for dates on/after Goal creation check historical Active-on-date eligibility, but for earlier dates apply the approved exception.
> 3. Save or show a specific validation reason.

#### CON-AC-01…07

> - **CON-AC-01:** Authorized user can create a Contribution for an eligible Goal.
> - **CON-AC-02:** Goal, Date, and Duration are required.
> - **CON-AC-03:** Hours accepts 0–24 and Minutes 0–59.
> - **CON-AC-04:** Total Duration must be 1–1440 minutes; `24h 00m` valid, `24h 01m` and `0h 00m` invalid.
> - **CON-AC-05:** Note is optional, maximum 500 characters.
> - **CON-AC-06:** Default Date is Today in the timezone of the current week (§4, BRD BR-013).
> - **CON-AC-07:** Future dates are rejected with inline validation.

#### CON-AC-10, 11

> - **CON-AC-10:** Create server error preserves dialog and input and displays an error.
> - **CON-AC-11:** Successful Create stays on the originating page; no success notification is shown (BRD FR-049). When the saved Contribution is not in the list as shown (its date or Goal is outside the current filters), an inline status on the page says it was saved and links to its week (owner, 2026-12-08).

#### CON-AC-12…17

> - **CON-AC-12:** Historical Contributions are allowed only in unfinalized weeks.
> - **CON-AC-13:** A Contribution dated before Goal creation is allowed when the current Goal and Project are Active, the target week is unfinalized, the date is not future, and normal validation passes; historical Active-on-date is explicitly waived for this case.
> - **CON-AC-14:** For dates on/after Goal creation, Goal must have been Active and not Archived during some part of the selected date; for pre-creation dates, CON-AC-13 takes precedence.
> - **CON-AC-15:** Currently Completed Goal must be Reopened before new historical or current Contributions.
> - **CON-AC-16:** Currently Archived Goal or Project blocks creation.
> - **CON-AC-17:** Creation in a finalized week is rejected.

#### §11 Repeated save

> - **Repeated save.** Create Contribution carries a client-generated `requestId`; a repeat after an unclear failure returns the Contribution already created and never adds a second one (BRD NFR-003, D30; ADR-016 §3). Two deliberate identical entries stay possible: each opened dialog has its own `requestId`.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>
> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — shape and ownership

> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }` — values and a one-line reason only; no error messages or codes (those differ per side). An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a Contribution) are resolved through the owning module's contract with the caller's `workspaceId` and follow the same `404` / `403` rule.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §3 — the answers

> - The first request answers `201`; a repeat answers `200` with the same resource. Both are success for the client.

#### §3 — the browser

> - The browser generates it when the form or dialog opens and keeps it for every retry of that submission; a new one is generated after a success or when the dialog is opened again. It travels through the BFF as ordinary body data.

#### §6 — no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays open with the entered values and shows the error; the queries of the affected resource are invalidated so the user sees the authoritative state; the user repeats the action. The repeat is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a convenience, not the protection.

### docs/adr/ADR-018-name-ordering.md

#### Decision — Web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a mutation made on the same page without a navigation (a dialog that adds, edits or deletes a row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

#### Amendment — still a server gate

> - **Still a server gate:** the Goals section of Project Details, the Project select of Create Goal and the Project filter options of the Goals List (every row, changed only by navigation).

### docs/stories/epic-04/decisions.md

#### D-04-05

> A dialog that holds a form is `max-w-lg`, has a close control in the title row, opens with the focus on its first field that needs input, and has 16 px padding below 360 px; first used by Add Contribution (US-04-04-web).

#### D-04-08

> The web never computes "today" or a week (ADR-014 → Web, ADR-017), so an api read returns today, the current week and the week of a given date (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details link and the cross-week status line use it.

#### D-04-09

> - **Decision:** A successful Create shows no success notification (BRD FR-049, D31): the dialog closes, the page stays and its data refresh. On the Contributions List, when the Contribution just added is not in the list as shown (its date outside the dates, or its Goal or Project outside the filters), one inline status line under the filters says it was saved and links to its week ("Show that week"), with Close; it disappears on the next change of a filter. An entry that is in the list gets no line. The line is an inline status of the page, which FR-049 does not count as a notification. Built by US-04-19-web.

#### D-04-12 item 2

> The web stories that send `requestId` (US-04-04-web, US-04-12-web) depend on it.

#### D-04-14

> - **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and the limit of "not in the future") and the current week are the date and the week in the timezone of the current week, as ADR-014 and the delivered US-03-11-api already do. It differs from the profile timezone only between a timezone change and the end of that week (BR-018).

#### D-04-16

> The shared `DatePicker` marks today and opens an empty date on today's month only from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal. The BFF read of today is its own web story, US-04-20-web (`depends_on: US-04-02-api`); the Goal pages and every later Contributions story read today through that route and its server adapter.

#### D-04-20

> - **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date (historical, on/after creation). It throws domain errors with codes that every caller (Create, Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`, `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.

#### D-04-21

> - **Decision:** A Contribution's date (Create, and the new date of Edit) is any valid calendar date not after today; there is no lower bound, also before the Workspace's registration or first timezone entry (such a week takes the earliest entry's timezone, D-04-17). No extra refusal, code or vector. Answers the question D-04-17 left to US-04-04-api.

#### D-04-22

> - **Decision:** The Note (Create and Edit) follows the Description rules (PRJ-BR-010, D-02-07, D-02-12) with the bound 500: both ends trimmed, empty or blank after trim stored as `null`, `\p{Cc}` other than tab/LF/CR refused (`control_characters`), length in UTF-16 units counted after trim, no NFC; `null` or absent = no note. `contributionVectors.note` is a `NormalizedVectorSet` with `stored` entries (ADR-004), written by US-04-04-api.

#### D-04-23

> - **Decision:** A Contribution date after today (today in the timezone of the current week, D-04-14) is refused by the use case with `422 date_in_future` (no `fieldErrors`; "today" is per Workspace, so it is not a DTO bound). Refusals apply in this order: `400 validation_failed` → `422 date_in_future` (before any week lock, so no row is created for a future week) → `409 week_finalized` → `404 goal_not_found` / `403 forbidden` → the D-04-20 order. The week is the caller's own, so `409` before `403` reveals nothing about another Workspace. Web stories show "Future dates are not allowed" for `date_in_future`.

#### D-04-24

> - **Decision:** A Create Contribution whose `requestId` already created a Contribution in the caller's Workspace answers `200` with that stored Contribution before any of Create's refusals (D-04-23 order, D-04-20 codes): only `400 validation_failed` comes first. A repeat therefore never shows a refusal for an entry that was saved, whatever its own values and whatever changed since (week finalized, Goal archived or completed). The unique-index violation of ADR-016 §3 stays as the path for two simultaneous first requests. Web stories treat `200` and `201` alike.

### docs/design/README.md

#### Foundations — Dialogs (close, form dialog)

> On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control; Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close control in the title row and opens with the focus on its first field that needs input; its padding is 16 px below 360 px.

#### Foundations — Messages

> A toast (top right, just below the header, on every page; D-02-14) reports a failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is shown inside its dialog.

#### Foundations — Forms (leave)

> Leaving a changed create or edit form by anything but Cancel opens the Unsaved Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

#### Foundations — Forms (Select)

> A choice from a list is the shared `Select`, a listbox on `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Dates (today)

> Options of the one component: the first and last day that can be chosen ("today" is the date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date;

#### EPIC-04 — Form dialog

> - **Form dialog.** Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`), with a close control in the title row, one column, Cancel left of the one primary button; at 320 px it fills the width with a 16 px margin and scrolls inside. Goal is the shared Select of the Goals that can receive a Contribution, each with its Project; Date is the shared DatePicker, today by default; Hours and Minutes are two text inputs with the numeric keyboard, an empty one counts as 0; Note has a "/ 500" counter. Errors appear on submit under their fields and the button is not disabled; one message under Duration names the allowed total. Enter and Unsaved Changes follow Foundations → Forms. A failed save is shown inside the dialog. No success notification (BRD FR-049).

#### EPIC-04 — Refused dates

> - **Refused dates.** "Week finalized", "Goal was not active on this date" and "Future dates are not allowed" are answers of the api, shown under Date with the values kept. The calendar does not mark finalized weeks or the days before the Goal existed. A Contribution in an earlier open week gets no explanation box.

#### EPIC-04 — Empty states

> - **Empty states.** Current week with no row: "No contributions this week" with Add Contribution, filters kept; filters with no result: "No contributions match these filters" with Clear filters; no Goal that can receive a Contribution (Active, not archived, in an Active Project): a block that says so, and Add Contribution is not offered.

## Existing code

- **Create endpoint (US-04-04-api; repeat: `US-04-16-api/spec.md`, read whole)** — `POST /api/v1/contributions`, `createContribution`; generated `CreateContributionData`, `CreateContributionRequestDto` (`goalId`, `date`, `durationMinutes`, `note?`, `requestId`), `ContributionResponseDto` in `@archipelago/api-client`. **Use:** `201`/`200` alike (D-04-24). Errors: `400 validation_failed` + `fieldErrors` (`goalId`, `date`, `durationMinutes`, `note`, `requestId`), `401 session_invalid`/`session_expired`, `403 forbidden`, `404 goal_not_found`, `409 week_finalized`/`project_archived`/`goal_archived`/`goal_completed`, `422 date_in_future`/`goal_not_active_on_date` (D-04-20, D-04-23)
- **Api DTO** — `apps/api/src/modules/contributions/presentation/create-contribution.request.dto.ts`. **Use:** the rules the Zod schema mirrors; `requestId` `@IsUUID()`
- **Vectors** — `@archipelago/shared/validation-vectors` → `contributionVectors.durationMinutes` (numbers), `.note` (`NormalizedVectorSet` with `stored`). **Use:** import in the Zod specs, never copy (ADR-004)
- **BFF contributions route** — `app/api/contributions/route.ts` — `GET` only. **Use:** add `POST`: `withSameOrigin`, body rebuilt from parsed fields, `sessionFailureResponse` (pattern 11, 07)
- **Adapter models** — `lib/api/create-goal.ts`, `lib/api/list-contributions.ts`, `lib/api/errors.ts` (`apiFailure`, `bffErrorResponse`). **Use:** one new file per NestJS call
- **Today** — `lib/api/get-today.ts` `getToday()` → `{ today, weekStart, weekEnd }`; `features/goals/utils/require-today.ts` (React `cache`, session redirect) is **not exported**; BFF `GET /api/weeks/today` has no client caller. **Use:** second feature needing it → shared code (web AGENTS) — Q2
- **Goal choices** — `lib/api/list-goals.ts` `listGoals({ view, status })` — `view` `active`/`archived`/`all`, `status` `active`/`completed`, follows `nextCursor` to the end; items carry `project.archived`; `requireGoals` exported from `features/goals`. **Use:** `view: 'active', status: 'active'` without `project.archived` = epic §3 Create; no contract gap
- **List** — `features/contributions`: `ContributionList`, `useContributionList` on `usePagedList`; `CONTRIBUTION_LIST_QUERY_KEY = ['contributions', 'list']`; `(list)/layout.tsx` renders header + list and reads no data; `(list)/page.tsx` is the filter slot. **Use:** invalidate after a save (ADR-019)
- **Empty state** — `contribution-list-empty.tsx` (`StateBlock`, no action), `messages.contributions.list.empty`. **Use:** gains Add Contribution; the no-Goal block is new
- **Leave guard** — `providers/leave-guard-provider.tsx` (mounted once in `[locale]/layout.tsx`), `hooks/use-leave-guard.ts` → `arm`, `disarm`, `leave`, `request(action)`, `isArmed`; `hooks/use-unsaved-changes-guard.ts` (page forms); `hooks/use-leave-guard-state.ts` (history sentinel, focus origin restored on Stay); `components/ui/unsaved-changes-dialog.tsx`. **Use:** extend it for a dialog (story Notes); no second guard
- **Dialog primitives** — `components/ui/confirm-dialog.tsx` (`max-w-md`, `isBusy` blocks Esc/outside), `sheet.tsx`, `dialog-overlay.tsx`. **Use:** no form-dialog primitive yet
- **Form parts** — `Field`, `Input`, `Textarea`, `Select` (search above 8 options), `DatePicker` (`today`, `max`, value `''`/`YYYY-MM-DD`), `Button` (`isLoading`, `keepFocus`), `Banner`, `handleFormEnterKeyDown`, `useErrorToast`, `useSessionEndedRedirect`; `lib/utils/form-fields.ts` description refine (`\p{Cc}` except tab/LF/CR → `control_characters`). **Use:** reuse (pattern 10a)
- **Form model** — `features/goals/hooks/use-create-goal-form.ts`. **Use:** hook / form split, submit guard
- **i18n** — `errors.*` has `max_length`, `control_characters`, `unexpected`, `project_archived` (Goal-form copy "This project was archived. Choose another project."); no `date_in_future`, `week_finalized`, `goal_not_active_on_date`, `goal_archived`, `goal_completed`, `goal_not_found`; `unsavedChanges.description` "…If you leave this page, they will be lost.". **Use:** new `en` + `uk` keys
- **UUID** — nothing in `apps/web` generates one yet. **Use:** R2

## Answered by the repository

- **R1** Which Goals does the Select offer, in what order, how labelled? → Active, not archived, Project not archived — the `listGoals` read above minus `project.archived`; API order, no re-sort; label "Goal — Project" _(epic §3 Create, ADR-018 Web, mockup 06 `form()`)_
- **R2** How is `requestId` made and kept? → Made when the dialog opens, kept for every repeat of that dialog, new after a success or a new opening; `crypto.randomUUID()` needs no dependency (root §5). It is not a resource ID, so ADR-005's generator rule does not apply; the plan confirms `@IsUUID()` accepts it _(ADR-016 §3, DTO)_
- **R3** `200` vs `201`? → Both a success, same handling _(D-04-24)_
- **R4** Where do `date_in_future`, `week_finalized`, `goal_not_active_on_date` go? → Under Date, values kept; copy from mockup 06 `errorText` (future, weekFinalized, goalNotActive) _(D-04-20, D-04-23, epic §4, design Refused dates)_
- **R5** `400 validation_failed`? → Each `fieldErrors` code under its field (`durationMinutes` → Duration); Zod messages are those codes _(pattern 07, 10a)_
- **R6** Session ended during the save? → `session_*` → `sessionFailureResponse` in the POST, `useSessionEndedRedirect` on the client _(pattern 07, 11)_
- **R7** While saving? → Esc, outside click, close control and Cancel do nothing; the submit is pending and keeps the focus _(mockup 06 Saving; `ConfirmDialog isBusy`)_
- **R8** Enter, Ctrl/Cmd+Enter, Enter on Select / DatePicker? → `handleFormEnterKeyDown`, `useSelect`, `isDatePickerTrigger`; Ctrl/Cmd+Enter submits from any field, the Note included _(FR-051 AC 1–4, pattern 10a)_
- **R9** Focus on open / close? → Opens on Goal (no preselection); returns to the Add Contribution that opened it, or the page title when that control is gone (e.g. the empty block's button after the first row appears); Stay returns it to the form _(D-04-05, NFR-005, design Dialogs)_
- **R10** When is the dialog "changed"? → Values differ from the opened ones (Date = today is an opened value); a just-saved dialog asks nothing _(FR-050)_
- **R11** Where is Add Contribution? → Page header and the "No contributions this week" block; with no eligible Goal neither, and an empty list shows "No active goal to add time to" with Go to Goals; existing rows still listed _(design Empty states; mockup 01 states Empty · this week, Empty · no active goal)_
- **R12** Date limits? → `max` = api today, no `min`, no Clear _(D-04-21, design Dates, mockup 06 Validation)_
- **R13** Note rule? → The description refine with bound 500, trimmed, `\p{Cc}` except tab/LF/CR; counter "/ 500" turns red over 500 _(D-04-22, `form-fields.ts`, mockup 06)_
- **R14** Options for US-04-10/12/19-web now? → None until those stories need them _(root §5, story Notes)_
- **R15** Promote at HUMAN_ACCEPTANCE? → Form dialog + dialog leave guard → patterns 03 / 10a; the in-dialog failure → pattern 07 if Q1 confirms it _(story Notes)_
- **R16** FR-050 exits with the dialog open? → All of AC 1–2: Back = the guard's history sentinel, tab close / reload = its `beforeunload` while armed; links, navigation, language toggle and Log out are behind the modal (`aria-hidden`, focus trapped, pointer events blocked) — the spec names each: guarded, or why unreachable _(FR-050 AC 1–2, D35; patterns 03, 13)_
- **R17** Does the open dialog survive a re-read? → `router.refresh()` keeps state only of what stays mounted: the owner of the open dialog (values, `requestId`) stays rendered when the last eligible Goal goes or the empty block swaps; only the trigger may go _(story AC-4, C2; pattern 13)_

## Questions for the human

### Q1 [design] — blocking

- **Question:** A failed save that is not a field error (`5xx`, timeout, network, unknown code): a toast, or a banner inside the dialog?
- **Why it matters:** FR-049 AC 1 and pattern 07 say toast; story AC-4, design README → Form dialog and mockup 06 Server error say inside the dialog (a toast behind a modal is unreachable). The BRD ranks higher.
- **Recommended:** Inside the dialog (banner above the actions, values and `requestId` kept), as for the EPIC-02/03 confirmations; an epic decision, promoted to pattern 07.

### Q2 [bff] — Where today and the Goal choices are read

- **Question:** (a) a server gate in the `(list)` layout reads `getToday` and the Goal choices; a Goal refusal re-reads with `router.refresh()` (pattern 13); or (b) the dialog reads both through BFF `GET`s on each opening?
- **Why it matters:** Add Contribution and the no-Goal block need the answer at render (R11). (a) matches ADR-019 (Create Goal's select is a gate), needs `requireToday` out of `features/goals`, and keeps yesterday after midnight until a refresh; (b) adds two reads and a loading state per opening.
- **Recommended:** (a), `requireToday` moved to shared code by the plan.

### Q3 [states] — Which refusals mean "Goal not available"

- **Question:** Do `project_archived`, `goal_archived`, `goal_completed`, `goal_not_found` and `forbidden` all show one text under Goal and re-read the choices?
- **Why it matters:** mockup 06 "Goal changed meanwhile" names the first three; `errors.project_archived` says "Choose another project", so it cannot be reused.
- **Recommended:** Yes → "This goal can no longer receive contributions. Choose another goal." / "До цієї цілі більше не можна додавати внески. Оберіть іншу ціль." (mockup), a Contributions key.

### Q4 [copy] — Unsaved Changes text over a dialog

- **Question:** Use mockup 06's "If you close this form, they will be lost." / "Якщо ви закриєте цю форму, їх буде втрачено." instead of "If you leave this page…", also when the page is left with the dialog open?
- **Why it matters:** One shared dialog and key today; a second text means the guard learns who armed it.
- **Recommended:** Yes, for every exit while a dialog form arms the guard.

### Q5 [states] — Hours and Minutes that are not digits

- **Question:** What do "2.5", "-1", "1a" or " 2 " give?
- **Why it matters:** `inputmode="numeric"` does not stop letters; the vectors cover only total minutes.
- **Recommended:** Trimmed, empty = 0, digits only (`maxlength` 2). Non-digit or Hours > 24 → "Enter a duration from 1 minute to 24 hours."; Minutes > 59 → "Minutes must be from 0 to 59."; then total 1–1440 on `contributionVectors.durationMinutes`.

### Q6 [acceptance] — "the list and its total refresh" (AC-3)

- **Question:** The total line is US-04-06-web (not built). What does AC-3 prove?
- **Why it matters:** a component that does not exist cannot be tested here.
- **Recommended:** Invalidate the `['contributions']` prefix; AC-3 tests the list re-read.

## Needs an ADR

None.

## Drift

- `PRD §7 CT-02` (profile timezone) vs `BR-013` (timezone of the current week) — the BRD wins, D-04-14. The PRD adds nothing else; nothing of it is quoted.
- `FR-049` AC 1 (failure as a toast) vs story AC-4, design README → Form dialog and mockup 06
  (failure inside the dialog) — not settled here: Q1.

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/06-add-contribution.html` — every state except Daily
  total over 24 h (US-04-10-web). Copy: `contributions.js` → `form()`, `errorText`, `unsaved`.
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — 03 Empty · this week
  (Add Contribution in the block), Empty · no active goal; Default for the header action.
- `docs/design/mockups/foundations/index.html` — Date picker, Unsaved changes.

## Feedback addressed

| Finding | Change                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------- |
| F1      | Quoted FR-050 AC 1–2 and FR-051 AC 4; R8 and the new R16 apply them to the dialog                  |
| F2      | The spec's own fix (SPECIFICATION); R17 states the constraint it must meet, no new source binds it |
