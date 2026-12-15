---
artifact_type: implementation_plan
story: US-05-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-15T09:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
---

# US-05-19-web — Plan

Paths are under `apps/web/src/`; `F/` = `features/contributions/`.

## Approach

The list's Edit stack is reused whole. `ContributionEditAction` and `EditContribution` are now
imported from two folders, so each gets its own component folder (pattern 08). The section gate
wraps the Delete owner and the view in `EditContribution`, passing the section's row source
`latest`, as US-05-18 did for Delete. The one logic change is the conflict path:
`useEditContributionReload` reads `latestContributionsQueryKey(latest)` through
`toReloadedLatestRow` when it has a section, else the URL-filter list as today.
`toReloadedLatestRow` gains `left` (items read, entry absent). Edit answers `left` with `onLeft`
(close, page-title focus, one destructive toast, C1); Delete maps `left` to its failed banner, so
US-05-18 C2 holds. The table adds Edit before Delete. No BFF, api-client, string or style change.

## Changes

Order: types → utils → hooks → components → test support.

1. modify `F/types.ts` (AC-4…6): `ReloadedRow` adds `{ kind: 'left' }`. New
   `EditSection = { latest: DeleteRowSource; onLeft: () => void }`;
   `EditContributionReloadOptions` adds `section?: EditSection`. `DeleteRowSource` keeps its name.
2. modify `F/utils/to-reloaded-latest-row.ts` (AC-5, AC-6): items read without the row →
   `{ kind: 'left' }`; missing or failed read stays `unchanged`. Rewrite its doc comment (the
   entry left the five newest; a failed read is no proof).
3. modify `F/hooks/use-delete-contribution-state.ts` (AC-7): in `handleStale`, `left` joins
   `unchanged` → `setNotice('failed')`.
4. modify `F/hooks/use-edit-contribution-reload.ts` (AC-4…6): takes `section?`. With it,
   `classify()` returns `toReloadedLatestRow(id, version, getQueryData<LatestContributionsOutcome>(latestContributionsQueryKey(section.latest)))`;
   without it the list path is unchanged. `reread`: `left` → `section.onLeft()`, resolves `true`.
   `handleWeekFinalized`: `left` → `under_date` (A1).
5. modify `F/hooks/use-edit-contribution-form.ts` (AC-4…6):
   `useEditContributionForm(row, today, onDeleted, section?: EditSection)`, handed to the reload.
   Doc comment names `onLeft`.
6. modify `F/hooks/use-edit-contribution-state.ts` (AC-6): `handleLeft(): void` = `forgetOpener`,
   `close`, `focusPageTitle()`, `showErrorToast({ tone: 'destructive', title: messages.contributions.edit.stale.title })`
   (direct call: the dialog unmounts, pattern 07); returned beside `handleDeleted`.
7. create `F/components/contribution-edit-action/index.tsx` (AC-1): moved from
   `contribution-list/contribution-edit-action.tsx` (delete the old file), behavior unchanged.
8. modify `F/components/contribution-list/contribution-table.tsx`: import path only.
9. create `F/components/edit-contribution/index.tsx` (AC-1, AC-3, AC-6): `EditContribution` moved
   from `contribution-edit-gate/edit-contribution.tsx`; props `{ today; children; latest?: DeleteRowSource }`;
   builds `section = latest ? { latest, onLeft: handleLeft } : undefined` and passes it to the
   dialog. Keeps the C4 doc note.
10. create `F/components/edit-contribution/edit-contribution-dialog.tsx` and
    `edit-contribution-form.tsx`: moved from `contribution-edit-gate/` (single importer, flat
    in the folder), take `section?` and pass it on. Delete the old three files.
11. modify `F/components/contribution-edit-gate/index.tsx`: import from `'../edit-contribution'`,
    no `latest` (list path).
12. modify `F/components/goal-contributions/goal-contributions-gate.tsx` (AC-1, AC-3):
    `<EditContribution today={today} latest={{ goalId: id, to: today ?? '' }}>` wraps
    `DeleteContribution` and the view, not `GoalContributionDialog` (list nesting Edit → Delete).
13. modify `F/components/goal-contributions/goal-contribution-table.tsx` (AC-1):
    `ContributionEditAction` before `ContributionDeleteAction` in `.data-table-actions`; header
    comment names Edit; Actions `<th>` classes unchanged.
14. modify `test/edit-contribution-harness.tsx`: import paths of the two moved modules.

Moved specs (TEST_FIRST, `git`-free move; paths and `vi.mock` path only):
`contribution-edit-gate/edit-contribution.spec.tsx` → `edit-contribution/index.spec.tsx`;
`edit-contribution-dialog.spec.tsx`, `edit-contribution-states.spec.tsx` → `edit-contribution/`;
`contribution-edit-gate/index.spec.tsx` mocks `'../edit-contribution'`.

## Impact

- `F/index.ts` exports `ContributionEditGate` from the same path: unchanged.
- `toReloadedRow` (list path) never returns `left`; list tests and
  `use-edit-contribution-reload.spec.tsx` (no `section`) stay green. `use-edit-contribution-form.spec.tsx`
  (3-argument calls) is unchanged: `section` is optional.
- Setup only (a table row now calls `useEditContribution`, which throws with no owner): mount
  `EditContributionContext` with `{ open: null }` in `goal-contribution-table.spec.tsx` `render`,
  `goal-contributions-view.spec.tsx` `view` and `withSlots`, and `test/goal-delete-harness.tsx`
  above the Delete owner; `goal-contributions-gate.spec.tsx` mocks the new owner. Edit is hidden
  with `open: null`, so the delete specs hold unchanged.
- Spec-review F2: Decisions 1, 2. F4: Changes 2.
- Promote at HUMAN_ACCEPTANCE (spec → Open points): README → From Goal Details, module map
  `contributions` row, the Edit owner's section row source. Not this stage.

## Patterns

- §01 React Compiler: no `useMemo`/`useCallback`; `section`, `handleLeft` plain values (#4, #6, #9).
- §03 URL dialogs: Edit stays local dialog state, no route or param (#9, #12).
- §05 Context: `EditContributionContext` reused; nesting Edit → Delete → view (#9, #12).
- §07 BFF errors: C1 toast is a direct `showErrorToast` in the owner hook; no BFF change (#6).
- §08 File roles: two-folder importers get own folders; dialog and form flat in
  `edit-contribution/`; types only in `types.ts` (#1, #7–#11).
- §09 Styles: no new class; `.data-table-actions` reused, `<th>` unchanged (#13).
- §09a Interactive elements: Edit is `button type="button"` `ghost` `icon`, named,
  `aria-haspopup`; Tab Edit then Delete (#7, #13).
- §10 Localization: no new key; reuses `contributions.edit.action`,
  `contributions.edit.stale.title`, `errors.contribution_not_found` (#6, #7).
- §10a Form primitives: the list's form reused as is (#10).
- §12 Tests: new dialog spec asserts focus, trap, `aria-hidden`, outside pull-back, focus on
  close; toasts dismissed in `afterEach` (matrix).
- §13 Browser navigation: leave guard and Back stay in the reused form (#5).

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

1. `section?: { latest, onLeft }` is one optional object, not two loose inputs: `onLeft` means
   nothing without `latest`, the type forbids a half-set, and existing 3-argument calls and
   reload-hook specs stay valid. `EditContribution`'s public prop stays `latest?`. Rejected: one
   options object for all form inputs (rewrites existing calls and specs, no behavior gain).
2. `DeleteRowSource` keeps its name: its doc comment is already neutral, and a rename touches
   `types.ts`, `latest-contributions-query.ts`, the Delete owner and state.
3. `left` is a `ReloadedRow` kind, not a flag on `unchanged`: Edit closes with a toast, Delete
   shows its banner; a kind keeps both mappings exhaustive.
4. No library, Next.js API, file convention or config flag is added, so no Next.js doc is cited.
   ADR-012, ADR-016, ADR-019 are Accepted; no mirrored rule (ADR-004 not involved).

## AC → test matrix

TEST_FIRST names titles. New unless marked.

- AC-1 · component · `F/components/goal-contributions/goal-contribution-table.spec.tsx` (extend,
  setup per Impact): Edit then Delete per editable row, `en`/`uk` name; Tab reaches Edit before
  Delete; none on finalized, archived Goal, archived Project, Completed rows (badge, no
  Restore); hidden with `open: null`.
- AC-1 · component · `F/components/contribution-edit-action/index.spec.tsx`: hidden when `open`
  is `null`; hidden for a read-only row; click hands row and event; `aria-haspopup`, label.
- AC-1…6 · component with fake `fetch` · `F/components/goal-contributions/goal-contributions-edit.spec.tsx`
  with `test/goal-edit-harness.tsx` (both owners, view, page title, one outside link; pattern of
  `goal-delete-harness`). Cases: open on a row, prefill, Goal and Project as text; dialog checks
  (initial focus Date, Tab/Shift+Tab wrap, outside under `aria-hidden`, outside `.focus()`
  pulled back, focus on close at the row's Edit or the page title when gone); changed values +
  `it.each` Esc / outside click / close control → Unsaved Changes; Cancel with changed values
  closes without a question, focus on Edit; cross-week line; save → one PATCH with `version`,
  re-read of latest and total, no toast; AC-4 refusals (`date_in_future`,
  `goal_not_active_on_date`, `week_finalized` with row not finalized → under Date;
  `week_finalized` with row finalized, `project_archived`, `goal_archived` → locked;
  `goal_completed` → locked, Reopen text; `404` → closes, title focus, toast; `500`/timeout →
  banner, one PATCH); AC-5 stale: row present → re-read values + banner, next Save sends the new
  `version`; row locked → locked (Completed text when it is the only reason); same `version` and
  failed re-read → save-failed banner; AC-6 stale with row left → closes, no Unsaved question,
  title focus, toast in `en` and `uk`, exactly one PATCH.
- AC-2 · existing, unchanged, run: `hooks/use-edit-contribution-form.spec.tsx` (the titles the
  spec lists: Enter, Ctrl+Enter, "leaving the dialog" group, Back, reload/tab close,
  Stay/Discard), `components/contribution-form-view/day-total-warning.spec.tsx`,
  `hooks/use-cross-week-line.spec.tsx`.
- AC-4…6 · unit · `F/hooks/use-edit-contribution-reload.spec.tsx` (extend), with `section`: fresh
  → row set, reset, `true`; locked → lock via `lockReasonOf`; same version → `false`; failed read
  → `false`; `left` → `onLeft` once, `true`, no `onUnchanged`; `handleWeekFinalized` for
  `locked`, `fresh`, `left`, `unchanged`; list path with no `section` unchanged.
- AC-6 · unit · `F/hooks/use-edit-contribution-state.spec.tsx` (create): `handleLeft` closes,
  forgets the opener, focuses the title, one destructive toast with the stale title and not
  `errors.contribution_not_found`.
- AC-5, AC-6 · unit · **update** `F/utils/to-reloaded-latest-row.spec.ts`: "is unchanged, never
  gone, when the entry is missing from the five newest" now expects `{ kind: 'left' }` for both
  items-without-row cases; no data, `session_ended`, `failed` stay `unchanged`.
- AC-1, AC-3, AC-4 · component · `F/components/goal-contributions/goal-contributions-gate.spec.tsx`
  (extend, mock owner): Edit owner wraps the Delete owner and the view, not the Add dialog;
  `latest` is `{ goalId, to: today }`, `to` `''` when `today` is null.
- AC-7 · existing, unchanged: `use-edit-contribution-reload.spec.tsx` list cases ("reads the list
  of the filters in the URL…", "stale + the row gone from the list…"),
  `goal-contributions-delete-refused.spec.tsx`, `goal-contributions-delete.spec.tsx`,
  `contribution-list/contribution-table.spec.tsx`; moved only: `edit-contribution/*.spec.tsx`,
  `contribution-edit-gate/index.spec.tsx`.
- AC-1 · manual, deferred (`tests.md` → Deferred manual checks; US-05-20-ops AC-3/AC-4, NFR-006):
  real browser at 320 px, Goal Details with an editable row shows Edit and Delete with no
  horizontal page scroll; Tab shows the focus ring on Edit then Delete; the dialog fits with a
  16 px margin. Evidence: width, screenshot or observation.

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then
  `pnpm turbo run lint typecheck test --filter=@archipelago/web`; read lint warnings of the
  changed files.
- `src/components/component-folders.spec.ts` (new component folders) is part of `test`.
- `node scripts/pattern-check.mjs --gate`; `pnpm build`; `pnpm format:check`.
