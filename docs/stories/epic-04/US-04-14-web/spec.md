---
artifact_type: specification
story: US-04-14-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T08:09:24Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-11T08:05:34Z, from: HUMAN_SPEC_APPROVAL, comment: 'fix F1 and F2' }
  - { at: 2026-12-11T08:08:21Z, from: SPEC_REVIEW, key: changes_required }
---

# US-04-14-web — Restore a Goal or Project from a Contribution row

## Summary

On the Contributions List, a row of an open week whose Goal or Project is archived shows an
archived badge and one in-row **Restore Project** (first) or **Restore Goal** button. It calls the
delivered BFF restore route at once; the list, Goals, Projects and the page's server data are
re-read, then the row gets Edit / Delete back. A failure is the error toast. A finalized row stays
read-only whatever is restored.

## Acceptance criteria

- **AC-1** Given a row of an open week whose Goal is archived and Project is not, then its Goal
  cell's tags line shows the "Goal archived" badge and a **Restore Goal** button whose accessible
  name is "Restore Goal “{goal}”"; the row has no Edit or Delete.
  _(CON-AC-26, epic §3 Restoring archived entities, §3 Edit/Delete archived blocks, §6 actions, BR-014 D24, §9 state 15, §9 design refinements, NFR-005, C3, R1, R2)_
- **AC-2** Given a row of an open week whose Project is archived, then the tags line shows
  "Project archived" (Goal not archived) or "Goal and project archived" (both) and only
  **Restore Project**, named "Restore Project “{project}”"; after a successful Restore Project a
  row whose Goal is still archived shows "Goal archived" + Restore Goal (AC-1), never Edit or
  Delete. _(CON-AC-27, BR-009, BR-011, FR-020, epic §10 EPIC-02, §9 design refinements, C3, R3)_
- **AC-3** Given I activate a Restore button, then the call runs at once with no confirmation; the
  clicked button is pending (spinner, `aria-busy`, label and focus kept) and no other Restore can
  start until the `['contributions']`, Goals List and Projects queries and `router.refresh()` have
  all finished; then no notification is shown, the row shows its new state (Edit / Delete back
  when nothing else restricts it, also for a Completed Goal) and the focus moves to the page title,
  since the clicked button is gone. A `200` for an entity already restored elsewhere is this
  success. _(FR-015, FR-049, D-02-22, ADR-016 §4, NFR-003 D30, epic §10 EPIC-03, C1, R5–R7, R11, R12)_
- **AC-4** Given the restore call fails, then after the same re-read the error toast is shown:
  `warning` "This goal's project was archived, so the goal wasn't restored." for Restore Goal
  answered `409 project_archived` (the row then offers Restore Project), else `destructive`
  `errors.unexpected`; nothing is retried; the focus stays on the clicked button if it is still
  shown, else moves to the page title. _(FR-049, ADR-016 §6, §9 state 16, C1, C2, R8)_
- **AC-5** Given the call answers a `401` that `useSessionEndedRedirect` takes (`session_invalid`,
  `session_expired`, `session_missing`), then its redirect runs; no toast, no invalidation, no
  refresh. Any other `401` is the failure of AC-4. _(pattern 07, R9)_
- **AC-6** Given a row of a finalized week whose Goal or Project (or both) is archived, then it
  shows only the "Finalized" badge, no Restore, no Edit or Delete — before and after a Restore of
  that Goal or Project from another row. _(CON-AC-18, CON-AC-28, BR-015, epic §3, §4 item 5, R4)_

## Out of scope

- Keyboard pass in Chrome, Firefox and Safari: US-04-15-ops (D-04-11, NFR-005 Tables and
  browsers); this story keeps a manual check row (stage contract → Manual checks).
- Any api change and any new BFF route or route handler: the US-04-05-api item fields and the
  delivered restore routes are used as is. The list parser and browser guard keep `project.id`
  (BFF and data → Row data), which the api already sends.
- Restore on Goal / Project Details (delivered); Archive from a row.
- NFR-007 (light theme, orange not an error color): met by reusing `badge-neutral`, `outline` and
  the existing toast tones; no new token.

## Design — web

### Route

- `/[locale]/contributions`, group `(list)`; no new route, page or route handler.
- `app/[locale]/(protected)/contributions/(list)/layout.tsx`: wrap `ContributionList` in the new
  owner `RestoreContribution`, inside `DeleteContribution` (composition only).
- Owner and row parts are Client Components; the table already renders inside the client
  `ContributionList`.
- Server re-read: `router.refresh()` in `useTransition` (re-renders the filter options, the Add
  dialog's Goals, the header block) — `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`
  → `router.refresh()`; pattern 13.

### Components (`features/contributions/`, pattern 08)

- `utils/contribution-restriction.ts` — `contributionRestriction(row): ContributionRestriction`
  = `'finalized' | 'goal-archived' | 'project-archived' | 'both-archived' | null`; finalized wins
  (R4). Next to `isEditableContribution` (unchanged).
- `requests/post-restore-goal.ts` — `postRestoreGoal(id, redirectIfEnded): Promise<RestoreOutcome>`.
- `requests/post-restore-project.ts` — `postRestoreProject(id, redirectIfEnded): Promise<RestoreOutcome>`.
- `types.ts` — `RestoreTarget = 'goal' | 'project'`; `RestoreOutcome` = `{ kind }` with
  `kind` one of `restored`, `project_archived`, `session_ended`, `unexpected`; `ContributionRestriction`;
  `RestoreContributionValue = { restore(row, target, event): void; pending: { rowId, target } | null }`.
- `components/restore-contribution-context.ts` — `createContext<RestoreContributionValue | null>`,
  as `delete-contribution-context.ts`.
- `hooks/use-restore-contribution-state.ts` — the owner's state (Behavior below).
- `hooks/use-restore-contribution.ts` — `useRestoreContribution()` reads the context with `use()`,
  throws outside the owner (pattern 05).
- `components/restore-contribution.tsx` — owner, provides the context around `children`;
  exported from `index.ts`.
- `components/contribution-row-restriction.tsx` — one row's tags line, hook-free: the badge for
  its restriction and, unless `finalized`, `ContributionRestoreAction` for its target, keyed by target.
- `components/contribution-restore-action.tsx` — the Restore button; its one hook call is
  `useRestoreContribution()` (as the Edit and Delete actions).
- `components/contribution-table.tsx` (changed) — renders `ContributionRowRestriction` for each
  row with a non-null restriction, replacing the inline Finalized badge; Actions cell unchanged
  (Edit / Delete already hide on these rows).

Why an owner: the `['contributions']` invalidation re-reads the rows before `mutateAsync`
resolves, so the clicked button unmounts before `router.refresh()` starts; pending, the refresh
edge and the Activity cleanup must live above the rows (precedent `DeleteContribution`; pattern 05
allows it: transient UI state of the user's own action, no server data). Restore does not depend
on Edit's `open` (R13). Nothing is imported from `features/goals` / `features/projects` (R10).

### Behavior — `useRestoreContributionState`

1. **Start:** ignored while the synchronous lock ref or a pending call is held; dismisses the
   owner's previous toast; stores the clicked element (`event.currentTarget`),
   `pending = { rowId, target }` and the current `visit`.
2. **Call:** `useMutation` → `postRestoreGoal(goal.id)` or `postRestoreProject(project.id)`; no retry.
3. **onSettled:** unless `session_ended`, await `invalidateQueries` of `CONTRIBUTIONS_QUERY_KEY`,
   `GOAL_LIST_QUERY_KEY`, `PROJECTS_QUERY_KEY`.
4. **After the call:** dropped if `visit` changed (only refresh, toast and focus; the
   invalidation of step 3 has run); `session_ended` → clear pending and the lock only (AC-5);
   else keep the outcome and `startTransition(() => router.refresh())`.
5. **Edge** (that transition ends): clear pending and the lock; `project_archived` → warning toast,
   `unexpected` → destructive toast, both via `showErrorToast` directly (outlives the re-read,
   pattern 07, R8); focus: element still `isConnected` → left there, else `focusPageTitle()`.
6. **Activity:** `useLayoutEffect` cleanup increments `visit`, clears pending, outcome and lock,
   resets the mutation.

### UI states

- **Goal archived:** `badge badge-neutral whitespace-nowrap` + `Lock` icon "Goal archived";
  `Button variant="outline" size="sm"` + `ArchiveRestore` icon "Restore Goal"; Actions empty.
- **Project archived:** badge "Project archived"; "Restore Project".
- **Both archived:** badge "Goal and project archived"; "Restore Project" only.
- **Finalized (± archived):** existing "Finalized" badge only; no button; Actions empty.
- **Restoring, clicked button:** `isLoading keepFocus` (spinner, `aria-busy`, `aria-disabled`,
  sr-only `common.loading`, label kept). The marker matches `rowId` **and** `target`, so a Restore
  Goal that replaces the row's Restore Project never shows the spinner.
- **Restoring, other Restore buttons:** `disabled keepFocus` (`aria-disabled`, no spinner, click
  ignored); links, Edit and Delete of other rows stay usable (R5).
- **Success:** the row's new state, no toast (FR-049). **Error:** toast per AC-4.
- **320 px:** `.data-table-tags` (flex-wrap) wraps badge and button under the Goal name; button
  `whitespace-nowrap`; no horizontal page scroll (NFR-006, mobile release gate).

### Design

- Mockup `01-contributions-list.html`: states 15 Archived Goal / Project, 15 Restoring, 16 Error
  notification, 14 Finalized; markup in `contributions.js` `restriction()`, `table()`.
- Corrections: README → EPIC-04 Restricted rows; EPIC-03 Dialogs (Restore at once); Foundations
  Messages (no success toast), Actions (`outline`), Badges (`badge-neutral`, label carries the
  meaning), Tables (Tab, row never clickable), Mobile.
- Override: the mockup's raw `aria-disabled` + spinner markup → `Button isLoading keepFocus`
  (pattern 9a Loading).
- Tokens / classes: none new (`.badge`, `.badge-neutral`, `.data-table-tags`, `buttonVariants`).

### Strings (`contributions.list.restriction`, en / uk)

| Key                    | en                                                             | uk                                                      |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------- |
| `goalArchived`         | Goal archived                                                  | Ціль в архіві                                           |
| `projectArchived`      | Project archived                                               | Проєкт в архіві                                         |
| `bothArchived`         | Goal and project archived                                      | Ціль і проєкт в архіві                                  |
| `restoreGoal`          | Restore Goal                                                   | Відновити ціль                                          |
| `restoreProject`       | Restore Project                                                | Відновити проєкт                                        |
| `restoreGoalLabel`     | Restore Goal “{goal}”                                          | Відновити ціль «{goal}»                                 |
| `restoreProjectLabel`  | Restore Project “{project}”                                    | Відновити проєкт «{project}»                            |
| `projectArchivedToast` | This goal's project was archived, so the goal wasn't restored. | Проєкт цієї цілі заархівували, тому ціль не відновлено. |

Reused: `contributions.list.finalized`, `errors.unexpected`, `common.loading`; placeholders via
`formatMessage` (pattern 10, localization release gate). The toast is its own key (C2).

### BFF and data

- `POST /api/goals/{id}/restore` (no body): `200` → `restored`; `401` with `redirectIfEnded`
  true (`session_invalid`, `session_expired`, `session_missing`) → `session_ended`, other `401`
  → `unexpected`; `409 project_archived` → `project_archived`; anything else, network error or
  unreadable JSON → `unexpected` (as `postGoalTransition`).
- `POST /api/projects/{id}/restore` (no body): `200` → `restored`; `401` mapped as for Goals;
  anything else → `unexpected` (the route has no `project_archived`).
- Both routes exist (`withSameOrigin`, `200 { id }`); the `200` body is not read; requests never
  reject or log (patterns 07, 08).
- Row data (changed): the api sends `project.id` (US-04-05-api `ContributionProjectDto`); the
  web row drops it today and now keeps it:
  - `lib/api/list-contributions.ts`: `ContributionRow.project` gets `id: string`; the doc
    comment drops "no Project id"; `toRow` requires a string `project.id` and keeps it, so
    `GET /api/contributions` returns it.
  - `features/contributions/requests/get-contribution-list-page.ts`: `isContributionListItem`
    also requires a string `project.id` (only this check is added).
- Re-read after every call but a session end: `['contributions']` (list, total, latest,
  day-total), `['goals','list']`, `['projects']` (ADR-019, ADR-016 §6) and `router.refresh()`
  (C1). No session effect beyond `useSessionEndedRedirect`.

### Accessibility

- Name: `aria-label` from `restoreGoalLabel` / `restoreProjectLabel`, starting with the visible
  label (WCAG 2.5.3, C3); icon `aria-hidden`.
- Keyboard: `<button type="button">` in the row header cell, reached by Tab after the Goal link;
  Enter / Space; `focus-ring` from `buttonVariants`; focus per AC-3 / AC-4 (pattern 9a).
- Status by badge text, not color (NFR-005); pending by `aria-busy`; `sm` 32 px target (WCAG 2.5.8).

### Tests (for the plan; ADR-001, pattern 12)

- Util: the five results; finalized wins with each archived combination (AC-6).
- Row parser (AC-2–4): `list-contributions.spec.ts` — the row keeps `project.id`; a row with no
  or a non-string `project.id` → `unexpected`. `get-contribution-list-page.spec.ts` — the same
  pair (`failed` for the bad row).
- Requests: each mapping above (all three session codes, a non-session `401`), network error,
  no body sent (AC-3–5).
- Hook (`renderHook`): lock / one at a time; pending until invalidation and refresh end; three
  keys invalidated; toasts on the edge; focus rule; session end; stale `visit` (AC-3–5).
- Table component, by role and name: badges, buttons, accessible names, no Edit / Delete,
  finalized + archived, spinner only on the clicked `rowId` + `target`, others `aria-disabled`
  (AC-1, 2, 6).
- Messages parity for the new keys; sonner toasts dismissed in `afterEach`.
- Existing specs that render `ContributionTable` / `ContributionList` with an archived row in an
  open week add the `RestoreContribution` owner to their setup (finalized-only rows need none).
- Existing expectations this story makes wrong, changed at TEST_FIRST (AC-1, AC-2):
  `contribution-table.spec.tsx` → "gives the row of %s no Edit action" and "gives the row of %s
  no Delete action, its badge unchanged", cases "an archived Goal" / "an archived Project": the
  row's `queryByRole('button')` is `null` narrows to no button named `Edit:…` / `Delete:…`, and
  the row shows its archived badge and its Restore button. The "a finalized week" case, its
  `Finalized` count and the other row's assertions stay as they are.
- Existing expectations the Project id makes wrong, changed at TEST_FIRST: the BFF body in
  `app/api/contributions/route.spec.ts` ("project: { name, archived }", ~l.196) and
  `route.int-spec.ts` (~l.81) gains `id: 'p-1'`; in `list-contributions.spec.ts` the `trimmed`
  helper keeps `project.id` and the test "trims every row … no Project id, no extras" becomes
  "… Project id kept, no extras".
- Type-only fixtures that gain a `project.id` (whole-object `it.each` overrides too):
  `contribution-table.spec.tsx`, `contribution-delete-action.spec.tsx`, `contribution-list.spec.tsx`,
  `use-edit-contribution-reload.spec.tsx`, `use-contribution-list.spec.tsx`, `to-reloaded-row.spec.ts`,
  `to-latest-contributions.spec.ts`, `get-contribution-list-page.spec.ts`,
  `test/edit-contribution-harness.tsx`. `features/goals/**` fixtures are Goal types, untouched.
- Manual: keyboard path and 320 px wrap on the list (handed on to US-04-15-ops, D-04-11).

## Open points

- Module map: the `contributions` web row's "Restore: later EPIC-04 stories" becomes a short
  description of row Restore (owner `RestoreContribution`) at implementation.
- `context.md` → Existing code lists `project { id, … }` on the row; the code had no id until
  this story (spec-review F3).

## Feedback addressed

- **F3 (spec-review v2):** BFF and data → Row data adds `project.id` to `ContributionRow`,
  `toRow` and the browser guard; Tests add the parser / guard cases and name the BFF body,
  parser expectations and fixtures that change; Out of scope narrowed; Open points note.
- **F4 (spec-review v2):** Behavior step 4 says a stale visit drops only refresh, toast and focus.
