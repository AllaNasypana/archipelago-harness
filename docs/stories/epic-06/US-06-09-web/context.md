---
artifact_type: context
story: US-06-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-19T23:22:31Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-09-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 05553d9f0884 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 4f2f2c7ce779 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 732b43ab2cf5 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 9e2719f2fb3e }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 9e2719f2fb3e }
---

# US-06-09-web — Context

## Story in one line

On an unplanned current or future week whose immediately preceding week has a confirmed plan, the
Plan tab opens on the plan form pre-filled from that plan (Goals in its order, stored allocations)
under a banner naming the source week and version; carried Goals that are no longer active stay
with a warning and block Confirm until removed; Start from Empty Plan clears the rows; Cancel shows
the Empty state with Create Weekly Plan and Carry Forward Last Plan; nothing is stored before
Confirm, and an untouched carried draft asks nothing on leaving (BR-021, FR-029, WF-AC-21…26,
D-06-19, D-06-32).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Draft, Carry Forward Draft

> | Draft | Unsaved, client-only selection/allocation; never used for analytics | Plan Version | S6 §3; S7 AD-AC-50 |
> | Carry Forward Draft | Draft prefilled from the immediately previous week's Current Plan | Confirmed plan | S6 D4, D17 |

#### BR-021

> - **Rule:** Entering an unplanned current/future week prefills a client-only draft from the **immediately preceding** week's Current Plan (Goals + allocations); if that week has no confirmed plan, the draft is empty (older weeks not searched). Ineligible carried Goals stay visible with a warning and must be removed/replaced before first confirmation. Nothing is persisted or auto-confirmed.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

#### FR-029

> - **Acceptance criteria:**
>   - Given the previous week has a Current Plan, when an unplanned current/future week is opened, then its Goals and allocations prefill an unsaved draft labelled with the source week/version.
>   - Given a carried Goal is now Completed/Archived, then it shows a warning and Confirm stays disabled until it is removed or replaced.
>   - Given the previous week has no confirmed plan, then the draft is empty.

#### FR-049

> - **Acceptance criteria:**
>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decision 4

> 4. Previous Focus Goals are prefilled as an unconfirmed **Carry Forward Draft**, which requires explicit confirmation.

#### §2.2 decisions 14, 17–20

> 14. Unconfirmed edits exist only in UI state; navigation with changes warns about discarding them.

> 17. Carry Forward reads the immediately preceding week's latest confirmed **Current Plan**.
> 18. Completed/Archived Goals carried into a *new week's unconfirmed draft* remain visible with a warning but must be removed or replaced before first confirmation.
> 19. Carry Forward copies both Focus Goals and their last confirmed Planned Attention values.
> 20. If the immediately previous week has no confirmed plan, the new draft starts empty; do not search older weeks.

#### §2.3 decision 30

> 30. A Goal that becomes Completed/Archived *after* a plan is confirmed may remain in later versions with a warning; newly adding an ineligible Goal is forbidden. This differs from the first-confirmation Carry Forward Draft rule in decision 18.

#### §4.1 order and confirmation

> - The first valid confirmation creates Original v1 and Current v1 atomically. Do not auto-confirm from a carried draft or a week boundary.

> - The user can change the order of the selected Goals, by dragging and from the keyboard (BRD D41). A carried draft starts in the order of the plan it comes from.

#### §4.2 Carry Forward

> - On entering a new unplanned week, prefill the UI-only draft from the immediately preceding week's latest confirmed version, including allocations.
> - If the previous week has no confirmed plan, show the empty state.
> - Show explicit source-week/version information and allow users to modify or remove prefilled Goals.
> - For a first confirmation of the new week, carried Goals that are now ineligible must be removed or replaced before confirmation; the confirm action stays disabled while such entries remain.
> - Carry Forward never creates a saved plan until the user confirms.

#### WF-02, WF-03

> ### WF-02 — Carry Forward Previous Focus
> 1. Navigate to a new unplanned week.
> 2. UI prepopulates previous week's Current Plan Goals and percentages as Draft.
> 3. User reviews and adjusts; no plan is persisted yet.
> 4. User explicitly confirms to create Original v1.
>
> ### WF-03 — Resolve Ineligible Carried Goals
> 1. Carried Draft includes a now-Completed or Archived Goal/Project.
> 2. Show warning on affected rows and explain required action.
> 3. Disable first confirmation until affected Goals are removed/replaced.
> 4. Confirm only after all newly confirmed entries are eligible.

#### WF-12 step 2

> 2. Current/future week: allow creation; use carry-forward if an immediately previous confirmed plan exists.

#### WF-AC-16, WF-AC-17, WF-AC-21…26

> - **WF-AC-16:** Unsaved Draft changes are held in UI state only.
> - **WF-AC-17:** Attempted navigation with unsaved changes triggers a warning.

> - **WF-AC-21:** Carry Forward uses the immediately preceding week's latest confirmed plan.
> - **WF-AC-22:** Carried Goals and allocations populate an unconfirmed Draft.
> - **WF-AC-23:** Carry Forward never confirms a plan automatically.
> - **WF-AC-24:** Ineligible carried Goals remain visible with warning.
> - **WF-AC-25:** Ineligible carried Goals must be removed/replaced before first Confirm.
> - **WF-AC-26:** Without a confirmed previous-week plan, the new Draft is empty.

#### §7 states 06, 07

> | 06 | Weekly Focus | `/weekly-focus?week=2026-11-16` | Carry Forward Draft | Show source previous week/version; copied Goals and allocations; not confirmed. |
> | 07 | Weekly Focus | `/weekly-focus?week=2026-11-16` | Ineligible Carried Goals | Warning per ineligible Goal; Confirm disabled until removal/replacement; selector must show **Nov 16–22, 2026**. |

#### §9 rows

> | No previous confirmed plan | Empty draft, no carry-forward from older weeks. |
> | Carried Goal now inactive | Keep visible with warning; require removal/replacement before first confirmation. |

> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

### docs/stories/epic-06/decisions.md

#### D-06-19

> - **Decision:** Carry Forward is `GET /focus/plans/{week}/carry-forward` (`getCarryForward`),
>   answering `200` with the plan DTO (D-06-13) of the immediately preceding week: `weekStart` =
>   that Monday, its `timeZone`, `plan` = its Current version or `null`. The api applies the BR-021
>   scope: `plan` is `null` unless the asked week has no confirmed plan and is plannable (the
>   current week … current + 4, D40); never a refusal for a valid Monday.

#### D-06-32

> - **Decision:** US-06-08-web measures a changed plan form against the rows the form opened with
>   (Create: none; Edit: the opened version) and adds no input for pre-filled rows. US-06-09-web
>   (Carry Forward) passes the carried rows as that opening and delivers and tests that an untouched
>   carried draft asks nothing on leaving (FR-050; README → Carry Forward).

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.
>   The first confirm accepts only `0`; if the week already has a plan the answer is
>   `409 stale_write`, and the unique `(workspace_id, week_start)` index of the plan decides a race
>   with the same `409`.

#### D-06-15 — any Goal state

> It counts every selected Goal of the caller's
>   Workspace whatever its state (Completed, archived, of an archived Project), with its current
>   priorities; the read refuses no Goal for its lifecycle.

#### D-06-25

> - **Decision:** After a successful `POST /focus/plans/{week}` the Weekly Focus page runs
>   `router.refresh()` in a transition and the server gate renders the confirmed view; the form stays
>   in Saving until the refresh lands.

### docs/adr/ADR-014-weeks-module.md

#### Decision — Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-017-date-library.md

#### Decision — apps/web

> - **`apps/web`** does not get the dependency. It never computes a week boundary or "today"
>   (ADR-014) and formats dates for display with the built-in `Intl` through the i18n layer.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, calendar dates

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Messages

> A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button.

#### EPIC-06 — Validation

> one line under the table says what blocks or qualifies the plan
>   (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
>   are `aria-disabled` when blocked.

#### EPIC-06 — Carry Forward

> - **Carry Forward.** The page opens on the filled form with a banner naming the source week and
>   version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
>   Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
>   week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
>   nothing on leaving.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `getCarryForward`: `GET /api/v1/focus/plans/{week}/carry-forward` → `200` `WeeklyPlanResponseDto` `{ weekStart (source Monday), timeZone, plan \| null }`, `no-store`; `400 validation_failed` (`week`), `401 session_invalid` / `session_expired`; no `403`/`404`/`409`/`422` | `packages/api-client` (`GetCarryForwardData`, generated); dependency spec US-06-09-api (APPROVED, DONE) | the one read this story adds (a server-only adapter in `lib/api/`) |
| `getWeeklyPlan` with `toRead` / `toPlan` / `toGoal` (same DTO); `toRead` drops `weekStart`, `toPlan`/`toGoal` are not exported; `PlanGoal` has no `causesNeedsReview` | `apps/web/src/lib/api/get-weekly-plan.ts` | model or shared parser for the carry adapter; the banner needs the source `weekStart` |
| `getWeekOf(date)` → `{ weekStart, weekEnd }` (`GET /weeks/of`) | `apps/web/src/lib/api/get-week-of.ts` | the only existing read that can give the source week's Sunday (Q1) |
| `WeekTabGate`: `isCreate` = plan read OK, `plan: null`, `plannable && !finalized`; then `requireEligibleGoals`; failures render `WeekLoadError` | `features/focus/components/week-tab-gate/index.tsx`, `utils/require-weekly-plan.ts`, `utils/require-eligible-goals.ts` | where the carry read goes (only when `isCreate`) |
| `WeeklyPlanCreate` (keyed by week) + `useWeeklyPlanCreate` (`isOpen`, `open`, `cancel` → focus Create, `discard`, `handleStored` → `router.refresh()`, `refreshGoals`, `useRereadHold(isOpen)`, `remarkSentinel` after a re-read) | `week-tab-gate/weekly-plan-create.tsx`, `hooks/use-weekly-plan-create.ts` | gains the carried opening, Start from Empty Plan, Carry Forward Last Plan |
| `PlanForm` / `usePlanForm`: rows start `[]` in Create, `planRowsOf(edit.current.goals)` in Edit; guard `useUnsavedChangesGuard(edit ? planChange !== 'unchanged' : rows.length > 0, onDiscard)`; confirm sends `version: edit ? … : 0`; mount focus on Add a goal, else Cancel | `week-tab-gate/plan-form.tsx`, `hooks/use-plan-form.ts` | carried rows as the opening (D-06-32); confirm unchanged (`version: 0`) |
| `planRowsOf` sets `retained` (non-blocking, Edit); `planGoalState` (`project-archived` → `archived` → `completed`); `planChangeOf(goals, rows)` → `unchanged` / `order_only` / `substantive` | `utils/plan-rows-of.ts`, `utils/plan-goal-state.ts`, `utils/plan-change.ts` | reuse; carried ineligible rows need the blocking path (R4) |
| `planAllocationOf`: status `no_goals` → `over` → `refused` (counts rows with `refusal`) → `missing` → `needs_review` → `full`; `isBlocked` on the first four | `utils/plan-allocation.ts` | Confirm `aria-disabled` for ineligible carried rows |
| `PlanFormRow`: state badge (`GoalStateBadge`) and warning from `row.refusal ?? row.retained` | `week-tab-gate/plan-form-row.tsx`, `goal-state-badge.tsx` | reuse |
| `useExpectedAttention(goalIds)` — any Goal state counts (D-06-15) | `hooks/use-expected-attention.ts` | Expected recomputed live for carried rows |
| `WeekTabHeading({ title, badges, action })`; `Banner` (`tone` info → `role="status"`); `StateBlock`; `Button` `variant="outline"` | `week-tab-gate/week-tab-heading.tsx`, `components/ui/banner`, `state-block`, `button` | Start from Empty Plan in `action`; the source banner; Empty with two actions |
| Strings already present: `focus.plan.form.draftBadge` "Draft · not saved", `form.refusedGoal` "No longer active. Remove it or replace it to confirm the plan.", `form.status.refused` (plural), `empty.*` | `features/i18n/messages/en.json`, `uk.json` | reuse; new keys: banner title/text, Start from Empty Plan, Carry Forward Last Plan |
| `formatCalendarRange(locale, from, to)` (dates `medium`, UTC) | `features/i18n/utils/format-date.ts` | the source-week label |
| Activity: `useWeeklyPlanEdit` closes its form in a layout-effect cleanup when Activity hides the page | `hooks/use-weekly-plan-edit.ts`; pattern 10a | model for "opening the week anew" (R7) |
| Test helpers: `fakeLeaveGuard`, `guardWrapper`; focus specs wrap in `LeaveGuardProvider`; `weekly-plan-create.spec.tsx`, `plan-form.spec.tsx`, `get-weekly-plan.spec.ts` | `src/test/`, `features/focus/`, `lib/api/` | extend |

No validation vector set is consumed (spec US-06-09-api → Shared vectors: none).

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where is the carry read made? | In the server gate, as the plan and eligible-Goals reads: a `server-only` adapter in `lib/api/` and a `require…` helper; no BFF route handler and no TanStack query (the data changes only by navigation or refresh). D-06-19's "the BFF route it calls" is met by the server adapter | ADR-019, pattern 06, 07, `requireWeeklyPlan` precedent |
| R2 | When is it called? | Only when the gate already decides `isCreate` (plannable, not finalized, no plan); the api would answer `plan: null` elsewhere anyway | D-06-19, spec US-06-09-api Open points |
| R3 | No source plan? | `plan: null` → today's Empty state with Create Weekly Plan only, no Carry Forward Last Plan; no older week is asked | BR-021, WF-AC-26, mockup state `empty` (no `carryOffer`) |
| R4 | Which carried Goals are ineligible? | `completed \|\| archived \|\| project.archived` from the response (`planGoalState`), not `causesNeedsReview`: a Goal completed during the source week has `causesNeedsReview: false` (D44) yet cannot be newly confirmed. Such a row takes the blocking path counted by `planAllocationOf` (`refusal` or an equivalent), not `retained` | BR-021, BR-022, §2.3 30, FR-029, spec US-06-09-api AC-3 |
| R5 | Warning and status text of an ineligible carried row? | The existing `form.refusedGoal` and `form.status.refused` match the mockup word for word; badge from `GoalStateBadge` | mockup `weekly-focus.js` `planForm` (warning, `blocked` line) |
| R6 | What does Confirm send? | `POST` with `version: 0` and the rows in their order; the source `plan.version` is only the label | D-06-09, spec US-06-09-api R13 |
| R7 | "Opening the week anew"? | Page state only, nothing stored: a reload, another week and back, or a return through Activity starts again with the carried draft; Cancel / Start from Empty last only while the page stays open | README Carry Forward, WF-AC-23, mockup `carry-offer` note |
| R8 | What does Carry Forward Last Plan refill from? | The carry read the gate already holds; no new request | mockup `carry-offer`; R1 |
| R9 | When does the leave guard arm on a carried draft? | When the rows differ from the carried rows (`planChangeOf(carried, rows) !== 'unchanged'`: an order-only change asks too); untouched asks nothing | D-06-32, FR-050, US-06-08-web R3 |
| R10 | Banner and Start from Empty Plan after edits? | Both stay while the draft is the carried one (mockup draws them by form kind); both go after Start from Empty Plan | mockup `carried`, `carried-cleared` |
| R11 | Copy of the new strings | From the mockup (`weekly-focus.js` ≈ l. 506–523): "Carried forward from {week} (v{version})" / "Перенесено з {week} (v{version})"; "The goals and numbers of your last plan are filled in. Nothing is saved until you confirm the plan." / "Цілі й числа вашого останнього плану вже заповнено. Нічого не зберігається, доки ви не підтвердите план."; "Start from Empty Plan" / "Почати з порожнього плану" (`eraser` icon); "Carry Forward Last Plan" / "Перенести останній план" (`copy` icon, `outline`) | README Precedence |
| R12 | Expected of carried rows? | Recomputed from today's priorities by `useExpectedAttention`, any Goal state; never copied | D-06-15, mockup `carried` note (decision 25) |
| R13 | After Confirm, refusals, failures? | Unchanged from US-06-02-web / US-06-04-web: `router.refresh()`, refused rows marked, error toast with the draft kept | D-06-25, FR-049, §9 |

## Questions for the human

### Q1 [bff] — blocking

- **Question:** The banner names the source week as a range ("Nov 23 – 29, 2026", mockup). The carry
  read gives only its Monday, and the web never computes a week boundary (ADR-014, ADR-017). Where
  does the Sunday come from? (a) the gate also calls the existing `GET /weeks/of` with the source
  Monday; (b) the banner names the week by its Monday only ("week of Nov 23, 2026"); (c) a small api
  story adds `weekEnd` to the carry response, as D-06-24 did for the planning state.
- **Why it matters:** an extra read and its failure state (a), a copy change against the mockup (b),
  or a new dependency (c).
- **Recommended:** (a): an existing adapter and endpoint, no api change, the mockup copy kept; its
  failure is handled as in Q2.

### Q2 [states]

- **Question:** What does the Plan tab show when the carry read (or Q1's week read) fails?
- **Why it matters:** an Empty state would claim there is nothing to carry (WF-AC-26).
- **Recommended:** the Load error of the tab, as for a failed eligible-Goals read; a session end
  redirects as the other gate reads do.

### Q3 [states]

- **Question:** After Start from Empty Plan, does leaving the page ask Unsaved Changes? Read
  literally, FR-050 says yes (no rows differ from the carried ones); the mockup only says the button
  itself asks nothing, and its "Started from empty" state is the one Create Weekly Plan opens.
- **Why it matters:** the opening the guard compares with, and a test.
- **Recommended:** it becomes the Create form, whose opening is no rows: it asks only once a row is
  added. Nothing is lost by leaving — the carried draft comes back on the next opening (R7).

### Q4 [a11y]

- **Question:** Where is the focus (a) when the page opens on the carried draft, (b) after Start from
  Empty Plan (the button disappears), (c) after Carry Forward Last Plan?
- **Why it matters:** the form focuses Add a goal on mount, built for a form opened by a click.
- **Recommended:** (a) no move: the page opens as any page; (b) Add a goal (Cancel when none is
  offered); (c) as Create Weekly Plan: Add a goal, or Cancel when five Goals or none is offered.

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states `carried` (06 Carry
  Forward Draft: banner, draft badge, Start from Empty Plan, four rows), `ineligible` (07: row
  badge, warning, tint, status line, Confirm disabled), `carried-cleared` (06 Started from empty),
  `carry-offer` (06 After Cancel: Create Weekly Plan + Carry Forward Last Plan), `empty` (no carry).
- `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` — `planForm` (row warning, `blocked`
  status line) and the draft / empty section (banner, buttons, en/uk copy).
