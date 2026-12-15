---
artifact_type: specification
story: US-05-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T20:00:40Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
risk: normal
---

# US-05-17-web — Show the Contributions of a Completed Goal read-only

## Summary

On the Contributions List (`/contributions`) a row whose Goal is Completed loses Edit and Delete
and shows the Goal status badge Completed under the Goal, with no row action (D-05-16, D-05-25).
A row with several reasons shows one badge in the D-05-26 order. The Edit and Delete dialogs map
the new `409 goal_completed` of US-05-14-api to their existing locked states, with a Completed
text that names Reopen (C1). The restriction is written once in `features/contributions/utils`,
so US-05-18-web / US-05-19-web reuse it on Goal Details.

## Acceptance criteria

- **AC-1** Given a list row whose `goal.completed` is `true`, its week open and its Goal and
  Project not archived, then the row has no Edit and no Delete button, shows under the Goal name
  the badge Completed (`badge-info`, check icon, label "Completed" / "Виконана") and has no other
  button. Given the same row read again with `completed: false` (Goal reopened), then it has Edit
  and Delete and no badge. _(D-05-16; D-05-25; CON-AC-18, CON-AC-26, CON-AC-33; FR-023; BR-010)_
- **AC-2** Given the Edit dialog open on an editable row, when Save answers BFF
  `409 { code: 'goal_completed' }`, then the dialog shows the locked state: one warning Banner
  with title `contributions.edit.locked.title` and text `contributions.edit.locked.completedText`,
  Date, Duration and Note disabled, Close as the only action with the focus on it, no toast, the
  typed values kept. A refusal `goal_archived`, `project_archived`, or a locking `week_finalized`
  still shows `contributions.edit.locked.text`. _(D-05-16; C1; CON-AC-32; FR-049; README → EPIC-04
  → Edit)_
- **AC-3** Given the Delete dialog open on a row, when Delete answers BFF
  `409 { code: 'goal_completed' }`, then the dialog stays open with one warning Banner, title
  `contributions.delete.locked.title` and text `contributions.delete.locked.completedText`, the
  Delete button gone, the focus on Cancel, no toast, the list re-read and the row still listed.
  `week_finalized`, `project_archived` and `goal_archived` still show
  `contributions.delete.locked.text`. _(D-05-16; C1; CON-AC-32; FR-049; README → Messages)_
- **AC-4** Given a row with several reasons, then it shows exactly one badge, the first that
  applies of: Finalized (no button) > Goal and project archived / Project archived (Restore
  Project) > Goal archived (Restore Goal) > Completed (no button). In particular a finalized
  Completed row shows Finalized only, and an archived Completed row shows the archived badge and
  its Restore button, not Completed. After Restore Goal on an archived Completed Goal's row, the
  re-read row shows Completed with no Edit, no Delete and no button.
  _(D-05-25; D-05-26; CON-AC-26, CON-AC-27, CON-AC-28; A2)_
- **AC-5** Given a dialog whose re-read of the list (after `409 stale_write`, or Edit's
  `409 week_finalized`) finds the row locked, then the locked text is the Completed one when the
  row's only restriction is Completed (`contributionRestriction` → `goal-completed`), and today's
  text otherwise. _(D-05-16; C1; ADR-016 §6; `to-reloaded-row.ts`)_
- **AC-6** Given BFF `PATCH` or `DELETE /api/contributions/[id]` and NestJS answering
  `409 { code: 'goal_completed' }`, then the BFF answers `409 { code: 'goal_completed' }` (no
  `fieldErrors`, no NestJS body, no cookie write, the session kept); given NestJS
  `GET /api/v1/contributions`, then each BFF list row's `goal` is exactly
  `{ id, name, archived, completed }`, and an item whose `goal.completed` is missing or not a
  boolean makes the whole page `unexpected` (`toPage`), as for `archived` today. _(D-05-26, D-05-27; US-05-14-api AC-1, AC-2, AC-5; pattern 07)_

## Out of scope

- A Reopen Goal action on the list (D-05-25: Reopen stays on Goal Details via the Goal link).
- Goal Details row actions and restrictions: US-05-18-web, US-05-19-web (D-05-17); they reuse
  `isEditableContribution`, `contributionRestriction` and `ContributionRowRestriction`.
- Create Contribution: `goal_completed` stays a `goalId` field error (CON-AC-15, R7);
  `GOAL_REFUSAL_CODES` and `is-goal-refusal.ts` unchanged.
- `docs/design/` update (D-05-21 item 4) and the BRD / EPIC-04 amendment for D-05-16 (owner
  actions; context.md → Drift). FR-024, FR-025, EPIC-04 §3 Edit/Delete are superseded by D-05-16
  for Completed; their finalized and archived parts are already met and unchanged.
- FR-050 (Unsaved Changes on a dialog form): met unchanged; the guard is already off while the
  Edit dialog is locked.
- NFR-006 (320 px): no new column or layout; the badge sits in the existing `.data-table-tags`
  line, which wraps.
- Met unchanged: NFR-007 (`badge-info`, warning Banner; no orange error), ADR-008 (`409` code),
  EPIC-04 §6 (actions only when eligible; Empty, Loading, Error kept), README → EPIC-04 → List,
  Delete, Foundations → Mobile.
- ADR-019 read model: unchanged; Reopen lifts the lock through the existing re-reads (D-05-18
  return/revision, list invalidation).
- Shared validation vectors: none (not a validation rule; US-05-14-api → Shared vectors).

## Design — web

### Route

No change: `/[locale]/contributions` and BFF `app/api/contributions/[id]/route.ts` keep their
files and handlers. No Next.js API, file convention or config is added or changed.

### Components

All in `apps/web/src/`.

| File                                                                                   | Role       | Change                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/ui/goal-status-badge/index.tsx` (+ `index.spec.tsx`)                       | ui         | moved unchanged from `features/goals/components/goal-status-badge/` (a second feature needs it, §8; `features/goals/index.ts` re-exports `server-only` modules and cannot be imported by the client list). Reads `messages.goals.details.statusCompleted` / `statusActive` through `useI18n` (allowed, §8) |
| `features/goals/components/goal-table/index.tsx`, `goal-details-gate/goal-details.tsx` | components | import `GoalStatusBadge` from `@/components/ui/goal-status-badge`                                                                                                                                                                                                                                          |
| `lib/api/list-contributions.ts`                                                        | adapter    | `ContributionRow.goal: { id; name; archived; completed: boolean }`; `toRow` guards `typeof goal.completed === 'boolean'` and copies it                                                                                                                                                                     |
| `lib/api/update-contribution.ts`, `lib/api/delete-contribution.ts`                     | adapter    | `expected` gains `[409, 'goal_completed']`                                                                                                                                                                                                                                                                 |
| `features/contributions/types.ts`                                                      | types      | `ContributionRestriction` gains `'goal-completed'`; `LockReason = 'goal_completed' \| 'other'`; `UpdateContributionOutcome` and `DeleteContributionOutcome` gain `{ kind: 'goal_completed' }`; Edit's lock and Delete's `locked` notice carry a `LockReason`                                               |
| `features/contributions/utils/is-editable-contribution.ts`                             | util       | input `goal: { archived; completed }`; `false` when `goal.completed`                                                                                                                                                                                                                                       |
| `features/contributions/utils/contribution-restriction.ts`                             | util       | after `goal-archived`: `goal.completed` → `'goal-completed'`                                                                                                                                                                                                                                               |
| `features/contributions/utils/lock-reason-of.ts` (new)                                 | util       | `lockReasonOf(row): LockReason` — `'goal_completed'` iff `contributionRestriction(row) === 'goal-completed'`                                                                                                                                                                                               |
| `features/contributions/utils/to-update-contribution-outcome.ts`                       | util       | `CODE_OUTCOMES`: `goal_completed` → `{ kind: 'goal_completed' }`                                                                                                                                                                                                                                           |
| `features/contributions/utils/to-delete-contribution-outcome.ts`                       | util       | `CODE_OUTCOMES`: `goal_completed` → `{ kind: 'goal_completed' }`                                                                                                                                                                                                                                           |
| `features/contributions/hooks/use-edit-contribution-reload.ts`                         | hook       | `lock(reason: LockReason)`; a re-read or `handleWeekFinalized` lock takes `lockReasonOf(row)`; returns the reason with `isLocked`                                                                                                                                                                          |
| `features/contributions/hooks/use-edit-contribution-form.ts`                           | hook       | `goal_completed` → `reload.lock('goal_completed')`; `not_editable` → `reload.lock('other')`; exposes the reason on `ContributionFormState` (Edit only, optional)                                                                                                                                           |
| `features/contributions/hooks/use-delete-contribution-state.ts`                        | hook       | `goal_completed` → locked notice with `'goal_completed'`; `not_deletable` → `'other'`; `handleStale` lock → `lockReasonOf(reloaded.row)`; focus on Cancel as today                                                                                                                                         |
| `features/contributions/components/contribution-form-view/index.tsx`                   | component  | the locked Banner's description is `edit.locked.completedText` for `goal_completed`, else `edit.locked.text`                                                                                                                                                                                               |
| `features/contributions/components/delete-contribution/delete-contribution-dialog.tsx` | component  | the locked Banner's description is `delete.locked.completedText` for `goal_completed`, else `delete.locked.text`                                                                                                                                                                                           |
| `features/contributions/components/contribution-list/contribution-row-restriction.tsx` | component  | `goal-completed` → `<GoalStatusBadge status="completed" />`, no Restore; other kinds unchanged                                                                                                                                                                                                             |

Unchanged: `contribution-table.tsx`, `contribution-edit-action.tsx`, `contribution-delete-action.tsx`
(they already call `contributionRestriction` / `isEditableContribution`), `to-reloaded-row.ts`
(gets Completed through `isEditableContribution`), `GOAL_REFUSAL_CODES`, the BFF route.

### Form

No new field or schema. Edit keeps `contributionFormSchema`; locked = fields disabled, Save gone,
Close only (existing `isLocked` path).

### UI states

| State                         | Shows                                                                                                     |
| ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| Row, Completed only           | Goal link, muted lines as today, then `.data-table-tags`: `GoalStatusBadge` Completed; Actions cell empty |
| Row, Completed + other reason | the stronger reason's badge and its button per AC-4; never two badges                                     |
| Row, reopened                 | as an editable row: Edit and Delete, no badge                                                             |
| Edit locked, Completed        | Banner `warning`, `edit.locked.title` + `edit.locked.completedText`; fields disabled; Close focused       |
| Edit locked, other            | unchanged (`edit.locked.text`)                                                                            |
| Delete locked, Completed      | Banner `warning`, `delete.locked.title` + `delete.locked.completedText`; confirm gone; Cancel focused     |
| Delete locked, other          | unchanged (`delete.locked.text`)                                                                          |
| Loading, empty, load error    | unchanged                                                                                                 |

### Design

- Mockup first waived (C2). Models: `01-contributions-list.html` states 14 Finalized rows and 15
  Archived Goal / Project (badge line under the Goal, Actions empty); `10-edit-contribution.html`
  No longer editable; `13-delete-contribution.html` Delete error (refusal inside the dialog).
  Superseded by D-05-16: the list note "keeps Edit and Delete", row c04, Edit state "Completed
  goal" (context.md → Drift).
- Badge: README → Badges, Goal statuses (Completed `badge-info` + check icon) — the existing
  `GoalStatusBadge`, not `LockBadge` (D-05-25). No new token, class or variant.
- README → EPIC-04 → Restricted rows (one badge, Restore Project first) and → Edit (one warning,
  Close only) applied as amended by D-05-16 / D-05-25.

### Strings

New keys (titles unchanged); `contribution-edit-strings.spec.ts` and
`contribution-delete-strings.spec.ts` gain them:

| Key                                         | en                                                                                                | uk                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `contributions.edit.locked.completedText`   | Its goal was completed. Reopen the goal to change this contribution. Your changes were not saved. | Його ціль виконано. Відкрийте ціль знову, щоб змінити цей внесок. Ваші зміни не збережено. |
| `contributions.delete.locked.completedText` | Its goal was completed. Reopen the goal to delete this contribution.                              | Його ціль виконано. Відкрийте ціль знову, щоб видалити цей внесок.                         |

The row badge reuses `goals.details.statusCompleted` ("Completed" / "Виконана") through
`GoalStatusBadge`: no new badge key (clarification checklist item "row badge label"). `uk` copy
proposed here, confirmed at HUMAN_ACCEPTANCE (A1).

### BFF and data

| Call                             | Api (US-05-14-api)                     | Web                                                                                    |
| -------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------- |
| `GET /api/contributions`         | `goal.completed: boolean`, required    | adapter maps and guards it (AC-6); list query keys unchanged                           |
| `PATCH /api/contributions/[id]`  | `409 goal_completed`, no `fieldErrors` | adapter expects it, route passes `{ code }` through; request → `goal_completed` (AC-2) |
| `DELETE /api/contributions/[id]` | `409 goal_completed`                   | adapter expects it, route passes `{ code }` through; request → `goal_completed` (AC-3) |

Errors are mapped by `code`, never status (pattern 07); no toast for a lock (FR-049, README →
Messages). Both mutations invalidate `CONTRIBUTIONS_QUERY_KEY` as today, so the list re-reads and
the row shows Completed. No session effect.

### Accessibility

- The badge label "Completed" carries the meaning; the check icon is `aria-hidden` (NFR-005, not
  color alone).
- No new focusable control. Row: fewer buttons; Tab reaches the Goal link as today. Dialogs: the
  focus moves to Close (Edit) / Cancel (Delete) as today; the warning Banner is `role="alert"`.
  On close, the re-read row has no opener left, so the focus goes to the page title as today
  (`restoreFocus`, Delete `onCloseFocus`; NFR-005 Dialogs).
- Table semantics unchanged (README → Tables).

### Tests

Levels per ADR-001 and pattern 12; existing files unless marked: `lock-reason-of.spec.ts` is new,
`components/ui/goal-status-badge/index.spec.tsx` is moved.

| AC   | Level and place                                                                                                                                                                                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | unit `is-editable-contribution.spec.ts`, `contribution-restriction.spec.ts`; component `contribution-row-restriction.spec.tsx` (en and uk badge, no button), `contribution-table.spec.tsx` (Completed row: badge, no Edit/Delete; `completed: false`: Edit and Delete, no badge), `contribution-delete-action.spec.tsx` (nothing rendered) |
| AC-2 | unit `to-update-contribution-outcome.spec.ts`, `requests/patch-update-contribution.spec.ts`; component `edit-contribution-states.spec.tsx` (Completed text en/uk, one alert, Close focused, no toast); the existing locked cases keep `lockedText`                                                                                         |
| AC-3 | unit `to-delete-contribution-outcome.spec.ts`, `requests/delete-remove-contribution.spec.ts`; component `delete-contribution-states.spec.tsx` (Completed text, one alert, Cancel focused, list re-read, row stays)                                                                                                                         |
| AC-4 | unit `contribution-restriction.spec.ts` (Completed + finalized, + Goal archived, + Project archived, + both); component `contribution-row-restriction.spec.tsx`; `restore-contribution/index.spec.tsx` (restored Completed row)                                                                                                            |
| AC-5 | unit `lock-reason-of.spec.ts`, `to-reloaded-row.spec.ts` (Completed row → `locked`); hook `use-edit-contribution-reload.spec.tsx`                                                                                                                                                                                                          |
| AC-6 | unit `lib/api/update-contribution.spec.ts`, `delete-contribution.spec.ts`, `list-contributions.spec.ts` ("trims every row…" exact shape with `completed`); `app/api/contributions/[id]/route.spec.ts`                                                                                                                                      |

Strings: `contribution-edit-strings.spec.ts`, `contribution-delete-strings.spec.ts` (both
locales). Moved badge: its spec moves with it, unchanged.

### Tests made wrong by D-05-16 / D-05-25

Each is listed in `tests.md` as changed by D-05-16; none silently edited or deleted.

- `utils/is-editable-contribution.spec.ts` → "is true for a Completed Goal row, which carries no
  flag of its own (AC-1, BR-014 D24)": becomes `false` for `goal.completed: true` (AC-1).
- `components/contribution-list/contribution-delete-action.spec.tsx` → "shows for a Completed
  Goal row: nothing in the row says Completed (AC-1, BR-014 D24)": renders nothing for a Completed
  row (AC-1).
- `components/restore-contribution/index.spec.tsx` → "keeps a Completed Goal row restorable and
  editable again (AC-3)": the restored row of a Completed Goal shows Completed and has no Edit,
  Delete or button (AC-4).

Technical (the field is required): every fixture that builds a list row or a NestJS list item
gains `goal.completed` (`false` unless the case needs `true`) — among them
`src/test/restore-contribution-harness.tsx` `restoreRow`, `src/test/edit-contribution-harness.tsx`,
and the row builders of the specs above. No expectation changes with it.

## Open points

- The exact shape of the lock reason in `useEditContributionReload` / `ContributionFormState` and
  in the Delete state (a reason next to `isLocked` / the `locked` notice, or a widened notice) is
  planning's choice, within the types named above.
- Goal Details' latest rows (`to-latest-contributions.ts`) carry no Goal flags; US-05-18-web
  wires them to this restriction.
- Owner actions still open: design update (D-05-21 item 4), product documents amendment for
  D-05-16 (context.md → Drift).
