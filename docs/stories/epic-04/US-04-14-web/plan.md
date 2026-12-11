---
artifact_type: implementation_plan
story: US-04-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T08:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-14-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-14-web — Plan

## Approach

Mirror the delivered `DeleteContribution` owner (context, state hook, `use()` hook) for Restore: an
owner `RestoreContribution` above the rows holds pending, the lock and the refresh edge, because
the `['contributions']` invalidation unmounts the clicked button before `router.refresh()` runs.
The call/edge logic copies `useGoalState` (lock ref, `visit` counter, `useTransition` refresh,
one `useEffect` on the edge) but lives in `features/contributions` (R10: nothing imported from
goals/projects). Rows get a hook-free `ContributionRowRestriction` that replaces the inline
Finalized badge; its Restore button is the only hook-using part. The restriction is one pure util
next to `isEditableContribution`. `project.id` is kept in the row parser and browser guard
(spec → BFF and data). No new route, no api change, no new library, no new style class.

## Changes

Paths are under `apps/web/src/` unless noted; `F/` = `features/contributions/`.

| #   | File (create / modify)                                              | What and why                                                                                                 | AC      |
| --- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------- |
| 1   | `lib/api/list-contributions.ts` (modify)                            | `project` gets `id: string`; `toRow` requires and keeps it; fix doc comment                                  | 2, 3, 4 |
| 2   | `F/requests/get-contribution-list-page.ts` (modify)                 | `isContributionListItem` also requires string `project.id`                                                   | 2, 3, 4 |
| 3   | `F/types.ts` (modify)                                               | `RestoreTarget`, `RestoreOutcome`, `ContributionRestriction`, `RestoreContributionValue` (below)             | 1–6     |
| 4   | `F/utils/contribution-restriction.ts` (create)                      | `contributionRestriction(row): ContributionRestriction`; finalized first                                     | 1, 2, 6 |
| 5   | `F/requests/post-restore-goal.ts` (create)                          | `postRestoreGoal(id, redirectIfEnded): Promise<RestoreOutcome>` (spec → BFF)                                 | 3, 4, 5 |
| 6   | `F/requests/post-restore-project.ts` (create)                       | `postRestoreProject(id, redirectIfEnded)`; no `project_archived`                                             | 3, 4, 5 |
| 7   | `F/components/restore-contribution-context.ts` (create)             | `createContext<RestoreContributionValue \| null>(null)`                                                      | 3       |
| 8   | `F/hooks/use-restore-contribution-state.ts` (create)                | Owner state, spec Behavior steps 1–6 (below)                                                                 | 3, 4, 5 |
| 9   | `F/hooks/use-restore-contribution.ts` (create)                      | `use(context)`, throws outside the owner (as `use-delete-contribution.ts`)                                   | 3       |
| 10  | `F/components/restore-contribution.tsx` (create)                    | `RestoreContribution({ children })` owner, provides the context only                                         | 3       |
| 11  | `F/components/contribution-restore-action.tsx` (create)             | `ContributionRestoreAction({ row, target })` button (below)                                                  | 1, 2, 3 |
| 12  | `F/components/contribution-row-restriction.tsx` (create)            | `ContributionRowRestriction({ row, restriction, locale })`, hook-free (below)                                | 1, 2, 6 |
| 13  | `F/components/contribution-table.tsx` (modify)                      | Inline Finalized badge becomes `ContributionRowRestriction` when restriction is non-null; drop `Lock` import | 1, 2, 6 |
| 14  | `F/index.ts` (modify)                                               | Export `RestoreContribution`                                                                                 | 3       |
| 15  | `app/[locale]/(protected)/contributions/(list)/layout.tsx` (modify) | Wrap `ContributionList` in `RestoreContribution` inside `DeleteContribution`; fix doc comment (F5)           | 3       |
| 16  | `features/i18n/messages/en.json`, `uk.json` (modify)                | `contributions.list.restriction.*`, 8 keys (spec → Strings)                                                  | 1–4     |
| 17  | `docs/architecture/module-map.md` (modify)                          | `contributions` web row: describe row Restore (owner `RestoreContribution`)                                  | docs    |

Details the table cannot hold:

- **#3** `RestoreTarget = 'goal' | 'project'`; `RestoreOutcome` kinds `restored`, `project_archived`,
  `session_ended`, `unexpected`; `ContributionRestriction = 'finalized' | 'goal-archived' |
'project-archived' | 'both-archived' | null`; `RestoreContributionValue = { restore(row:
Pick<ContributionListItem,'id'|'goal'|'project'>, target, event: MouseEvent<HTMLElement>): void;
pending: { rowId: string; target: RestoreTarget } | null }`.
- **#5/#6** `POST /api/{goals|projects}/{id}/restore`, no body, id URL-encoded; `200` restored; `401`
  `session_ended` if `redirectIfEnded(json)` else `unexpected`; goal `409` code `project_archived`;
  anything else or a throw `unexpected` (model `post-goal-transition.ts`).
- **#8** `useMutation` (no retry; `onSettled` skips `session_ended`, else awaits `invalidateQueries`
  for `CONTRIBUTIONS_QUERY_KEY`, `GOAL_LIST_QUERY_KEY`, `PROJECTS_QUERY_KEY`); sync lock ref; `visit`
  ref; `pending` is state, outcome and clicked element are refs; `useTransition` + `router.refresh()`;
  one `useEffect` on the refresh edge clears pending and lock, shows the toast, sets focus;
  `useLayoutEffect` cleanup bumps `visit`, clears all, `reset()`. Toasts through
  `showErrorToast` / `dismissErrorToast` directly. Model: `use-goal-state.ts`.
- **#11** `Button variant="outline" size="sm"`, `ArchiveRestore` icon `aria-hidden`, visible label
  `restoreGoal` / `restoreProject`, `aria-label` from `restoreGoalLabel` / `restoreProjectLabel` via
  `formatMessage`, `whitespace-nowrap`; pending matches `rowId` and `target` gives `isLoading
keepFocus`; any other pending gives `disabled keepFocus`; `onClick` calls `restore(row, target, e)`.
- **#12** `<span className="data-table-tags mt-1.5">` with the `badge badge-neutral whitespace-nowrap`
  - `Lock` badge (text by restriction); unless finalized, `ContributionRestoreAction` with target
    `project` for project / both, `goal` for goal-archived, `key={target}`.

Order: 1–2 → 3–4 → 5–6 → 7–10 → 11–13 → 14–15 → 16–17. Nothing generated.

## Impact

- `ContributionRow.project.id` flows to `GET /api/contributions` and `/api/contributions/latest`
  bodies (`LatestContribution` picks no Project field: unchanged). Extra `id` field in `/api/contributions`
  is additive for the browser guard.
- Existing tests needing only **setup**: every spec rendering `ContributionTable` /
  `ContributionList` with an archived row in an open week wraps in `RestoreContribution` (or
  `RestoreContributionContext`): `contribution-table.spec.tsx`, `contribution-list.spec.tsx`.
  Finalized-only rows render without the owner, since no Restore button mounts.
- Type-only fixtures gaining `project.id` (also whole-object `it.each` overrides):
  `contribution-table.spec.tsx`, `contribution-delete-action.spec.tsx`, `contribution-list.spec.tsx`,
  `use-edit-contribution-reload.spec.tsx`, `use-contribution-list.spec.tsx`, `to-reloaded-row.spec.ts`,
  `to-latest-contributions.spec.ts`, `get-contribution-list-page.spec.ts`,
  `test/edit-contribution-harness.tsx` (and the other harnesses/fixtures that fail typecheck:
  run `pnpm --filter @archipelago/web typecheck` to find them). `features/goals/**` untouched.
- Unchanged: Edit / Delete actions, `isEditableContribution`, Goal and Project Details Restore,
  BFF routes, ADR-019 keys, the Add dialog and filter gates (re-read only through `router.refresh()`).
- Behavior kept: Finalized badge copy, `data-table-tags` markup and `mt-1.5` for finalized rows.

## Patterns

| §   | Topic                  | How the plan follows it (Changes #)                                                                                       |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | React Compiler         | No `useMemo` / `useCallback` / `memo`; refs for lock, visit, outcome, element: #8                                         |
| 5   | Context                | Owner holds transient UI state of the user's own action; `use()`: #7, #9, #10                                             |
| 6   | Suspense / transitions | Refresh in `useTransition`; no `loading.tsx`; owner sits inside the existing Suspense: #8, #15                            |
| 7   | BFF errors             | Outcomes as values, `401` via `redirectIfEnded`, toasts via `showErrorToast`: #5, #6, #8                                  |
| 8   | File roles             | One role per file, row part hook-free, no goals/projects import: #4–#14                                                   |
| 9   | Styles                 | Reuses `.badge-neutral`, `.data-table-tags`, `buttonVariants`; the badge class set moves into #12 (single home): #12, #13 |
| 9a  | Interactive elements   | `isLoading keepFocus` / `disabled keepFocus`; focus to title when the trigger is gone: #8, #11                            |
| 10  | Localization           | All text from `en` / `uk` keys, placeholders via `formatMessage`: #11, #12, #16                                           |
| 12  | Tests                  | Time not involved; sonner toasts dismissed in `afterEach`; fetch stubbed: see AC → test matrix                            |
| 13  | Browser navigation     | `router.refresh()` from `next/navigation`, no `window.location`: #8                                                       |

## Decisions

- **Own owner, not `useGoalState` reuse:** `features/goals` / `features/projects` hooks are not
  exported; importing past `index.ts` breaks pattern 08 (R10). Two small request files are the
  cost; no shared abstraction without a second real use.
- **`pending` as state, the rest as refs:** only pending changes what renders; lock, visit,
  outcome and clicked element do not.
- **`router.refresh()`:** `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` → `router.refresh()`; run inside `startTransition` (pattern 13).
- No new library, ADR or config flag. ADR-001, 016 §4/§6, 019 followed as quoted in `context.md`.
- ADR-004 vectors: no mirrored validation rule in this story.

## AC → test matrix

Specs sit beside their file (Vitest). `update` = an existing expectation changes (hash recorded at TEST_FIRST).

| AC         | Level         | Test file                                                                                   | Cases                                                                                     |
| ---------- | ------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1, 2, 6    | unit          | `F/utils/contribution-restriction.spec.ts` (new)                                            | none; goal; project; both; finalized wins over each archived combination; finalized alone |
| 2, 3, 4    | unit          | `lib/api/list-contributions.spec.ts` (update)                                               | `trimmed` keeps id (test renamed); missing / non-string id → `unexpected`                 |
| 2, 3, 4    | unit          | `F/requests/get-contribution-list-page.spec.ts` (update)                                    | fixtures gain id; missing / non-string `project.id` → `failed`                            |
| 2, 3, 4    | route handler | `app/api/contributions/route.spec.ts` ~l.196, `route.int-spec.ts` ~l.81                     | BFF body project gains `id: 'p-1'`                                                        |
| 3, 4, 5    | unit          | `F/requests/post-restore-goal.spec.ts` (new)                                                | URL, no body, id encoded; 200; 409 two codes; 401 ×4; 500; bad JSON; network              |
| 3, 4, 5    | unit          | `F/requests/post-restore-project.spec.ts` (new)                                             | URL, no body; 200; 401 ×4; 409 → `unexpected`; 500; network                               |
| 3, 4, 5    | hook          | `F/hooks/use-restore-contribution-state.spec.tsx` (new)                                     | see list below                                                                            |
| 3          | hook          | `F/hooks/use-restore-contribution.spec.tsx` (new)                                           | value inside the owner; throws outside                                                    |
| 1, 2, 3, 6 | component     | `F/components/contribution-restore-action.spec.tsx` (new)                                   | names en / uk; click args; spinner only on `rowId` + `target`; others `aria-disabled`     |
| 1, 2, 6    | component     | `F/components/contribution-row-restriction.spec.tsx` (new)                                  | goal / project / both / finalized (± archived) badges and buttons; uk copy                |
| 1, 2, 6    | component     | `F/components/contribution-table.spec.tsx` (update + add)                                   | update archived cases; add both, finalized + archived (below)                             |
| 2, 3, 6    | component     | `F/components/restore-contribution.spec.tsx` (new), `test/restore-contribution-harness.tsx` | live list, both-archived row (below)                                                      |
| 1–4        | unit          | `features/i18n/messages/contribution-restore-strings.spec.ts` (new)                         | en / uk parity of 8 keys, placeholders present, none empty                                |
| 2, 3       | component     | `F/components/contribution-list.spec.tsx` (setup only)                                      | existing cases pass with the owner wrapped                                                |
| 1, 3, 6    | manual        | `tests.md` row                                                                              | keyboard path, focus after success, 320 px wrap; evidence: notes; browsers: US-04-15-ops  |

Table spec update: `contribution-table.spec.tsx` → "gives the row of %s no Edit action" and "… no
Delete action, its badge unchanged", cases "an archived Goal" / "an archived Project": the old
`queryByRole('button')` null narrows to no `Edit:…` / `Delete:…` button, plus the archived badge and
Restore button; the "a finalized week" case and other rows stay.

Restore spec: Restore Project → project route, re-read, row shows "Goal archived" + Restore Goal and
no Edit / Delete; Restore Goal → Edit / Delete back (also a Completed Goal); a finalized row of the
same Goal stays "Finalized" only; failure toast; no success toast.

Hook spec cases (AC-3, 4, 5): pending until the three invalidations and the refresh end; the three
keys invalidated; second click ignored while locked; success shows no toast, focus to the page
title when the element is gone; `200` for an already-restored entity is success; `project_archived`
gives a `warning` toast after the re-read; `unexpected` gives the `destructive` `errors.unexpected`
toast after it; a still-connected element keeps focus; `session_ended` redirects, no invalidation,
no refresh, pending cleared; the previous toast is dismissed on start; a stale `visit` drops
refresh, toast and focus; one fetch only (no retry).

## Checks

- `pnpm --filter @archipelago/web prisma:generate` once, then `pnpm --filter @archipelago/web lint`, `typecheck`, `test`; `pnpm --filter @archipelago/web test:int` (the `route.int-spec.ts` body changes, needs DB + `apps/web/.env`); `pnpm build`; `pnpm format:check`.
- Read lint warnings of every new / changed file, not only the exit code.
- `grep -rn "badge-neutral whitespace-nowrap" apps/web/src` shows the class set in one component for rows.
