---
artifact_type: context
story: US-06-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T18:51:14Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 3b1351b9b0fe }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 20eb241bf723 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 5d84d25a944e }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-06-06-web — Context

## Story in one line

The reusable `PlanForm` (feature `focus`; US-06-02/04/05-web) gains a drag handle per row: the
user reorders the Focus Goals by pointer, touch and keyboard (BRD D41, FR-028), every keyboard
step is announced and shown under the table, the order is sent with Confirm (the api stores it
as the plan's positions, D-06-11) and Expected follows it as the BR-023 tie-break (D-06-07);
below `sm` the row stacks without horizontal scroll at 320 px (NFR-006). No new api call.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-028 (D41)

> - Given two or more Focus Goals, then the user can change their order by dragging and from the keyboard (D41).

#### BR-020 (cont., D41)

> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

#### BR-023

> - **Rule:** Weight(i) = 0.4 × ProjectPriorityWeight(i) + 0.6 × GoalPriorityWeight(i); Expected(i) = Weight(i) / Σ Weight × 100%, over the currently selected Focus Goals; PriorityWeight P1=3, P2=2, P3=1; integer % by largest-remainder method summing to exactly 100, ties broken by Goal order in the plan; uses current priorities; advisory only, never auto-fills.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Tables

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### FR-050

> - **Acceptance criteria:**
>   - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
>   - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
>   - Given the user presses **Cancel** on the form, then the form is left without a question.
>   - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §3 Order of Focus Goals

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §3 D3 tie-break

> Expected(i) = Weight(i) / ΣWeight × 100%, rounded to integers with the largest-remainder method so the total is exactly 100; ties are broken by Goal order in the plan.

#### §4.1 reorder

> - The user can change the order of the selected Goals, by dragging and from the keyboard (BRD D41). A carried draft starts in the order of the plan it comes from.

#### WF-AC-33

> - **WF-AC-33:** Expected Attention uses current Project and Goal Priorities, with 40%/60% weighting, normalized to 100% across selected Focus Goals.

#### §7 state 02

> | 02 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Create Draft | Eligible Goal selection, integer inputs, recommendations, total, Confirm. |

#### §12 open implementation decision

> - Detailed mobile/responsive layouts and accessibility interaction specifics.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/stories/epic-06/decisions.md

#### D-06-07

> - **Decision:** Proposed placement. Expected (BR-023) is a business rule, so only the api
>   computes it (root AGENTS.md §3.2; apps/web AGENTS → Web code principles). The web asks the api
>   for the Goals of the current draft in their order whenever the selection or the order changes,
>   and shows the answer; it never computes, rounds or caches its own result. The exact read is
>   settled at the SPECIFICATION of US-06-05-api.

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version. A Goal a later version drops keeps a position after the
>   current members; how History shows it is settled by US-06-10-api.

#### D-06-01 item 5

> 5. Web: the page frame first (US-06-01-web, replaced by US-06-19-web, D-06-24), then the read
>    view (US-06-03-web), the form (US-06-02-web) and what it gains — checks, Expected, reorder,
>    edit, leave guard, Carry Forward — then History and Comparison; the onboarding wizard after
>    the form it reuses (D-06-04); the keyboard and 320 px pass last (US-06-16-ops,
>    `track: manual`).

### docs/stories/epic-01/decisions.md

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At five Goals, or when no eligible Goal is left,
>   the Select gives way to a hint. Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Reordering

> - **Reordering.** The handle is a button named "Reorder: <goal>". Pointer and touch drag it;
>   from the keyboard Space or Enter picks the row up, the arrow keys move it, Space or Enter
>   drops it, Esc cancels; every step is announced in a live region and shown in a line under the
>   table. With one Goal the handle is disabled.

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time. Every snapshot in History is listed in the
>   current order of the plan.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Forms (Enter on a button)

> Enter is left alone on a button and a
> link, and while an input method is composing text;

## Existing code

| What                                                                                                              | Where (`apps/web/src/`)                                                               | Use                                                                                       |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `PlanForm`: table (Goal `th scope="row"`, Expected `hidden sm:table-cell`, Planned, sr-only Actions), status line | `features/focus/components/week-tab-gate/plan-form.tsx`                               | add the handle column; the reorder line goes under the table                              |
| `PlanFormRow`: name, Project, "Expected: N%" line below `sm`, refusal and range messages, field, Remove           | `…/week-tab-gate/plan-form-row.tsx`                                                   | add the handle cell; the 320 px layout (Q1)                                               |
| `usePlanForm`: `rows` state; body `goals` built from `rows` in order; focus refs per row; `isSaving`              | `features/focus/hooks/use-plan-form.ts`                                               | the order lives in `rows`; the reorder state goes in a hook (pattern 08)                  |
| `useExpectedAttention(goalIds)`; query key = ordered IDs, `staleTime`/`gcTime` 0                                  | `features/focus/hooks/use-expected-attention.ts`, `utils/expected-attention-query.ts` | a new order re-reads Expected (D-06-07); see Q2                                           |
| `PlanStatusLine` (`role="status"`, stays mounted), `PlanNoticeLine`, `PlanFormHint`                               | `…/week-tab-gate/plan-status-line.tsx`, `plan-notice-line.tsx`, `plan-form-hint.tsx`  | the reorder line can reuse `PlanNoticeLine` (mockup `notice-line border-border bg-muted`) |
| `handleFormEnterKeyDown`: ignores Enter on non-submit buttons                                                     | `lib/utils/form-enter-keydown.ts`                                                     | the handle owns its Enter/Space                                                           |
| `Button` (`variant="ghost" size="icon"`, `keepFocus` → `aria-disabled`)                                           | `components/ui/button/index.tsx`                                                      | the handle                                                                                |
| `formatMessage`, `formatInteger`, `useI18n`; `focus.plan.form.*` keys                                             | `features/i18n`, `features/i18n/messages/en.json`, `uk.json`                          | "position {n} of {count}" strings                                                         |
| `MAX_PLAN_GOALS`, `WEEK_TAB_TITLE_ID`                                                                             | `features/focus/constants.ts`                                                         | unchanged                                                                                 |
| Dependencies: no drag-and-drop package in `apps/web/package.json` (React 19.3, Next 16.4.5)                       | `apps/web/package.json`                                                               | Q4                                                                                        |
| Dependency spec: Confirm `POST /api/focus/plans/[week]` with `{ version: 0, goals }` in row order                 | `docs/stories/epic-06/US-06-02-web/spec.md` AC-3                                      | unchanged; the reordered `rows` are the body order                                        |
| Api: confirm stores one position row per Goal, 1…n in request order (US-06-02-api AC; D-06-11)                    | `docs/stories/epic-06/US-06-02-api/spec.md`                                           | AC-3 needs no api change                                                                  |

## Answered by the repository

| #   | Question                                                                   | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Source                                                                                                                                                                                                                               |
| --- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1  | Does the confirmed order reach the api?                                    | Yes: the body `goals` is built from `rows` in order; the api positions them in request order. AC-3 is a reordered `rows` plus a test of the body order                                                                                                                                                                                                                                                                                                                                                                                                                                                | `use-plan-form.ts`; US-06-02-api spec; D-06-11                                                                                                                                                                                       |
| R2  | Do Expected ties follow the order?                                         | The web sends the ordered IDs and shows the api's answer; it never computes the tie-break                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | D-06-07; BR-023; `useExpectedAttention`                                                                                                                                                                                              |
| R3  | Does the reorder reach Edit and onboarding?                                | Yes, through the one `PlanForm` (README Plan form; D-01-09). The order-only save, its hint and the handle disabled on Conflict are US-06-07-web; the carried draft's starting order US-06-09-web                                                                                                                                                                                                                                                                                                                                                                                                      | README; backlog; mockup `weekly-focus.js` `form.conflict`                                                                                                                                                                            |
| R4  | Handle look and keyboard model beyond the README                           | Mockup: `ghost` `icon` button, `grip-vertical`, `touch-none`, `cursor-grab`; `aria-pressed="true"` and a tinted row while picked up; `aria-describedby` an sr-only help text; Tab while picked up drops the row; after a drop the focus stays on the handle; Arrow Up / Down move one place                                                                                                                                                                                                                                                                                                           | `01-plan-draft.html` state `reorder` note; README Precedence                                                                                                                                                                         |
| R5  | Copy available in the mockup                                               | Handle "Reorder: {goal}" / "Змінити порядок: {goal}"; column "Order" / "Порядок" (sr-only); help "Press Space or Enter to pick the goal up, the arrow keys to move it, Space or Enter to drop it, Escape to cancel." / "Натисніть пробіл або Enter, щоб узяти ціль, стрілки — щоб перемістити, пробіл або Enter — щоб відпустити, Escape — щоб скасувати."; line "Moving "{goal}": position {n} of {count}. Use the arrow keys to move it, Space or Enter to drop it, Esc to cancel." / "Переміщення «{goal}»: позиція {n} з {count}. Стрілки переміщують, пробіл або Enter відпускає, Esc скасовує." | `weekly-focus.js` `planForm`; `01-plan-draft.html` `reorder` note (Owner, 2026-12-15): "Every step is announced in a polite live region ("Launch the portfolio site, position 2 of 3"), and the line under the table shows the same" |
| R6  | Do the arrow keys break NFR-005 "cells are not navigated with arrow keys"? | No: Tab still reaches every control; the arrows act only on a picked-up handle and move the row, not the focus between cells                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | NFR-005 Tables; README Reordering                                                                                                                                                                                                    |
| R7  | Enter on the handle and FR-051                                             | `handleFormEnterKeyDown` leaves Enter on a non-submit button alone, so Enter picks up/drops and never submits; Ctrl/Cmd+Enter on the handle is not a field case                                                                                                                                                                                                                                                                                                                                                                                                                                       | `form-enter-keydown.ts`; README Forms                                                                                                                                                                                                |
| R8  | What can be automated                                                      | Handle names, disabled with one Goal, the keyboard model and announcements (user-event), the body order and the Expected key — in jsdom. Real pointer/touch drag and the 320 px layout are real-browser rows deferred to US-06-16-ops; AC-1 and AC-4 each keep an automated part (names/disabled; DOM structure) so neither is manual-only                                                                                                                                                                                                                                                            | ADR-001 Decision 2; D-06-01 item 5; stage contract Manual checks                                                                                                                                                                     |
| R9  | Leave guard on a reordered draft                                           | Not here: FR-050 for the plan form is US-06-08-web                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | backlog                                                                                                                                                                                                                              |

## Questions for the human

### Q1 [design] — blocking

- **Question:** Below `sm`, how is a row laid out? README Plan form (and story AC-4) say it
  stacks — handle, Goal and Remove on line 1, the field with its label under the Goal — and the
  mockup does it with `max-sm:block` / `max-sm:grid` on `table` / `tr`. Foundations → Tables says
  `table`, `tr`, `th`, `td` keep their table `display`, or Safari drops the semantics.
  US-06-02-web left this open ("Row stacking", spec Open points; review "For the human"), and
  the form today shows three table columns below `sm` (Goal, Planned, Remove; Expected is
  `hidden sm:table-cell` and a muted line under the Goal); the handle would be the fourth.
- **Why it matters:** decides AC-4, the markup of `PlanFormRow` and the 320 px check.
- **Options:** (a) keep table display: below `sm` four narrow columns — handle (44 px), Goal
  (wraps, Project and Expected as muted lines), Planned (~96 px, header "Planned"), Remove (44 px);
  AC-4 becomes "no horizontal scroll at 320 px, table semantics kept" and the README line is
  amended; (b) stack with CSS grid as the mockup and restore the semantics with explicit
  `role="table" / "row" / "rowheader" / "cell"`, plus a visible "Planned" label under the Goal
  (Foundations → Tables amended for this table); (c) the owner amends the README another way.
- **Recommended:** (a) — it keeps the native table rule every other table follows; the Goal
  takes what remains after the page and card padding (narrow, it wraps), to be confirmed in the
  320 px pass (US-06-16-ops).

### Q2 [states] — blocking

- **Question:** While a row is picked up, does each arrow press change the form's order, or only
  the drop? `useExpectedAttention` is keyed on the ordered IDs with `staleTime`/`gcTime` 0, so
  every order change fires a read and shows "—" until it lands (D-06-07, D-06-15); Esc would fire
  one more to restore.
- **Why it matters:** Expected requests and flicker, what the body holds if Confirm is pressed
  mid-move, and the tests.
- **Recommended:** the rows move visually while picked up (mockup "the others make room", the
  position line); the committed order — the one that keys Expected and builds the body —
  changes only on drop; Esc restores it with no request. A pointer drag commits on release.

### Q3 [copy, a11y] — blocking

- **Question:** The README asks that every step be announced and shown under the table. The
  owner's mockup note (R5) gives a polite live region, the example "Launch the portfolio site,
  position 2 of 3" and the "Moving …" line; it has no wording for a drop or a cancel. What do a
  drop, a cancel and a pointer drag announce, and how long does the line stay?
- **Why it matters:** `en`/`uk` keys and the live-region tests (BR-032).
- **Recommended:** pick up and each move: the mockup "Moving …" line; drop: "Dropped "{goal}":
  position {n} of {count}." / "«{goal}» відпущено: позиція {n} з {count}."; cancel: "Move
  cancelled. "{goal}" is back at position {n} of {count}." / "Переміщення скасовано. «{goal}»
  знову на позиції {n} з {count}."; a pointer drag announces the same drop text. One polite
  `role="status"` line under the table carries both (visible and announced); after a drop or
  cancel it keeps its text until the focus leaves the handle. Numbers via `formatInteger`.

### Q4 [dependencies] — non-blocking

- **Question:** May PLANNING add a drag-and-drop dependency (the mockup note names dnd-kit
  sortable, whose keyboard model matches), or must the reorder be built on pointer events
  without one? The story Notes leave the choice to PLANNING (root AGENTS.md §5); new runtime
  dependencies were so far approved by the owner with the decision that needed them
  (README Foundations → Dates).
- **Why it matters:** PLANNING cannot ask; without an answer it may return `BLOCKED`.
- **Recommended:** approve one, chosen and pinned at PLANNING, with its own announcements
  replaced by the Q3 strings; no other dependency.

### Q5 [states, a11y] — non-blocking

- **Question:** (a) While Confirm is pending, is the handle `aria-disabled` (as Cancel is;
  Remove is not today)? (b) At the first or last place, does an arrow do nothing (no wrap)?
  (c) The handle with one Goal: `disabled` (mockup) or `aria-disabled` with `keepFocus`?
- **Recommended:** (a) yes, `aria-disabled`, so the sent order is the shown one; (b) no wrap,
  the line repeats the position; (c) `disabled`, as README and mockup — nothing to explain.

## Needs an ADR

None. A dependency is a PLANNING choice (Q4), not a convention.

## Drift

- `docs/design/README.md` Plan form ("Below `sm` a row stacks") and the mockup's
  `max-sm:block` / `max-sm:grid` vs Foundations → Tables (table `display` kept) — the same
  document; no precedence settles it → Q1.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — state `reorder` ("02 Reorder ·
  keyboard": three Goals, the second picked up, the "Moving" line, its note); `full` and `max`
  (five Goals) for the handle column; check at 320, 360, 640 px.
- `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` — `planForm`: handle cell, row
  classes, `reorder-help`, the status line (lines ~283–390).
- Out of this story: `08-plan-confirmed.html` state "09 Edit · order only" (US-06-07-web).
