---
artifact_type: context
story: US-03-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T21:28:31Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-08-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 6e8712bb30ba }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 692015888890 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-08-web — Context

## Story in one line

Goal Details gains **Mark as Completed** (primary, only for an Active, non-archived Goal at 100%
of an Active Project) behind a confirmation dialog, and **Reopen Goal** (immediate, no
confirmation) on a Completed Goal, both through new BFF `POST` routes to the delivered
US-03-08-api endpoints; the page is re-read after each call and a success shows only the changed
status (FR-049). It extends the Archive / Restore machinery US-03-07-web built on the same page.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### FR-019

> - **Acceptance criteria:** Mark as Completed visible only at 100% for an eligible Active Goal and requires confirmation; Reopen keeps progress and creates no event.

#### FR-049 — failure

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

#### FR-049 — toast lifetime

> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.2 rules 3–8

> 3. Progress reaching 100% does **not** automatically set status to `Completed`.
> 4. An Active Goal may remain at 100% indefinitely if completion is not confirmed.
> 5. A separate **Mark as Completed** action is available only for an eligible Active Goal at 100%; it opens a confirmation dialog.
> 6. Confirming completion changes status to `Completed` and preserves progress and history.
> 7. A Completed Goal's progress is locked. The user must **Reopen Goal** before updating progress.
> 8. Reopen changes status to `Active` without resetting progress, including when progress is 100%.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### §3.2 Reopen route

> - Restore and Reopen operate on `/goals/[id]`; neither requires a new route.

#### GF-05 steps 3–4

> 3. Show confirmation; Cancel leaves status Active at 100%.
> 4. Confirm changes status to Completed; progress and history are preserved.

#### GF-06 steps 3–4

> 3. Status changes to Active, progress stays unchanged (including 100%).
> 4. The Active status is the confirmation; no success notification is shown (BRD FR-049). Subsequent Contributions/progress updates are subject to normal Active Goal rules.

#### GOAL-AC-22

> - **GOAL-AC-22:** Progress reaching 100% does not automatically complete the Goal.

#### GOAL-AC-23

> - **GOAL-AC-23:** Mark as Completed is available only to an eligible Active Goal at 100% and requires confirmation.

#### GOAL-AC-24

> - **GOAL-AC-24:** Canceling completion leaves the Goal Active at 100%.

#### GOAL-AC-25

> - **GOAL-AC-25:** Completed Goals block progress changes and new Contributions until Reopen.

#### GOAL-AC-26

> - **GOAL-AC-26:** Reopen changes Completed to Active without resetting progress or deleting history.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### GOAL-AC-43

> - **GOAL-AC-43:** Canceling any confirmation dialog causes no state change.

#### §6 additional reviewed state

> **Additional reviewed state:** Reopen Success on `/goals/[id]`, showing Active status with retained progress (including 100%); no success notification (BRD FR-049). It may be delivered as a variant of the Goal Details state rather than a separate route.

#### §6.1 correction 4

> 4. Completed Goal metadata editing navigates to `/goals/[id]/edit`, rather than editing inline on Details.

#### §7 fresh data

> - **Fresh data after mutations:** the Goals List and Goal Details are read on the server (ADR-019) and show the saved state after every mutation; views read with TanStack Query invalidate their affected queries.

#### Carried over — dialogs

> - **Dialogs** (NFR-005): the focus rules of `docs/design/README.md` → Dialogs are covered by tests for Archive Project and Unsaved Changes, and apply to the Goal dialogs.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-016-idempotent-mutations.md

#### §4 — target state

> - A transition whose target state is already reached is a **success**: `200` with the current resource, no change, no `version` increment, no outbox event or other side effect. This holds for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).
> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation in a finalized week) stays a `409` with the resource's own code.

#### §6 — no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays open with the entered values and shows the error; the queries of the affected resource are invalidated so the user sees the authoritative state; the user repeats the action. The repeat is safe by rules 1–5.
> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a convenience, not the protection.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — payload-free transitions

> - **State transitions without a payload** (archive, restore, complete, reopen) do not take `version`. Their conditional write checks the state they start from (`WHERE … AND archived_at IS NULL`) and increments `version`. A transition whose target state is already reached is a success with the current resource and no change; one that is not allowed from the current state is a `409` with the resource's own code, named in that story's spec (ADR-016 §4; amended 2026-11-25).

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what is tested

> - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-003-react-compiler.md

#### Decision 3

> - no manual memoization for render performance;

### docs/stories/epic-03/decisions.md

#### D-03-08 (2) — inert page behind a dialog

> (2) The Radix modal behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.

#### D-03-15 — Goal response shape

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean, progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`.

#### D-03-17 — details shape

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract. `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete, Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends D-03-15's "a read story adds what its screen needs".

#### D-03-25 — refusal order

> - **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete, Reopen, Restore Goal) and that several refusals apply to answers, in this order: `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) → `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent). The Project's code comes first because recovery is "Restore Project, then Restore Goal" (BR-011).

#### D-03-27 — target-state repeat under an archived Project

> - **Decision:** A Goal transition whose target state is already reached answers `200` with the current Goal and no effect (no change, no `version` increment, no history entry) even when its Project is archived: Archive of an archived Goal, Restore of a non-archived Goal, and likewise Complete of a Completed and Reopen of an Active Goal. The D-03-25 order (`project_archived` first) applies only to a transition that would change the Goal (NFR-003 D30, ADR-016 §4; BRD wins over an epic decision).

#### D-03-28 — `409 project_archived` on Goal Details

> - **Decision:** When a Goal transition on Goal Details (Archive, Restore Goal, and likewise Mark as Completed and Reopen) answers `409 project_archived` because the Project was archived after the page loaded, the web tells it apart from other failures: the page is re-read, a `warning` toast says the Project was archived so the Goal was not changed (wording as Edit's `projectArchivedNotSaved`), and no "try again" is shown. A confirmation dialog closes and the focus goes to the page title; an immediate action keeps the focus on its (now disabled) control, or the page title when the control is gone. The re-read page's banner says what to do next. The BFF adapter lists `[409, 'project_archived']` as expected (pattern 07).

#### D-03-29 — target-state repeat on an archived Goal

> - **Decision:** Complete of a Goal that is already Completed and Reopen of a Goal that is already Active answer `200` with the current Goal and no effect (no change, no `version` increment, no history entry) also when the Goal itself is archived, and whether or not its Project is archived. `409 goal_archived` (and `409 project_archived` before it, D-03-25) applies only to a Complete or Reopen that would change the Goal. Same rule as Archive and Restore (D-03-27).

#### D-03-05 — progress out of scope

> - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.

#### D-03-01 item 5 — dialog focus rules

> 5. **Dialog focus rules** (NFR-005, D39): covered by tests for Archive Project and Unsaved Changes; folded into item 4's story, as the owner allowed; they apply to the Goal dialogs → US-00-15-web.

#### D-03-11 — focus ring

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`); `--ring` no longer follows `--primary`, which stays `#c2410c`.

#### D-03-30 — the Goal's own state code on Goal Details

> - **Decision:** When Mark as Completed or Reopen on Goal Details answers a `409` with the Goal's
>   own state code because the Goal changed after the page loaded — `goal_archived` (Complete,
>   Reopen) or `goal_progress_below_100` (Complete) — the web handles it like D-03-28: the BFF
>   adapter lists those codes as expected (pattern 07), the page is re-read, a confirmation dialog
>   closes with the focus on the page title, an immediate action keeps the D-03-28 focus rule, and
>   one `warning` toast says the Goal changed elsewhere so it was not changed, with no "try again".
>   The re-read page shows what can be done now.

### docs/design/README.md

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`; icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control; Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is shown inside its dialog. A banner reports a lasting state of the page and may carry one link under its text; a state block (icon, title, text, optional action) replaces the content for Empty and load Error, and skeleton rows for Loading.

#### Foundations — Goal status badges

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue `badge-warning` with a clock icon.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no horizontal page scroll at 320 px on any screen.

#### EPIC-03 — Details (sections and actions)

> Sections: Details (Project as a link, Description, Priority, Status, Deadline), Progress (the value only; the hint for 100% and for a locked Completed Goal) and an empty Contributions section — EPIC-04 fills Contributions, EPIC-05 adds Update Progress and the Progress History; no tabs, no Activity feed (§6.1 correction 8). Actions: Active — Edit and Archive, plus Mark as Completed (primary) only at 100% (BRD FR-019); Completed — Reopen Goal, Edit, Archive, all `outline`; Archived — Restore Goal (primary) only.

#### EPIC-03 — Dialogs

> - **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a list; a failure is shown inside the dialog. Archive never looks like Delete (§6.1 correction 7). Reopen and Restore run at once, with no confirmation and no success notification: the changed status is the confirmation (BRD FR-049).

#### EPIC-03 — Archived parent

> - **Archived parent.** Project archived: a warning banner that names the Project, with the link "Go to the project", and no actions. Goal and Project archived: the banner gives the order (Project first), and Restore Goal stays visible but disabled.

## Existing code

Paths under `apps/web/src/` unless stated.

- **Dependency contract** (US-03-08-api; later stages read its `spec.md` whole):
  `POST /api/v1/goals/{id}/complete` and `/reopen`, `CompleteGoalData` / `ReopenGoalData` in
  `packages/api-client/src/generated/types.gen.ts`. No body, no `version`. `200` = the D-03-17
  details shape, also for a target-state repeat (D-03-27, D-03-29). `409`: Complete
  `project_archived` → `goal_archived` → `goal_progress_below_100`; Reopen `project_archived` →
  `goal_archived`. Also `403 forbidden`, `404 goal_not_found`, `400` malformed id, `401
session_invalid` / `session_expired`. No shared vectors.
- `lib/api/call-goal-transition.ts` `callGoalTransition(id, path)`: reuse for new
  `complete-goal.ts` / `reopen-goal.ts` adapters shaped like `archive-goal.ts`
  (`PATH … satisfies CompleteGoalData['url']`). `expected` lists only the 401s and
  `[409,'project_archived']`; any other code is `unexpected` (`lib/api/errors.ts` `apiFailure`).
- `app/api/goals/[id]/archive/route.ts` (+ `route.spec.ts`), `/restore`: template for
  `/complete` and `/reopen` — `withSameOrigin` (pattern 11), body never read, `{ id }` on 200,
  `sessionFailureResponse` otherwise.
- `features/goals/requests/post-goal-transition.ts` `postGoalTransition(id, action,
redirectIfEnded)`: browser request, URL from `action`; outcomes `done` / `project_archived` /
  `session_ended` / `unexpected`.
- `features/goals/types.ts`: `GoalTransition = 'archive' | 'restore'` (widen),
  `GoalTransitionOutcome`, `PendingGoalCall`.
- `features/goals/hooks/use-goal-state.ts` `useGoalState({ id, archived })`: dialog state, a
  synchronous double-press lock held until the re-read ends, `router.refresh()` inside a
  transition (`apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`),
  the outcome judged once on the edge where the re-read ends, Activity cleanup, toasts through
  `showErrorToast` / `dismissErrorToast`. It judges by `archived` only; Complete / Reopen need
  `status`.
- `features/goals/components/goal-state-actions.tsx` `GoalStateActions`: Archive (`outline`) /
  Restore Goal (primary, `keepFocus`, `isLoading`, disabled with `aria-describedby`
  `GOAL_BANNER_ID` under an archived Project); always mounted so a call survives the re-read.
- `features/goals/components/archive-goal-dialog.tsx`: template for the completion dialog —
  `ConfirmDialog`, `.consequence-list`, destructive `Banner` inside on error, Cancel `keepFocus`.
- `components/ui/confirm-dialog.tsx` `ConfirmDialog`: Radix modal, focus on the first control
  (Cancel) at open; while `isBusy`, Escape and an outside click do not close it.
- `features/goals/components/goal-details.tsx` `GoalDetails`: header actions are `GoalEditLink`
  then `GoalStateActions`; status and Archived badges.
- `features/goals/utils/goal-view-state.ts`: `progressHint` (`'locked'` for Completed, `'at-max'`
  for an open Goal at 100%, rendered by `GoalProgress`), `bannerKind`, `isGoalEditable`.
- `features/goals/components/goal-status-badge.tsx`: the Completed badge exists.
- `lib/utils/focus-page-title.ts` `focusPageTitle()`: the one way to land on the title (09a).
- `components/ui/button.tsx` `Button` (`isLoading`, `keepFocus`, variants).
- `features/i18n` `formatPercent(locale, n)`: the percent in the dialog bullet (ADR-020).
- `features/i18n/messages/{en,uk}.json` `goals.details`: `statusCompleted`, `progressLocked`,
  `progressAtMax`, `archiveProjectArchived` / `restoreProjectArchived` (pattern for the new
  toasts), `projectArchivedNotSaved`; `errors.unexpected`.
- `lib/api/get-goal.ts` `Goal`, `isGoalBody`: `status`, `progress`, `archived`, `project.archived`.

## Answered by the repository

- **R1 — When is Mark as Completed shown?** `status = active`, `progress = 100`, Goal and Project
  not archived; never otherwise. _BR-010, BR-011, README Details / Archived parent._
- **R2 — When is Reopen Goal shown?** `status = completed`, Goal and Project not archived; an
  archived Goal shows Restore only; an archived Project, no actions. _README Details / Archived
  parent, epic §2.4._
- **R3 — Order and variants of the actions.** Active at 100%: Mark as Completed (primary,
  `circle-check`), Edit, Archive. Completed: Reopen Goal (`rotate-ccw`), Edit, Archive, all
  `outline`. The lifecycle action renders before Edit. _README Details, mockup 09._
- **R4 — A URL dialog?** No: a confirmation stays local state. _Pattern 03, mockup 09 note._
- **R5 — Focus after a successful Complete.** The dialog closes, the focus goes to the page title
  (Mark as Completed is gone). _Story AC-2, README Dialogs, 09a._
- **R6 — Focus after a successful Reopen.** Reopen Goal is gone → page title, as Restore does.
  _09a, `use-goal-state.ts`._
- **R7 — Reopen failure.** Destructive toast `errors.unexpected`; the Goal stays Completed.
  _Story AC-4, mockup 09 "Reopen error", FR-049._
- **R8 — Completion failure.** Destructive `Banner` inside the open dialog, "Couldn't mark the
  goal as completed. Try again." / "Не вдалося позначити ціль виконаною. Спробуйте ще раз."; the
  dialog stays open while the re-read still shows the Goal completable (archive precedent).
  _README Dialogs, mockup 09, ADR-016 §6._
- **R9 — `409 project_archived`.** Re-read, `warning` toast, no "try again"; Complete: the dialog
  closes, focus to the title; Reopen: the control is gone → title. _D-03-28._
- **R10 — Double press, pending.** Button `isLoading`; the hook's synchronous lock until the
  re-read ends; Cancel disabled and Escape / outside click ignored while busy. _AC-5, ADR-016 §6,
  `use-goal-state.ts`, `ConfirmDialog`._
- **R11 — A repeat that finds the target state.** `200` from the api; the web shows the re-read
  state. _D-03-27, D-03-29._
- **R12 — `en` / `uk` copy.** From mockup 09: "Mark as Completed" / "Позначити виконаною",
  "Reopen Goal" / "Відкрити знову"; dialog title "Mark this goal as completed?" / "Позначити цю
  ціль виконаною?", intro "“{name}” will be marked as completed." / "Ціль «{name}» буде
  позначено виконаною.", four bullets (progress stays at {percent} and is locked; no
  contributions or progress until reopened; stays in the current Weekly Focus until the plan is
  changed there; nothing is deleted, reopen any time), confirm "Mark as Completed". _Mockup 09
  `dialog.complete`._
- **R13 — Completed state.** The `progressLocked` hint exists; Edit stays for a Completed Goal
  (`isGoalEditable`) and opens `/goals/[id]/edit`. _§6.1 correction 4._
- **R14 — Freshness.** Goal Details is a server read; `router.refresh()` after each call, no
  TanStack cache of the Goal. _Epic §7, module map `goals` web line._
- **R15 — Progress control or Progress Event.** None: EPIC-05. _D-03-05._

## Questions for the human

### Q1 [bff] — blocking

- **Question:** Complete can be refused with `409 goal_archived` (Goal archived in another tab) or
  `409 goal_progress_below_100` (progress lowered elsewhere, from EPIC-05 on), Reopen with
  `409 goal_archived`. D-03-28 covers only `project_archived`. Today `callGoalTransition` maps
  both to `unexpected`. How does Goal Details show them?
- **Why it matters:** as `unexpected`, the re-read page no longer offers Mark as Completed, yet the
  archive precedent would keep the dialog open with "Try again" while the re-read shows the Goal
  still Active — a retry gets the same `409`. It decides the BFF `expected` list, the outcome
  kinds, the dialog close rule and new strings.
- **Recommended:** list `[409,'goal_archived']` and `[409,'goal_progress_below_100']` as expected;
  treat them like D-03-28: re-read, close the dialog (focus to title) or keep the focus rule of an
  immediate action, and show one `warning` toast "The goal changed elsewhere, so it wasn't
  {completed|reopened}." with no "try again" (`uk` drafted at CLARIFICATION like Q2); the
  re-read page shows what is possible now.

### Q2 [copy] — non-blocking

- **Question:** D-03-28 needs the `warning` toasts for Complete and Reopen refused by an archived
  Project. Wording?
- **Why it matters:** new `en` / `uk` keys.
- **Recommended:** follow `archiveProjectArchived` / `restoreProjectArchived`:
  `completeProjectArchived` "This goal's project was archived, so the goal wasn't marked as
  completed." / "Проєкт цієї цілі заархівували, тому ціль не позначено виконаною.";
  `reopenProjectArchived` "This goal's project was archived, so the goal wasn't reopened." /
  "Проєкт цієї цілі заархівували, тому ціль не відкрито знову."

### Q3 [acceptance] — non-blocking

- **Question:** No UI sets progress before EPIC-05 (story Notes). How does the human reach a Goal
  at 100% at `HUMAN_ACCEPTANCE`?
- **Why it matters:** AC-1, AC-2 and AC-4 are otherwise only proven by specs with mocked reads.
- **Recommended:** the implementor records in `implementation.md` one SQL statement for the local
  dev database (`UPDATE app.goals SET progress = 100 WHERE id = '<id>'`), run by the human on a
  Goal of their own; specs stay on mocked reads. No seed script or test-only endpoint is added.

## Needs an ADR

None.

## Drift

None. AC-1 "of an Active Project" follows BR-011 / epic §2.4; the epic's GF-05 "Cancel leaves
status Active at 100%" and story AC-2 agree.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/09-goal-details.html` (data and copy in `goals.js` and the
  inline script): states **Active at 100%** (Mark as Completed primary, `at-max` hint),
  **Completion dialog**, **Completing** (pending), **Completion error** (banner in the dialog),
  **Completed** (Reopen Goal / Edit / Archive outline, locked hint), **Reopening** (pending),
  **Reopened** (Active at 100%, Mark as Completed offered again), **Reopen error** (toast,
  `errors.unexpected`); for contrast **Project archived** and **Goal and Project archived** (no
  lifecycle action).
