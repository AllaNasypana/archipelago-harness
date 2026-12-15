---
artifact_type: specification
story: US-05-18-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-14T20:58:32Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-18-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
feedback:
  - {
      at: 2026-12-14T20:43:16Z,
      from: HUMAN_INPUT,
      comment: 'use the wrapping badge in this cell only',
    }
  - { at: 2026-12-14T20:50:03Z, from: HUMAN_INPUT, comment: 'i' }
  - { at: 2026-12-14T20:57:42Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-05-18-web — Delete a Contribution from Goal Details

## Summary

The Contributions section of Goal Details (`/goals/[id]`) gets an Actions column. An editable
row has the list's Delete icon button, which opens the list's Delete confirmation. A read-only row
has the list's one restriction badge and no action (D-05-17, D-05-29). After a delete, the
section's total, count and five newest rows are read again, and the focus moves to the page title.

## Acceptance criteria

- **AC-1** Given the populated section, then its table has the column headers Date, Duration,
  Note and Actions (`contributions.list.columns.actions`), in `en` and `uk`. Duration and Note
  are `hidden sm:table-cell`, header and cells. Below `sm` the row header shows the Date, then
  the Duration as a `.data-table-figures sm:hidden` line, then the Note line, as today. The Date stays the row
  header. An editable row's Actions cell holds one `ghost` `icon` Delete button
  (`aria-haspopup="dialog"`, named by `contributions.delete.action` with that row's duration, date
  and Goal name, Trash2 icon `aria-hidden`), reached with Tab. At 320 px the table has no
  horizontal page scroll in `en` and `uk`, whatever its rows (C1 as amended; Design → 320 px).
  _(D-05-17; NFR-005 Tables; NFR-006; README → Foundations → Actions, Tables, Mobile; C1)_
- **AC-2** Given a row of a finalized week, of an archived Goal or Project, or of a Completed
  Goal, then its Actions cell has no button. Its row header shows exactly one badge under the
  Date, picked in the D-05-25 order: Finalized (`common.finalized`) > Goal and project archived /
  Project archived > Goal archived (`contributions.list.restriction.*`, the wrapping `LockBadge`) > Completed
  (`GoalStatusBadge status="completed"`). There is no Restore Goal or Restore Project button
  (D-05-29). An editable row shows no badge.
  _(D-05-16; D-05-17; D-05-25; D-05-29; CON-AC-18, CON-AC-26; BR-009, BR-011, BR-015; README →
  Foundations → Badges, Goal statuses)_
- **AC-3** When I activate Delete, then the list's confirmation opens: its title, the entry line
  (duration, date, Goal), the three consequences, focus on Cancel, and the page behind made
  inert. Cancel closes it with no request, and the focus returns to that row's Delete button. When
  I confirm, then one `DELETE /api/contributions/{id}` is sent, and the dialog stays busy
  (Deleting) until the Contributions queries have re-read after the `204`. It then closes, the
  section shows the re-read total, count and newest entries (Empty at count 0), and the focus is
  on the Goal Details page title. No toast is shown.
  _(CON-AC-29, CON-AC-30, CON-AC-31; FR-049 success; EPIC-04 §3 Delete, CF-05; README → EPIC-04
  → Delete, Foundations → Dialogs; NFR-005 Dialogs)_
- **AC-4** Given the api refuses or the entry changed elsewhere, then the dialog stays open and
  shows the state the list's dialog shows, and no row is removed before the api answers:
  - `409 week_finalized | project_archived | goal_archived` → `locked` banner with `locked.text`.
  - `409 goal_completed` → `locked` banner with `locked.completedText`.
  - In both locked cases the confirm is gone and Cancel takes the focus.
  - `409 stale_write`, entry found among the re-read five and not editable → `locked`, with the
    text `lockReasonOf` picks.
  - `409 stale_write`, entry found with another `version` → `stale` banner, the dialog naming the
    re-read entry, Delete kept.
  - `409 stale_write`, entry missing from the re-read five, or found with the same `version` →
    `failed` banner, Delete kept (C2).
  - `404 contribution_not_found` → closes as deleted, focus on the page title (ADR-016).
  - Any other failure, a timeout included → `failed` banner, Delete kept.
  - A session code → the session-ended redirect.
  - On close after a refusal, the focus goes to the row's Delete button if it still exists, else
    to the page title.
    _(CON-AC-32; D-05-16; D-05-26; C2; C3; README → Foundations → Messages)_
- **AC-5** Given the re-read after this tab's delete (any outcome but a session end) fails, then
  the section shows its inline Error with Try again, not the old rows, and no toast (D-05-22, C3).
- **AC-6** Given `GET /api/contributions/latest`, then every item carries exactly `id`, `date`,
  `durationMinutes`, `note`, `version`, `weekFinalized`, `goal {id, name, archived, completed}`
  and `project {id, name, archived}`, in the api's order. The browser request treats a `200` whose
  item lacks any of them, or has a wrong type, as `failed` (the section Error).
  _(story Notes; US-05-14-api AC-5; D-05-27)_

## Out of scope

- Edit in the Actions column: US-05-19-web (clarification → Out of scope; R9).
- Restore Goal / Restore Project on a row; CON-AC-27, CON-AC-28; README → EPIC-04 → Restricted
  rows' Restore button: D-05-29. Restore stays with the page header and the banner link (EPIC-05
  §3.1, §6 correction; README → EPIC-05 → Goal Details). The list keeps its Restore.
- A new api endpoint, a new BFF route, any api contract change (R1).
- Mockups and any edit under `docs/design/` or `docs/epics/`: C1 waiver, D-05-21 item 4. The
  README and EPIC-04 lines are Promote items (Open points).
- The heading's Completed line, Add Contribution, the `View all` link: unchanged.
- The page re-read hold while the dialog is open: D-05-19 is already met by `ConfirmDialog` →
  `DialogOverlay`.
- BRD FR-025 / BR-014 text vs D-05-16: drift owned by US-05-14-api's C1 amendment; D-05-16 binds.
- Met by reuse with nothing new: NFR-007 (existing tokens and badges), ADR-012 (Delete carries no
  `version`; stale is judged on the re-read), ADR-019 (TanStack reads invalidated by the
  mutation), FR-049 failure (the dialog banner, per README → Messages, as on the list).

## Design — web

### Route

- Path `/[locale]/goals/[id]` (`app/[locale]/(protected)/goals/[id]/page.tsx`), unchanged. The
  section is the `contributions` slot (D-04-29, pattern 08).
- `GoalContributionsGate` (an async Server Component inside the section's `<Suspense>`) renders
  the client owner `DeleteContribution` around `GoalContributionsView`. Only plain data crosses
  the boundary (`01-app/01-getting-started/05-server-and-client-components.md`).
- The dialog is local confirmation state, no URL (pattern 03). There are no new redirects.

### Components (`features/contributions/`, pattern 08)

- `components/delete-contribution/index.tsx`: `DeleteContribution({ children, latest? })`, where
  `latest?: { goalId: string; to: string }` is the stale path's row source.
  - Absent: the list query from the URL filters, as today.
  - Present: the query `[...CONTRIBUTION_LATEST_QUERY_KEY, latest]`.
  - The list layout's usage is unchanged.
- `hooks/use-delete-contribution-state.ts`: takes the row source as a parameter (story Notes).
  `handleStale` reads the list key with `toReloadedRow` (unchanged), or the latest key with
  `toReloadedLatestRow`. No hook is called conditionally, and the list path keeps its behavior.
- `utils/to-reloaded-latest-row.ts` (new): `toReloadedLatestRow(id: string, version: number,
data: LatestContributionsOutcome | undefined): ReloadedRow`.
  - No data, a non-`items` outcome, or a missing row → `unchanged`, never `gone` (C2).
  - Otherwise: not editable → `locked`; another `version` → `fresh`; the same → `unchanged`.
- `components/goal-contributions/goal-contributions-gate.tsx`: wraps `GoalContributionsView` in
  `<DeleteContribution latest={{ goalId: id, to: today ?? '' }}>`, the filters
  `useGoalContributions` keys by (`to: ''` when `today` is null). The owner sits above the
  table, so the dialog outlives its row on a re-read. `GoalContributionDialog` (Add) stays its
  sibling, outside the owner.
- `components/goal-contributions/goal-contribution-table.tsx`: adds the Actions column and hides
  Duration below `sm` (Design → Actions column, 320 px).
  - Every row renders `ContributionDeleteAction`, which renders nothing for a read-only row.
  - The row header gets the Duration line (`p.data-table-figures sm:hidden`) under the Date,
    before the Note line.
  - A read-only row also renders `ContributionRestrictionBadge canWrap` in
    `span.data-table-tags mt-1.5`, last in the row header.
  - The JSDoc drops "with no row actions".
- `components/contribution-delete-action/index.tsx` (moved): `ContributionDeleteAction`, moved out
  of `contribution-list/` with its spec, because two folders now import it (pattern 08). Its body
  is unchanged.
- `components/ui/lock-badge/index.tsx`: `LockBadge({ children, canWrap = false })`. The default
  is unchanged (`whitespace-nowrap`). `canWrap` drops `whitespace-nowrap`, so the label breaks at
  its spaces inside the pill; the icon gets `shrink-0` (pattern 9a: a new look is a variant of
  the component, not classes at one call site). Only this section's cell passes it (human,
  re-entry). The JSDoc's "never wrapped" becomes "unwrapped unless `canWrap`".
- `src/styles/components.css`: new `.data-table-figures`, next to `.data-table-meta`:
  `text-xs text-muted-foreground tabular-nums` (`.numeric` is a class, so `@apply` cannot take
  it). Comment: the muted figures line under a row's name; the caller adds the breakpoint
  (pattern 9: the set's second use).
- `components/contribution-list/contribution-table.tsx`: its date-and-duration line becomes
  `p.data-table-figures sm:hidden`, in place of `numeric text-xs text-muted-foreground sm:hidden`.
  Its text and place are unchanged.
- `components/contribution-restriction-badge/index.tsx` (new):
  `ContributionRestrictionBadge({ restriction, locale, canWrap? })`. It renders the one badge of
  a `NonNullable<ContributionRestriction>` (Finalized, Completed, or `LockBadge` with the archived
  text, passing `canWrap`) and no action. It is extracted from `ContributionRowRestriction`.
- `components/contribution-list/contribution-row-restriction.tsx`: renders
  `ContributionRestrictionBadge` without `canWrap`, plus `ContributionRestoreAction` for the
  archived kinds. The list's output is unchanged.
- `types.ts`: `LatestContribution` becomes `ContributionRow` (all eight fields, AC-6), which is
  assignable to `ContributionListItem` and `EditableContribution`.
- `utils/to-latest-contributions.ts`: keeps every row of the page whole, in order. It drops only
  `nextCursor`.
- `requests/get-latest-contributions.ts`: `isEntry` checks all eight fields and the nested `goal`
  and `project` shapes (AC-6).
- Reused, unchanged:
  - Delete: `DeleteContributionDialog`, `DeleteContributionContext`, `useDeleteContribution`,
    `deleteRemoveContribution`, `toDeleteContributionOutcome`, `toReloadedRow`, `lockReasonOf`.
  - Row rules: `contributionRestriction`, `isEditableContribution`, `entryMessageValues`.
  - Section reads: `useGoalContributions`, `useShownOutcome`.
  - Shared: `focusPageTitle`, `FinalizedBadge`, `GoalStatusBadge`, `LockBadge`, `Button`.
  - `index.ts` and `server.ts` need no new export.

### Form

None. The confirmation has no fields.

### UI states

- Section loading and Empty: unchanged, with no Actions column.
- Populated: the total line, the table with Actions, the `View all` link.
- Confirmation (mockup 13): title, entry line, `.consequence-list`, Cancel (`outline`, focused),
  Delete (`destructive`, Trash2).
- Deleting: Delete `isLoading` with its label kept, Cancel disabled, Esc and outside click
  ignored. It lasts through the re-read, and a second activation sends nothing (R8).
- Deleted: the dialog closed, the section's re-read data (or Empty), focus on the page title, no
  toast.
- Delete error: `Banner tone="destructive"` with `delete.failed` inside the dialog; Delete kept.
- Locked: `Banner tone="warning"` with `delete.locked.title` and `text` or `completedText`; no
  confirm; Cancel focused.
- Stale: `Banner tone="warning"` with `delete.stale.*`, the dialog naming the re-read entry;
  Delete kept.
- Re-read failed: the section's inline Error with Try again (`ContributionListError inline`,
  D-05-22).

### Design

- **Mockups:**
  - `epic-04-contributions/13-delete-contribution.html`: all four panels; the dialog is reused as
    it is.
  - `epic-04-contributions/07-goal-details.html` and `epic-05-progress/01-goal-details.html`:
    the section and the card order. Neither draws an Actions column (C1 waiver).
  - `epic-04-contributions/01-contributions-list.html`: the Actions cell and the badges to mirror.
- **Corrections:**
  - README → EPIC-04 → Delete, and Foundations → Actions, Dialogs, Tables, Mobile, Messages.
  - EPIC-04 → From Goal Details "with no row actions" is superseded by D-05-17 (Promote).
  - Restricted rows' Restore is superseded by D-05-29.
- **Actions column:** the header is `px-2 text-right sm:w-24 sm:px-4`. The cell is
  `px-2 py-1.5 sm:px-4` with `span.data-table-actions`, as on the list. It is the last column and
  is always visible. `sm:w-24` (the list's header has `w-24`) is the deliberate 320 px change:
  below `sm` the column takes only its button's width.
- **320 px (C1 as amended by the human, re-entry 2026-12-14T20:50:03Z):** README → Foundations
  → Mobile's rule for a table that does not fit. The table has 238 px (320 − `main p-4` − `card`
  border − `section-card p-6`). Below `sm` only Date and Actions show.
  - Date header and cell: unchanged (`w-32 px-4`); the Date span keeps `block whitespace-nowrap`.
  - Duration header and cell: `hidden sm:table-cell` added; `w-28 px-4` and the cell's
    `numeric whitespace-nowrap` kept.
  - Duration line: `p.data-table-figures sm:hidden` with
    `formatDuration(locale, durationMinutes)`; the list's narrow-screen line uses the same class
    (Components). Not `.data-table-meta`, which stays the Note's.
  - Widths, from the columns measured in headless Chrome with Geist from the build (worst date
    "28 жовт. 2026 р.", the `uk` Finalized pill): the Date column's minimum is the Finalized pill,
    131 px with `px-2`, so 147 with `px-4`; Actions 52. 147 + 52 = 199 ≤ 238.
  - `canWrap` stays: without it `en` "Goal and project archived" makes 195 + 61 = 256 px (with
    `px-2`). With it the archived rows (`en` and `uk`) were measured to fit next to a Duration
    column, so they fit without one.
  - Note: unchanged (`hidden sm:table-cell`, its line under the Date below `sm`).
- **Tokens:** none new. One new `components.css` class, `.data-table-figures` (Components). The
  app shell is unchanged.

### Strings

No new key. Used, all present in `en` and `uk`:

- `contributions.list.columns.actions`: Actions / Дії.
- `contributions.delete.action`: "Delete: {duration}, {date}, {goal}" / "Видалити: {duration},
  {date}, {goal}".
- `contributions.delete.{title, entry, totals, progress, undo, cancel, confirm, failed}`,
  `delete.locked.{title, text, completedText}`, `delete.stale.{title, text}`: as on the list.
- `contributions.list.restriction.{goalArchived, projectArchived, bothArchived}`: Goal archived /
  Ціль в архіві; Project archived / Проєкт в архіві; Goal and project archived / Ціль і проєкт в
  архіві.
- `common.finalized`: Finalized / Фіналізовано. The Completed text of `GoalStatusBadge` is
  existing.

### BFF and data

- `GET /api/contributions/latest?goalId&to`: the route is unchanged (limit 5, `no-store`).
  `toLatestContributions` returns whole rows from `listContributionPage`;
  `lib/api/list-contributions.ts` already parses them, `goal.completed` included (D-05-27).
- `DELETE /api/contributions/[id]` (existing, `withSameOrigin`): called through
  `deleteRemoveContribution`. The codes are US-05-14-api → Errors (Delete), mapped by
  `toDeleteContributionOutcome` (AC-4).
- Invalidation: `onSettled` invalidates `CONTRIBUTIONS_QUERY_KEY` except after a session end.
  That covers the section's `total` and `latest` keys (R5), and nothing outside Contributions
  (CON-AC-31, R11).
- Session: no session effect. The `latest` re-read keeps `useSessionClearRedirect`.

### Accessibility

- Table: native, `aria-labelledby="contributions-title"`, `th scope="col"` including Actions, the
  Date `th scope="row"`. No arrow keys, and no clickable row (NFR-005, README → Tables).
- Keyboard: Tab reaches each Delete in row order. The dialog traps focus and loops, and Esc
  closes it when it is not busy. On close the focus goes to the opener, or to the page title when
  the opener is gone.
- Names: each icon button carries its entry's values. A badge is text plus an icon, never colour
  alone.
- 320 px: class assertions, plus the deferred manual check below (NFR-006).

### Tests made wrong by this story

None may be deleted or skipped. TEST_FIRST lists each one in `tests.md`.

- `components/goal-contributions/goal-contribution-table.spec.tsx` → "has the %s columns Date,
  Duration and Note, and no actions column (AC-1)": expects four headers with Actions and a Delete
  for an editable row.
- The whole of that file: `entry()` builds a full `ContributionRow`, and every render gets a
  `DeleteContributionContext` value, since `useDeleteContribution` throws outside the owner and
  every fixture row is editable. Fixture and wrapper only.
- Same file → "shows the Note in its own cell, clamped and wrapped (AC-1)": it takes the last
  cell, now Actions; the Note is the cell before it. Assertions kept.
- Added to that file: the Duration header and cell carry `hidden sm:table-cell`, and the row
  header holds the Duration line (`.data-table-figures.sm:hidden`), in `en` and `uk` (AC-1).
- `contribution-list/contribution-table.spec.tsx` → "carries the Project and the date and
  duration line below their breakpoints (AC-6)": `toHaveClass('text-xs', 'numeric')` becomes
  `toHaveClass('data-table-figures')`; its text and position assertions are kept.
- Assertions kept as they are, with the wrapper above: "shows one row per entry, in order, with the %s Date as row
  header and the Duration (AC-1)" (the Duration is still the first cell; the Date span keeps
  `block whitespace-nowrap`) and "shows a muted hidden dash and no meta line for an empty Note
  (R6)" (the Duration line is not `.data-table-meta`).
- Added: `components/ui/lock-badge/index.spec.tsx` gets a `canWrap` case (no
  `whitespace-nowrap`, icon `shrink-0`); "shows its children in the neutral badge, which never
  wraps (AC-3)" stays green unchanged.
- `components/goal-contributions/goal-contributions-view.spec.tsx` → "shows no row actions
  (AC-1)": an editable row now has one Delete. Every populated render needs a Delete context
  value.
- `utils/to-latest-contributions.spec.ts` → "keeps id, date, durationMinutes and note and drops
  goal, project, weekFinalized and the cursor (AC-7)": keeps all eight fields and drops the cursor.
- `app/api/contributions/latest/route.spec.ts` → "answers 200 { items } of four fields, no-store,
  no cursor, no cookie write (AC-7)": eight fields.
- Fixture-only, assertions kept:
  - The `200` bodies of `requests/get-latest-contributions.spec.ts` and
    `hooks/use-goal-contributions.spec.tsx` get the four new fields.
  - `goal-contributions-gate.spec.tsx` mocks `../delete-contribution`, as its other children:
    `DeleteContribution` renders `data-testid="delete-owner"` with `latest` as a data attribute,
    around its children. Its existing tests stay as they are.
- Added to `goal-contributions-gate.spec.tsx` (AC-3, AC-4; the C2 row source):
  - "wraps the view, not the Add dialog, in the Delete owner keyed by the Goal and today": the
    owner contains `view` and not `dialog`; `latest` is `{ goalId: 'g-9', to: TODAY }`.
  - "keys the Delete owner with an empty to when today is unreadable": `today` null →
    `latest` is `{ goalId: 'g-9', to: '' }`, the owner still wraps the view.
- `contribution-list/contribution-delete-action.spec.tsx` moves with its component; its titles and
  assertions stay.
- Stay green unchanged: `components/delete-contribution/*.spec.tsx`,
  `contribution-list/contribution-row-restriction.spec.tsx`, `utils/to-reloaded-row.spec.ts`.

### Deferred manual checks

- AC-1, AC-2: open `/en/goals/<id>` and `/uk/goals/<id>` at 320, 360 and 640 px (`sm`), twice.
  First with an editable October row of "23 h 59 min" / "23 год 59 хв" next to a Finalized row.
  Then on a Goal whose Goal and Project are both archived, and on one whose Project only is.
  - Expected: no horizontal page scroll, and the Delete button fully visible.
  - Evidence: one screenshot per locale and width.

## Open points

- **Promote at HUMAN_ACCEPTANCE** (D-05-17, C1):
  - README → EPIC-04 → From Goal Details: "with no row actions" becomes Delete with the list's
    restrictions, badge only (D-05-29).
  - The EPIC-04 line for the section's row actions.
  - The module map's `contributions` web row: the Goal Details section "with Add" becomes with
    Add and Delete, read-only rows badge only (D-05-17, D-05-29).
  - Pattern 9's data-table bullet: `.data-table-figures`, the muted figures line under a row's
    name.
  - REVIEW lists them. No stage writes them.
- C1's "below `sm` a row shows Date (Note under it), Duration, Actions" is amended by the human
  (re-entry 2026-12-14T20:50:03Z) to Date (Duration and Note under it), Actions. REVIEW lists it
  next to the Promote items; clarification.md is not edited by this stage.
- The list's URL filters stay a plain read in the state hook. It is unconditional and inside the
  gate's `<Suspense>` on both pages, which `useSearchParams` allows
  (`01-app/03-api-reference/04-functions/use-search-params.md`). It is unused when `latest` is
  given. The list path and its specs stay unchanged.
- AC-5 already holds through `useShownOutcome`: with no re-read mark, a failed read shows the
  error block. Planning adds a delete-driven case next to "shows the error block when the reads
  fail after the tab's own mutation, and again after a return (AC-5)" in
  `use-goal-contributions.spec.tsx`.

## Feedback addressed

SPEC_REVIEW v1:

- **F1** (blocking): the narrow-screen numeric line has one home, `.data-table-figures` in
  `components.css`, used by both tables (AC-1; Components → `components.css`, the list table's
  one-line change; Design → 320 px, Tokens). "no new `components.css` class" is dropped. The list
  spec's `toHaveClass('text-xs', 'numeric')` is listed under Tests made wrong. Pattern 9's bullet
  is a Promote item.
- **F2** (blocking): the gate spec mocks `../delete-contribution`; two gate tests are named for
  the owner wrapping the view and not the Add dialog, with `latest` `{ goalId, to: today }`, and
  `to: ''` when today is null (AC-3, AC-4).
- **F3**: no change; the C1 amendment stays under Open points for HUMAN_SPEC_APPROVAL.
- **F4**: the module-map `contributions` line is a Promote item.
- **F5**: Actions column says `sm:w-24` is deliberate; the `LockBadge` JSDoc names `canWrap`.
- **F6**: no change; the reviewer accepts the spec as written.
