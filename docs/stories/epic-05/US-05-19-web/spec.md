---
artifact_type: specification
story: US-05-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T21:59:54Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-14T21:58:57Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-05-19-web — Edit a Contribution from Goal Details

## Summary

Each editable row of the Contributions section of Goal Details (`/goals/[id]`, five newest
entries) gets the list's Edit icon action before Delete, opening the list's Edit Contribution
dialog (D-05-17). The dialog's conflict re-read and finalized-week classification read the row
from the section's own data (`latest`) instead of the URL-filtered list; when that re-read no
longer holds the entry, the dialog closes with an error toast (C1). The Contributions List keeps
its behavior.

## Acceptance criteria

- **AC-1** Given the section shows an editable row (`isEditableContribution`), then its Actions
  cell holds the Edit icon button ("Edit: {duration}, {date}, {goal}", `aria-haspopup="dialog"`)
  and then Delete, and Tab reaches Edit before Delete in each row. Given a row of a finalized
  week, an archived Goal or Project, or a Completed Goal, then it has neither and keeps its one
  restriction badge with no Restore. _(D-05-16, D-05-17, D-05-25, D-05-27, D-05-29; CON-AC-18,
  CON-AC-26; EPIC-04 §6 Contributions List; NFR-005 Tables; R1, R2)_
- **AC-2** When I activate Edit on a row, then the Edit Contribution dialog opens on that row:
  Date, Hours, Minutes and Note prefilled with the stored values, the Goal and its Project as
  read-only text, focus on the Date field. Changing the Date to another week shows the
  cross-week line; the day-total warning follows D-04-28. With changed values, Esc, an outside
  click, the close control or a page exit ask Unsaved Changes; Cancel closes with no question and
  the focus returns to that row's Edit. _(CON-AC-23…25; FR-024, FR-050, FR-051; D-04-28;
  D-04-32 item 4; NFR-005 Dialogs; R3)_
- **AC-3** When I save a valid change, then one `PATCH /api/contributions/[id]` carries the row's
  `version`, the dialog closes with no notification, the section's total, count and five newest
  entries are read again and show the change, and the focus returns to the row's Edit, or to the
  page title when that row is no longer among the five. _(FR-024, FR-049; ADR-019; R5, R6)_
- **AC-4** Given a save refused as on the list, then the dialog shows the list's state with the
  input kept (CON-AC-32): `date_in_future`, `goal_not_active_on_date`, or `week_finalized` while
  the section's re-read row is not finalized → the message under Date; `week_finalized` while
  that row is finalized, `project_archived` or `goal_archived` → the locked state (one warning,
  fields disabled, Close only); `goal_completed` → the locked state with the text naming Reopen;
  `404 contribution_not_found` → the dialog closes, focus on the page title, error toast "This
  contribution was deleted somewhere else."; a `5xx` or timeout → the save-failed banner, no
  re-read loop, nothing retried. _(CON-AC-19, CON-AC-20, CON-AC-26, CON-AC-32; BR-013…015;
  D-05-16, D-05-26; EPIC-04 §3 Edit; ADR-008 Status → typical code; ADR-016 §6; README EPIC-04
  → Refused dates; R7, R8; A1)_
- **AC-5** Given `409 stale_write` and the section's re-read holds the entry, then the dialog
  stays open with the re-read values and the "changed somewhere else" banner, and the next Save
  sends the re-read `version`; a re-read row that is no longer editable shows the locked state
  (Completed text when Completed is its only reason); a re-read with the same `version`, or a
  failed re-read, shows the save-failed banner with the input kept. Nothing is retried.
  _(ADR-012 Refusal and Web; NFR-003; CON-AC-32; EPIC-04 §3 Edit; README EPIC-04 → Edit)_
- **AC-6** Given `409 stale_write` and the section's re-read succeeded without the entry (it left
  the five newest), then the dialog closes with no Unsaved Changes question, the focus moves to
  the page title and an error toast shows "This contribution was changed somewhere else" (`uk`:
  "Цей внесок змінили в іншому місці"); exactly one `PATCH` was sent. _(C1; FR-049; NFR-005
  Dialogs)_
- **AC-7** On the Contributions List, Edit's stale re-read and finalized-week classification
  still read the list of the URL filters, and Delete on Goal Details still answers an entry
  missing from the five newest with its failed banner (US-05-18-web C2): the existing tests named
  under Design → Tests stay green unchanged. _(story Notes; ADR-019)_

## Out of scope

- BFF, `lib/api`, api-client and validation-vector changes: `PATCH /api/contributions/[id]` and
  `patch-update-contribution.ts` already map every Edit answer, `goal_completed` included
  (US-05-14-api AC-1, AC-3; context → Existing code). A gap would be `BLOCKED`, none found.
- CON-AC-40: backend enforcement (US-05-14-api and EPIC-04 api stories); the web only shows it.
- BR-011, BR-012, BR-013, BR-014, BR-015, CON-AC-24, CON-AC-25: enforced by the api and the
  reused form (Goal fixed, Date/Duration/Note editable, ranges, Note ≤ 500); no new rule here.
- D-05-19 and R9: the open `FormDialog` already holds the page's `router.refresh()`; nothing new.
- NFR-007: no new color or token; BR-032: no new string, notes shown as authored.
- Restore from the section (D-05-29); the Add dialog and the section's Add trigger.
- Redrawing mockup 07 (owner, D-05-21 item 4); the README and module map lines (C2, Promote).
- Mockup 10 "Completed goal" panel: superseded by D-05-16 (context → Drift).
- NFR-006 at 320 px with two icon actions, and the real keyboard ring and Tab order: a real
  browser, deferred to US-05-20-ops (its AC-3, AC-4; R10; README → Foundations → Mobile).

## Design — web

### Route

`/[locale]/goals/[id]` (Goal Details), unchanged; no new route, file convention or Next.js API.
The section stays the `contributions` slot passed by the page (D-04-29, pattern 08). The Edit
dialog is local state, not an intercepted route (pattern 03, EPIC-04 §5).

### Components

All under `features/contributions/`; folder moves follow pattern 08 (a component imported from
two folders gets its own folder).

| File                                                                                      | Change                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/contribution-edit-action/index.tsx`                                           | Moved from `contribution-list/contribution-edit-action.tsx`, behavior unchanged; new `index.spec.tsx` beside it                                                                                                   |
| `components/contribution-list/contribution-table.tsx`                                     | Import path only                                                                                                                                                                                                  |
| `components/edit-contribution/index.tsx`                                                  | `EditContribution` moved from `contribution-edit-gate/edit-contribution.tsx`; new optional prop `latest?: DeleteRowSource`, passed with `onLeft` to the dialog                                                    |
| `components/edit-contribution/edit-contribution-dialog.tsx`, `edit-contribution-form.tsx` | Moved with it (single importer); pass `latest` and `onLeft` through to `useEditContributionForm`                                                                                                                  |
| `components/contribution-edit-gate/index.tsx`                                             | Import path only; the list mounts `EditContribution` with no `latest`                                                                                                                                             |
| `components/goal-contributions/goal-contributions-gate.tsx`                               | `<EditContribution today={today} latest={{ goalId: id, to: today ?? '' }}>` around `DeleteContribution` (view inside), not around `GoalContributionDialog`; the list's Edit → Delete nesting                      |
| `components/goal-contributions/goal-contribution-table.tsx`                               | `ContributionEditAction` before `ContributionDeleteAction` in `.data-table-actions`; doc comment names Edit                                                                                                       |
| `hooks/use-edit-contribution-state.ts`                                                    | Adds `handleLeft` (C1): `forgetOpener`, `close`, `focusPageTitle()`, then `showErrorToast({ tone: 'destructive', title: contributions.edit.stale.title })` directly (dialog unmounts, pattern 07)                 |
| `hooks/use-edit-contribution-form.ts`                                                     | Takes `latest?` and `onLeft`, hands them to the reload; nothing else changes                                                                                                                                      |
| `hooks/use-edit-contribution-reload.ts`                                                   | Row source is a parameter: with `latest`, `classify()` reads `latestContributionsQueryKey(latest)` through `toReloadedLatestRow`; without, the URL-filter list as today. Feeds `reread` and `handleWeekFinalized` |
| `utils/to-reloaded-latest-row.ts`                                                         | A read with items but without the row → `{ kind: 'left' }` (was `unchanged`); missing/failed read stays `unchanged`; its doc comment follows                                                                      |
| `hooks/use-delete-contribution-state.ts`                                                  | `handleStale`: `left` → notice `failed`, as `unchanged` (US-05-18-web C2 kept)                                                                                                                                    |
| `types.ts`                                                                                | `ReloadedRow` adds `{ kind: 'left' }`; `EditContributionReloadOptions` adds `latest?: DeleteRowSource` and `onLeft: () => void`                                                                                   |

Reload mapping with `latest` (the list path keeps `toReloadedRow`, which never returns `left`):

| `ReloadedRow` | `reread` (stale)                                      | `handleWeekFinalized` |
| ------------- | ----------------------------------------------------- | --------------------- |
| `fresh`       | set row, reset form, banner (resolves `true`)         | `under_date`          |
| `locked`      | set row, reset, lock with `lockReasonOf` (`true`)     | `locked`              |
| `unchanged`   | `false` → `onUnchanged` (save failed, guard re-armed) | `under_date`          |
| `left`        | `onLeft()` (C1), resolves `true`                      | `under_date` (A1)     |
| `gone`        | not produced by the section source                    | —                     |

`useGoalContributions` builds its reads with the same `{ goalId, to: today ?? '' }`, so the
owner's key is the section's cache entry; the mutation's `onSettled` invalidation of
`['contributions']` is awaited by `mutateAsync`, so the classification reads the re-read data.

Reused as is: `ContributionFormView`, `useEditContributionForm` internals, `useCrossWeekLine`,
`useDayTotalWarning`, `useStaleEdit`, `FormDialog`, `restoreFocus`, `isEditableContribution`,
`lockReasonOf`, `contributionRestriction`, `ContributionRestrictionBadge`.

### Form

The list's Edit form, unchanged: `contributionFormSchema` (Date, Hours, Minutes, Note; the
US-04 vectors), `handleFormEnterKeyDown`, Ctrl/Cmd+Enter, the submit guard, `version` from the
row the dialog stands on. No new field, no new rule (Out of scope).

### UI states

| State                            | Shows                                                                      | Mockup 10 panel             |
| -------------------------------- | -------------------------------------------------------------------------- | --------------------------- |
| Default                          | Prefilled fields, Goal + Project as text, Cancel / Save Changes            | Default                     |
| Cross-week                       | The info line naming both weeks                                            | Cross-week change           |
| Refused destination week         | The api message under Date, values kept                                    | Finalized target week       |
| Refused date                     | The api message under Date, values kept                                    | Goal not active on the date |
| Changed elsewhere (row in five)  | Re-read values + warning banner `contributions.edit.stale`                 | Changed elsewhere           |
| Changed elsewhere (row left)     | Dialog closed, toast `contributions.edit.stale.title`, focus on page title | — (C1)                      |
| No longer editable               | One warning, fields disabled, Close only; Completed text names Reopen      | No longer editable          |
| Deleted elsewhere                | Dialog closed, toast `errors.contribution_not_found`, focus on page title  | — (README → Edit)           |
| Saving                           | Save `isLoading`, every close blocked                                      | Saving                      |
| Server error / unchanged re-read | `Banner tone="destructive"` above the actions, input kept                  | Server error                |
| Unsaved changes                  | `UnsavedChangesDialog` over the form                                       | Unsaved changes             |
| Success                          | Dialog closed, section re-read (total, count, rows), no toast              | —                           |

Section states (loading, empty, error) are unchanged; an Empty or Error section has no rows,
so no Edit.

### Design

- Section as D-05-21 / README → EPIC-04 → From Goal Details as amended by D-05-17: Actions
  Edit, then Delete. Dialog per README → EPIC-04 → Form dialog and Edit; D-04-32 item 4 (Project
  read-only); README → Foundations → Dialogs, Forms, Messages, Tables, Actions (`ghost` `icon`).
- Mockups: 10 panels above; 07 and epic-05 01 for the section (07's "no row actions" superseded
  by D-05-17).
- Actions header keeps `px-2 text-right sm:w-24 sm:px-4`: the table is auto-layout, so the cell
  widens to fit two 36 px icons with `gap-1`, as the list's `w-24` Actions column does with Edit
  and Delete. No new class, token or style.

### Strings

No new key (R11). Reused (`en` / `uk`):

| Key                              | `en`                                          | `uk`                                   |
| -------------------------------- | --------------------------------------------- | -------------------------------------- |
| `contributions.edit.action`      | Edit: {duration}, {date}, {goal}              | Редагувати: {duration}, {date}, {goal} |
| `contributions.edit.stale.title` | This contribution was changed somewhere else  | Цей внесок змінили в іншому місці      |
| `errors.contribution_not_found`  | This contribution was deleted somewhere else. | Цей внесок видалили в іншому місці.    |

The C1 toast is title only: `stale.text` ("The form now shows…") would be untrue once closed.

### BFF and data

| Call                                       | Use                                                                                |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `PATCH /api/contributions/[id]` (existing) | Save; `UpdateContributionOutcome` mapped as in AC-4/AC-5                           |
| `GET /api/contributions/latest` (existing) | Section rows; re-read after every save but a session end; the C1 / AC-5 row source |
| `GET /api/contributions/total` (existing)  | Total and count, re-read after a save                                              |
| `GET /api/weeks/of`, day total (existing)  | Cross-week line and day-total warning (D-04-28: never redirects)                   |

`session_ended` → `useSessionEndedRedirect` as on the list. No route handler, adapter or
contract change.

### Accessibility

- Edit is a `<button type="button">` `ghost` `icon` with its name and an `aria-hidden` icon;
  per row Tab reaches Edit, then Delete (NFR-005 Tables, pattern 09a).
- `FormDialog`: focus trapped, page `aria-hidden`; opens on Date; closes back to the row's
  Edit, or the page title when that button is gone (AC-3, AC-4 404, AC-6).
- Toasts never take focus; states carry text, not color alone.

### Tests

New (AC → level; TEST_FIRST names titles):

- AC-1: `goal-contribution-table.spec.tsx` (Edit then Delete per editable row, `en`/`uk` name,
  Tab order, none on finalized/archived/Completed rows); `contribution-edit-action/index.spec.tsx`
  (moved action: hidden when `open` is `null` or the row is read-only, hands row and event).
- AC-1, AC-2, AC-3, AC-4, AC-5, AC-6: a Goal Details edit integration spec in
  `components/goal-contributions/` rendering the section with both owners and stubbing `fetch`
  (the `goal-delete-harness` pattern, its own harness mounting both owners and one focusable
  control outside the dialog): open, prefill, Goal/Project text; pattern 12 dialog checks
  (initial focus on Date, Tab and Shift+Tab wrap, outside content under an
  `[aria-hidden="true"]` ancestor, an outside `.focus()` pulled back inside, focus on close to the
  row's Edit or the page title when it is gone); with changed values, `it.each` over Esc, an
  outside click and the close control → Unsaved Changes on this page; Cancel with changed values
  closes with no question, focus on the row's Edit; save → one PATCH with `version`, re-read of
  latest and total, no toast, focus return or page title; each refusal of AC-4; stale with the
  row present/locked/same version; C1 in `en` and `uk`.
- AC-5, AC-6, AC-7: `use-edit-contribution-reload.spec.tsx` with `latest` (fresh, locked,
  unchanged, failed read, `left` → `onLeft` once and no `onUnchanged`, `handleWeekFinalized`
  `left` → `under_date`); `goal-contributions-gate.spec.tsx` (the Edit owner wraps the Delete
  owner and the view, not the Add dialog, keyed `{ goalId, to }`, `to` `''` when today is null).
- AC-6: `use-edit-contribution-state` `handleLeft` (close, title focus, one destructive toast with
  the stale title).
- AC-2 Enter rule (FR-051), day-total warning, cross-week line: proven by the existing specs of
  the form reused unchanged — `use-edit-contribution-form.spec.tsx` → "moves Enter from Hours to
  Minutes and from Minutes to Note instead of submitting (AC-6, FR-051)" and "submits by
  Ctrl+Enter and sends nothing twice for a double submit while the first is pending (AC-3,
  AC-6)"; `day-total-warning.spec.tsx`; `use-cross-week-line.spec.tsx`.
- AC-2 exits (FR-050, D35), the same form and leave guard reused unchanged; proven by
  `use-edit-contribution-form.spec.tsx` → describe "leaving the dialog (US-04-07-web AC-6)":
  - "asks Stay on Page / Discard Changes when changed values are closed by %s (AC-6)" — its
    `it.each` over Escape, an outside click and the close control;
  - "asks on Back, and Discard closes the dialog and completes the Back (AC-6)" — a page exit
    inside the app;
  - "asks the browser to confirm a reload or tab close only while the values are changed (AC-6)"
    — a page exit out of the app;
  - "Stay returns the focus into the form and keeps the values; Discard closes and the next
    opening shows the stored values again (AC-6)".

Existing tests the story touches (listed in `tests.md`; none silently edited):

- Made wrong by `left`: `to-reloaded-latest-row.spec.ts` → "is unchanged, never gone, when the
  entry is missing from the five newest (AC-4, C2)" → expects `left`, never `gone`.
- Setup only (a table row now calls `useEditContribution`, which throws with no owner): add an
  `EditContributionContext` with `{ open: null }` (Edit hidden, Delete-only assertions stay
  valid) in `goal-contribution-table.spec.tsx` `render`, `goal-contributions-view.spec.tsx`
  `view` and `withSlots`; `src/test/goal-delete-harness.tsx` mounts that context with
  `{ open: null }` above `DeleteContribution`, so the Delete specs hold unchanged. `goal-contributions-gate.spec.tsx` mocks the new owner.
- Import paths after the moves: `src/test/edit-contribution-harness.tsx`,
  `contribution-edit-gate/index.spec.tsx` (`vi.mock` path); `contribution-edit-gate/
edit-contribution.spec.tsx` becomes `edit-contribution/index.spec.tsx`, and
  `edit-contribution-dialog.spec.tsx`, `edit-contribution-states.spec.tsx` move beside it under
  their own names (pattern 08).
- AC-7, green unchanged: `use-edit-contribution-reload.spec.tsx` → "reads the list of the filters
  in the URL, not another cached list (AC-2)" and "stale + the row gone from the list: calls
  onDeleted once, no reset, no lock (AC-4)"; `goal-contributions-delete-refused.spec.tsx` →
  "shows the failed banner and keeps Delete when the entry is missing from the re-read five
  (AC-4, C2)".

Deferred manual check (to `tests.md` → Deferred manual checks, run by US-05-20-ops AC-3/AC-4):
at 320 px and in a real browser, Goal Details with an editable row shows Edit and Delete with
no horizontal page scroll; Tab shows the focus ring on Edit, then Delete; the dialog fits with a
16 px margin. Evidence: browser, width, screenshot or observation.

## Open points

- `DeleteRowSource` now also types Edit's source; planning may rename it to a neutral name in
  `types.ts` across both owners (no behavior change), or keep it.
- `useEditContributionForm` grows to five inputs; planning may pass them as one options object.
- Promote (C2): REVIEW lists the README → EPIC-04 → From Goal Details line and the module map
  `contributions` row ("per row, the list's Delete") with Edit added, and the Edit owner's
  section row source; applied at HUMAN_ACCEPTANCE. Mockup 07 is the owner's; mockup-first waived
  as for US-05-18-web.

## Feedback addressed

- **F1** (blocking): Design → Tests — the Goal Details integration spec now covers Esc, an outside
  click and the close control with changed values (`it.each`) and Cancel with changed values;
  page exits (Back, reload/tab close) and Stay/Discard are named as existing proofs in
  `use-edit-contribution-form.spec.tsx`, form and leave guard reused unchanged.
- **F2** (non-blocking): kept as Open points 1–2 for planning; no behavior change.
- **F3** (non-blocking): UI states → mockup column names every mockup 10 panel by its title.
- **F4** (non-blocking): Components → `to-reloaded-latest-row.ts` row says its doc comment follows.
