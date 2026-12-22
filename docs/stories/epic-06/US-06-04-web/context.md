---
artifact_type: context
story: US-06-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T16:57:38Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-04-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: 4911d3cf477a }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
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

# US-06-04-web — Context

## Story in one line

The reusable `PlanForm` of US-06-02-web (feature `focus`) gains its client checks: the BR-019 field
rule mirrored from the shared vectors, a live Total and one status line, Confirm `aria-disabled`
while blocked, and the lifecycle refusals of US-06-04-api (D-06-14) shown without losing the draft.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.
> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-029 (finalized week)

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-028

> - **Acceptance criteria:** Given 1–5 eligible Goals with valid allocations, when Confirm is pressed for a current/future week, then Original v1 = Current v1 is stored; total >100 disables confirmation; total <100 confirms as Needs Review.
>   - Given a week more than 4 weeks after the current week, then no plan can be created for it (D40).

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
>   - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### D35 (extends FR-050)

> - **Decision:** D35 — A dialog form with changed values asks Stay on Page / Discard Changes when it is closed by Esc, an outside click or the close control, or when the user leaves the page; Cancel closes it without a question. Extends FR-050. Affects EPIC-04, EPIC-05.

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### D37 (extends FR-051)

> - **Decision:** D37 — Enter in the last single-line field or group of options moves the focus to the submit button and does not submit. Extends FR-051.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

>   - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Tables

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decisions 6–9

> 6. Planned Attention is entered as integer percentages.
> 7. Every selected Goal must receive 1–100% Planned Attention; 0% is invalid.
> 8. Total Planned Attention above 100% blocks confirmation and saving.
> 9. The UI uses a numeric percentage field for each Goal and a visible total allocation indicator.

#### §2.2 decision 28

> 28. A plan with total Planned Attention below 100% can be confirmed; display its unallocated percentage and **Needs Review** status.

#### §4.1 Plan Creation and Validation

> - Provide integer percentage inputs, each 1–100 inclusive, and continuously display total allocation.
> - Reject fractional, missing, nonnumeric, zero, negative and >100 per-Goal values; reject totals above 100.
> - Total = 100%: valid fully allocated plan. Total < 100%: valid plan, show `100 - total` unallocated and `Needs Review` upon confirmation.

#### §4.1 — server authority

> - Validate all business rules on the server regardless of client UI state.

#### WF-06

> ### WF-06 — Confirm Underallocated Plan
> 1. Enter valid allocations totaling less than 100%.
> 2. Show unallocated amount and **Needs Review** indication.
> 3. Allow confirmation and persist a plan with Needs Review status.

#### WF-07

> ### WF-07 — Reject Overallocation
> 1. Enter allocations totaling more than 100%.
> 2. Show total and inline validation error.
> 3. Disable confirmation/save until allocation is at most 100%.

#### WF-AC-05…10

> - **WF-AC-05:** Newly selected Goals must be Active and belong to Active Projects.
> - **WF-AC-06:** Planned Attention is an integer from 1 to 100 for each Goal.
> - **WF-AC-07:** Total Planned Attention cannot exceed 100%.
> - **WF-AC-08:** Confirm and Save are blocked when allocation exceeds 100%.
> - **WF-AC-09:** A plan below 100% can be confirmed with Needs Review.
> - **WF-AC-10:** Unallocated Attention is displayed when total is below 100%.

#### WF-AC-27, WF-AC-28

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.
> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

#### §7 states 03–05

> | 03 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Allocation 100% | Fully allocated state; Confirm enabled. |
> | 04 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Needs Review / Underallocated | Unallocated amount and warning; Confirm allowed; Needs Review persists after confirmation. |
> | 05 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Overallocation Validation Error | Total >100%, inline error, Confirm disabled. |

#### §8 BFF stays thin

> - Keep all business rules authoritative in NestJS; Next.js BFF remains thin and holds no business authority.

#### §9 Error, Empty and Edge Cases

> | 0 selected Goals | Cannot confirm; require 1–5. |
> | 6+ selected Goals | Cannot confirm/save. |
> | Duplicate Goal selection | Prevent duplicates. |
> | Invalid percent (0, >100, decimal, missing, nonnumeric) | Inline error; cannot confirm/save. |
> | Total >100% | Overallocation error; action disabled. |
> | Total <100% | Show unallocated share; allow confirmation; persist Needs Review. |

#### §9 — API validation/server error

> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
>   fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
>   contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-008-api-error-format.md

#### Decision — status → code

> - **Status → typical code:** `400 validation_failed` (with `fieldErrors`), `401` for
>   authentication failures (`invalid_credentials`, `session_invalid`), `403 forbidden`,
>   `404 <resource>_not_found`, `409` for conflicts (`email_already_registered`), `422` for a
>   business rule refusing a valid request, `429 rate_limited`, `500 internal_error`.

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 Web

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag.

### docs/design/README.md

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`.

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
>   does not submit, in every browser (D-03-37).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button.

#### EPIC-06 — Validation

> - **Validation.** One field message, "Enter a whole number from 1 to 100.", while typing; the
>   Total is a live status; one line under the table says what blocks or qualifies the plan
>   (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
>   are `aria-disabled` when blocked.

### docs/stories/epic-06/decisions.md

#### D-06-09

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
>   refusals (week, eligibility) are not covered here (US-06-04-api).

#### D-06-14

> - **Decision:** A plan write checks, in this order: `404`/`403` (ADR-011) → the D40 range, before
>   any lock: `422 week_in_past` or `422 week_beyond_planning_range` → `assertOpen`:
>   `409 week_finalized` (ADR-014) → under the `goals` lock, each Goal that must be eligible:
>   `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write`. An
>   ineligible-Goal refusal names every ineligible Goal in `fieldErrors` `goals.<i>.goalId` with its
>   own code; the status and top-level `code` follow the first in request order.

#### D-06-25

> - **Decision:** After a successful `POST /focus/plans/{week}` the Weekly Focus page runs
>   `router.refresh()` in a transition and the server gate renders the confirmed view; the form stays
>   in Saving until the refresh lands.

### docs/stories/epic-01/decisions.md

#### D-01-09

> - **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19).

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `PlanForm` (rows, Select, Cancel, Confirm `Button keepFocus isLoading`, `onKeyDown={handleFormEnterKeyDown}`) | `features/focus/components/week-tab-gate/plan-form.tsx`, `plan-form-row.tsx`, `plan-form-hint.tsx` | extend; the checks live in the form, not the page (D-01-09) |
| `usePlanForm` (rows as raw text, `onSubmit` with `isLocked`, outcomes `confirmed` / `plan_exists` / `session_ended` / `failed`) | `features/focus/hooks/use-plan-form.ts` | extend: validity, status, refusal state |
| `toPlannedAttention` (whole-number text → integer, else text as typed) | `features/focus/utils/to-planned-attention.ts` | body building after the check |
| `postConfirmPlan` → `ConfirmPlanOutcome`; `PlanRow`, `PlanFormProps` | `features/focus/requests/post-confirm-plan.ts`, `features/focus/types.ts` | add outcome kinds for the D-06-14 codes |
| BFF `POST /api/focus/plans/[week]` (`withSameOrigin`, `parseConfirmPlanBody`, `201` empty, else `sessionFailureResponse`) | `app/api/focus/plans/[week]/route.ts` | passes the adapter's failure through |
| `confirmWeeklyPlan`: `expected` = `401 session_*`, `409 stale_write`; `fields: []` | `lib/api/confirm-weekly-plan.ts` | add the D-06-14 codes |
| `apiFailure` keeps `fieldErrors` **only** for `400 validation_failed`; any other known code loses them | `lib/api/errors.ts` | the `409 goals.<i>.goalId` must be rebuilt in the adapter: precedent `withRefusedField` in `lib/api/create-contribution.ts`, `register.ts` (pattern 07) |
| Goal-refusal precedent: field error under the field, focus on it, `router.refresh()` to re-read eligibility, no toast | `features/contributions/hooks/use-contribution-form.ts` `showFieldErrors` | model for AC-4 |
| `GoalStateBadge`, `PlanGoalState` (`project-archived` / `archived` / `completed`) | `week-tab-gate/goal-state-badge.tsx`, `features/focus/types.ts` | the refused row's badge |
| `handleFormEnterKeyDown`, `nextFormField` (fields = `input`, `textarea`, `button[role=combobox]`, date-picker trigger; Remove buttons skipped) | `lib/utils/form-enter-keydown.ts`, `lib/utils/next-form-field.ts` | AC-5 already wired; tests exist in `plan-form.spec.tsx` ("does not submit on Enter…", "submits on Ctrl+Enter…") |
| `Button keepFocus` → `aria-disabled="true"` when disabled; `button-variants` adds `aria-disabled:pointer-events-none` | `components/ui/button`, `styles/button-variants.ts` | a mouse click on a blocked Confirm fires nothing; Enter / Space / Ctrl+Enter (`requestSubmit`) still reach `onSubmit`, which must refuse (AC-3) |
| `formatPercent(locale, value)`, `formatPlural`, `formatMessage` | `features/i18n` | Total and status lines (ADR-020) |
| `showErrorToast`, `useErrorToast`, `useRefreshTransition`, `useRereadHold` | `components/ui/error-toast`, `hooks/` | refusal feedback and re-read |
| `weeklyPlanVectors` (`plannedAttention`: `NumberVectorSet`; `goals`, `total`: `ListVectorSet`) | `@archipelago/shared/validation-vectors` (`weekly-plan.ts`) | import; numbers → field text by `String(value)` in the web test; `total` covers AC-2 |

**Dependency contract (US-06-04-api spec, read whole by later stages):** `POST /api/v1/focus/plans/{week}`
refusals `422 week_in_past`, `422 week_beyond_planning_range`, `409 week_finalized` (no
`fieldErrors`), `409 project_archived` / `goal_archived` / `goal_completed` with `fieldErrors`
`goals.<i>.goalId: [code]` for every refused Goal; then `409 stale_write`. No shared vector for these.

**Existing tests this story reverses** (a PLANNING change, not a technical repair):

- `lib/api/confirm-weekly-plan.spec.ts`: `409 week_finalized`, `409 goal_archived`, `422` → `unexpected`.
- `features/focus/requests/post-confirm-plan.spec.ts`: `409 week_finalized`, `422` → `failed`.
- `week-tab-gate/plan-form.spec.tsx`: "sends a plan with no row as no goals, Confirm being
  enabled (AC-3, C2)", "sends an untouched field as an empty string (AC-3, C2)", "sends the typed
  text %j as %j" for `'5%'` and `'abc'` — under AC-1/AC-3 these no longer send.
- `utils/to-planned-attention.spec.ts` keeps its meaning only if invalid text can still reach it.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is a plan with no Goal a blocking state? | Yes: Confirm `aria-disabled`, line "Choose 1–5 goals and give each a share of your attention, from 1% to 100%." | BR-019, §9 "0 selected Goals", mockup `draft-empty` note, `weekly-focus.js` `planForm` |
| R2 | Status-line order and copy (en/uk) | no rows → over 100% (`role="alert"`, error) → ineligible Goals → missing/invalid value ("Enter the planned attention of every goal.") → under 100% (`role="status"`, warning, "{percent} of your attention is not allocated. You can confirm the plan; it will be marked Needs Review.") → 100% (`role="status"`, "Your attention is fully allocated."); `uk` texts beside each | `weekly-focus.js` `planForm` (≈ lines 336–348) |
| R3 | Field message copy | "Enter a whole number from 1 to 100." / "Введіть ціле число від 1 до 100."; under the Goal's name, field `aria-invalid` and described by it | README → Validation; `weekly-focus.js` l. 148; mockup `field-error` note |
| R4 | Over 100%: is a field marked? | No: the Total turns to the error colour and the one line is an alert; each value is valid alone | mockup `over` note |
| R5 | Total presentation | `role="status"` "Total: {percent}" beside Add a goal, shown when rows exist, through `formatPercent` | mockup `full` note; `weekly-focus.js` l. 395; ADR-020 |
| R6 | Which text is a valid value? | Digits only, 1–100 (`/^\d+$/`), as `toPlannedAttention` and the mockup `isValidValue`; `0.5`, `5%`, `-3`, letters are invalid | WF-AC-06, §4.1, vectors |
| R7 | Who stays authoritative? | The api; the web mirrors for feedback, the BFF parses shape only | root AGENTS.md §5, epic §8, §4.1 |
| R8 | Other failures (`400`, `403`, `404`, `5xx`, network) | Unchanged from US-06-02-web: error toast, draft kept, no retry | FR-049, ADR-016 §6 |
| R9 | `409 stale_write` | Unchanged (`plan_exists`: warning toast, refresh) | D-06-14 (last), US-06-02-web code |
| R10 | Out of scope | Expected column (US-06-05-web), reorder handle (US-06-06-web), Edit/Save (US-06-07-web), Unsaved Changes guard (US-06-08-web), carried ineligible rows and their line (US-06-09-web) | backlog.md |

## Questions for the human

### Q1 [states] — blocking

- **Question:** Does an empty Planned field show the field message while typing? Story AC-1 lists
  "empty" with the message; the mockup `field-error` note says "An empty field is 'missing', not
  'invalid': it shows no error until Confirm is tried", and README → Validation lists "missing value"
  as a status line.
- **Why it matters:** which fields get `aria-invalid`, the AC-1 test vectors for `''`, and whether
  a just-added row opens in error.
- **Recommended:** the mockup reading: an empty field has no field message; the status line says
  "Enter the planned attention of every goal." and Confirm is blocked. The message shows for any
  non-empty text that is not 1–100.

### Q2 [states] — blocking

- **Question:** What does pressing a blocked Confirm do? A mouse click does nothing at all
  (`aria-disabled` has `pointer-events: none`); Enter, Space and Ctrl/Cmd+Enter reach the form.
  (a) Nothing beyond "saves nothing" (AC-3); (b) the keyboard press also marks empty fields and
  focuses the first field with a problem ("until Confirm is tried").
- **Why it matters:** (b) works for the keyboard only, so mouse and keyboard users would see
  different results.
- **Recommended:** (a): the status line already names what blocks; the same result whatever the
  input.

### Q3 [states, bff] — blocking

- **Question:** How are the D-06-14 refusals shown (AC-4)? FR-049 (BRD, wins over the story): a
  failed action → toast, field errors under their fields. The mockup `save-error` note: a refused
  Goal "is shown as state 07 after the page re-reads the Goals". Story: "on the Goal's row or above
  the form".
  - Goal codes: (a) each refused row shows its badge and "No longer active. Remove it or replace it
    to confirm the plan.", the status line counts them and Confirm stays blocked until they are
    removed; focus on the first refused row; `router.refresh()` re-reads the eligible Goals (the
    contributions precedent); no toast.
  - Week codes (`week_in_past`, `week_beyond_planning_range`, `week_finalized`): (b) an error toast
    naming the reason, the form keeps its values, no refresh (a refresh renders the past or
    finalized week without the form, losing the draft); (c) a banner above the form and Confirm
    blocked, no toast; (d) toast, then refresh to the week's real state (draft lost).
- **Why it matters:** outcome kinds, the BFF mapping, copy (`en`/`uk`), and whether the draft
  survives.
- **Recommended:** (a) for Goals and (b) for weeks: FR-049 and the precedent hold, and the values
  stay (epic §9). "Above the form" in AC-4 then becomes the toast.

### Q4 [navigation]

- **Question:** AC-5 says Enter in the last Planned field moves to Confirm. FR-051/D37 move it to
  the next field, and the Add a goal Select follows the table while fewer than 5 Goals are chosen
  and some remain (`nextFormField` counts it). Keep FR-051 (Select, else Confirm) or skip the Select?
- **Why it matters:** the AC-5 test and possibly `handleFormEnterKeyDown`.
- **Recommended:** keep FR-051 as already wired (BRD wins): Select when shown, otherwise Confirm.

### Q5 [copy]

- **Question:** What does the Total count while a field is empty or invalid? The mockup adds
  `Number(value) || 0`, so `0.5` would add half a percent.
- **Recommended:** count only valid values (1–100); empty and invalid count 0, so the Total is
  always a whole percent.

### Q6 [copy]

- **Question:** Toast copy for the three week refusals (if Q3 → b): one shared text or one per code?
- **Recommended:** one per code, e.g. "This week is in the past and can no longer be planned.",
  "This week cannot be planned yet. You can plan up to 4 weeks ahead.", "This week is finalized.
  Its plan cannot be changed."; `uk` written at SPECIFICATION.

## Needs an ADR

None.

## Drift

- Story AC-1 (empty shows the message) vs the approved mockup note and README → Validation ("missing
  value" is a status line): Q1.
- Story AC-4 "above the form" vs FR-049 (toast for a failed action): BRD wins; Q3.
- Story AC-5 "from the last one to Confirm" vs FR-051/D37 (the next field, then Confirm): BRD wins; Q4.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/01-plan-draft.html` — states `draft-empty`, `draft`,
  `full` (03 Allocation 100%), `under` (04 Needs Review), `over` (05 Overallocation), `field-error`
  (05 Invalid value), `ineligible` (07, the row warning reused by Q3 a), `saving`, `save-error`.
- `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` → `planForm` — the markup, roles and
  `en`/`uk` copy of the field message, Total and status lines.
