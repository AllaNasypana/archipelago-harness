---
artifact_type: context
story: US-06-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T20:42:06Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: docs/architecture/module-map.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 3b1351b9b0fe }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 5d84d25a944e }
---

# US-06-07-web — Context

## Story in one line

Edit Plan (today an inert button, US-06-03-web C1) opens the one `PlanForm` filled with the
Current version in plan order; Save Changes is `aria-disabled` until the draft differs and is
valid, sends `PUT /focus/plans/{week}` with the `version` read (D-06-18, D-06-09) through a new BFF
`PUT`, and the page shows Current vN + 1 (or, for a new order alone, the same version, D41,
D-06-16) with the focus on the page title and no toast (FR-049). Goals of the Current version
that are now inactive stay with a warning (BR-022); `409 stale_write` shows the Conflict warning
with Reload Current Plan (ADR-012 → Web). The leave guard is US-06-08-web.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-030

> - **Acceptance criteria:** Save Changes enabled only on substantive valid change → vN+1; Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.
>   - Given only the order of the Focus Goals was changed, when Save Changes is pressed, then the new order is kept and no version is created (D41).

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.
> - **Rule (cont., D40):** A plan can be created or changed for the current week and for at most the 4 weeks after it; a later week cannot be planned until it comes within that range. The range moves with the current week (BR-018). Past weeks can be opened without a limit.
> - **Rule (cont., D41):** The user sets the order of the Focus Goals. The order belongs to the plan of the week, not to a version: a substantive change is a change of the Focus Goals or of a Planned Attention, and a new order alone is saved without a new version.

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning.

#### BR-019

> - **Rule:** 1–5 unique Focus Goals; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save); total <100 is valid and marked **Needs Review** with the unallocated % shown.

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

#### FR-051

> - **Acceptance criteria:**
>   - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
>   - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
>   - Given a multi-line text field, then Enter adds a new line.
>   - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.
>   - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.
> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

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

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### D41

> - **Decision:** D41 — The user orders the Focus Goals; the order belongs to the plan of the week, not to a version, and a new order alone is saved without a new version. Affects BR-020, BR-023 (the tie-break order), FR-028, FR-030, EPIC-06.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §2.1 decision 12

> 12. Each valid, changed **Save Changes** produces a new plan version.

#### §2.2 decisions 13–15

> 13. Every confirmation or subsequent save stores a complete, immutable snapshot of the plan.
> 14. Unconfirmed edits exist only in UI state; navigation with changes warns about discarding them.
> 15. **Save Changes** is disabled when there is no substantive change; no duplicate version is created.

#### §2.2 decision 24

> 24. Confirmed future-week plans may be changed; each changed save creates another version.

#### §3 Current Plan

> | Current Plan | Most recently confirmed snapshot for the week. |

#### §3 Order of Focus Goals

> | Order of Focus Goals | Set by the user; the tie-break of Expected Attention and the order of every view. It belongs to the plan of the week, not to a Plan Version (BRD D41). |

#### §4.3 Editing and Versioning

> - A current/future week's confirmed plan can be edited. Changes to Focus Goal membership or allocation produce a new immutable full snapshot on Save Changes.
> - Preserve the Original v1 snapshot and all subsequent versions. The newest confirmed version becomes Current.
> - If no substantive changes are present, Save Changes is disabled and no version is written.
> - A new order of the Focus Goals is not a substantive change (BRD D41): saved alone, it updates the order of the plan and writes no version; every version is shown in the current order of the plan.
> - Previously confirmed Goals that later become Completed/Archived may be retained in new versions with a warning; do not allow users to newly add an ineligible Goal.

#### §4.3 stale saves

> - Prevent stale concurrent saves from overwriting another confirmed version; server should enforce an expected current version and reject conflicting writes. Exact conflict UX is an implementation recommendation rather than an approved separate UI state.

#### WF-04

> ### WF-04 — Edit Current Weekly Plan
>
> 1. Open a confirmed current/future plan and choose **Edit Plan**.
> 2. Adjust Goals/allocations while retaining any previously confirmed, subsequently inactive Goals if desired.
> 3. **Save Changes** becomes enabled only for a changed, valid plan.
> 4. Save creates immutable vN+1; Original and older versions remain unchanged.

#### WF-AC-12…15

> - **WF-AC-12:** Each subsequent changed Save Changes creates a full immutable snapshot.
> - **WF-AC-13:** Original Plan remains unchanged after later edits.
> - **WF-AC-14:** Current Plan is the latest confirmed version.
> - **WF-AC-15:** Save Changes is disabled if there are no substantive changes. A new order of the Focus Goals alone is saved without a new version (BRD D41).

#### WF-AC-20

> - **WF-AC-20:** Confirmed future plans may be edited by saving new versions.

#### §7 states 09, 10

> | 09 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Edit Current Plan | Save Changes disabled unless a substantive, valid change exists. |
> | 10 | Weekly Focus | `/weekly-focus?week=2026-11-09` | Save New Version Success | Confirmation feedback; Current v2, Original v1 unchanged. |

#### §7 state 15

> | 15 | Weekly Focus | `/weekly-focus?week=2026-11-23` | Future Week | Create or edit a future-week plan; confirmation and versioning permitted. |

#### §9 rows — inactive Goal, unchanged save

> | Confirmed Goal later inactive | Keep in later versions with warning; block newly adding inactive Goals. |
> | Save unchanged plan | Disabled; no new version. |

#### §9 rows — concurrent save, server error

> | Concurrent version save | Reject stale save and require refresh/review (recommended implementation behavior). |
> | API validation/server error | Keep draft values, display actionable error, avoid creating partial version (recommended UX). |

#### §12 open implementation decision

> - The exact persistence schema, API route naming, concurrency error message, and retry flow.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-31, GOAL-AC-32

> - **GOAL-AC-31:** Archive retains Goal in current Weekly Focus with Archived warning.
> - **GOAL-AC-32:** Completed Goals remain in current Weekly Focus until a manual plan change in Weekly Focus (Reflection does not modify plans).

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-017

> | PRJ-BR-017 | Goals belonging to an archived Project remain in the current Weekly Focus, marked Archived with a warning; plans are not automatically changed. |

### docs/stories/epic-03/decisions.md

#### D-03-05 (Weekly Focus)

> - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.

### docs/stories/epic-06/decisions.md

#### D-06-03

> - **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
>   warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
>   by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
>   (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api).

#### D-06-08

> - **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
>   answers "open for planning" and the last plannable Monday; every plan write of this epic checks
>   the range in `focus`.

#### D-06-10

> - **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
>   Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
>   `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
>   `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec.

#### D-06-11

> - **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
>   separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
>   positions only, with no new version.

#### D-06-12

> - **Decision:** A successful first confirm is `201` with the plan in the shape US-06-03-api reads
>   it: `weekStart`, `version`, `originalVersion`, `confirmedAt` (ISO UTC), the Goals in plan order
>   (`goalId`, `plannedAttention`), `totalPlannedAttention`, `unallocated`, `needsReview`.

#### D-06-09 — one request shape

> - **Decision:** The confirm of a week's first plan and every later save use one request shape with
>   `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.

#### D-06-09 — later save

> A save of a later version carries the `version` it read (≥ 1).

#### D-06-13

> - **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
>   Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
>   (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
>   the plan present, so the web shows the confirmed view without a second read.

#### D-06-14

> - **Decision:** A plan write checks, in this order: `404`/`403` (ADR-011) → the D40 range, before
>   any lock: `422 week_in_past` or `422 week_beyond_planning_range` → `assertOpen`:
>   `409 week_finalized` (ADR-014) → under the `goals` lock, each Goal that must be eligible:
>   `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write`. An
>   ineligible-Goal refusal names every ineligible Goal in `fieldErrors` `goals.<i>.goalId` with its
>   own code; the status and top-level `code` follow the first in request order.

#### D-06-15

> It counts every selected Goal of the caller's
> Workspace whatever its state (Completed, archived, of an archived Project), with its current
> priorities; the read refuses no Goal for its lifecycle.

#### D-06-16

> - **Decision:** A save whose only change is the order of the Focus Goals (BR-020 D41) carries the
>   `version` it read and is refused `409 stale_write` unless it equals the plan's Current version;
>   it rewrites positions only and leaves `version` unchanged, so `version` keeps naming the latest
>   stored version (ADR-012 One name). No second concurrency field; no ADR-012 amendment.
>   Accepted risk: any later save at the same version, a reorder or a substantive save, may
>   overwrite an order another tab saved at that version, with no `409`. Only the order is lost;
>   versions, Goals and Planned Attention never are.

#### D-06-17

> - **Decision:** A Goal is retained (exempt from the BR-022 eligibility refusal) only if it is in
>   the plan's Current version, read in the save's transaction. A Goal of an older version that was
>   dropped and is added again is newly added and refused if ineligible. A save checks `version`
>   against the Current version before the eligibility of its Goals: a stale `version` is
>   `409 stale_write` even when a Goal of the request is ineligible (story AC-3).

#### D-06-18

> - **Decision:** A save of a confirmed plan is its own operation, `PUT /focus/plans/{week}`
>   (`saveWeeklyPlan`), with the confirm's body shape (D-06-09) and `version` ≥ 1. It answers `200`
>   with the plan DTO (D-06-13) for a new version and for an order-only save. The first confirm
>   stays `POST /focus/plans/{week}` with `version` 0 and `201`, its tests unchanged.

#### D-06-25

> - **Decision:** After a successful `POST /focus/plans/{week}` the Weekly Focus page runs
>   `router.refresh()` in a transition and the server gate renders the confirmed view; the form stays
>   in Saving until the refresh lands. Amends D-06-13 ("without a second read") for this page only:
>   the response DTO is unchanged.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
>   and no copy of the current state. The client reads the resource again and shows the conflict.

#### Decision — Web

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
>   form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 Web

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
>   (ADR-013 → Unpaged lists).

#### Decision — one list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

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
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049).

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button.

#### EPIC-06 — Where the order lives

> - **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
>   change enables Save Changes, a hint says that no version will be created, and none is; the
>   read view keeps its version badge and time.

#### EPIC-06 — Validation

> - **Validation.** One field message, "Enter a whole number from 1 to 100.", while typing; the
>   Total is a live status; one line under the table says what blocks or qualifies the plan
>   (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
>   are `aria-disabled` when blocked.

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

## Existing code

Paths under `apps/web/src/`; `WTG` = `features/focus/components/week-tab-gate/`.

- `WTG/edit-plan-button.tsx` — inert `outline` Edit Plan (US-06-03-web C1), shown in
  `WTG/index.tsx` when `plan && canPlan`: gains its action.
- `WTG/index.tsx` (`WeekTabGate`) — reads the plan (`requireWeeklyPlan`) and eligible Goals only
  when `isCreate` (`requireEligibleGoals`): Edit needs them (Q1).
- `WTG/weekly-plan-view.tsx`, `plan-version-badges.tsx` — read view, `Current v{n}`, the
  `originalKept` line for `version > 1`, `inactiveHint`: AC-2/AC-3 as they are.
- `WTG/weekly-plan-create.tsx` + `hooks/use-weekly-plan-create.ts` — page-state switch,
  `useRereadHold(isOpen)`, Cancel → focus Create, refresh + `focusPageTitle` on unmount after a
  store: the model for the Edit switch.
- `WTG/plan-form.tsx` + `hooks/use-plan-form.ts` — rows start empty, `version: 0`,
  `postConfirmPlan`, label Confirm; refusal, week-refusal and failure branches; reorder
  (US-06-06-web): needs initial rows, `version`, retained IDs, submit label, the save request.
- `types.ts` `PlanRow.refusal`, `utils/plan-allocation.ts` (`refused` blocks),
  `WTG/goal-state-badge.tsx`, `utils/plan-goal-state.ts` — a retained inactive row must not
  block (AC-4).
- `requests/post-confirm-plan.ts` (`ConfirmPlanOutcome`), `utils/goal-refusals-of.ts`,
  `constants.ts` (`GOAL_REFUSAL_STATE`, `WEEK_REFUSAL_TEXT`) — reuse for the save outcome.
- `app/api/focus/plans/[week]/route.ts` — `POST` (`withSameOrigin`, `parseConfirmPlanBody`,
  `201` empty): add `PUT` beside it.
- `lib/api/confirm-weekly-plan.ts` (`withRefusedGoals`, expected codes), `lib/api/get-weekly-plan.ts`
  (`toRead`) — model for a `save-weekly-plan.ts` adapter on `SaveWeeklyPlanData['url']`.
- `hooks/use-stale-edit.ts`, `use-refresh-transition.ts`, `use-reread-hold.ts`,
  `use-error-toast.ts`, `lib/utils/focus-page-title.ts` — conflict, refresh, focus.
- `features/i18n/messages/en.json`, `uk.json` — `focus.plan.*`, `focus.plan.form.*` (confirm
  wording only): add the edit keys (R6).
- `packages/api-client/src/generated/types.gen.ts` — `SaveWeeklyPlanData` / `Errors` /
  `Responses` (`200` `WeeklyPlanResponseDto`).

Dependency `docs/stories/epic-06/US-06-07-api/spec.md` (APPROVED v3): `PUT /api/v1/focus/plans/{week}`,
body `{ version ≥ 1, goals }`; `200` plan DTO for vN+1, order-only and unchanged saves; errors
`400 validation_failed`, `401`, `403`, `404 goal_not_found`, `422 week_in_past` /
`week_beyond_planning_range`, `409 week_finalized`, `409 stale_write` (no `fieldErrors`; a
`version` other than Current, or no plan), `409 project_archived` / `goal_archived` /
`goal_completed` with `fieldErrors` `goals.<i>.goalId` for newly added Goals only. Vectors:
`weeklyPlanVectors`, no new set.

## Answered by the repository

- **R1 Which form?** The one `PlanForm` (README Plan form), seeded from the read: `goalId`,
  `name`, `project.name`, `plannedAttention` as text, in plan order. _(README; `get-weekly-plan.ts`)_
- **R2 When is Save Changes enabled?** Not blocked by `planAllocationOf` and the draft differs
  from the Current version. Substantive = Goal set or a parsed Planned value differs; else
  order-only if the ID sequence differs; else unchanged (`aria-disabled`, hint). Removing a Goal
  and adding it back with the same number is no change. The api stays authoritative (unchanged
  save `200`, no write). _(BR-020 D41; mockup `edit` note; api AC-2, AC-3)_
- **R3 What is a retained Goal?** One in the Current version the form opened with (D-06-17). Its
  row shows `GoalStateBadge` and the retained warning (R6), no tint, does not block; only
  non-retained refused rows count in `refused`. _(BR-022; mockup `planForm` `isRetained`)_
- **R4 Can a removed inactive Goal come back?** No: the Select lists only `eligibleGoals` not in
  the rows. _(README Plan form; story AC-4)_
- **R5 Expected of retained inactive Goals?** `useExpectedAttention` sends every row; the api
  counts any Goal state. _(D-06-15)_
- **R6 Copy** (mockup `weekly-focus.js` `planForm` and l.534–538, `en` / `uk`; numbers through
  `formatInteger`, ADR-020):
  - badge "Editing v{n}" / "Редагування v{n}";
  - line under the heading "Saving a change of goals or numbers creates version {next}; version
    {n} and the Original Plan stay as they are. A new order alone is saved without a new
    version." (uk at l.537);
  - submit "Save Changes" / "Зберегти зміни" (`save` icon);
  - hints "Nothing has changed yet." / "Ще нічого не змінено."; "Only the order changed. Saving it
    does not create a new version." / "Змінено лише порядок. Його збереження не створює нової
    версії.";
  - `over` and `needsReview` status lines with "save" for "confirm" (mockup `kind === 'edit'`);
  - retained row "No longer active. It can stay in the plan because it was already confirmed." /
    "Більше не активна. Може залишитися в плані, бо вже була підтверджена.";
  - conflict "This plan was changed somewhere else and now has a newer version. Your changes were
    not saved." / "Цей план змінено в іншому місці, і він має новішу версію. Ваші зміни не
    збережено."; button "Reload Current Plan" / "Завантажити поточний план" (`outline` `sm`,
    `refresh-cw`).
- **R7 Conflict state:** `role="alert"` warning above the actions; fields, Remove and the handle
  `disabled`; Save `aria-disabled`. _(mockup `conflict` note; US-06-06-web spec Out of scope)_
- **R8 Success feedback:** no toast; read view with Current vN + 1, the `originalKept` line,
  focus on the page title. _(FR-049; README No success notification; mockup `saved`)_
- **R9 Order-only result:** read view in the new order, same badge and `confirmedAt`, from the
  server read. _(README Where the order lives; api AC-2)_
- **R10 Ambiguous failure, `400`, `5xx`:** error toast `saveFailed`, values kept, no retry.
  _(ADR-016 §6; US-06-02-web C4; epic §9)_
- **R11 Newly added Goal refused (`409 goal_*`):** as US-06-04-web — rows marked from
  `fieldErrors`, focus on the first, eligible Goals re-read, draft kept, no toast. _(api AC-5)_
- **R12 Week refusals (`422`, `409 week_finalized`):** as US-06-04-web — error toast naming the
  reason, draft kept. _(`WEEK_REFUSAL_TEXT`; api AC-6)_
- **R13 Enter, Ctrl/Cmd+Enter:** `handleFormEnterKeyDown` is already on `PlanForm`. _(FR-051)_
- **R14 Edit Plan visibility:** only when `plan && canPlan`. _(US-06-03-web AC-5)_
- **R15 Leave guard:** US-06-08-web; Cancel asks nothing. _(FR-050; story Notes)_
- **R16 Re-read hold:** `useRereadHold` while Edit is open (D-05-19), as Create.
- **R17 Manual-only parts:** the 320 px layout of the edit form is deferred to US-06-16-ops;
  every AC has a jsdom test. _(stage contract → Manual checks; D-06-01 item 5)_

## Questions for the human

### Q1 [bff] — blocking

- **Question:** The form's Add a goal Select needs the eligible Goals. Today the gate reads them
  only when the week has no plan (US-06-02-web C1). Where are they read for Edit?
- **Why it matters:** an extra gate read on every confirmed plannable week vs a new BFF `GET`
  with a loading state (ADR-019 one list, one place); what a failed read shows.
- **Options:** (a) the gate also reads them when a plan exists and `canPlan`, passed as props; a
  failed read shows `WeekLoadError` as Create does; (b) as (a), but a failed read keeps the read
  view and leaves only Edit Plan out; (c) a BFF `GET` read when Edit opens.
- **Recommended:** (a) — one place, the same helper, no new route.

### Q2 [navigation] — blocking

- **Question:** After `200`, does the page re-read from the server (`router.refresh()` in a
  transition, form in Saving until it lands, then the focus on the page title), as D-06-25 decided
  for the confirm only, or render the `200` body (D-06-13 "without a second read")?
- **Why it matters:** the badges, time and Edit Plan come from the server gate; D-06-25 is scoped
  to the confirm.
- **Recommended:** refresh, as D-06-25 (extend its Affects to US-06-07-web); the BFF `PUT`
  answers `200` with no body, as the `POST` answers `201`.

### Q3 [states] — blocking

- **Question:** Conflict details (README Conflict, ADR-012 → Web): (a) is the page re-read at once
  on the `409` (the "invalidate" of ADR-012), while the form keeps the warning? (b) Reload Current
  Plan: closes the form and shows the read view of the new Current version — where does the focus
  go? (c) Does Cancel stay enabled, and Add a goal disabled? (d) An order-only save refused
  stale (D-06-16) gets the same state?
- **Why it matters:** AC-5 tests, the focus target, and whether Cancel returns to a stale read view.
- **Recommended:** (a) yes, `router.refresh()` at once, the form stays mounted with the warning;
  (b) Reload closes the form (refreshing again if the first refresh is still pending), focus on
  the page title; (c) Cancel enabled, Add a goal disabled with the fields; (d) yes.

### Q4 [copy] — non-blocking

- **Question:** The mockup has "save" variants for the `over` and `needsReview` lines only; the
  `refused` status line and the refused-row text still say "to confirm the plan". In Edit?
- **Recommended:** "save" variants: "{count} goal(s) can no longer be planned. Remove or replace
  it/them to save the plan." / "…Вилучіть або замініть, щоб зберегти план."; row "No longer
  active. Remove it or replace it to save the plan." / "Більше не активна. Вилучіть або замініть
  її, щоб зберегти план."

### Q5 [states] — non-blocking

- **Question:** Is Edit page state (as Create), or in the URL? Cancel: back to the read view with
  the focus on Edit Plan?
- **Recommended:** page state (README Tabs puts only `week` and `tab` in the URL; WF-AC-16 draft
  UI-only); Cancel → read view, focus on Edit Plan, as Create's Cancel focuses Create.

## Needs an ADR

None.

## Drift

- Epic §7 state 10 "Confirmation feedback" vs BRD FR-049 — the BRD wins; README No success
  notification settles it (focus on the page title, no toast).
- D-06-13 "without a second read" vs D-06-25 (confirm only) — open for the save → Q2.

## Mockups (web)

- `docs/design/mockups/epic-06-weekly-focus/08-plan-confirmed.html` — states `edit` (unchanged),
  `edit-changed`, `edit-reordered` (order only), `saved` (Current v2), `inactive` and
  `edit-inactive` (retained completed Goal), `conflict`, `future-confirmed`; their notes.
- `docs/design/mockups/epic-06-weekly-focus/weekly-focus.js` — `planForm` (l.265–406: `retained`,
  `unchanged`, `orderOnly`, `conflict`, submit label/icon), edit section (l.534–539).
