---
artifact_type: specification
story: US-04-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T16:11:30Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-04/US-04-12-web/story.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
risk: normal
---

# US-04-12-web — Add a Contribution from Goal Details

## Summary

The Contributions section of Goal Details (`/[locale]/goals/[id]`) gets an `outline` **Add
Contribution** in its heading. It opens the List's Add dialog with this Goal fixed as text. A save
closes the dialog and the section re-reads. A Completed Goal shows a muted "Reopen" line instead
of the button; an archived Goal or Project shows neither. Only the web changes: the api contract
is US-04-04-api plus its repeat (US-04-16-api).

## Acceptance criteria

- **AC-1** Given an Active, non-archived Goal of a non-archived Project and today read from the
  api, then the section heading has an `outline` Add Contribution (plus icon). It appears in the
  section's browser Loading, Empty, Error and populated states. It opens the Add dialog, where:
  the Goal is text (Goal name, Project under it) that cannot be changed; Date is today; the focus
  is on Hours. When today is unreadable, there is no button. _(CF-02, CON-AC-01, epic §5, §6,
  D-04-05, D-04-08, C3, R5, R9)_
- **AC-2** Given the dialog was just opened, when it is closed by Esc, an outside click or the
  close control with nothing entered, then it closes without a question: the fixed Goal and
  today's Date are the opening values. With changed values it asks Stay on Page / Discard
  Changes. Cancel never asks. _(FR-050, D35, R6)_
- **AC-3** Given a valid save (`201`, or `200` for a repeat), then the dialog closes and Goal
  Details stays. The section's total, count and entries re-read. The focus returns to Add
  Contribution. No toast, no saved-status line, no URL change. _(CF-02, FR-022, FR-049,
  CON-AC-11, D-04-09, D-04-24, C2, R4, R15)_
- **AC-4** Given a Completed Goal, with neither the Goal nor its Project archived, then there is
  no Add Contribution. One muted line with a lock icon sits under the section heading, in every
  state of the section. Given an archived Goal or Project, there is neither button nor line. The
  entries stay listed in both cases. _(BR-010, BR-011, CON-AC-15, CON-AC-16, epic §3, R10, R11)_
- **AC-5** Given the rest of the dialog, then it behaves as on the List, at 320 px too. That
  covers: validation, refused dates under Date, the in-dialog failure banner (values and
  `requestId` kept), the daily-total warning, Enter, and Unsaved Changes on leaving the page.
  _(FR-022, FR-050, FR-051, BR-012, BR-013, CON-AC-06, 07, 09, 10, D-04-27, D-04-28, NFR-006,
  R14)_
- **AC-6** Given the save refuses the Goal (`goal_completed`, `goal_archived`,
  `project_archived`, `goal_not_found`, `forbidden`), then:
  - `contributions.form.goalUnavailable` shows under the fixed Goal, the focus moves to the
    fixed Goal and the values are kept.
  - The Goal stays fixed and Save stays enabled: a repeat sends the same Goal and gets the same
    refusal.
  - The page re-reads behind the open dialog (`router.refresh()`).
  - After the dialog closes, the section shows its new state. The focus goes to the page title
    when Add Contribution is gone.

  _(D-04-20, CON-AC-15, CON-AC-16, NFR-005 Dialogs, C1)_

## Out of scope

- A saved-status line on Goal Details (C2; D-04-09 is List-only), so CON-AC-11's second sentence
  is not met here.
- Changes to the List's dialog behavior, the api, the BFF route or `lib/api`.
- BR-014 (cont., D24) — Edit and Delete: later EPIC-04 stories.
- The EPIC-03 banners of an archived Goal or Project stay as built (R11).
- The real-browser keyboard and 320 px checks: manual at `HUMAN_ACCEPTANCE` (R16; ADR-021 is
  Proposed).

## Design — web

### Route

- `app/[locale]/(protected)/goals/[id]/page.tsx` stays unchanged. The work sits in the
  `contributions` slot (D-04-29).
- The dialog is local `FormDialog` state, with no route and no URL change (epic §5, pattern 03,
  R3).
- `GoalContributionsGate` reads `requireGoal(locale, id)` and `requireToday(locale)` in
  parallel. `requireGoal` reuses the page's `cache(getGoal)` read (R1).
- The only re-read is on a Goal refusal: `router.refresh()` in `startTransition`, as built. It
  keeps client state such as `useState`
  (`01-app/03-api-reference/04-functions/use-router.md` → `router.refresh()`).
- When `requireGoal` returns `null` in the section gate, there is no button and no line. The
  outer gate's `notFound()` / `forbidden()` stay as built (`04-functions/not-found.md`,
  `forbidden.md`).

### Components

Files are under `features/contributions/` unless noted. Roles follow pattern 08.

- `features/goals/index.ts`: also export `requireGoal`. contributions → goals is allowed; goals
  never imports contributions (D-04-29).
- `goal-contributions.tsx`: wraps its `<Suspense>` in the new owner, which stays mounted across
  every re-read (R2, pattern 03).
- **new** `goal-add-contribution.tsx` (client): the owner, a `FormDialog` around `children` and
  `dialog`. It has **no** `SavedContributionContext` (C2).
- `goal-contributions-gate.tsx`: renders the view with `action`, plus the dialog. **The dialog
  is rendered whatever the Goal's state**, so the refresh after a refusal never unmounts the open
  form (as `ContributionFormGate`). `action` comes from `goalAddState`:
  - `add` → the trigger;
  - `completed` → the Completed line;
  - `none` → `null`.
- **new** `utils/goal-add-state.ts`:
  `goalAddState(goal: GoalRead, today: string | null): 'add' | 'completed' | 'none'`. Goal or
  Project archived → `none`; else Completed → `completed`; else today `null` → `none`; else
  `add`.
- **new** `goal-contribution-dialog.tsx` (client):
  `({ form: GoalContributionFormData | null })`. It renders `ContributionForm` with `fixedGoal`
  only while open, and reports no saved entry. `null` (Goal or today unreadable) is never opened,
  because there is no trigger.
- `add-contribution-trigger.tsx`: takes an optional `variant` (`default` for the List). Here:
  `outline`, `w-full xs:w-auto` (R12).
- `goal-contributions-view.tsx`: takes an optional `action: ReactNode` and gives it to the frame
  in **every** state. There is one frame in one tree position: Loading renders the skeleton
  **body** inside it. The trigger therefore never remounts and the opener stays connected
  (AC-3 focus).
- `goal-contributions-frame.tsx`: takes an optional `action` in the heading row (already
  `flex flex-wrap … justify-between`). The Completed line sits under that row.
- `goal-contributions-skeleton.tsx`: split into a body (used in the view's frame) and frame +
  body. Frame + body is the server `<Suspense>` fallback, with no action, because today is not
  read yet (C3).
- **new** `goal-contribution-locked.tsx`: the muted line, styled like `progressLocked` in
  `goal-progress.tsx` (`Lock` `aria-hidden`). That class set would then appear twice; the plan
  decides whether it moves to `components.css` (pattern 09).
- `contribution-form.tsx`: with `fixedGoal`, it renders the fixed-Goal box instead of the Goal
  `Select`.
- `hooks/use-contribution-form.ts`: takes `fixedGoal?: FixedGoal` and
  `onSaved?: (saved: SavedContribution | null) => void`. It no longer calls
  `useSavedContribution`.
- `add-contribution-dialog.tsx` (List): reads `useSavedContribution()` and passes
  `onSaved={report}`. List behavior is unchanged, and the hook still throws without its Provider
  (pattern 05).
- `types.ts`:
  - `FixedGoal = { id: string; name: string; projectName: string }`
  - `GoalContributionFormData = { today: string; goal: FixedGoal }`

Reused as built: `FormDialog*`, `Button`, `DatePicker`, `DescriptionField`, `DayTotalWarning`,
`Banner`, `restoreFocus` (opener, else `main h1`), `postCreateContribution`,
`handleFormEnterKeyDown`, `useUnsavedChangesGuard(…, 'dialog')`.

### Form

- **Fields:** Goal (fixed text), Date, Hours, Minutes, Note. The schema is the same
  `contributionFormSchema`. No new rule and no new vector set (US-04-16-api: none).
- **Fixed Goal:**
  - Label: `contributions.form.goal`, a `p` with an id.
  - Box: `role="group"`, `aria-labelledby` the label; `rounded-md bg-muted px-3 py-2 text-sm
min-h-10`; `tabIndex={-1}`, so it is not a Tab stop and Enter skips it, but it can take the
    focus.
  - Inside the box: a `Target` icon (`aria-hidden`), the Goal name (`wrap-anywhere`), and under
    it the Project name (`text-xs text-muted-foreground wrap-anywhere`).
  - No "can't be changed" line (Edit's, R9).
- **Defaults:** `goalId = fixedGoal.id`, `date = today`, the rest empty. The BFF body is
  unchanged.
- **`hasChanges`:** compared with the opening values. That means `goalId !== openingGoalId`
  (`''` on the List, `fixedGoal.id` here), `date !== today`, or any of Hours, Minutes or Note
  filled (R6).
- **Focus on open:** `focusFirstField` lands on Hours. The box is not an input, and the
  DatePicker trigger is not a `combobox` (R5).
- **Goal refusal:**
  - `goalUnavailable` shows under the box, referenced by the box's `aria-describedby`. No
    `role="alert"` (pattern 10a).
  - The focus moves to the box, then `router.refresh()` runs.
  - In fixed mode the `isRefusedGoalGone` reset never applies. `goalId` stays `fixedGoal.id`, so
    a repeat sends the same Goal (C1).
- **Submit, as built:**
  - One `requestId` per opening, kept on retry (ADR-016 §3).
  - `201` and `200` both count as `created` (D-04-24).
  - `onSettled` invalidates `['contributions']`. That covers the section's `total` and `latest`
    keys (ADR-019, R4).
  - Then `onSaved?.(saved)` runs, then `close()`.

### UI states

- **Server fallback** (today not yet read): the frame + skeleton, no action.
- **Loading, Empty, Error, populated:** as built (US-04-11-web), plus `action` in the heading
  row.
- **Today unreadable:** the section Error as built, no trigger (C3).
- **Dialog Saving:** Save `isLoading`; Cancel and close disabled; Esc and an outside click do
  nothing.
- **Dialog validation, refused date, failure and warning:** as on the List (AC-5).
- **Goal refused:** AC-6.
- **Success:** the dialog closes and the section re-reads in place (TanStack keeps the data while
  refetching). The focus goes to the trigger.

### Design

- **Mockup `07-goal-details.html`:** the states Add Contribution (goal preselected), Completed
  goal, No contributions, Active with contributions, Archived goal and Project archived. The
  dialog states come from `06-add-contribution.html`. The fixed-Goal markup is
  `contributions.js` → `form({ goalLocked: true })`.
- **Design README:**
  - EPIC-04 → From Goal Details: `outline`; the Goal as text; the Completed line; neither when
    archived.
  - EPIC-04 → Form dialog: `max-w-lg`; 16 px below 360 px; Cancel left of the primary.
  - Foundations → Actions: the page's primary stays Mark as Completed.
  - Foundations → Messages: no success toast.
  - Foundations → Mobile.
- **Tokens:** none new.

### Strings

- New: `contributions.goalSection.completedLocked`
  - en "A completed goal takes no new contributions. Reopen the goal to add one."
  - uk "До виконаної цілі не можна додавати нові внески. Відкрийте ціль знову, щоб додати внесок."
- Reused:
  - `contributions.add.action`: the trigger and the dialog title.
  - `contributions.form.goal`: the fixed-Goal label.
  - `contributions.form.goalUnavailable` (C1).
  - The other `contributions.form.*` keys.

### BFF and data

- `requireGoal` (server, cached):
  - Reads `status`, `archived`, `name` and `project.{name,archived}`.
  - These feed `goalAddState` and `FixedGoal`.
  - Only display data reaches the client.
- `requireToday` (server, preloaded): the default Date, the DatePicker `max` and the trigger
  condition (D-04-08, ADR-014 → Web).
- BFF `POST /api/contributions` is unchanged:
  - Body: `{ goalId, date, durationMinutes, note, requestId }`.
  - `201` / `200` → `created`.
  - Refusal codes → `fieldErrors.goalId` / `fieldErrors.date`.
  - Any other failure → the banner.
  - Session end → `useSessionEndedRedirect`, as built (pattern 07).
- BFF `GET /api/contributions/total` and `/latest`: unchanged, re-read by the invalidation.

### Accessibility

- **Keyboard path:** trigger → dialog (focus on Hours) → Minutes → Note → Cancel → Add
  Contribution → close. Date comes before Hours; the box is not a Tab stop. The focus is trapped
  in the Radix modal.
- **Focus on close:** back to the trigger, or to the page title (`main h1`, `tabIndex=-1`) when
  the trigger is gone (NFR-005, pattern 09a).
- **Not color alone:** the Completed line is text plus an `aria-hidden` icon. The error under the
  box is text, announced by the focus move.
- **320 px:** the trigger is `w-full` below `xs`. The dialog fills the width with a 16 px margin
  and scrolls inside (NFR-006, the mobile gate).

## Tests (for the plan's matrix)

- AC-1, AC-4 — unit `goal-add-state`: every combination of status, archived, Project archived and
  today `null`.
- AC-1, AC-4 — component: the view and the gate.
  - The `outline` trigger by role and name in Loading, Empty, Error and populated.
  - No trigger when today is `null`.
  - The Completed line and no button for a Completed Goal; neither when archived.
  - The dialog is always rendered.
- AC-1 — component: the fixed `ContributionForm`.
  - The Goal text with its Project; no Goal combobox.
  - Date is today; the focus starts on Hours.
  - The dialog checks of pattern 12.
- AC-2 — hook in fixed mode: an untouched dismiss asks nothing; a changed field asks.
- AC-3 — component (owner + fixed form):
  - `201` and `200` close the dialog.
  - `['contributions']` is invalidated.
  - The focus returns to the trigger.
  - No toast; no `SavedContributionContext` needed.
- AC-5 — the existing List specs (`add-contribution`, `contribution-saved-*`,
  `use-contribution-form*`) stay green after the `onSaved` move.
- AC-6 — hook + component, for each refusal code:
  - `goalUnavailable` under the box, and the focus on the box.
  - `router.refresh` is called; the values and `goalId` are kept.
  - A second submit sends the same `goalId`.
  - Trigger removed, then close → the focus goes to the page title.
- AC-5 — manual at `HUMAN_ACCEPTANCE`: 320 px and the keyboard pass on `/goals/[id]`.

## Open points

- C1 names `contributions.form.goalUnavailable`, whose text ends "Choose another goal". A
  fixed-Goal dialog offers no other Goal. The key is used as decided; the human may want
  fixed-Goal copy at `HUMAN_ACCEPTANCE`. Non-blocking.
- `goal_not_found` / `forbidden` for one's own Goal is practically unreachable. If it happens, the
  refresh makes the outer `requireGoal` render Not Found or Forbidden, and the dialog goes with
  the page. Accepted.
- The save's BFF answer still reads the week for the List's saved line. That is unused here and
  harmless, and stays as built.
