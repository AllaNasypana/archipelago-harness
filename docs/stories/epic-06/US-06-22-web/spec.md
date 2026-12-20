---
artifact_type: specification
story: US-06-22-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-20T13:35:02Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-20T13:18:33Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-20T13:34:25Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-22-web — Name the Goals and weeks in the Archive Project dialog

## Summary

The Archive Project confirmation on Active Project Details reads, on every opening, how many
Goals go with the Project and which weeks' plans will need a review, and shows them as list
lines; Archive Project stays `aria-disabled` until that read succeeds. Archive and Restore keep
their BFF routes; the cascade is the api's (US-06-22-api) and the page shows it by its existing
re-read. The impact of an open confirmation is read on opening and on Try again only; the page
re-read leaves it, here and in the Archive Goal and Mark as Completed dialogs (D-06-33).

## Acceptance criteria

Story AC → spec: AC-1 → AC-1, AC-2; AC-2 → AC-3, AC-4; AC-3 → AC-5; AC-4 → AC-6; Notes (D-06-33) → AC-7.

- **AC-1** Given Archive on Active Project Details and the read answered, then the dialog's list
  holds, in order: the Goals line (plural by `goalCount`, C1), `blocksWork`, the weeks line
  (plural by the number of weeks, each week `weekStart`–`weekEnd` as a date range, joined as a
  list, C2, C3), `nothingDeleted`. _(PRJ-AC-023, PRJ-BR-016, FR-015, BR-009 D45, D-06-31, R1, R3)_
- **AC-2** Given `goalCount` 0, the Goals line is absent; given no weeks, the weeks line is
  absent; the other lines stay. _(D45, README EPIC-02 → Archive dialog, R2)_
- **AC-3** Given Archive, then the dialog opens at once with the focus on Cancel and one read
  starts (none cached, also on reopening); while it runs, a loading line (`role="status"`) takes
  the Goals line's place, the weeks line is absent and Archive Project is `aria-disabled`: a
  click or Enter on it sends nothing. _(PRJ-AC-023, FR-015, README Archive dialog, R4)_
- **AC-4** Given the read fails, then both read lines and the loading line are absent, an error
  Banner with Try again shows below the list, and Archive Project stays `aria-disabled`. Try
  again reads once per click, keeps the Banner and the focus while it runs; on success the Banner
  goes, the lines show and the focus moves from Try again to Cancel; on a new failure the Banner
  stays and the focus stays on Try again. _(FR-015, PRJ-AC-023, D45)_
- **AC-5** Given Cancel or Esc, nothing is sent and the focus returns to Archive. Given the
  confirm once ready, `POST /api/projects/{id}/archive` is sent and, after the re-read, Project
  Details shows the Project archived and its Goals with the Archived badge, focus on the page
  title. A failure keeps the dialog open with its Banner, the read lines kept and the confirm
  usable; nothing is retried. _(PRJ-AC-024, PRJ-AC-025, BRD D45, FR-049, ADR-016 §6, R5, R6, R9)_
- **AC-6** Given Restore, then it runs at once with no dialog, no read and no success
  notification; after the re-read Project Details shows the Project Active and the Goals as the
  api returns them (those archived with it back in their status, one archived before still
  Archived); a failure shows the error toast. _(PRJ-AC-032, PRJ-BR-018, FR-015, FR-049, R7)_
- **AC-7** Given an open Archive Project, Archive Goal or Mark as Completed confirmation, when the
  page re-read fires (window `focus`, `visibilitychange` → visible, `online`, `pageshow`
  persisted, a changed Workspace revision), then no impact read is sent and the dialog keeps its
  state: ready keeps its lines and an enabled confirm; failed keeps its Banner and Try again;
  loading keeps the read in flight. Only opening and Try again read. _(D-06-33, BRD D45)_

## Out of scope

- Which Goals are archived or restored, which weeks are listed and why (D43, D-06-30, D-06-31,
  PRJ-AC-025 atomicity, PRJ-BR-018 "saved plans not modified", EPIC-06 §8 plan references):
  US-06-21-api (read) and US-06-22-api (cascade); the web shows what the api answers.
- ADR-016 §4 repeat semantics: server-side; the web's handling of any `200` is unchanged.
- The Archive Goal and Mark as Completed dialogs: delivered by US-06-21-web; here they get the
  shared code and string keys below and AC-7 (D-06-33); their texts and other states are unchanged.
- Restore failure and Archive failure copy, Restore flow: delivered (`useProjectState`); unchanged.

## Design — web

### Route

| Item | Choice |
| --- | --- |
| Page | `app/[locale]/(protected)/projects/[id]` Project Details: unchanged |
| BFF | new `app/api/focus/impact/project-archive/[projectId]/route.ts`, `GET` only, dynamic segment `params` awaited (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`, `dynamic-routes.md`) |
| Dialog | local confirmation state (§3), `ConfirmDialog`; no URL |

### Components (by file role, §8)

| File | Role | Change |
| --- | --- | --- |
| `features/projects/components/project-details-gate/archive-project-dialog.tsx` | component | new prop `projectId`; calls `useProjectArchiveImpact`; list per AC-1…AC-4; Cancel gets `cancelRef`; confirm `disabled={!isReady}` + `keepFocus` (renders `aria-disabled`, `components/ui/button/index.tsx` `Button`), `onClick={() => isReady && onConfirm()}`, `isLoading={isBusy}`, no icon (mockup 05 draws none); archive failure `Banner` kept, after the read error |
| `…/project-state-actions.tsx` | component | passes `projectId={id}` |
| `features/projects/hooks/use-project-archive-impact.ts` | hook | `useProjectArchiveImpact({ projectId, isOpen })` → `{ state, goalsLine, weeksLine, isRetrying, retry, retryRef, cancelRef }`; built on `useImpactRead` |
| `features/projects/requests/get-project-archive-impact.ts` | request | `GET /api/focus/impact/project-archive/{encodeURIComponent(projectId)}` → `ImpactReadOutcome<ProjectArchiveImpact>`; `200` with `goalCount` a non-negative integer and every week two `isDateShape` strings → `impact`, other `200` → `failed`; `401` with `redirectIfEnded(body)` true → `session_ended`; anything else, a throw → `failed` |
| `features/projects/utils/project-archive-impact-lines.ts` | util | `projectArchiveImpactLines(locale, messages, impact)` → `{ goalsLine: string \| null; weeksLine: string \| null }` (`formatPlural`, `formatCalendarRange`, `formatList`, `formatMessage`) |
| `features/projects/types.ts` | types | `ProjectArchiveImpact = { goalCount: number; weeks: AffectedWeek[] }` (type-only import, as `features/goals/types.ts`) |
| `features/projects/constants.ts` | constant | `PROJECT_ARCHIVE_IMPACT_QUERY_KEY = ['project-archive-impact']`; key `[...KEY, projectId]`. Outside `['projects']` and `['goals','list']`, so `useProjectState`'s `onSettled` invalidation never re-reads it after an Archive |
| `src/hooks/use-impact-read.ts` (moved, R8) | shared hook | the read-state part of `useGoalImpact` (`features/goals/hooks/use-goal-impact.ts`): `useQuery` with `enabled: isOpen`, `staleTime`/`gcTime` 0, `networkMode: 'always'`, new `meta: { pageReread: false }` and `refetchOnReconnect: false` (AC-7; `refetchOnWindowFocus` is already `false` in `QUERY_DEFAULTS`, `providers/query-provider/index.tsx`); `state` `loading` / `failed` / `ready` by the same rules; `retry` with `isRetrying` and focus to Cancel; `useImpactRead<T>({ queryKey, read, isOpen })` → `{ state, impact: T \| null, isRetrying, retry, retryRef, cancelRef }`; `read` receives the `useSessionClearRedirect` handler |
| `src/types/impact-read.ts` | shared types | `ImpactReadOutcome<T>` (`impact` / `session_ended` / `failed`), `ImpactReadState`; `GoalImpactOutcome` becomes `ImpactReadOutcome<GoalImpact>` |
| `components/ui/impact-loading-line/index.tsx` (moved) | shared component | the loading `<li>` of `GoalImpactLines`: `<span role="status" className="text-muted-foreground">` with `common.impact.loading` (read via `useI18n`) |
| `components/ui/impact-error/index.tsx` (moved) | shared component | `GoalImpactError` as is, title `common.impact.error`, button `common.loadMore.retry` |
| `features/goals`: `use-goal-impact.ts`, `goal-impact-lines.tsx`, dialogs | goals | use the shared hook and components; `goal-impact-error.tsx` removed; same texts, AC-7 through the shared hook |
| `components/layout/page-reread-listener/mark-active-queries.ts` | listener util | new `isPageRereadQuery(query: Query): boolean` (`query.meta?.pageReread !== false`); `markActiveQueries` skips a query it rejects |
| `…/page-reread-listener/use-page-reread.ts` | listener hook | `startReread` invalidates `{ predicate: isPageRereadQuery }` (was every query); holds, refresh and poll unchanged |

### UI states (dialog)

| State | List | Read error | Archive Project |
| --- | --- | --- | --- |
| loading (first read, reopening) | loading line, `blocksWork`, `nothingDeleted` | — | `aria-disabled` |
| failed (incl. while Try again runs) | `blocksWork`, `nothingDeleted` | Banner + Try again (`isLoading` while retrying) | `aria-disabled` |
| ready | AC-1 order, minus absent lines (AC-2) | — | enabled |
| session ended (read) | stays loading; page replaced (`useSessionClearRedirect`) | — | `aria-disabled` |
| archiving (`isBusy`) | as ready | — | loading, Cancel `aria-disabled`, no dismiss (delivered) |
| archive failed | as ready; the Archive's own invalidation (`onSettled`) does not re-read the impact | — | enabled; archive `Banner` (delivered) |
| page re-read while open (AC-7) | unchanged from the state it is in | unchanged | unchanged |

Page re-read (D-06-33): `usePageReread.startReread` (`components/layout/page-reread-listener/use-page-reread.ts`)
today invalidates every query; it now skips a query with `meta.pageReread === false`, and
`markActiveQueries` leaves no mark on it, so the impact query is never refetched by focus,
`visibilitychange`, `online`, `pageshow` or the revision poll; `refetchOnReconnect: false` closes
TanStack's own `online` refetch (query-core 5.107.1: `onlineManager.setOnline` acts only on a
change of its state, then `Query.onOnline` refetches through an observer whose
`refetchOnReconnect` is not `false`; a window `online` while already online does nothing). The server re-render waits anyway while the dialog is open
(`DialogOverlay` → `useRereadHold(true)`, `components/ui/dialog-overlay/index.tsx`) and runs after
it closes. Not `staleTime: 'static'`: the hook stays mounted with `enabled: isOpen`, so a static
query would not read again on reopening (AC-3).

### Design

- Mockup `docs/design/mockups/epic-02-projects/03-project-details.html` states 05 Archive
  confirmation (four lines, copy), 05 Archiving, 05 Archive error, 07 Restoring, 07 Restore error.
- Corrections: README EPIC-02 → Archive dialog (loading, read error, `aria-disabled`) over the
  mockup; README EPIC-03 → Dialogs (same states as the Goal dialogs); Actions: primary confirm,
  not destructive; Dialogs: focus on Cancel; Messages: failure inside the dialog.
- Classes: existing `.consequence-list`, `Banner tone="destructive"`, `text-muted-foreground`; no new token or class.

### Strings

`projects.details.archiveDialog.goals` (plural by `goalCount`, C1; every form holds `{count}`):

| Locale | Category | Text |
| --- | --- | --- |
| en | one | Its {count} goal will be archived too. It keeps its status and is restored with the project. |
| en | other | Its {count} goals will be archived too. They keep their statuses and are restored with the project. |
| uk | one | Його {count} ціль також буде архівовано. Вона збереже свій статус і відновиться разом із проєктом. |
| uk | few | Його {count} цілі також буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом. |
| uk | many, other | Його {count} цілей також буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом. |

`projects.details.archiveDialog.weeks` (plural by the number of weeks, C2; literals C3; `{weeks}`, no `{count}`):

| Locale | Category | Text |
| --- | --- | --- |
| en | one | Goals of this project are in your plan for {weeks}. They stay there, marked Archived, and this plan will need a review. |
| en | other | Goals of this project are in your plans for {weeks}. They stay there, marked Archived, and these plans will need a review. |
| uk | one | Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою «Архівна», а цей план потребуватиме перегляду. |
| uk | few, many, other | Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою «Архівна», а ці плани потребуватимуть перегляду. |

| Change | Keys |
| --- | --- |
| Removed (both locales) | `projects.details.archiveDialog.keepsStatuses` (folded into `goals`, R1), `.weeklyFocus` (replaced by `weeks`, R1) |
| Moved, texts unchanged | `goals.details.impact.loading` → `common.impact.loading` ("Checking your weekly plans…" / "Перевіряємо ваші тижневі плани…"); `goals.details.impact.error` → `common.impact.error` ("Couldn't check your weekly plans." / "Не вдалося перевірити ваші тижневі плани.") |
| Kept | `title`, `intro`, `blocksWork`, `nothingDeleted`, `cancel`, `confirm`, `error`; `common.loadMore.retry` |

### BFF and data

| Piece | Detail |
| --- | --- |
| Contract source | US-06-21-api (delivered): `GET /api/v1/focus/impact/project-archive/{projectId}`, `ProjectArchiveImpactResponseDto` `{ goalCount, weeks: [{ weekStart, weekEnd }] }`, codes `401 session_*`, `403 forbidden`, `404 project_not_found` (C4; context.md Existing code) |
| Route | `GET`: `getProjectArchiveImpact(projectId)`; ok → `Response.json(data, { headers: { 'Cache-Control': 'no-store' } })`; failure → `bffErrorResponse(result)`; throw → `bffErrorResponse(unexpectedFailure)`. No `withSameOrigin` (a read, §11), never `sessionFailureResponse`, no cookie (§7) |
| Adapter | `lib/api/get-project-archive-impact.ts`, `server-only`; path `'/api/v1/focus/impact/project-archive/{projectId}' satisfies GetProjectArchiveImpactData['url']`; `getLiveAccessToken`, Bearer, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`; non-`200` → `apiFailure` expected `401 session_invalid`, `401 session_expired`, `403 forbidden`, `404 project_not_found`, `fields: []`; `200` → `{ goalCount, weeks }` with `goalCount` a non-negative integer and `parseAffectedWeeks`, else `unexpectedFailure`; never throws, retries or logs |
| Browser mapping | `impact` → lines; `session_*`, `session_missing` → `useSessionClearRedirect` (§7 GET read); `400`/`403`/`404`/`5xx`/network/bad shape → `failed` (AC-4) |
| Archive / Restore | `postProjectTransition`, BFF `archive` / `restore` routes, `useProjectState` (`router.refresh()` in `useRefreshTransition`): unchanged; Goals on the page from the server read in `project-goals-gate.tsx` |
| Dates | no week or date computed in the web (ADR-014); `Intl` only through `features/i18n` (ADR-020) |

### Accessibility

- Focus: opens on Cancel; trapped, page `aria-hidden` (Radix modal); after Try again succeeds
  Try again → Cancel (unless the user moved it); closes to Archive, or to the page title after a
  success (NFR-005).
- Tab order in the failed state: Try again, Cancel, Archive Project (all focusable;
  `aria-disabled` keeps the confirm reachable).
- Loading is a `role="status"` text, not color; the error is a Banner with its title text.
- 320 px: the lines wrap inside the dialog; no horizontal page scroll (NFR-006).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1 | component | en and uk: four `li` in order; Goals line for `goalCount` 1 and 3 (en), 1, 3, 5 (uk one/few/many); weeks line for 1 and 2 weeks, ranges as `formatCalendarRange`, joined as `formatList` |
| AC-1, AC-2 lines | unit | `projectArchiveImpactLines`: each line or `null` for `goalCount` 0 / no weeks, both locales |
| AC-2 | component | `goalCount` 0 + no weeks: only `blocksWork`, `nothingDeleted`; `goalCount` 2 + no weeks: no weeks line |
| Strings | unit | `messages.spec.ts`: both plurals equal the Strings tables; `keepsStatuses`, `weeklyFocus` and `goals.details.impact` absent, `common.impact.*` texts per the table, both locales |
| AC-3 | component | dialog visible before the read answers, focus on Cancel; loading `status` text; confirm `aria-disabled`, click and Enter call no `onConfirm`; reopening reads again and shows loading |
| AC-4 | component | each failure (`500`, `404`, network, bad shape): Banner with Try again, no read line, confirm `aria-disabled` and inert; Try again: one read per click, Banner and focus kept while it runs, then lines and focus on Cancel; a retry that fails again keeps Banner and focus on Try again; uk wording |
| Shared hook | hook (`renderHook`) | `useImpactRead`: `loading` / `failed` / `ready`, `session_ended` stays `loading`, retry rules, no read while closed |
| Goal dialogs on shared code | component | `archive-goal-dialog.spec.tsx`, `complete-goal-dialog.spec.tsx` pass on the shared code with the same texts |
| Request | unit | `getProjectArchiveImpact`: URL encoded; `200` valid → `impact`; `goalCount` -1, 1.5, `"3"`, a bad week → `failed`; `401 session_expired` → `session_ended`; `403`, `404`, `500`, throw → `failed` |
| Adapter | unit | path, Bearer, `no-store`, timeout; each expected code kept, other status → `unexpected`; valid `200` → data; bad `goalCount` or weeks → `unexpected`; token failure returned without a call |
| Route | unit | `200` body + `Cache-Control: no-store`; failure → status and `{ code }`; throw → `500 unexpected` |
| AC-7 hook | hook (`renderHook`) | `useImpactRead` with `usePageReread` mounted. In `ready` and in `failed`: window `focus`, `online` and a `pageshow` persisted, then an offline → online change of TanStack's `onlineManager` (`goOffline()`, `goOnline()`, `src/test/offline.ts`), each leave one read in all and the state unchanged. In `loading` (read held): the same triggers, then the read answers → `ready` with one read in all. The query carries `meta.pageReread === false` |
| AC-7 dialogs | component | Archive Project, Archive Goal, Mark as Completed, each with the page re-read listener: a window `focus` while ready keeps the lines and an enabled confirm with one read; while failed keeps the Banner, Try again and no read line |
| AC-7 listener | unit (`renderHook`) | `use-page-reread.spec.tsx`: a trigger and a changed revision leave an active query with `meta: { pageReread: false }` unfetched and unmarked, and still invalidate and mark the others; `isPageRereadQuery` true without meta, false for `pageReread: false` |
| Query key | component | a failed Archive (`useProjectState` `onSettled`) does not re-read the impact: one read, state stays `ready` |
| AC-5 Cancel, confirm, failure | component | changed (the read answered first): `archive-project-dialog.spec.tsx` "asks to close on Cancel and does not confirm (AC-2)"; `use-project-state.spec.tsx` "returns focus to the Archive button after a close that is not a success (AC-2, C3)"; `project-state-actions.spec.tsx` "POSTs the archive route; the dialog stays open and non-closable until the re-read ends (AC-2, AC-3)", "sends one request for a second confirm click while pending (AC-3)", "keeps the dialog open with the %s alert and a usable confirm after a failure that leaves the Project Active (AC-3)" (also: the read lines stay) |
| AC-5 dialog focus (§12) | component | initial focus on Cancel; Tab / Shift+Tab wrap; outside `aria-hidden`; outside focus pulled back; close focus to Archive or page title |
| AC-5, AC-6 Goals on the page | component | existing: `goal-table/index.spec.tsx` "shows the %s badge next to the name of an archived Goal when asked (AC-5)"; `project-goals-gate.spec.tsx` "reads every archive view of the Project once and lists the Goals in API order for %s (AC-1)"; the cascade itself: US-06-22-api e2e |
| AC-6 | component | existing `project-state-actions.spec.tsx` "runs at once with no dialog, POSTs the restore route and keeps focus on the loading button (AC-4)", "shows the %s Active actions once the re-read ends, with focus on the title and no toast (AC-4)", "shows a destructive toast, no success toast and the page state that comes back after a failure (AC-4)"; new: Restore sends no impact read |
| ADR-020 | unit | existing `features/i18n/utils/intl-scan.spec.ts` passes |
| Try again in the keyboard pass | manual, deferred | to the epic's pass (US-06-24-ops), as US-06-21-web's row: with the read blocked, visible focus ring and Tab order Try again → Cancel → Archive Project in a real browser, en and uk, 320 px; evidence: browser and result per step |

## Open points

- Existing tests the story makes wrong (`messages.spec.ts` `weeklyFocus` and `goals.details.impact`
  rows, `archive-project-dialog.spec.tsx` and `project-state-actions.spec.tsx` without a read,
  `use-goal-impact.spec.tsx` and the Goal dialog specs on the moved code): PLANNING lists them.
- How the `useGoalImpact` spec cases split between `useImpactRead` and the goals wrapper: PLANNING.
- At HUMAN_ACCEPTANCE: the `meta: { pageReread: false }` opt-out is a candidate line for
  `apps/web/docs/patterns/13-browser-navigation.md` (Re-read on return), since any later
  confirmation that names weeks follows D-06-33.

## Sources coverage

| Source | Where |
| --- | --- |
| BR-009 (D43, D45), D45, FR-015, PRJ-BR-016, PRJ-AC-023, EPIC-06 §2.4 d34 | AC-1…AC-4 |
| PRJ-AC-024, PRJ-AC-025, FR-049 failure | AC-5 (atomicity: Out of scope, api) |
| PRJ-AC-032, PRJ-BR-018, FR-049 success | AC-6 |
| D43, D-06-29, D-06-30, D-06-31, EPIC-06 §8, ADR-016 §4 | Out of scope (api); D-06-31: AC-1 shows every week answered |
| ADR-016 §6 | AC-5, UI states |
| NFR-005, NFR-005 Dialogs, NFR-006, README Dialogs | Accessibility, AC-3…AC-5 |
| NFR-007, README Actions, Messages, EPIC-02 Archive dialog, EPIC-03 Dialogs | Design, UI states |
| BR-032, ADR-020 (one place, calendar dates, plurals), ADR-014 Web | Strings, BFF and data |
| D-06-33, D45 "the list is information" | AC-7, UI states, Components (listener rows) |
| ADR-001 decision 2 | Tests |

## Feedback addressed

Re-entry from SPEC_REVIEW (spec-review v3):

| Finding | Change |
| --- | --- |
| F3 | Tests → "AC-7 hook": adds an offline → online change of `onlineManager` through `src/test/offline.ts` in `ready` and `failed` (one read, state unchanged) and the triggers during `loading` (ends `ready` from the single read); UI states note names where TanStack's reconnect refetch is read (`onlineManager.setOnline`, `Query.onOnline`) |
