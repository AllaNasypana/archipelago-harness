---
artifact_type: implementation_plan
story: US-06-22-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T13:38:41Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-22-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
---

# US-06-22-web — Plan

## Approach

The Archive Project dialog gets the read the Goal dialogs already have. The read-state part of
`useGoalImpact` moves to a shared `useImpactRead<T>` (R8: a second feature needs it), with its
loading line and error Banner as two `components/ui` parts; `useGoalImpact` and the Goal dialogs
become thin users of it. `projects` adds a request, a lines util, a hook, a BFF route and adapter
that mirror the goal-archive ones. D-06-33 is one change in the shared hook (`meta.pageReread:
false`, `refetchOnReconnect: false`) plus one predicate in the page re-read listener, so all three
dialogs stop re-reading together. Archive and Restore stay as they are; the cascade is the api's.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/types/impact-read.ts` (create) | `ImpactReadOutcome<T> = { kind: 'impact'; impact: T } \| { kind: 'session_ended' } \| { kind: 'failed' }`; `ImpactReadState = 'loading' \| 'failed' \| 'ready'` | 3, 4 |
| 2 | `src/features/goals/types.ts` (modify) | `GoalImpactOutcome = ImpactReadOutcome<GoalImpact>`; `UseGoalImpact.state` is `ImpactReadState` | 7 |
| 3 | `src/features/projects/types.ts` (modify) | `ProjectArchiveImpact = { goalCount: number; weeks: AffectedWeek[] }` (type-only import of `@/lib/api/affected-weeks`, as goals) | 1 |
| 4 | `src/features/projects/constants.ts` (modify) | `PROJECT_ARCHIVE_IMPACT_QUERY_KEY = ['project-archive-impact'] as const` (outside `['projects']`, `['goals','list']`) | 5 |
| 5 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | Spec Strings: add `projects.details.archiveDialog.goals` / `.weeks` plurals; remove `keepsStatuses`, `weeklyFocus`; move `goals.details.impact` → `common.impact` (`loading`, `error`, texts unchanged). Key parity and plural categories are checked by the existing `messages.spec.ts` | 1, 2, 3, 4 |
| 6 | `src/features/projects/utils/project-archive-impact-lines.ts` (create) | `projectArchiveImpactLines(locale: Locale, messages: Messages, impact: ProjectArchiveImpact): { goalsLine: string \| null; weeksLine: string \| null }`; `formatPlural` by `goalCount` / week count, `formatCalendarRange`, `formatList`, `formatMessage`; `null` for 0 | 1, 2 |
| 7 | `src/hooks/use-impact-read.ts` (create) | `useImpactRead<T>({ queryKey, read, isOpen }): { state, impact: T \| null, isRetrying, retry, retryRef, cancelRef }`; the query and retry of `useGoalImpact` moved as they are, plus `meta: { pageReread: false }` and `refetchOnReconnect: false`; `read(redirectIfEnded)` gets the `useSessionClearRedirect` handler; no locale, no lines | 3, 4, 7 |
| 8 | `src/features/goals/hooks/use-goal-impact.ts` (modify) | Keeps `useGoalImpact({ goalId, kind, isOpen }): UseGoalImpact`; calls `useImpactRead` with key `[...GOAL_IMPACT_QUERY_KEY, kind, goalId]` and `getGoalImpact`; adds `lines` from `goalImpactLines` when `ready` | 7 |
| 9 | `src/features/projects/requests/get-project-archive-impact.ts` (create) | `getProjectArchiveImpact(projectId: string, redirectIfEnded: (body: unknown) => boolean): Promise<ImpactReadOutcome<ProjectArchiveImpact>>`; spec Components row for the validation (`goalCount` non-negative integer, every week two `isDateShape`); never rejects | 1, 4 |
| 10 | `src/features/projects/hooks/use-project-archive-impact.ts` (create) | `useProjectArchiveImpact({ projectId, isOpen }): { state, goalsLine, weeksLine, isRetrying, retry, retryRef, cancelRef }`; `useImpactRead` with key `[...PROJECT_ARCHIVE_IMPACT_QUERY_KEY, projectId]`, lines from #6 when `ready` (else `null`) | 1–4, 7 |
| 11 | `src/components/ui/impact-loading-line/index.tsx` (create) | `ImpactLoadingLine()`: `<li><span role="status" className="text-muted-foreground">` with `common.impact.loading` via `useI18n` (moved from `GoalImpactLines`) | 3 |
| 12 | `src/components/ui/impact-error/index.tsx` (create) | `ImpactError({ isRetrying, onRetry, retryRef })`: the `GoalImpactError` Banner, title `common.impact.error`, button `common.loadMore.retry` | 4 |
| 13 | `src/features/goals/components/goal-details-gate/goal-impact-lines.tsx` (modify), `goal-impact-error.tsx` (delete), `archive-goal-dialog.tsx`, `complete-goal-dialog.tsx` (modify) | Lines component renders `ImpactLoadingLine` while loading, drops its `loadingText` prop; dialogs render `ImpactError` and stop passing the loading text | 7 |
| 14 | `src/features/projects/components/project-details-gate/archive-project-dialog.tsx` (modify) | New prop `projectId`; `useProjectArchiveImpact({ projectId, isOpen: open })`; `cancelRef` on Cancel; list: `goalsLine` (or `ImpactLoadingLine` while `loading`), `blocksWork`, `weeksLine`, `nothingDeleted`; `ImpactError` when `failed`, then the archive `Banner`; confirm `keepFocus`, `disabled={!isReady}`, `isLoading={isBusy}`, `onClick={() => isReady && onConfirm()}`, no icon | 1–5 |
| 15 | `src/features/projects/components/project-details-gate/project-state-actions.tsx` (modify) | Passes `projectId={id}` | 3 |
| 16 | `src/components/layout/page-reread-listener/mark-active-queries.ts` (modify) | Export `isPageRereadQuery(query: Query): boolean` (`query.meta?.pageReread !== false`); `markActiveQueries` skips a query it rejects | 7 |
| 17 | `src/components/layout/page-reread-listener/use-page-reread.ts` (modify) | `startReread` calls `invalidateQueries({ predicate: isPageRereadQuery }, { cancelRefetch: false })`; holds, refresh, poll unchanged | 7 |
| 18 | `src/lib/api/get-project-archive-impact.ts` (create) | `getProjectArchiveImpact(projectId: string): Promise<Result<{ goalCount: number; weeks: AffectedWeek[] }>>`, `server-only`, as `get-goal-archive-impact.ts`; path `satisfies GetProjectArchiveImpactData['url']`; expected `401 session_invalid`, `401 session_expired`, `403 forbidden`, `404 project_not_found`; `parseAffectedWeeks` reused | 1, 4 |
| 19 | `src/app/api/focus/impact/project-archive/[projectId]/route.ts` (create) | `GET` as `goal-archive/[goalId]/route.ts`: `await params`, `no-store`, `bffErrorResponse`, throw → `unexpectedFailure`; no `withSameOrigin` | 1, 4 |
| 20 | `docs/architecture/module-map.md` | Not edited by this story's stages; the `goals`/`projects` rows name `useGoalImpact`, to be refreshed with the shared hook at HUMAN_ACCEPTANCE | — |

No generated file changes: `GetProjectArchiveImpactData` and `ProjectArchiveImpactResponseDto` are already in `@archipelago/api-client`.

## Impact

- **Goal dialogs** (US-06-21-web): same texts and states; the loading/error pieces and the read move.
  AC-7 now also holds for them (no reconnect refetch, no page re-read).
- **Page re-read** is no longer "every query": only a query with `meta.pageReread === false` is
  skipped; every other query is invalidated and marked as before.
- **Existing tests with a new setup only** (technical, not an expectation change): `use-goal-impact.spec.tsx`
  reads the loading/error texts from `common.impact`; `archive-goal-dialog.spec.tsx`,
  `complete-goal-dialog.spec.tsx`, `goal-state-actions.spec.tsx` pass on the shared code unchanged.
- **Query key**: `useProjectState` invalidates `['projects']` and the Goals List; the impact key is
  outside both, so a failed Archive never re-reads it (spec Components → constants).
- Archive and Restore routes, `use-project-state.ts`, `project-goals-gate.tsx`, adapters and BFF
  routes of Archive / Restore: untouched.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | React Compiler | no `useMemo`/`useCallback`; refs read in handlers, not in render: #7, #10 |
| 08 | File roles | types in `types.ts` / `src/types`; request, util, hook, component each own file; shared code (≥2 features) in `src/hooks`, `src/types`, `components/ui` folders: #1, #6, #7, #9–#12 |
| 07 | BFF errors | `bffErrorResponse` only, expected codes listed, never `sessionFailureResponse`: #18, #19 |
| 11 | BFF session | GET read: no `withSameOrigin`, no cookie; browser leaves through `useSessionClearRedirect`: #7, #9, #19 |
| 09 | Styles | existing `.consequence-list`, `Banner`, `text-muted-foreground`; no new class: #11, #12, #14 |
| 09a | Interactive elements | confirm `aria-disabled` via `Button keepFocus`, handler ignores the click: #14 |
| 10 | Localization | en + uk for every key, plurals per ADR-020, `Intl` only through `features/i18n`: #5, #6 |
| 03 | URL dialogs | the dialog stays local state, no URL (spec Route): #14, #15 |
| 12 | Tests | one spec next to each file, roles and names, `renderHook`; harness `src/test/offline.ts`: matrix |
| 13 | Browser navigation | the re-read stays in `usePageReread`; opt-out by query `meta`; a promotion candidate at HUMAN_ACCEPTANCE: #16, #17 |

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

| Decision | Choice and why |
| --- | --- |
| Shared hook | `useImpactRead<T>` in `src/hooks` (R8, §8 "≥2 features"); lines stay per feature, so the hook knows no locale |
| Page re-read opt-out | `meta: { pageReread: false }` + predicate in `startReread`; `staleTime: 'static'` rejected (no read on reopening, AC-3). `refetchOnReconnect: false` closes TanStack's own `online` refetch (spec UI states: `onlineManager.setOnline`, `Query.onOnline`) |
| Moved components | Each in its own folder under `components/ui` (imported by two features; §8 folders; `component-folders.spec.ts`); they import only `@/features/i18n` |
| Archive Project confirm | `aria-disabled` (`keepFocus`), as the spec says; the Goal dialogs keep their own props |
| Next.js APIs | Route handler `GET` with `params: Promise<…>`: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`, `.../dynamic-routes.md` (as the existing goal-archive route) |
| Library / ADR | none new; no ADR needed |

## AC → test matrix

Fixture: `src/test/fixtures/project-archive-impact.ts` (create; expected lines per locale and count, built on `goal-impact.ts` `IMPACT_WEEKS` / `impactList`), shared by the specs below.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1, AC-2 | unit | `apps/web/src/features/projects/utils/project-archive-impact-lines.spec.ts` | en/uk; `goalCount` 0 → `null`; 1 (one), 3 (en other, uk few), 5 (uk many); no weeks → `null`; 1 and 2 weeks, ranges + list |
| AC-1, AC-2 | component | `apps/web/src/features/projects/components/project-details-gate/archive-project-dialog.spec.tsx` (update + new) | four `li` in order en/uk; `goalCount` 0 + no weeks → only `blocksWork`, `nothingDeleted`; 2 goals + no weeks; no `keepsStatuses`/`weeklyFocus` text; existing cases get the read answered first |
| AC-3 | component | same file | dialog visible before the read, focus on Cancel; `status` loading text, weeks line absent; confirm `aria-disabled`, click and Enter → no `onConfirm`; reopening reads again, loading again |
| AC-4 | component | same file | `500`, `404`, network, bad shape: Banner + Try again, no read line, confirm inert; one read per click, Banner and focus kept while it runs; success → lines, focus on Cancel; failing retry keeps Banner and focus on Try again; Tab order Try again, Cancel, Archive Project; uk wording |
| AC-1, AC-4 | unit | `apps/web/src/features/projects/requests/get-project-archive-impact.spec.ts` | URL encoded id; valid `200` → `impact`; `goalCount` -1, 1.5, `"3"`, missing; bad week; `401 session_expired` → `session_ended` (handler called); other `401`, `403`, `404`, `500`, non-JSON, throw → `failed` |
| AC-1, AC-4 | unit | `apps/web/src/features/projects/hooks/use-project-archive-impact.spec.tsx` | `renderHook`: `loading` → `ready` with both lines; closed → no read; failed → `retry` → ready; key keeps `projectId` |
| AC-3, AC-4, AC-7 | hook | `apps/web/src/hooks/use-impact-read.spec.tsx` (create) | `loading`/`failed`/`ready`; `session_ended` stays `loading`; no read while closed; reads again on each opening; retry rules (one per click, focus to Cancel only from Try again); `meta.pageReread === false`; with `usePageReread` mounted, in `ready` and `failed`: `focus`, `online`, `pageshow` persisted, then `goOffline()`/`goOnline()` → one read, state unchanged; in `loading` (held read): same triggers → `ready`, one read |
| AC-7 | hook | `apps/web/src/features/goals/hooks/use-goal-impact.spec.tsx` (existing; `update` setup only) | cases stay (they now run on the shared hook); the texts come from `common.impact`; no expectation changes |
| AC-7 | unit (`renderHook`) | `apps/web/src/components/layout/page-reread-listener/use-page-reread.spec.tsx` (add cases) | trigger and changed revision leave an active query with `meta: { pageReread: false }` unfetched and unmarked, still invalidate and mark others |
| AC-7 | unit | `apps/web/src/components/layout/page-reread-listener/mark-active-queries.spec.ts` (create) | `isPageRereadQuery`: true without meta, true for other meta, false for `pageReread: false` |
| AC-7 | component | `apps/web/src/features/projects/components/project-details-gate/project-state-actions.spec.tsx`, `apps/web/src/features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx`, `complete-goal-dialog.spec.tsx` (same folder) (new cases, each with the listener) | window `focus` while ready: lines and enabled confirm, one read; while failed: Banner, Try again, no read line |
| AC-5 | component | `apps/web/src/features/projects/components/project-details-gate/project-state-actions.spec.tsx` | `update` (read answered first; fetch calls offset by the read): "opens the dialog on Archive, with focus on Cancel, and sends nothing" → sends only the impact read; "opens by keyboard…" (same); "POSTs the archive route; the dialog stays open and non-closable until the re-read ends", "sends one request for a second confirm click while pending", "keeps the dialog open with the %s alert and a usable confirm after a failure…" (also: read lines stay), "closes the dialog, focuses the title…" — archive POST asserted by URL, not `calls[0]`; new: failed Archive does not re-read the impact (one read, state `ready`); dialog focus trap cases (§12) pass with the read |
| AC-5 | component | `apps/web/src/features/projects/components/project-details-gate/archive-project-dialog.spec.tsx` | `update` "asks to close on Cancel and does not confirm": the read answers first, Cancel sends nothing; confirm once ready calls `onConfirm` once |
| AC-5 | hook | `apps/web/src/features/projects/hooks/use-project-state.spec.tsx` | `update` "returns focus to the Archive button after a close that is not a success": dialog hosts the read (technical setup only if the spec's hook render mounts no dialog) |
| AC-5, AC-6 | component | existing `goal-table/index.spec.tsx` (Archived badge), `project-goals-gate.spec.tsx` | no change; pass |
| AC-6 | component | `apps/web/src/features/projects/components/project-details-gate/project-state-actions.spec.tsx` | existing Restore cases pass; new: Restore sends no impact read (one call, the restore POST) |
| Strings | unit | `apps/web/src/features/i18n/utils/messages.spec.ts` | `update`: `${WEEKS}.impact.*` rows now read `common.impact.*` (same texts, en/uk); "drops the Weekly Focus bullet…" row: Project `weeklyFocus` and `keepsStatuses` absent, `goals.details.impact` absent; new: `archiveDialog.goals`/`.weeks` equal the spec tables (en one/other, uk one/few/many/other, `{count}` in every `goals` form, `{weeks}` in `weeks`) |
| BFF | unit | `apps/web/src/lib/api/get-project-archive-impact.spec.ts` | path, Bearer, `no-store`, timeout; each expected code kept, other status → `unexpected`; valid `200` → data; `goalCount` -1 / 1.5 / string / missing, bad weeks → `unexpected`; token failure returned with no call |
| BFF | route handler | `apps/web/src/app/api/focus/impact/project-archive/[projectId]/route.spec.ts` | `200` body + `Cache-Control: no-store`; failure → status and `{ code }`; throw → `500 unexpected`; `params` id passed |
| shared parts | component | `apps/web/src/components/ui/impact-loading-line/index.spec.tsx`, `impact-error/index.spec.tsx` (create) | `status` text en/uk; Banner title, Try again name, `isLoading` keeps focus, click → `onRetry` |
| ADR-020 | unit | existing `features/i18n/utils/intl-scan.spec.ts` | passes |
| AC-4 (keyboard) | manual, deferred | — | to US-06-24-ops pass: read blocked, visible focus ring, Tab order Try again → Cancel → Archive Project in a real browser, en and uk, 320 px; evidence: browser and result per step |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` first, then `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web test -- src/features/i18n src/components/component-folders.spec.ts src/features/server-entries.spec.ts` (plural parity, intl scan, component folders, server entries).
- `pnpm exec prettier --check` on changed files; `node scripts/pattern-check.mjs --gate`.
- `pnpm build` (new dynamic route).
