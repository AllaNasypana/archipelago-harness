---
artifact_type: context
story: US-04-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T20:18:01Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: fac46a91d257 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/05-context.md, commit: e493a51aa9c2 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: ff9a7380b0f6 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a35ed0ab8180 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-08-web — Context

## Story in one line

A row of the Contributions List that can still change gets a Delete icon action; it opens a
local confirmation dialog that names the entry and its consequences (Progress untouched) and
whose confirm button is the new filled `destructive` variant; the BFF `DELETE` calls the
delivered `DELETE /api/v1/contributions/:id` (US-04-08-api), a `404` counts as deleted, other
failures stay inside the dialog, and success closes it with no notification, re-reads list and
total, and focuses the page title.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-025

> - **Acceptance criteria:** Confirmation states that Progress Events are not affected; blocked in finalized weeks or for archived Goal/Project.

#### Domain concept — Contribution

> - **Contribution** — Goal fixed at creation; Date/Duration/Note editable only while week open and Goal/Project not archived; hard-deleted with confirmation; never touches Progress. Source S4.

#### BR-009

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-014 (cont., D24)

> - **Rule (cont., D24):** "Current Goal Active" applies to creating a Contribution. An existing Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and deleted; an Archived Goal or Project blocks both (BR-011).

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 — Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-04_Contributions_Management.md

#### §3 Delete

> - Requires confirmation.
> - Block if the Contribution week is finalized.
> - Block if its current Goal or Project is Archived; Restore first.
> - On success, remove the Contribution and recalculate affected duration aggregates; **Progress Events remain unchanged**.

#### §4 item 5

> 5. Once a week is finalized, all its Contributions are read-only: no Edit or Delete.

#### §6 Contributions List — actions

> Show relevant Edit/Delete actions only when eligible.

#### §6 Delete Contribution dialog

> - Explicit confirmation before deletion.
> - Explain that deleting the Contribution updates time aggregates **but does not alter Progress Events** (the mockup copy "This action cannot be undone" alone is insufficient).
> - On server failure, keep dialog open and show error.

#### CF-05

> 1. Select Delete on an eligible record.
> 2. Show confirmation explaining time aggregate and Progress Event effects.
> 3. Confirm; delete and recalculate aggregates.
> 4. Close the dialog and refresh the list (no success notification, BRD FR-049), or keep the dialog with the error.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

#### CON-AC-28

> - **CON-AC-28:** Restoring an entity never unlocks a finalized Contribution.

#### CON-AC-29

> - **CON-AC-29:** Delete requires confirmation explaining effects on aggregates and Progress Events.

#### CON-AC-30

> - **CON-AC-30:** Successful Delete updates affected time aggregates.

#### CON-AC-31

> - **CON-AC-31:** Delete does not delete or modify manual Progress Events.

#### CON-AC-32

> - **CON-AC-32:** Edit/Delete server failures preserve dialog context/input and show an error.

#### §10 EPIC-05

> - Contribution deletion or duration changes never automatically modify Progress Events.

#### §11 version

> - A Contribution has a `version` (ADR-012, amended 2026-12-07): Edit sends the version it read and a stale edit is refused with `409 stale_write`; the dialog reloads the saved values and shows the conflict. Delete sends no version.

#### §11 Repeated save — delete

> A repeated delete of an entry that is already gone is shown as done.

#### Mobile release gate

> Add Contribution (dialog and save) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/adr/ADR-016-idempotent-mutations.md

#### §5 Deletes

> A repeated delete finds nothing and answers `404 <resource>_not_found`. The web treats a `404` on a delete as "already deleted": it closes the dialog and refreshes the list. _(detail)_

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays open with the entered values and shows the error; the queries of the affected resource are invalidated so the user sees the authoritative state; the user repeats the action. The repeat is safe by rules 1–5.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Column (Contribution)

> Contribution (added by the owner on 2026-12-07: Edit Contribution carries `version`; Delete does not)

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> The parsed filters go into the query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — One place

> **One place.** `features/i18n` exports the formatting functions; components, hooks and route handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — Calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday) are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local time.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/stories/epic-04/decisions.md

#### D-04-03

> - **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no version.

#### D-04-05

> - **Decision:** The confirm button of an action that removes data is a new filled `destructive` button variant (white on `--destructive`) with the trash icon; first used by Delete Contribution (US-04-08-web); Archive keeps the primary button. A dialog that holds a form is `max-w-lg`, has a close control in the title row, opens with the focus on its first field that needs input, and has 16 px padding below 360 px; first used by Add Contribution (US-04-04-web).

#### D-04-20 — web

> Web stories show the matching messages.

#### D-04-10

> Nothing can finalize a week before EPIC-08 (ADR-014).

#### D-04-27 — FR-049 settled for dialogs

> Settles BRD FR-049 AC 1 (toast) against the design README → Form dialog and mockup 06 for dialogs, as for the confirmations of EPIC-02/03;

#### D-04-31

> - **Decision:** Delete Contribution answers its refusals in this order: `400 validation_failed` (non-UUID `id`) → `404 contribution_not_found` / `403 forbidden` (loaded by ID and checked first, ADR-011, before any lock) → `409 week_finalized` (the week of the stored date) → `409 project_archived` → `409 goal_archived` (D-04-20; a Completed Goal does not block, BR-014 D24) → the conditional delete. The delete is conditional on the stored date it read (`id`, Workspace and `date`; no `version`, D-04-03), so it never removes a row from a week it did not lock open. When it matches no row, a re-read in the same transaction decides: gone → `404 contribution_not_found` (a concurrent or repeated delete, ADR-016 §5); still present (an Edit moved its date) → `409 stale_write`. Nothing is retried. The web maps `404` as "already deleted" and `409 stale_write` by reloading the list.

### docs/design/README.md

#### Foundations — Templates (Confirmation)

> Confirmation: a centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`; icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm button of an action that removes data is the filled `destructive` variant (white on `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution); Archive is not such an action and keeps the primary button.

#### Foundations — Dialogs

> The focus stays inside an open dialog and the page behind it is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control;

#### Foundations — Messages

> A failure of a confirmation is shown inside its dialog.

#### Foundations — Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no horizontal page scroll at 320 px on any screen.

#### EPIC-04 — List (row actions)

> Row actions Edit and Delete open dialogs on the page.

#### EPIC-04 — Delete

> - **Delete.** The dialog names the entry (duration, date, Goal) and lists the consequences: totals recalculated, Progress and its history unchanged, cannot be undone. The confirm button is a new filled `destructive` button variant with the trash icon — the first action that removes data; Archive dialogs keep the primary button. After the delete the focus moves to the page title.

#### EPIC-04 — Restricted rows

> A row of a finalized week has a "Finalized" badge under the Goal and no actions.

## Existing code

What → where → use.

- **Api endpoint** `DELETE /api/v1/contributions/:id` (`deleteContribution`): `204` no body;
  `400 validation_failed`, `401 session_invalid`/`session_expired`, `403 forbidden`,
  `404 contribution_not_found`, `409 week_finalized` / `project_archived` / `goal_archived` /
  `stale_write` (D-04-31 order) → `docs/stories/epic-04/US-04-08-api/spec.md` (Endpoints,
  Errors) → consume; later stages read the spec whole.
- **Generated types** `DeleteContributionData` (url `/api/v1/contributions/{id}`),
  `DeleteContributionErrors`, `DeleteContributionResponses` (`204: void`) →
  `packages/api-client/src/generated/types.gen.ts` → type-only import; never edit.
- **Adapter shape** (one file per call, `getLiveAccessToken`, `AbortSignal.timeout(API_TIMEOUT_MS)`,
  `apiFailure(response, { expected })`, never throws) → `apps/web/src/lib/api/update-contribution.ts`
  → new `lib/api/delete-contribution.ts`.
- **BFF route of one Contribution** (`PATCH`, `withSameOrigin`, `sessionFailureResponse`,
  `bffErrorResponse(unexpectedFailure)`) → `apps/web/src/app/api/contributions/[id]/route.ts`
  (+ `route.spec.ts`, `route.int-spec.ts`) → add `DELETE` there
  (`01-app/03-api-reference/03-file-conventions/route.md`: `DELETE` is a supported export).
- **Browser request + outcome** → `features/contributions/requests/patch-update-contribution.ts`,
  `utils/to-update-contribution-outcome.ts`, `UpdateContributionOutcome` in `types.ts` → new
  `requests/delete-…` and outcome type.
- **`ConfirmDialog`** (Radix modal, focus on Cancel via `focusFirstControl`, `isBusy` blocks Esc and
  outside click, caller's `onCloseAutoFocus`, `max-w-md`, actions `flex-col-reverse` below `sm`,
  title and description `wrap-anywhere`) → `apps/web/src/components/ui/confirm-dialog.tsx` → reuse
  (pattern 03).
- **A confirmation with consequences and an in-dialog failure** (`.consequence-list`,
  `Banner tone="destructive"`, `Button keepFocus isLoading`) →
  `features/goals/components/archive-goal-dialog.tsx`, `hooks/use-goal-state.ts` → follow the shape.
- **Row Edit action** (`ghost` `icon` `Button`, `aria-haspopup="dialog"`, label
  `contributions.edit.action` "Edit: {duration}, {date}, {goal}" from `formatDuration` /
  `formatCalendarDate`; hidden while `open` is `null`) →
  `features/contributions/components/contribution-edit-action.tsx` → Delete sits beside it in
  `.data-table-actions` of `contribution-table.tsx`.
- **Row eligibility** `!weekFinalized && !goal.archived && !project.archived` →
  `features/contributions/utils/is-editable-contribution.ts` → gates Delete too (AC-1).
- **Dialog owner around the list** (opener remembered; `forgetOpener()` + `close()` +
  `focusPageTitle()` when the row is gone) → `components/edit-contribution.tsx`,
  `hooks/use-edit-contribution-state.ts`, `components/contribution-edit-gate.tsx`,
  `app/[locale]/(protected)/contributions/(list)/layout.tsx` → a Delete owner must outlive the
  deleted row, whose trigger unmounts.
- **`CONTRIBUTIONS_QUERY_KEY`** `['contributions']`, invalidated in `onSettled` except on
  `session_ended` (list, total and latest refresh together) → `features/contributions/constants.ts`,
  `hooks/use-edit-contribution-form.ts` → same invalidation (CON-AC-30).
- **`buttonVariants`** (`default`, `outline`, `ghost`, `danger`; `Button isLoading` / `keepFocus`) →
  `apps/web/src/components/ui/button-variants.ts`, `button.tsx` → add `destructive` (D-04-05).
- **Tokens** `--destructive #dc2626`, `--destructive-active #b91c1c`, `--primary-foreground #ffffff`;
  every used pair asserted → `apps/web/src/styles/theme.css`, `theme.spec.ts` → add
  `primary-foreground` on `destructive` and on `destructive-active`.
- **Helpers** `focusPageTitle()`, `useSessionEndedRedirect()`, `showErrorToast` →
  `lib/utils/focus-page-title.ts`, `hooks/use-session-ended-redirect.ts`,
  `components/ui/error-toast.tsx` → reuse.
- **Messages** `contributions.edit.*`; `errors.contribution_not_found` ("deleted somewhere else"),
  `errors.week_finalized` (worded for a Date field), `errors.project_archived` (worded for a form),
  `errors.unexpected`; no `goal_archived`, `stale_write` or `forbidden` key →
  `apps/web/src/features/i18n/messages/en.json`, `uk.json` → add a `contributions.delete`
  namespace; the form-worded error texts do not fit a delete.
- **Icon** `Trash2` → `lucide-react` (installed) → the action and the confirm button (mockup
  `trash-2`).

## Answered by the repository

- **R1 Which rows get Delete?** Exactly the rows that get Edit: open week, Goal and Project not
  archived; a Completed Goal's row keeps it. — `isEditableContribution`, BR-014 D24, CON-AC-18,
  CON-AC-26
- **R2 Local state or a URL dialog?** Local state, `ConfirmDialog`. — pattern 03, epic §5
- **R3 Copy (en / uk).** Title "Delete this contribution?" / "Видалити цей внесок?"; sentence
  "{duration} on {date} for “{goal}” will be deleted." / "Буде видалено {duration} за {date} для
  цілі «{goal}»."; list "The time totals of that day and week are recalculated." / "Підсумки часу
  за цей день і тиждень буде перераховано.", "The goal's progress and its history do not change." /
  "Прогрес цілі та його історія не змінюються.", "This cannot be undone." / "Цю дію неможливо
  скасувати."; buttons Cancel / Скасувати, Delete / Видалити; failure banner "Couldn't delete the
  contribution. Try again." / "Не вдалося видалити внесок. Спробуйте ще раз." — mockup 13
  (Confirmation, Delete error)
- **R4 Accessible name of the row action.** "Delete: {duration}, {date}, {goal}", the form of
  `contributions.edit.action`, with its `uk` twin. — `contribution-edit-action.tsx`, Foundations →
  Actions
- **R5 Look of `destructive`.** `bg-destructive text-primary-foreground`, hover and pressed
  `bg-destructive-active`, sizes and `shadow-sm` as `default`; white on `#dc2626` is 4.8:1. —
  mockup 13 (its `destructive` class swap and note), pattern 9a
- **R6 Pending.** Confirm `Button isLoading` (spinner, label kept), Cancel disabled,
  `ConfirmDialog isBusy` blocks Esc and outside click. — mockup 13 Deleting, pattern 9a Loading
- **R7 When the dialog closes after `204`.** After the invalidated reads settle (`onSettled`
  returns the invalidation), so the row is gone and the total lower when the focus lands on the
  page title; no toast. — FR-049, CF-05 step 4, `use-edit-contribution-form.ts`
- **R8 `404 contribution_not_found`.** Treated as deleted: the `204` exit (close, re-read, page
  title), no toast, no banner. — ADR-016 §5, epic §11, D-04-31
- **R9 `5xx`, timeout, network, `403 forbidden`, an unknown code.** The generic failure banner
  inside the dialog, which stays open; the list is invalidated; Delete repeats the same request;
  nothing retries by itself. — ADR-016 §6, CON-AC-32, Foundations → Messages, pattern 07
- **R10 `session_invalid` / `session_expired` / `session_missing`.** `useSessionEndedRedirect()`
  (full page load); no banner, no invalidation. — pattern 07, pattern 04 (`session_ended`)
- **R11 Cancel / Esc / outside click.** Close with no request; the focus returns to the row's
  Delete button. — Foundations → Dialogs, NFR-005
- **R12 BFF request.** No body; `DELETE /api/contributions/[id]` with `withSameOrigin`, answering
  `204` or `bffErrorResponse` / `sessionFailureResponse`. — patterns 07, 11; api spec (no body, no
  `version`)
- **R13 Delete on Goal Details?** No: that section lists entries with no row actions. — design
  README → From Goal Details
- **R14 320 px.** `ConfirmDialog` is `w-[calc(100vw-2rem)] max-w-md`, scrolls inside and stacks
  the actions below `sm`; the Goal name in the sentence needs `wrap-anywhere`. —
  `confirm-dialog.tsx`, pattern 09

## Questions for the human

### Q1 [states] — blocking

- **Question:** What does the dialog show for `409 week_finalized`, `project_archived` or
  `goal_archived` (the row stopped being deletable while the dialog was open)? AC-4 says every
  failure stays in the dialog, but the mockup draws only "Couldn't delete the contribution. Try
  again.", and a repeat can never succeed; D-04-20 says web stories show the matching messages,
  and the existing `errors.*` texts are worded for form fields.
- **Why it matters:** banner copy and tone, whether Delete stays, the focus, and the tests of
  three codes. Until EPIC-08 only `project_archived` and `goal_archived` can occur in use;
  `week_finalized` comes from seeded weeks (D-04-10).
- **Recommended:** as Edit's locked state (US-04-13-web): a `warning` banner "This contribution
  can no longer be deleted" / "Its week was finalized, or its goal or project was archived." (with
  `uk`), Delete removed so Cancel is the only action and takes the focus, and the list re-read so
  the row loses its actions; one text for the three codes.

### Q2 [states] — blocking

- **Question:** What does the dialog show for `409 stale_write` (an Edit in another tab moved the
  entry to another date after the dialog opened)? D-04-31 says "reload the list"; AC-4 says the
  dialog stays open; the dialog's sentence then names the old date.
- **Why it matters:** whether the dialog re-reads its entry, the banner copy, and whether a second
  Delete (which deletes the moved entry as it is now) is offered.
- **Recommended:** the dialog stays open, the list is re-read, the sentence names the entry as the
  re-read row shows it, and a `warning` banner says "This contribution was changed somewhere else.
  Check it before you delete it."; Delete stays. A re-read without the row is "deleted" (R8); a
  re-read row that is no longer deletable is Q1's state.

### Q3 [states] — non-blocking

- **Question:** Edit is hidden while the api's today is unreadable (`open` is `null`); Delete does
  not need today. Is Delete shown then?
- **Why it matters:** where the Delete owner sits and one test.
- **Recommended:** yes, Delete depends only on the row's eligibility (R1).

## Needs an ADR

None. ADR-021 (real-browser checks) is `Proposed`, so it does not bind this story: the 320 px
check of AC-5 and the keyboard path are manual checks at `HUMAN_ACCEPTANCE` (stage contract →
Manual checks), and the Delete dialog joins the keyboard pass of US-04-15-ops (D-04-11).

## Drift

- `BRD FR-049 AC 1 vs EPIC-04 §6, CON-AC-32` — FR-049 puts a failed action in a toast; the epic
  keeps a failed Delete inside its dialog. Settled by the owner for dialogs (D-04-27, "as for the
  confirmations of EPIC-02/03"), design README → Messages and the delivered Archive dialogs: the
  failure stays inside the dialog. Not a question.
- Mockup 13 names the row action "Delete: <Goal name>"; the delivered Edit action names duration,
  date and Goal (R4).

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/13-delete-contribution.html` — states Confirmation
  (copy, focus on Cancel, `destructive` confirm with `trash-2`), Deleting (pending, no dismissal),
  Delete error (destructive banner inside), Deleted (list without the row, lower total, focus on
  the page title).
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — states Default (the
  row's `ghost` `icon` Delete beside Edit), Finalized rows and Archived Goal / Project (no Delete).
