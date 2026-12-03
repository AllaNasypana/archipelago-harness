---
artifact_type: implementation_plan
story: US-03-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T20:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
---

# US-03-07-web — Plan

## Approach

Copy the Archive / Restore Project slice into `features/goals`, with three differences: the
`409 project_archived` outcome (D-03-28), an island that stays mounted on a page that can show no
actions (C1), and a disabled Restore described by the "both archived" banner. One client hook
`useGoalState` owns dialog, lock and re-read lifecycle; two thin components render it. The BFF is
one shared adapter plus two one-line adapters and two route handlers, as the project ones. The
only shared move is `focusPageTitle` to `lib/utils` (pattern 08: two features use it). No Goals
TanStack query exists, so nothing is invalidated; the re-read is `router.refresh()`. No api,
Prisma, schema or vector work. Paths are under `apps/web/src/`.

## Changes

Order: types → utils → requests → hooks → components → BFF. Spec sections are in `spec.md`.

- **1** `features/goals/types.ts` (modify) — Add `GoalTransition`, `GoalTransitionOutcome` (`done`, `project_archived`, `session_ended`, `unexpected`, as `{ kind }`), `PendingGoalCall` — exact shapes in spec → Components _(AC 2,3,5,6)_
- **2** `features/goals/constants.ts` (modify) — `GOAL_BANNER_ID = 'goal-both-archived-banner'` _(AC 4)_
- **3** `lib/utils/focus-page-title.ts` (create) — `focusPageTitle(): void`, moved from projects _(AC 2,3,6)_
- **4** `features/projects/utils/focus-project-title.ts` (delete) — Replaced by #3; it has no spec _(AC —)_
- **5** `features/projects/hooks/use-project-state.ts` (modify) — Import `focusPageTitle`; replace the `focusProjectTitle()` calls; nothing else _(AC —)_
- **6** `features/goals/requests/post-goal-transition.ts` (create) — `postGoalTransition(id: string, action: GoalTransition, redirectIfEnded: (body: unknown) => boolean): Promise<GoalTransitionOutcome>`; mapping in spec → Components; never rejects _(AC 2,3,5,6)_
- **7** `features/goals/hooks/use-goal-state.ts` (create) — `useGoalState({ id, archived }: { id: string; archived: boolean })`; returns the list in spec → Components; the spec rules table is the contract; D2, D3 _(AC 2,3,5,6)_
- **8** `components/ui/banner.tsx` (modify) — Optional `id?: string` on the root `div` _(AC 4)_
- **9** `features/goals/components/goal-banner.tsx` (modify) — `both-archived` banner gets `id={GOAL_BANNER_ID}` _(AC 4)_
- **10** `features/goals/components/archive-goal-dialog.tsx` (create) — `ArchiveGoalDialog({ name, open, isBusy, hasError, onOpenChange, onConfirm, onCloseFocus })`, shape of `archive-project-dialog.tsx`; confirm has the `Archive` icon _(AC 1,2,5)_
- **11** `features/goals/components/goal-state-actions.tsx` (create) — `GoalStateActions({ id, name, archived, projectArchived })`; visibility per spec → UI states; always renders the dialog; D4 _(AC 1–6)_
- **12** `features/goals/components/goal-details.tsx` (modify) — `actions` = `div.flex.flex-wrap.gap-2.empty:hidden` with `GoalEditLink` (when `isGoalEditable`) then `GoalStateActions`; always mounted, same tree position _(AC 1,3,4)_
- **13** `features/i18n/messages/en.json`, `uk.json` (modify) — 13 keys under `goals.details`, verbatim from spec → Strings _(AC 1–6)_
- **14** `lib/api/call-goal-transition.ts` (create) — `callGoalTransition(id: string, path: string): Promise<Result<{ id: string }>>`; shape of `call-project-transition.ts`; `isGoalBody`; `expected`: `[401, session_invalid]`, `[401, session_expired]`, `[409, project_archived]`; `server-only` _(AC 2,3,6)_
- **15** `lib/api/archive-goal.ts`, `restore-goal.ts` (create) — `archiveGoal(id)`, `restoreGoal(id)`; `PATH` `satisfies ArchiveGoalData['url']` / `RestoreGoalData['url']` (types exist in `@archipelago/api-client`; no regeneration) _(AC 2,3)_
- **16** `app/api/goals/[id]/archive/route.ts`, `restore/route.ts` — `POST = withSameOrigin(…)`, copy of the project routes; `sessionFailureResponse` carries `409 { code }` _(AC 2,3,6)_

## Impact

- `GoalDetails` always renders a client island: `goal-details.spec.tsx` (already mocks
  `next/navigation`) may need the test providers (`renderWithI18n`, `QueryClientProvider`). Output
  of states with no actions is unchanged (`empty:hidden`).
- `use-project-state.spec.tsx` must pass unchanged; a mock of the old util path moves to
  `@/lib/utils/focus-page-title`.
- `Banner` gains an optional prop; its other callers are unchanged.
- No `index.ts` / `server.ts` change. US-03-08-web later adds Reopen and Mark as Completed beside
  `GoalStateActions`; nothing is prepared for them.
- Spec F7: `mutationFn` is the closure `(action) => postGoalTransition(id, action, redirectIfEnded)`.

## Migration

None.

## Decisions

- **D1** `useMutation` with no `onSettled` (pattern 06, spec F3); `isBusy` = `isPending` or the
  re-read.
- **D2** One copy of the lifecycle, no shared generic hook: the two hooks differ in outcomes and
  focus rules, so a shared one is speculative. Shared: `focusPageTitle`, `showErrorToast`,
  `useSessionEndedRedirect`.
- **D3** Refs as the precedent (`isLocked`, `visit`, `pending: PendingGoalCall`, `wasRefreshing`,
  `toastId`), plus `closeToTitle` for `closedBySuccess`. `run` returns early when locked or
  pending, drops `session_ended` and an earlier visit, applies the "now" column of the spec rules
  table, then `startRefresh(() => router.refresh())`. One effect on the re-read-ended edge applies
  the "after" column against `archived`. Archive `project_archived` order: close, `focusPageTitle`,
  then the `warning` toast (AC-6). Archive `unexpected` closes only when `archived` is now true.
- **D4** Disabled Restore: `Button` sets `aria-disabled` and keeps focus only with `keepFocus` and
  (`disabled` or `isLoading`). Pass `keepFocus`, `disabled={projectArchived}`,
  `aria-describedby={GOAL_BANNER_ID}` when `projectArchived`, `isLoading={isBusy}`; the handler
  returns early when `projectArchived`.
- **D5** Next.js: `router.refresh()` in `startTransition` —
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`; Route
  Handler `POST` with async `params` — `.../03-file-conventions/route.md`. No config flag.
- **D6** No integration test: the BFF is covered by route and adapter unit specs with `fetch` or
  the adapter mocked, as for projects. No ADR needed.

## AC → test matrix

Specs sit beside their file. Existing specs changed: `goal-details`, `goal-banner`, `banner`.

| AC      | Level     | Test file                                                  | Cases                                                                                                                                                                                                                                                                                                                                                                        |
| ------- | --------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1,3,4   | component | `features/goals/components/goal-state-actions.spec.tsx`    | not archived → Archive (outline, icon, no Delete), also Completed; archived → Restore only (default, icon); Project archived and Goal not → nothing; both archived → Restore `aria-disabled`, focusable, described by `GOAL_BANNER_ID`, click makes no fetch; Archive opens the dialog                                                                                       |
| 1,2,5   | component | `features/goals/components/archive-goal-dialog.spec.tsx`   | title, intro with name, four bullets, confirm default variant; en and uk text; `hasError` shows the alert; pending → confirm `aria-busy`, Cancel disabled; pattern 12 dialog set (initial focus on Cancel, Tab wraps, outside `aria-hidden`, outside focus pulled back)                                                                                                      |
| 1,3,4   | component | `features/goals/components/goal-details.spec.tsx` (modify) | Edit then Archive; archived → no Edit; both archived → Restore only; Project archived, Goal not → no actions and no wrapper gap                                                                                                                                                                                                                                              |
| 4       | component | `features/goals/components/goal-banner.spec.tsx` (modify)  | `both-archived` banner has `id` = `GOAL_BANNER_ID`; other kinds none                                                                                                                                                                                                                                                                                                         |
| 4       | component | `components/ui/banner.spec.tsx` (modify)                   | `id` lands on the root; absent by default                                                                                                                                                                                                                                                                                                                                    |
| 2,3,5,6 | hook      | `features/goals/hooks/use-goal-state.spec.tsx`             | every row of the spec rules table incl. toast order; cancel (Cancel, Escape, outside click) → no fetch, focus on Archive; `400`/`403`/`404`/`5xx`/network → alert, dialog stays; pending: Escape ignored, second call while locked → one fetch; lock until re-read ends; repeat `200` is done; Activity cleanup drops a late outcome; next call dismisses the previous toast |
| 2,3,5,6 | unit      | `features/goals/requests/post-goal-transition.spec.ts`     | `200`; `401` with and without redirect; `409 project_archived`; other `409`, `400`, `403`, `404`, `500`, bad JSON, throw → unexpected; `POST`, encoded id, no body                                                                                                                                                                                                           |
| 2,3,6   | route     | `app/api/goals/[id]/archive/route.spec.ts`, `restore/…`    | `200 { id }`; foreign Origin rejected; body not read; 401 codes; `409 project_archived` reaches the browser; `403`/`404`/`400`/throw → `{ code }`                                                                                                                                                                                                                            |
| 2,3,6   | unit      | `lib/api/call-goal-transition.spec.ts`                     | `200` valid → `{ id }`, bad body → unexpected; token failure; expected 401 and 409 codes, other `409` → unexpected; `Authorization` sent; timeout → unexpected; one `fetch`                                                                                                                                                                                                  |
| 2,3     | unit      | `lib/api/archive-goal.spec.ts`, `restore-goal.spec.ts`     | each calls `callGoalTransition` with its path                                                                                                                                                                                                                                                                                                                                |
| 2,3,6   | unit      | `lib/utils/focus-page-title.spec.ts`                       | focuses `PAGE_TITLE_ID`; no element → no throw                                                                                                                                                                                                                                                                                                                               |
| 5       | unit      | `features/i18n/utils/messages.spec.ts` (existing)          | en and uk key parity of the new keys                                                                                                                                                                                                                                                                                                                                         |
| 5       | manual    | row in `tests.md`                                          | Real browser at 320 px: Goal Details with Archive and the open dialog, no horizontal scroll; keyboard focus order; evidence: screenshots and steps. Non-blocking when the jsdom tests pass                                                                                                                                                                                   |

## Checks

Beyond baseline:

- `pnpm --filter @archipelago/web prisma:generate` before web typecheck, test and build.
- `grep -rn "focus-project-title\|focusProjectTitle" apps/web/src` returns nothing; `use-project-state.spec.tsx` and `lib/auth/server-only.spec.ts` stay green.
