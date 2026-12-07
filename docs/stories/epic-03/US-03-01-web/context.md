---
artifact_type: context
story: US-03-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T12:55:35Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7f2e51c438ba }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-01-web — Context

## Story in one line

The `/goals/create` page of feature `goals`: one form (Name, a native select of the Active
Projects, the Priority cards, Description with its counter, a native date Deadline, read-only
Progress 0%) that posts through a new same-origin BFF route to `POST /api/v1/goals` and lands on
`/goals/[id]` with no notification, built so the onboarding wizard can take the created Goal
instead (D-01-09). The `?projectId` preselection, an unusable `projectId`, "No active project" and
a Project archived meanwhile are US-03-03-web (story Notes).

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-007 (cont., D29)

> - **Rule (cont., D29):** Repeated spaces inside a name are stored as one space (`Health  Plan` → `Health Plan`); the 2–100 length is counted on the stored name. Names that differ only by letter case or by the apostrophe character (`'`, `’`, `ʼ`) are the same name.

#### BR-008

> - **Rule:** Project required and immutable; Name 2–100 trimmed, unique per Project (case-insensitive); Description ≤1,000; Priority required, no default; Deadline optional (past allowed); initial state Active, not archived, 0%. Names of archived Goals stay reserved within their Project. The stored form and the comparison of names follow BR-007 (D29).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-016

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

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

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 — Forms, Dialogs (1)

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Forms, Dialogs (2)

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal fields (1)

> | Project | Required on creation; cannot change after creation. Must be an eligible Active Project. |
> | Name | Required; trim leading/trailing whitespace; 2–100 characters after trim. |
> | Description | Optional; maximum 1,000 characters. |
> | Priority | Required: P1, P2 or P3; **no preselected default** in Create Goal. |
> | Deadline | Optional calendar date; past, present and future dates allowed. |

#### §2.1 Goal fields (2)

> | Progress | Percentage 0–100; initially 0%. |

#### §2.1 Name uniqueness

> **Name uniqueness:** A Goal's normalized name must be unique **within its Project**, ignoring case and leading/trailing whitespace; names of Archived Goals remain reserved (D10). Identical names in different Projects are allowed. The server must enforce this under concurrent requests, not only through frontend validation. The stored form and the comparison key are those of Project names (BRD BR-007, D29; ADR-015): repeated inner spaces stored as one; case, Unicode composition and apostrophe variant ignored; unique index `(project_id, name_key)`; a duplicate is `409 goal_name_taken`.

#### §3 Create Goal route

> | Create Goal | `/goals/create` | User selects Project manually when entered from Goals List. |

#### §3 IDs and locale

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID. Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10, D-01-10). The sample domain in mockups is not an approved production hostname.

#### §3.2 Navigation outcome

> - Successful Create Goal → `/goals/[id]`.

#### GF-01

> 1. Navigate to `/goals`, choose **Create Goal**.
> 2. On `/goals/create`, enter Name; select an Active Project; select P1/P2/P3 explicitly; optionally enter Description and Deadline.
> 3. Display initial progress as read-only 0%.
> 4. Validate required fields, lengths and normalized uniqueness.
> 5. Submit; on success navigate to the new Goal Details.
> 6. On error, preserve entered values and display actionable inline/server feedback.

#### GOAL-AC-02…08

> - **GOAL-AC-02:** Name is required and trimmed; normalized length is 2–100 characters.
> - **GOAL-AC-03:** Goal Name is unique per Project, ignoring case and leading/trailing whitespace, including under concurrent requests.
> - **GOAL-AC-04:** Description is optional and limited to 1,000 characters.
> - **GOAL-AC-05:** Priority must be explicitly selected from P1, P2, P3; no default selection is made on Create.
> - **GOAL-AC-06:** Deadline is optional and accepts past, current and future dates.
> - **GOAL-AC-07:** New Goal is Active, unarchived, with 0% progress.
> - **GOAL-AC-08:** Successful creation navigates to `/goals/[id]`.

#### GOAL-AC-10, GOAL-AC-11

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.
> - **GOAL-AC-11:** Frontend validation and backend validation enforce the same field constraints; server remains authoritative.

#### GOAL-AC-41, GOAL-AC-42

> - **GOAL-AC-41:** Duplicate submissions and concurrent name collisions do not create duplicate Goals.
> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §6 screens 6, 8 (1)

> | 6 | Create Goal | `/goals/create` | Project not selected; Priority **not preselected**. |

#### §6 screens 6, 8 (2)

> | 8 | Create Goal | `/goals/create` | Inline validation errors and blocked invalid submission. |

#### §6.1 corrections 1, 2

> 1. Use white/gray/orange Archipelago palette; **not blue**.
> 2. Create Goal must not preselect Priority.

#### §7 Frontend forms

> - **Frontend forms:** React Hook Form and Zod may mirror server-side constraints; server validation is authoritative.

#### §8 QA (1)

> - Create Goal with missing Project, missing Priority, blank Name, 1-character Name, 101-character Name or Description over 1,000 characters.

#### §8 QA (2)

> - Verify Empty, Loading, Validation Error, Server Error, retry and error notification states; Create and Edit Goal guard unsaved changes (BRD FR-049, FR-050); Enter moves between the fields and does not submit (BRD FR-051); the Goals table, menus and dialogs follow the keyboard rules of BRD NFR-005.

#### Carried over from EPIC-01 — D-01-09

> D-01-09 ([`docs/stories/epic-01/decisions.md`](../stories/epic-01/decisions.md)): the Create Goal form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it — the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation.

#### Carried over: keyboard — Enter in forms

> - **Enter in forms** (BRD FR-051, D36, D37): one shared form behaviour, applied to the delivered Create and Edit Project forms and used by the Goal forms. Enter in a single-line field or a group of options moves the focus to the next field; from the last one, to the submit button; Ctrl/Cmd+Enter submits.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — location, shape, ownership

> - Location: `packages/shared/src/validation-vectors/<rule-set>.ts`, re-exported only from the
>   subpath `@archipelago/shared/validation-vectors` (not from the main entry).
> - Shape: `export const passwordVectors = { accept: [{ value, note }], reject: [{ value, note }] }`
>   — values and a one-line reason only; no error messages or codes (those differ per side).
>   An accept entry of a normalizing rule may also carry `stored`, the expected stored string; the
>   api and the web tests both assert it (D-02-09: `storedNameVectors`, `descriptionVectors`).
> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire format

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string
>   in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone
>   name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — references in a request

> - **References in a request** (a `projectId` when creating a Goal, a `goalId` when adding a
>   Contribution) are resolved through the owning module's contract with the caller's `workspaceId`
>   and follow the same `404` / `403` rule.

### docs/adr/ADR-015-unique-name-comparison.md

#### Decision — web form

> - The web form mirrors only the stored-name normalization and the length rule (Zod). It never
>   computes the key and never decides that a name is a duplicate: it shows the `409` from the
>   server.

### docs/adr/ADR-016-idempotent-mutations.md

#### §2 Creates with a natural key

> A repeated Project or Goal create is `409 …_name_taken` (ADR-015); the client re-reads the list.

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-018-name-ordering.md

#### Decision — web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, calendar dates, numbers (1)

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — one place, calendar dates, numbers (2)

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

#### Decision — one place, calendar dates, numbers (3)

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 3

> 3. **Enter in create and edit forms** (FR-051, D36, D37): one shared behaviour, applied to the
>    delivered Create and Edit Project forms and reused by the Goal forms; sign in, registration
>    and password forms are not changed → US-00-14-web.

#### D-03-06

> - **Decision:** (a). The Goal Description follows D-02-07 and D-02-12: trimmed at both ends
>   only; empty or whitespace-only after trim, `null` and absent are stored as `NULL`; ≤1,000
>   UTF-16 units on the trimmed text; a `\p{Cc}` character other than tab, LF or CR is
>   `400 validation_failed`, code `control_characters` on `description`. The api and the web reuse
>   the shared `descriptionVectors` set; no Goal-specific set.

#### D-03-10

> - **Decision:** After the language is changed from the header, the focus stays on the language control: the chosen option of the EN / УКР toggle from 360 px, the menu button at 320–359 px. It does not move to the page title.

#### D-03-11

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);
>   `--ring` no longer follows `--primary`, which stays `#c2410c`. The `field-focus` border of
>   inputs is unchanged. The ring keeps 3:1 on every surface a button or link sits on. Delivered by
>   US-00-19-web, before the keyboard pass (US-00-18-ops depends on it). Supersedes the ring color
>   of D-01-22 ("one 2px focus ring in `#c2410c`"); EPIC-01's file is not edited.

#### D-03-12

> - **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px
>   offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.
>   The card keeps its own `has-focus-visible:` ring classes on the label, with `ring-offset-1`, and
>   does not take the `focus-ring` utility.

#### D-03-14

> - **Decision:** The `projects` contract method that `goals` uses to resolve the parent Project reads the Project row `FOR SHARE` inside the caller's Unit of Work. A concurrent Archive Project then either waits for the Goal to commit, or the create waits for the archive and answers `409 project_archived`; a Goal is never committed under a Project archived before it (BR-009, GOAL-AC-40, NFR-003).

#### D-03-15

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean, progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and
>   `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no
>   Project name or Project state, and a read story adds what its screen needs. Create answers
>   `201` with it and no `Location` header (D-02-10 precedent).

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

#### D-03-18

> - **Decision:** Goal progress is shown as the formatted percentage text (ADR-020) plus a
>   decorative native `<progress max="100" value={n}>` marked `aria-hidden`, styled once as a shared
>   primitive (no inline `style`, pattern 09). The text carries the value for assistive
>   technology; every Goal view that draws progress (Details, Goals List) reuses the primitive.

### docs/design/README.md

#### Foundations — Page header, Templates, Actions

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.
> - **Templates.** List: header, filter row, a table in `.card` (`p-0`). Details: header, optional
>   banner, one `.card` per section. Form: header, the form in `.card p-6 sm:p-8`, fields
>   `gap-6`, the actions last with no divider line, Cancel left of the submit. Confirmation: a
>   centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.
> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
>   field or a group of options moves the focus to the next field and does not submit (from a
>   group of options it leaves the group; arrows choose inside it); with no field after it, the
>   focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button, a
>   link and a native `select`, and while an input method is composing text. Sign in, registration and the password forms keep Enter as submit. A choice from a
>   list is a native `select` and a date a native date input, both with the field surface.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-02 — Actions row

> - **Actions row.** Cancel then Submit at every width: below `sm` Cancel sits above Submit, in
>   DOM and Tab order (`.form-actions`, US-00-14-web; owner, 2026-11-30). Mockups 02 and 04 and the
>   Goal forms of EPIC-03 are drawn this way.

#### EPIC-03 — screen 06–08

> | 06–08 | [06-create-goal.html](mockups/epic-03-goals/06-create-goal.html) | `/goals/create` | Default, From Project, Validation, Duplicate name, Loading, Error, Project archived meanwhile, Project not available, No active project, Unsaved changes |

#### EPIC-03 — Create and Edit

> - **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority
>   (the cards of the Project form), Description with its counter, Deadline; Create ends with the
>   read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no
>   Progress. Errors appear on submit and the button is not disabled. The Unsaved Changes dialog
>   and Enter follow Foundations → Forms.

## Existing code

- `POST /api/v1/goals` (dependency spec, read it whole): `201` D-03-15 shape; `400 validation_failed` on `projectId`, `name`, `description`, `priority`, `deadline` (codes `is_uuid`, `is_string`, `min_length`, `max_length`, `control_characters`, `is_in`, `calendar_date`, `whitelist_validation`); `401 session_invalid` / `session_expired`; `403 forbidden`; `404 project_not_found`; `409 project_archived` (no `fieldErrors`); `409 goal_name_taken` **with** `fieldErrors.name` already set by the api; `500` — `packages/api-client`: `CreateGoalData`, `CreateGoalRequestDto`, `GoalResponseDto` → consume; type-only imports (pattern 07).
- Vector sets `storedNameVectors`, `descriptionVectors`, `deadlineVectors` — `@archipelago/shared/validation-vectors` → import in the schema specs (ADR-004).
- Create Project, the template: form, hook (sync submit lock, `clearErrors` on edit, Activity reset, `onCreated`, Cancel through `leave()`), browser request, outcome mapper, BFF body parser, route, adapter, page — `features/projects/components/create-project-form.tsx`, `hooks/use-create-project-form.ts`, `requests/post-create-project.ts`, `utils/to-create-project-outcome.ts`, `utils/parse-create-project-body.ts`; `app/api/projects/route.ts`; `lib/api/create-project.ts`; `app/[locale]/(protected)/projects/create/page.tsx` → mirror for Goals.
- Field pieces owned by `projects`: `PriorityField`, `nameField` / `descriptionField` / `priorityField`, `normalizeName`, `descriptionLength`, `DESCRIPTION_MAX`, `PRIORITIES` — `features/projects/components/priority-field.tsx`, `schemas/create-project-schema.ts`, `utils/`, `constants.ts` → second feature needs them: R2.
- `listProjects(status)`: every page until `nextCursor` is `null`, API order, `Result<ProjectSummary[]>` (`id`, `name`, …) — `lib/api/list-projects.ts` (`requireProjects` is internal to `projects`) → read the Active Projects for the select.
- Leave guard (FR-050) — `hooks/use-unsaved-changes-guard.ts`, `hooks/use-leave-guard.ts`, `providers/leave-guard-provider.tsx`, `components/ui/guarded-link.tsx`, `components/ui/unsaved-changes-dialog.tsx` → reuse (module map).
- Enter in forms, actions row — `lib/utils/form-enter-keydown.ts`, `.form-actions` → reuse (pattern 10a).
- Primitives — `components/ui`: `Field`, `Input`, `Textarea`, `Button`, `ButtonLink`, `PageHeader`, `StateBlock`, `ProgressBar` → reuse; `ProgressBar` is D-03-18's primitive.
- Hooks and helpers — `useErrorToast`, `useSessionEndedRedirect`, `useRetryLoad`; `lib/utils/is-modified-click.ts`, `next-macrotask.ts` → reuse.
- i18n — `features/i18n`: `formatPercent`, `formatMessage`, `errorText`; `messages/en.json`, `uk.json` have `goals.details.*`, `projects.form.*`, `priorityOptions`, `errors.{is_in,min_length,max_length,control_characters,unexpected}`, `unsavedChanges.*`; no `goals.create`, `goals.form`, `errors.goal_name_taken`, `errors.calendar_date`, `errors.is_uuid` → add the keys in `en` + `uk`.
- Load states of a form page — `features/projects/components/edit-project-fallback.tsx` (heading + skeleton card), `project-load-error.tsx` (`StateBlock` + Try again) → template for Q3.
- `features/goals` today: Goal Details only; `index.ts`, no `server.ts` — `app/[locale]/(protected)/goals/layout.tsx` (page column), `goals/[id]/page.tsx` → add `goals/create/page.tsx` beside `[id]`.

## Answered by the repository

- **R1** Where are the Projects of the select read? → On the server: a gate inside `<Suspense>` calls `listProjects('active')`; the page frame (header) shows at once; a session failure redirects through `redirectIfSessionEnded`. No BFF `GET` route, no TanStack query (ADR-019 server gate, pattern 06).
- **R2** How does `goals` use the Project form pieces? → They move out of `features/projects` (a generic UI primitive to `components/ui`, a util, type or hook to `lib/utils` / `types` / `hooks`); `projects` repoints its imports, behaviour and tests unchanged. Exact destinations: plan (apps/web AGENTS "Feature-based architecture", pattern 08 "Shared code").
- **R3** Order and label of the options → API order (Priority, then name, ADR-018), never re-sorted; the stored name; none selected (AC-1) (ADR-018 "Web", §6.1 correction 2).
- **R4** No Active Project → This story shows the empty select and "Choose a project" on submit; the "Create a project first" block is US-03-03-web (story Notes, mockup 06 "No active project").
- **R5** Back link and Cancel target → `/<locale>/goals`, named by `appShell.nav.goals`. That page arrives with US-03-04-web; Goal Details already links there. No control leads to `/goals/create` yet: the human opens the URL at acceptance (story AC-1, `features/goals/components/goal-details.tsx`).
- **R6** `403`, `404`, `409 project_archived` on submit → An error toast, the values kept (AC-3, FR-049); the error under Project and the option removal are US-03-03-web. A code not in the adapter's `expected` becomes `unexpected` (`lib/api/errors.ts`) (story AC-3 and Notes).
- **R7** `409 goal_name_taken` → The text under Name, Name focused, values kept, no toast; the web never decides a duplicate itself (ADR-015 web form, pattern 07 Forms).
- **R8** Query to invalidate after a create → None: the Goals List and Goal Details are gate reads (ADR-019); the success is `router.replace` to `/goals/[id]`, as Create Project (ADR-019, epic §7 Fresh data).
- **R9** Onboarding reuse (D-01-09) → `onCreated?: (goal) => void` as on `CreateProjectForm`: with it the form calls it after `leave()` instead of navigating; the form renders no `.card`, the page does (`create-project-form.tsx`, pattern 08).
- **R10** Progress 0% → `formatPercent(locale, 0)` text plus `ProgressBar` (D-03-18), with the hint "A new goal starts at 0%."; not a form field, so Enter in Deadline moves to Submit (D-03-18, mockup 06, pattern 10a).
- **R11** Deadline control and value → A native `<input type="date">` with the field surface; the value is a `YYYY-MM-DD` string or `null`, never a `Date`; the browser shows its own date format (Foundations → Forms, ADR-006, mockup 06 Default note).
- **R12** Which vector sets? → All three: D-03-16 names US-03-01-web, though the story Notes list only `storedNameVectors` and the Description set (D-03-16 Affects).
- **R13** Unsaved changes → "Changed" = any field differs from its empty opening value; Cancel is exempt; the dialog and focus rules come from the delivered guard (FR-050, Foundations → Forms, Dialogs).
- **R14** Repeated submit → The sync lock and `isLoading` until the route changes; no automatic retry; a repeat after an unclear failure is `409 goal_name_taken` (ADR-016 §2, §6; pattern 10a).
- **R15** BFF route → `POST /api/goals`, `withSameOrigin`, body rebuilt from the five known keys by a Zod schema in `features/goals/server.ts`; `projectId` checked as a UUID; answer `201` with what the browser needs (patterns 07, 11; epic §3).
- **R16** Copy → `en` + `uk` for every label, placeholder, the subtitle, the Progress hint, Cancel, "Create Goal" / "Creating…" and the error texts (taken, project, projectArchived, unexpected) are in mockup 06 and `goals.js` (`form()`, `errorText`); the Priority hints are `priorityOptions` (design README "HTML mockups": copy where the documents are silent).

D-02-23…25 (EPIC-02) and US-00-14-web are not inputs of this stage; their rules reach the story
through Foundations → Forms (quoted), pattern 10a and the leave guard of the module map.

## Questions for the human

### Q1 [states] — blocking

- **Question:** A native date input reports `""` both when it is empty and when a date is only
  partly typed (`validity.badInput`), and `deadlineVectors` rejects `""`. What does the form do?
- **Why it matters:** with (b) a half-typed date is dropped silently and the Goal is created
  without a deadline; it decides the form schema, a new message and the specs. `badInput` cannot be
  observed in jsdom and browsers differ on a partly typed date, so with (a) the real-browser
  behaviour is also a manual check row in the plan and `tests.md`.
- **Recommended:** (a) The form maps `""` to `null` (no deadline) unless the input reports
  `badInput`, which is the `calendar_date` error under Deadline, "Enter a complete date." /
  "Введіть повну дату." (new copy). The decision is a pure function of `{ value, badInput }`, so
  jsdom tests it. The BFF request schema mirrors the api exactly and its spec iterates all of
  `deadlineVectors` (`""` rejected); the form schema spec iterates the accept set. (b) `""` is
  always no deadline.

### Q2 [copy]

- **Question:** The text for a missing Project. The api's code for a missing or invalid
  `projectId` is `is_uuid`; error texts are keyed by code across the app (`errors.is_in` = "Choose
  a priority.").
- **Why it matters:** the key is global: any later `is_uuid` field shows the same text.
- **Recommended:** the Zod message `is_uuid`, `errors.is_uuid` = "Choose a project." / "Оберіть
  проєкт." (mockup text); a later field with another meaning gets its own form-only code.

### Q3 [states]

- **Question:** The Projects-load skeleton and load Error of AC-5 are not drawn (mockup 06's
  Loading and Error are the submit). How do they look?
- **Why it matters:** layout and new `en` / `uk` copy of GOAL-AC-42's recovery path.
- **Recommended:** as Edit Project: the header at once, the form card with skeleton field rows
  and `common.loading` for screen readers; on failure a `StateBlock` "Couldn't load your
  projects" / "Не вдалося завантажити ваші проєкти", "Check your connection and try again." /
  "Перевірте з'єднання і спробуйте ще раз.", Try again (`useRetryLoad`); the back link stays.

## Needs an ADR

None.

## Drift

None between the BRD, the epic and the PRD for this story. GF-01 step 1 starts at the Goals
List's Create Goal action, which arrives with US-03-04-web (R5).

## Mockups (web)

- `docs/design/mockups/epic-03-goals/06-create-goal.html`: in scope Default, Validation,
  Duplicate name, Loading (submit), Error (submit toast), Unsaved changes; From Project, Project
  archived meanwhile, Project not available and No active project are US-03-03-web.
- `docs/design/mockups/epic-03-goals/goals.js`: `form()` (the markup and copy of the fields) and
  `errorText` (the `en` / `uk` error texts).
- `docs/design/mockups/epic-02-projects/02-create-project.html`: the Project form this one
  matches.
