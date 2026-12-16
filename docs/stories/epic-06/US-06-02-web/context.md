---
artifact_type: context
story: US-06-02-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T15:55:29Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-02-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 0d07adbd2a41 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: d118e075f8d6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 703edcb9603c }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 5d84d25a944e }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 5d84d25a944e }
---

# US-06-02-web — Context

## Story in one line

On the Plan tab of a plannable, non-finalized week with no plan, Create Weekly Plan turns the
Empty state into the reusable plan form (client-only draft): Goals are added from the shared
Select of eligible Goals (`GET /focus/eligible-goals`, US-06-03-api), each row has a Planned
Attention text field and Remove, five Goals or none left give a hint, Cancel returns to Empty
storing nothing, and Confirm Weekly Plan sends `POST /focus/plans/{week}` with `version: 0`
(US-06-02-api) through a new BFF handler, landing on the confirmed view (Original · Current v1)
with the focus on the page title and no toast; a failed confirm keeps the draft and shows a toast.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Draft, Original Plan

> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |

> | Original Plan | First confirmed version (v1) of a week | Current Plan | S6 D3 |

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### A5

> - `A5 (C8):` "Offer replacement when 5 Goals selected" is a Could-level UX hint.

#### FR-028

> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.

#### FR-049

> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.
>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

#### NFR-003 (D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2 decisions 3, 6, 7, 14

> 3. The first explicit **Confirm Weekly Plan** establishes the immutable **Original Plan**.

> 6. Planned Attention is entered as integer percentages.
> 7. Every selected Goal must receive 1–100% Planned Attention; 0% is invalid.

> 14. Unconfirmed edits exist only in UI state; navigation with changes warns about discarding them.

#### §3 Draft

> | Draft | Client-side unsaved selection and allocation; not a confirmed plan or server-side draft. |

#### §4.1 Plan Creation and Validation

> - Allow selection of 1–5 unique Goals, each Active in an Active Project when newly selected.
> - Provide integer percentage inputs, each 1–100 inclusive, and continuously display total allocation.

> - The first valid confirmation creates Original v1 and Current v1 atomically. Do not auto-confirm from a carried draft or a week boundary.
> - Validate all business rules on the server regardless of client UI state.

#### WF-01

> ### WF-01 — Create First Weekly Plan
> 1. Open current/future week with no confirmed plan.
> 2. Select 1–5 eligible Goals and enter integer Planned Attention.
> 3. Review Expected recommendations and total allocation.
> 4. Click **Confirm Weekly Plan**.
> 5. Server validates and stores immutable Original v1; UI shows Confirmed and Current v1.

#### WF-AC-04, 05, 11, 16

> - **WF-AC-04:** A confirmed plan must contain 1–5 unique Focus Goals.
> - **WF-AC-05:** Newly selected Goals must be Active and belong to Active Projects.

> - **WF-AC-11:** First explicit Confirm creates Original Plan v1.

> - **WF-AC-16:** Unsaved Draft changes are held in UI state only.

#### §7 states 01, 02, 03, 08

> | 01 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Empty / First Plan | No plan, Create Weekly Plan CTA. |
> | 02 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Create Draft | Eligible Goal selection, integer inputs, recommendations, total, Confirm. |
> | 03 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Allocation 100% | Fully allocated state; Confirm enabled. |

> | 08 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Original Plan Confirmed | Original v1 and Current v1 labels; Edit Plan and Version History. |

#### §8 Technical recommendations — thin BFF

> - Keep all business rules authoritative in NestJS; Next.js BFF remains thin and holds no business authority.

#### §9 rows

> | 0 selected Goals | Cannot confirm; require 1–5. |
> | 6+ selected Goals | Cannot confirm/save. |
> | Duplicate Goal selection | Prevent duplicates. |

> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

#### Carried over from EPIC-01 — reusable form

> - the Weekly Focus form of this epic is built reusable for that step; the "up to 3" limit of the onboarding mockup is not a rule (EPIC-01 ONB-05) — the 1–5 range of §4.1 applies;

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-012-optimistic-concurrency.md

#### One name

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

#### Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-013-pagination.md

#### Unpaged lists

> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row.

### docs/adr/ADR-014-weeks-module.md

#### Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-019-list-reads.md

#### Server gate, TanStack, one place

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.
> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Templates

> - **Templates.** List: header, filter row, a table in `.card` (`p-0`). Details: header, optional
>   banner, one `.card` per section. Form: header, the form in `.card p-6 sm:p-8`, fields
>   `gap-6`, the actions last with no divider line, Cancel left of the submit. Confirmation: a
>   centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name. The confirm
>   button of an action that removes data is the filled `destructive` variant (white on
>   `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
>   Archive is not such an action and keeps the primary button.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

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
>   submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button and a
>   link, and while an input method is composing text; Enter on a closed select opens its list and
>   does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
>   Enter as submit. A choice from a list is the shared `Select`, a listbox on
>   `@radix-ui/react-select` (D-03-46), with the field surface.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint. Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time. Every snapshot in History is listed in the
>   current order of the plan.

#### EPIC-06 — Confirmed view

> - **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
>   Current v1, or Current vN), Needs Review beside it below 100%, and Edit Plan as an `outline`
>   button in the heading row; no Expected column.

#### EPIC-06 — No success notification

> - **No success notification.** §7 state 10 asks for "confirmation feedback"; BRD FR-049 forbids a
>   success toast, so the feedback is the page itself with the focus on the page title.

#### EPIC-06 — Conflict

> - **Conflict.** `409 stale_write` shows one warning with Reload Current Plan and disables the
>   form; the unsaved numbers are lost.

### docs/stories/epic-06/decisions.md

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.
>   The first confirm accepts only `0`; if the week already has a plan the answer is
>   `409 stale_write`, and the unique `(workspace_id, week_start)` index of the plan decides a race
>   with the same `409`. A save of a later version carries the `version` it read (≥ 1).

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read. Refines D-06-12:
>   US-06-03-api changes the confirm's response and its e2e accordingly.

#### D-06-25

> - **Decision:** After a successful `POST /focus/plans/{week}` the Weekly Focus page runs
>   `router.refresh()` in a transition and the server gate renders the confirmed view; the form stays
>   in Saving until the refresh lands. Amends D-06-13 ("without a second read") for this page only:
>   the response DTO is unchanged.

### docs/stories/epic-01/decisions.md

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Confirm contract (US-06-02-api spec; changed by D-06-13) | `POST /api/v1/focus/plans/{week}`, `operationId` `confirmWeeklyPlan` | body `{ version: 0, goals: [{ goalId, plannedAttention }] }` in plan order; `201` = the plan read's body `{ weekStart, timeZone, plan }` (see Drift) |
| Confirm errors (generated client) | `ConfirmWeeklyPlanErrors` in `packages/api-client` | `400 validation_failed` (`fieldErrors` `goals`, `goals.<i>.*`, `version`, `week`), `401 session_*`, `403 forbidden`, `404 goal_not_found`, `409 stale_write` / `week_finalized` / `project_archived` / `goal_archived` / `goal_completed` (D-06-14), `422 week_in_past` / `week_beyond_planning_range`. Row-level mapping of the refusals is US-06-04-web AC-4 |
| Eligible Goals contract (US-06-03-api) | `GET /api/v1/focus/eligible-goals?limit&cursor`, `listEligibleGoals`; `EligibleGoalPageResponseDto` | `Page` of `{ goalId, name, priority, project: { id, name, priority } }`, keyset (priority, name, id), `no-store`; errors `400`, `401` only |
| Generated types | `ConfirmWeeklyPlanData`, `ConfirmWeeklyPlanRequestDto`, `PlanGoalDto`, `ListEligibleGoalsData`, `WeeklyPlanResponseDto` | type the adapters (`satisfies …['url']`); never edit |
| Plan read adapter and parser | `lib/api/get-weekly-plan.ts` (`toRead`, `WeeklyPlanRead`, `PlanVersion`) | template for `lib/api/confirm-weekly-plan.ts`; `toRead` parses the `201` body as well |
| Follow-`nextCursor` list adapter | `lib/api/list-projects.ts` | template for an all-pages eligible-Goals read (ADR-013) |
| Error mapping | `lib/api/errors.ts` (`apiFailure`, `unexpectedFailure`), pattern 07 | one mapping to `BffError` |
| Mutating BFF handler with `withSameOrigin` | `app/api/goals/route.ts`, `app/api/goals/[id]/progress/route.ts` | template for `app/api/focus/plans/[week]/route.ts` (`POST`); no focus BFF route exists yet |
| Client request + mutation hook | `features/goals/requests/post-create-goal.ts`, `features/goals/hooks/use-create-goal-form.ts` | `useMutation`, `useErrorToast`, `useSessionEndedRedirect`, submit guard |
| Plan tab gate | `features/focus/components/week-tab-gate/index.tsx`; `weekly-plan-empty.tsx` | `WeeklyPlanEmpty` renders Create Weekly Plan with no action (US-06-03-web C1); `canPlan` = plannable and not finalized; heading `h2#week-tab-title` "Weekly Plan" names the card |
| Confirmed view | `weekly-plan-view.tsx`, `plan-table.tsx`, `plan-version-badges.tsx`, `edit-plan-button.tsx` | AC-3 target; no `server-only` import (only a type from `lib/api`) |
| Shared `Select` (Radix listbox, search for long lists) | `components/ui/select` | the Add a goal control |
| `Field`, `Input` | `components/ui/field`, `components/ui/input` (pattern 10a) | the Planned field and the Select label |
| `Button` (`isLoading`), `Badge` classes, `.data-table*`, `.hint-line`, `.form-actions` | `components/ui/button`, `styles/components.css` | rows, hints, actions |
| Re-read hold | `hooks/use-reread-hold.ts` (`useRereadHold(isActive)`) | D-05-19 while a draft is open or a confirm is pending |
| Focus helpers | `lib/utils/focus-page-title.ts`, `hooks/use-page-title-focus.ts` | focus on the page title after the confirm |
| Enter handling | `lib/utils/form-enter-keydown.ts` (`handleFormEnterKeyDown`) | FR-051 (Q3) |
| Leave guard | `hooks/use-unsaved-changes-guard.ts`, `providers/leave-guard-provider` | wired by US-06-08-web, not here |
| Messages | `features/i18n/messages/en.json`, `uk.json` → `focus.plan` | add the form keys beside `empty`, `columns` |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where does Create Weekly Plan appear? | Only in `WeeklyPlanEmpty` when `canPlan`; past, finalized and beyond weeks have no form | `week-tab-gate`; BR-020; US-06-03-web |
| R2 | Is the draft stored? | No: page state only, no URL, no draft endpoint; Cancel and a reload drop it | WF-AC-16; §3 Draft; decision 14 |
| R3 | Which Goals does the Select list? | Every eligible Goal from `GET /focus/eligible-goals` (all pages) not yet in the form, as "Goal — Project" (mockup), placeholder "Choose an active goal"; the web applies no eligibility rule | BR-022; README Plan form; §8 thin BFF |
| R4 | Five Goals / none left? | Select replaced by a hint: "A weekly plan has at most 5 goals. Remove one to add another." / "All your active goals are in the plan." (`en`/`uk` in `weekly-focus.js`) | README Plan form; A5 |
| R5 | Row content? | `th scope="row"` Goal name with the Project as a muted line; Planned Attention text field `inputmode="numeric"`, `%` suffix, named "Planned Attention: <goal>"; Remove `ghost` `icon` button "Remove: <goal>"; table named by the section heading | README Plan form, Tables, Actions; mockup `draft` |
| R6 | Focus after Add / Remove | Add: the new row's field. Remove: the next row's field, else Add a goal | mockup notes `draft-empty`, `draft` |
| R7 | Column set here | Focus Goal, Planned; no drag handle (US-06-06-web), no Expected column (US-06-05-web) | backlog; story Notes |
| R8 | Total, status line, field message, Confirm `aria-disabled`, refusal mapping, Enter | US-06-04-web (its AC-1…5) | backlog; US-06-04-web story |
| R9 | Order sent | The form's row order = add order; the api stores it as positions | BR-020 D41; README Where the order lives; D-06-11 |
| R10 | Request body | `version: 0`, `goals` in row order; a whole-number text as an integer (other text: Q3) | D-06-09; ADR-012 One name |
| R11 | Heading while drafting | "Weekly Plan" with the `badge-neutral` "Draft · not saved" (mockup `draft-empty`) | mockup 01; README Precedence |
| R12 | Actions | Cancel (`outline`) left of Confirm Weekly Plan (`default`, check icon); Saving: spinner, `aria-disabled`, fields keep values | README Templates, Actions; mockup `saving` |
| R13 | Failed confirm | Toast via `useErrorToast`, draft kept, Confirm usable again, no retry; ambiguous failure invalidates per ADR-016 §6 | FR-049; ADR-016 §6; NFR-003 D30; mockup `save-error` |
| R14 | Week sent | `view.weekStart` of `requireWeekView` (a Monday); the web computes no week | ADR-014 Web |
| R15 | Reuse in onboarding | The form takes the week, the eligible Goals and an `onConfirmed`/`onCancel` from its caller, no page-specific navigation inside | D-01-09; epic Carried over |
| R16 | Leave guard, Carry Forward | Not here: US-06-08-web, US-06-09-web | backlog |

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** After `201`, how does the page reach the confirmed view (AC-3)? (a)
  `router.refresh()` in a transition: the gate re-reads `GET /focus/plans/{week}`; the form stays
  in Saving until the refresh lands, then unmounts and the focus goes to the page title; (b) render
  the confirmed view on the client from the `201` body, as D-06-13 intends ("without a second read").
- **Why it matters:** the heading badges and Edit Plan are rendered by the server gate
  (`WeekTabGate`); `WeeklyPlanView` could render on the client, but the badges and Edit Plan
  would be duplicated there. The plan tables carry the Workspace revision triggers (D-05-20), so
  the confirm raises the revision and the D-05-18 poll refreshes the gate anyway once the hold
  (D-05-19) ends: under (b) the client view is soon replaced by the server one.
- **Recommended:** (a). One place renders the read view (DRY, pattern 06). This amends D-06-13's
  "without a second read" for this page (the clarifier records it in `decisions.md`); the body
  still serves US-06-15-web. The `201` is parsed with `toRead` to confirm success.

### Q2 [bff] — blocking

- **Question:** Where are the eligible Goals read? (a) In the Plan tab's server gate, only when the
  week has no plan and `canPlan`, all pages (ADR-013), passed to the form as props; (b) a new BFF
  `GET /api/focus/eligible-goals` + TanStack query when the form opens.
- **Why it matters:** ADR-019 "one list, one place"; (a) reads on every Empty view, (b) adds a BFF
  route and a loading state in the form.
- **Recommended:** (a). The list changes only by navigation or a re-read (ADR-019 Server gate,
  D-05-18), and the onboarding step can read it the same way. A failed read shows the existing
  `WeekLoadError` in the card.

### Q3 [states] — blocking

- **Question:** Until US-06-04-web, what does Confirm do with no Goal, an empty or non-integer
  field? (a) Enabled; a whole-number text is sent as an integer, any other text as typed, and the api's
  `400` becomes the error toast; (b) `aria-disabled` while there is no Goal or a field that is not
  a whole number, with no message (messages and status line come with US-06-04-web). And Enter:
  does this story already apply `handleFormEnterKeyDown` (FR-051) so Enter never submits?
- **Why it matters:** AC-3 says "Given a valid plan"; a bare `<form>` submits on Enter, which
  FR-051 forbids.
- **Recommended:** (a) with FR-051 Enter handling now: US-06-04-web owns the checks and the
  `aria-disabled` state (its AC-1, AC-3, AC-5 tests), so this story adds no second rule; Enter
  handling is the shared util, cheap, and avoids an accidental submit.

### Q4 [states] — not blocking

- **Question:** `409 stale_write` on a first confirm (another tab confirmed the week first). (a)
  Error toast, then `router.refresh()`: the confirmed plan of the other tab replaces the form (the
  draft is lost); (b) the README Conflict warning with Reload Current Plan, as Edit (US-06-07-web);
  (c) toast only, draft kept, until US-06-07-web adds Conflict.
- **Why it matters:** ADR-012 Web asks for the conflict state "the epic defines"; README Conflict
  is drawn only for Edit (mockup 08).
- **Recommended:** (a) — the week now has a plan, so the draft can never be confirmed; the toast
  states it (new `en`/`uk` key), and the refresh shows the stored plan.

### Q5 [states] — not blocking

- **Question:** After a timeout, network error or `5xx`, ADR-016 §6 asks to invalidate so the
  user sees the authoritative state. If the confirm in fact stored the plan, does the page
  `router.refresh()` (the confirmed view replaces the draft), or keep the draft until the user
  presses Confirm again (which then gets `409`, Q4)?
- **Why it matters:** D-05-19 holds the refresh while the draft is open (R13, AC-4 "keeps every
  Goal and value").
- **Recommended:** keep the draft (AC-4): the hold stays while the draft has rows; the repeat is
  safe (`409`, Q4). The refresh runs once the user cancels or confirms.

## Needs an ADR

None.

## Drift

- US-06-02-api spec (Response DTO: flat `version`, `goals` with `goalId`, `plannedAttention`) vs
  D-06-13 and the generated client: the `201` body is `WeeklyPlanResponseDto` `{ weekStart,
  timeZone, plan }` with live names and states. The decision and the client win.
- Epic §7 state 02 "recommendations, total" and state 08 "Version History": Expected and Total
  belong to US-06-05-web and US-06-04-web; History is a tab (README Tabs), no button.
- Mockup 01 `error` note (a non-Monday `?week=` is Not Found) vs D-06-06: the decision wins (built).

## Mockups (web)

| File | States to open |
| --- | --- |
| `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` | `empty`, `draft-empty`, `draft`, `max` (five Goals), `full`, `saving`, `save-error`; `future`, `future-draft` |
| `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` | `confirmed` (Original · Current v1) |
| `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` | `planForm` (rows, `addGoal`, actions), `planSection` draft branch (heading, Draft badge), `text` — markup and `en`/`uk` copy |
