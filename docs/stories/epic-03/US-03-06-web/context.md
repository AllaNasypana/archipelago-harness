---
artifact_type: context
story: US-03-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T18:46:04Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 8ec7c99ebc6d }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: b7b12caafb19 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: b7b12caafb19 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: b7b12caafb19 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-06-web — Context

## Story in one line

The `/goals/[id]/edit` page in the `goals` feature, with an Edit action on Goal Details and on editable Goals List rows. It edits Name, Description, Priority and Deadline of an Active or Completed Goal through a new BFF `PATCH`. The page shows the Project as read-only text and no Progress, and reuses the leave guard, Enter handling and the stale-write flow of Edit Project. It returns to where Edit was opened.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-007 (cont., D29)

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional (past allowed); initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-010 (metadata of a Completed Goal)

> Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-018

> - **Acceptance criteria:** Active or Completed Goal; Name/Description/Priority/Deadline only; Project read-only; no progress control on this page.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-005 (forms, dialogs)

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal fields

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |
> | Name | Required; trim leading/trailing whitespace; 2–100 characters after trim. |
> | Description | Optional; maximum 1,000 characters. |
> | Priority | Required: P1, P2 or P3; **no preselected default** in Create Goal. |
> | Deadline | Optional calendar date; past, present and future dates allowed. |

#### §2.2 rule 9

> 9. Completed Goals **can** have Name, Description, Priority and Deadline edited through the dedicated Edit Goal route; this does not unlock progress.

#### §2.3 rule 3

> 3. Archived Goals are read-only: no metadata edits, new Contributions, or progress updates.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### §3 Edit route

> | Edit Goal | `/goals/[id]/edit` | Metadata only, no progress editor. |

#### §3.2 Navigation outcome

> - Successful Edit Goal → `/goals/[id]`.

#### GF-04 — Edit Goal Metadata

> 1. Open an eligible Active or Completed Goal and choose Edit.
> 2. Navigate to `/goals/[id]/edit`.
> 3. Edit Name, Description, Priority and Deadline; show Project as immutable.
> 4. Do **not** expose progress editing on this form.
> 5. Validate and save; return to Goal Details.
> 6. Block editing for archived Goals and Goals in archived Projects.

#### GOAL-AC-09

> - **GOAL-AC-09:** Project is immutable after Goal creation.

#### GOAL-AC-11

> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-20

> - **GOAL-AC-20:** Eligible Active and Completed Goals allow metadata edits to Name, Description, Priority and Deadline.

#### GOAL-AC-21

> - **GOAL-AC-21:** Edit uses `/goals/[id]/edit`; Project is read-only and Progress is not editable on this page.

#### GOAL-AC-29

> - **GOAL-AC-29:** Archived Goals are read-only and block metadata edits, Contributions and progress updates.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §6 screen 13

> | 13 | Edit Goal | `/goals/[id]/edit` | Name, Description, Priority, Deadline; Project immutable; **no Progress editor**. |

#### §6.1 corrections 3, 4

> 3. Edit Goal must not contain progress editing; EPIC-05 owns the progress-update interaction.
> 4. Completed Goal metadata editing navigates to `/goals/[id]/edit`, rather than editing inline on Details.

#### §7 forms and fresh data

> - **Frontend forms:** React Hook Form and Zod may mirror server-side constraints; server validation is authoritative.
> - **Fresh data after mutations:** the Goals List and Goal Details are read on the server (ADR-019) and show the saved state after every mutation; views read with TanStack Query invalidate their affected queries.

#### §8 QA items

> - Verify Completed metadata remains editable through Edit route, while progress and Contributions remain locked.

> Create and Edit Goal guard unsaved changes (BRD FR-049, FR-050); Enter moves between the fields and does not submit (BRD FR-051)

#### Carried over: Enter in forms

> - **Enter in forms** (BRD FR-051, D36, D37): one shared form behaviour, applied to the delivered Create and Edit Project forms and used by the Goal forms. Enter in a single-line field or a group of options moves the focus to the next field; from the last one, to the submit button; Ctrl/Cmd+Enter submits.

#### Mobile gate

> No screen of this epic has horizontal page scroll at 320 px width.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — write and refusal

> - **Write.** A request that changes field values (edit a Project or Goal, update progress, save a
>   plan, autosave a draft) carries the `version` the client read (required integer ≥ 1).

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

#### Decision — web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### §1 Edits

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

### docs/stories/epic-03/decisions.md

#### D-03-06

> - **Decision:** (a). The Goal Description follows D-02-07 and D-02-12: trimmed at both ends
>   only; empty or whitespace-only after trim, `null` and absent are stored as `NULL`; ≤1,000
>   UTF-16 units on the trimmed text; a `\p{Cc}` character other than tab, LF or CR is
>   `400 validation_failed`, code `control_characters` on `description`. The api and the web reuse
>   the shared `descriptionVectors` set; no Goal-specific set.

#### D-03-12

> - **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px
>   offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.

#### D-03-16

> - **Decision:** The Deadline is absent or `null` (no deadline), or a `YYYY-MM-DD` string that is
>   a real Gregorian date with year `0001`–`9999`; past, today and future are all valid. Anything
>   else (`2026-02-30`, `2026-1-1`, a time part, `""`, `0000-01-01`) is `400 validation_failed` on
>   `deadline`. The rule has a shared vector set `deadlineVectors` (ADR-004): US-03-01-api writes
>   it, the web stories import it.

#### D-03-17

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
>   `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
>   Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends
>   D-03-15's "a read story adds what its screen needs".

#### D-03-19

> - **Decision:** In the Create and Edit Goal forms, an empty native date input is no deadline
>   (`null`); an input that reports `validity.badInput` (a date only partly typed) is the
>   `calendar_date` error under Deadline, "Enter a complete date." / "Введіть повну дату.", and the
>   form is not sent. The decision is a pure function of `{ value, badInput }`; the real-browser
>   behaviour is a manual check. The BFF request schema mirrors the api (D-03-16, `""` rejected).

#### D-03-22

> - **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus
>   `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.

#### D-03-25

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete,
>   Reopen, Restore Goal) and that several refusals apply to answers, in this order:
>   `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) →
>   `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent).
>   The Project's code comes first because recovery is "Restore Project, then Restore Goal" (BR-011).

#### D-03-26

> - **Decision:** Save, Cancel and the back link of the Edit Goal page return to the page Edit was
>   started from, as D-02-20 does for Edit Project. Edit on a Goals List row → the Goals List in the
>   filters it showed (`view`, `status`, `projectId`, `priority`), back link "Goals". Edit on Goal
>   Details, an edit URL opened directly, or an unknown or tampered origin → Goal Details.
>   `409 goal_archived` / `project_archived` and the archived-gate redirect always go to Goal
>   Details. Overrides epic §3.2 "Successful Edit Goal → `/goals/[id]`" and GF-04 step 5 for the
>   list origin only.

### docs/stories/epic-02/decisions.md

#### D-02-17 (precedent: the web re-reads)

> The web re-reads the
> Project in both cases and shows its current state (UF-03 step 6).

#### D-02-18

> - **Decision:** (a). `403 forbidden` of a resource read by ID → an in-shell Access Denied page that
>   names no resource and shows nothing of it; `404` and malformed IDs stay "not found". Every later
>   resource page by ID follows it; web-patterns §6 changes.

#### D-02-20

> - **Decision:** Save, Cancel and the back link of the Edit Project page return to the page Edit was
>   started from. Edit on a Projects list row → the Projects list in the filter it showed (Active or
>   All), and the back link reads "Projects". Edit on Details, an edit URL opened directly, or an
>   unknown or tampered origin → the Project's Details. `409 project_archived` and the archived-gate
>   redirect always go to Details.

#### D-02-23

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action. Closing or reloading the tab shows the browser's own
>   confirmation. Cancel, an unchanged form and a just-saved form leave without a question.

#### D-02-24

> The guard is silent (no
> dialog, no browser confirmation) on an exit the application starts itself: the session-ended
> redirect to Session Expired (D-02-05), the signed-out redirect from another tab, and the
> navigation after a successful save.

#### D-02-25

> - **Decision:** When the Unsaved Changes dialog is open (an exit is held) and the application
>   itself then leaves the page or resets the form — a save in flight succeeds, is refused with
>   `409 project_archived`, or the `409 stale_write` reload makes the form clean again — the dialog
>   closes and the held exit is dropped: the application's result wins and Discard never runs the
>   held exit from the new page.

#### D-02-26

> - **Decision:** Accepted gap, no fix in EPIC-02. While an edit form re-reads after
>   `409 stale_write`, browser Back leaves Edit without the Unsaved Changes dialog. The edits are
>   lost only if the re-read then brings no new version.

### docs/design/README.md

#### Foundations — page header and form template

> A page under a list (create, details,
> edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

> Form: header, the form in `.card p-6 sm:p-8`, fields
> `gap-6`, the actions last with no divider line, Cancel left of the submit.

#### Foundations — actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — messages

> A
> failure of a confirmation is
> shown inside its dialog. A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button, a
>   link and a native `select`, and while an input method is composing text.

> A choice from a
> list is a native `select` and a date a native date input, both with the field surface.

#### Foundations — mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-03 — screen 13

> | 13 | [13-edit-goal.html](mockups/epic-03-goals/13-edit-goal.html) | `/goals/[id]/edit` | Default, Completed goal, Validation, Duplicate name, Loading, Error, Changed elsewhere, Unsaved changes |

#### EPIC-03 — List row actions

> Row actions as in EPIC-02: View (hidden below
> `sm`) and Edit (only for a Goal that can be edited); Mark as Completed, Reopen, Archive and
> Restore stay on Goal Details.

#### EPIC-03 — A Goal of an archived Project

> - **A Goal of an archived Project** stays in the Active view with "Archived" next to its Project
>   and has no Edit.

#### EPIC-03 — Create and Edit

> - **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority
>   (the cards of the Project form), Description with its counter, Deadline; Create ends with the
>   read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no
>   Progress. Errors appear on submit and the button is not disabled. The Unsaved Changes dialog
>   and Enter follow Foundations → Forms.

#### EPIC-03 — Edit

> - **Edit.** Cancel and the back link return to where Edit was opened (D-02-20). The edit URL of an
>   archived Goal or of a Goal in an archived Project opens Goal Details. `409 stale_write` shows
>   the banner of Edit Project.

#### EPIC-03 — Details actions

> Actions: Active — Edit and Archive, plus Mark as Completed (primary) only
> at 100% (BRD FR-019); Completed — Reopen Goal, Edit, Archive, all `outline`; Archived — Restore
> Goal (primary) only.

## Existing code

- **Dependency (US-03-06-api spec, read it whole):** `PATCH /api/v1/goals/:id` (`updateGoal`; generated `UpdateGoalData`, `UpdateGoalRequestDto`). Body `name`, `description?`, `priority`, `deadline?`, `version`; `200` Goal details (D-03-17). Errors: `400 validation_failed` (`fieldErrors`), `401 session_invalid`/`session_expired`, `403 forbidden`, `404 goal_not_found`, `409 goal_name_taken` (`fieldErrors.name`), `409 project_archived`, `409 goal_archived`, `409 stale_write`. Vector sets `storedNameVectors`, `descriptionVectors`, `deadlineVectors` (`@archipelago/shared/validation-vectors`).
- **Edit Project page, the template:** `features/projects/components/edit-project-gate.tsx` (an archived resource → `redirect(Details, RedirectType.replace)`), `edit-project.tsx` (stale `Banner` above a form keyed by `version`), `hooks/use-edit-project.ts` (stale re-read via `router.refresh()` in a transition), `hooks/use-edit-project-form.ts` (guard, sentinel, Activity reset, submit lock, outcome switch, archived → warning toast + Details), `edit-project-fallback.tsx`. These are `projects` internals: the Goal version lives in `features/goals`, or the piece moves to shared code (pattern 08).
- **Origin of Edit:** `features/projects/schemas/edit-return-schema.ts`, `utils/edit-return-target.ts` (`from=list` + filter, `.catch(undefined)`, fixed destinations). For Goals: `goalListFilterSchema` (`schemas/goal-list-filter-schema.ts`) and `goalListHref` (`utils/goal-list-href.ts`) parse and rebuild the four filters.
- **BFF edit, precedent:** `app/api/projects/[id]/route.ts` (`PATCH`, `withSameOrigin`, body parsed to known keys, answers `{ id }`), `lib/api/update-project.ts` (maps `409 …_name_taken` to `fieldErrors.name`), `features/projects/utils/parse-update-project-body.ts`, `to-update-project-outcome.ts`, `requests/patch-update-project.ts`. Not built yet: `app/api/goals/[id]/route.ts`, `lib/api/update-goal.ts`.
- **Goal read:** `lib/api/get-goal.ts`. The `Goal` type omits `version` and `projectId`, and `isGoalBody` does not check `version`. Edit needs `version`, so widen the read or add a sibling type. `features/goals/utils/require-goal.ts` handles `forbidden()`, `notFound()` (`goal_not_found`, `validation_failed`), the session redirect, and `null` → load error.
- **Goal Details:** `features/goals/components/goal-details-gate.tsx`, `goal-details.tsx` (no actions yet; back link `/goals`), `goal-details-fallback.tsx`, `goal-load-error.tsx`; `utils/goal-view-state.ts` `bannerKind`. Add Edit here.
- **Goals table:** `features/goals/components/goal-table.tsx` has only the View row action. Add Edit here.
- **Create Goal form:** `components/goal-fields.tsx` always renders the Project `Select` and the 0% Progress block, so it needs a mode or a split. `schemas/create-goal-schema.ts` holds the field schemas and the BFF request schema; `utils/deadline-value.ts` implements D-03-19; `hooks/use-create-goal-form.ts` keeps the Deadline element ref for `badInput`.
- **Shared, reuse:** `lib/utils/form-fields` (`nameField`, `descriptionField`, `priorityField`), `lib/utils/form-enter-keydown`, `lib/utils/is-modified-click`, `components/ui/` (`Field`, `Input`, `PriorityField`, `DescriptionField`, `Banner`, `PageHeader`, `ButtonLink`, `GuardedLink`, `UnsavedChangesDialog`), the leave guard (`hooks/use-unsaved-changes-guard`, `hooks/use-leave-guard`, `providers/leave-guard-provider`).
- **Page states:** `app/[locale]/(protected)/goals/[id]/not-found.tsx`, `(protected)/forbidden.tsx` (Access Denied), `(protected)/error.tsx`.
- **Messages:** `features/i18n/messages/en.json`, `uk.json`: `goals.form.*`, `goals.details.*`; `projects.edit.*` (stale banner, `archivedNotSaved`) is the wording precedent. `goals.edit.*` is new.

## Answered by the repository

- **R1 List origin.** The row Edit link carries `from=list` plus the normalized list filters (`view`, `status`, `projectId`, `priority`). The page parses them with `goalListFilterSchema` and rebuilds the target with `goalListHref`; the back link reads "Goals" (`appShell.nav.goals`). Details, a direct URL and a tampered origin go to Goal Details, with the Goal name as the back label. _(pattern 04, D-02-20, mockup 13)_
- **R2 Archived gate.** The edit URL of an archived Goal, or of a Goal of an archived Project, redirects (replace) to Goal Details with no toast. _(README EPIC-03 "Edit", `EditProjectGate`)_
- **R3 Archived on Save.** `409 goal_archived` / `project_archived` show an error toast (text: Q2) and navigate (replace) to Goal Details. _(story AC-3, mockup 13 note, D-02-20)_
- **R4 `409 stale_write`** works as in Edit Project:
  - drop the sentinel; the banner sits above a form keyed by `version`;
  - `router.refresh()` runs in a transition, and Save stays locked until the re-read ends;
  - the same `version` again shows `errors.unexpected`;
  - Back during the re-read is the D-02-26 gap. _(patterns 07, 08)_
- **R5 Copy** comes from mockup 13 and `goals.js`, en / uk:
  - heading "Edit Goal" / "Редагувати ціль"; subtitle "Change the name, priority, description or deadline." / "Змініть назву, пріоритет, опис або дедлайн.";
  - banner "This goal was changed somewhere else" / "Цю ціль змінили в іншому місці", with "The form now shows the latest saved values. Make your changes again and save." / "Форма показує останні збережені значення. Внесіть зміни ще раз і збережіть.";
  - Project hint "A goal's project can't be changed." / "Проєкт цілі змінити не можна.";
  - "Save Changes" / "Зберегти зміни", "Saving…" / "Збереження…";
  - "Edit" / "Редагувати", row "Edit {name}" / "Редагувати {name}";
  - page title "Edit Goal · Archipelago" / "Редагувати ціль · Archipelago" (as `projects.edit.pageTitle`).
    _(README: the mockup decides copy where the documents are silent)_
- **R6 Who gets Edit.** An Active or Completed Goal that is not archived and whose Project is not archived. Edit is on Details (`outline`, pencil) and is a list row action (ghost icon) at every width; View is hidden below `sm`. Archive, Reopen and Mark as Completed are later stories. _(README EPIC-03 "List", "Details"; `goals.js` `isEditable`)_
- **R7 Page states.**
  - Loading: a `<Suspense>` form-skeleton fallback (as `EditProjectFallback`).
  - Load failure: the Goal load-error block with Try again.
  - `404` or a malformed ID: the `goals/[id]` Not Found.
  - `403`: Access Denied.
    _(pattern 06, `requireGoal`, D-02-18)_
- **R8 Fields.**
  - Use the Create Goal field schemas and the shared vectors. Project is not sent (the api rejects it, US-03-06-api AC-2); `version` comes from the read.
  - Errors appear on submit and the button is not disabled; editing a field clears its error.
    _(D-03-06, D-03-16, D-03-19, README "Create and Edit", pattern 10a)_
- **R9 Success.** Navigate (replace) to the return target with no notification. The target is read on the server, so it is fresh. _(FR-049, ADR-019, epic §7)_
- **R10 Unchanged Save.** It submits, as Edit Project does; the api increments `version` (US-03-06-api AC-1).
- **R11 Partly typed Deadline.** `hasChanges` compares raw values. A partly typed native date input reports `""`, so on a Goal with no Deadline it counts as no change. Create Goal behaves the same; this needs a browser-only manual check (Q3).

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** Where does a successful Save go when Edit was opened from the Goals List? Epic §3.2 says "Successful Edit Goal → `/goals/[id]`", and GF-04 step 5 says "return to Goal Details". The README EPIC-03 "Edit" bullet names only Cancel and the back link for the origin. Story AC-2 and the backlog's D-02-20 carry-over row (`docs/stories/epic-03/backlog.md`: "US-03-06-web: Edit returns to where it was opened") say Save returns to the origin too, as D-02-20 does for Projects.
- **Why it matters:** the AC-2 tests, the return target of the `updated` outcome, and whether an epic decision overriding §3.2 and GF-04 step 5 must be recorded.
- **Recommended:** (a) Save, Cancel and the back link all return to the origin (the Goals List in its filters, otherwise Goal Details), recorded as a D-03 decision that overrides §3.2 and GF-04 step 5 for the list origin only, as D-02-20 did for EPIC-02. It is the same behaviour as Edit Project and the approved story. (b) Save always goes to Goal Details (epic as written); only Cancel and the back link follow the origin.

### Q2 [copy] — blocking

- **Question:** What text and tone does the toast have after `409 goal_archived` or `409 project_archived` on Save? Mockup 13 says "opens Goal Details with an error toast" and draws no text. Edit Project uses tone `warning` with "This project was archived, so your changes weren't saved." / "Цей проєкт заархівували, тому зміни не збережено."
- **Why it matters:** new en/uk keys and the toast assertions.
- **Recommended:** two texts in tone `warning`, as Edit Project:
  - `goal_archived`: "This goal was archived, so your changes weren't saved." / "Цю ціль заархівували, тому зміни не збережено."
  - `project_archived`: "This goal's project was archived, so your changes weren't saved." / "Проєкт цієї цілі заархівували, тому зміни не збережено."

  Details then shows the matching banner.

### Q3 [states] — non-blocking

- **Question:** Should a partly typed Deadline on a Goal with no Deadline count as a change for the Unsaved Changes guard (R11)?
- **Why it matters:** whether the guard reads `validity.badInput` as well as the value.
- **Recommended:** no, keep the comparison Create Goal uses, so both Goal forms behave alike. The edit is lost only when the user leaves with a half-typed date.

## Needs an ADR

None.

## Drift

- `EPIC-03 §3.2 / GF-04 step 5 vs design README EPIC-03 "Edit" and story AC-2`: the epic (higher) sends a successful Edit to Goal Details. The README and the story return to where Edit was opened (D-02-20). This is Q1.
- `Mockup 13 "error toast" vs Edit Project tone warning`: this is Q2.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/13-edit-goal.html`: Default, Completed goal, Validation, Duplicate name, Loading (submit), Error (toast), Changed elsewhere (banner), Unsaved changes. The form is `goals.js` → `form({ mode: 'edit' })`: Project as text with its hint, no Progress.
- `docs/design/mockups/epic-03-goals/09-goal-details.html`: the Edit action in Active, Active at 100% and Completed; none in Archived, Project archived, or Goal and Project archived.
- `docs/design/mockups/epic-03-goals/01-goals-list.html`: the Edit row action (pencil) only on editable rows.
- `docs/design/mockups/epic-02-projects/04-edit-project.html`: Changed elsewhere and Unsaved changes, the precedent.
- `docs/design/mockups/system-pages/01-not-found.html`, `02-access-denied.html`.
