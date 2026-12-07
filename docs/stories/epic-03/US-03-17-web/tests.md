---
artifact_type: test_report
story: US-03-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-07T15:00:37Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
---

# US-03-17-web — Tests (TEST_FIRST)

Paths under `apps/web/src/`. "new" = new file, `update` = existing file changed.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 7 | `app/api/projects/route.spec.ts` | GET: both reads once, `limit=50`, browser `limit` ignored, status rebuilt (unknown → active), cursor forwarded, `""`/repeated cursor → 400 no NestJS call, NestJS 400 cursor → 400, narrowed 200 + `no-store`, count 0 when absent, API order, last page, Projects/counts `401 session_*` → 401 with no `endSession`/cookie, `session_missing`, counts 5xx/403/malformed/negative/unreadable/network → 500 `unexpected`, Projects failure wins, throw → 500, no log/credential, no Origin needed | route `update` |
| 4, 7 | `app/api/projects/route.int-spec.ts` | NestJS 401 (page, counts) keeps row, no `Set-Cookie`; no cookie → `session_missing`; near-expiry renews once, row updated; refused renewal → 401 no cookie | route int new |
| 1, 2, 7 | `lib/api/list-projects.spec.ts` | `listProjectPage`: one read, `limit=50` + status + encoded cursor, no follow, GET/no-store/Bearer/5000 ms, row fields only, 400 cursor expected, other 400 → unexpected, 401 pass-through, 5xx/malformed/non-JSON/network/timeout → unexpected once, no log; `listProjects` cases unchanged | unit `update` |
| 7 | `features/projects/utils/parse-project-list-query.spec.ts` | defaults, three statuses, unknown/repeated/empty status → active, long cursor kept, empty/repeated cursor → `invalid_cursor`, browser `limit` ignored | unit new |
| 7 | `features/projects/utils/to-project-list-item.spec.ts` | exact fields + count, zero kept | unit new |
| 2, 3, 4, 6 | `features/projects/utils/project-list-query.spec.ts` | key `['projects','list',{status}]`, under `['projects']`, per status; initial param, next param, queryFn page + cursor, `session_ended`/`failed` read errors | unit new |
| 1, 2, 4 | `features/projects/requests/get-project-list-page.spec.ts` | URL with/without cursor (encoded), 200 → page, 12 malformed bodies (count integer ≥ 0) → failed, `401 session_*` → `session_ended`, other 401/400/500/502/reject/timeout → failed once | unit new |
| 2, 3 | `hooks/use-load-more-focus.spec.tsx` | focus → first new row link after last page; stays while pages remain; not while fetching; plans nothing off-control / on row link; moved away, body, key change → no focus; no new row; once only | hook new |
| 1–6 | `features/projects/hooks/use-project-list.spec.tsx` | first page + counts + status in URL; unknown/missing status → active; ≤50 no control; idle; empty → `none`; append no dup/gap; pending + second activation ignored; focus (3); failed (400/500/network) rows kept, no auto retry, Try again same cursor; first-rows error; status change dimmed + blocked + failure cleared; **empty placeholder → `loading`, never `none`/`error`** (archived→active, active→archived, all→active); own empty → `none`; cached empty → `none` at once; refetch order, new count, blocked, failed refetch → `error` + Try again, `isPending`, remount refetch; session redirect (first, next, refetch, over empty placeholder) | hook new |
| 5 | `features/projects/hooks/use-project-list-create-visibility.spec.tsx` | first load → false, no fetch; rows, error, Archived empty → true; own empty Active/All → false; status change over rows or empty placeholder → true until own page; cached empty Archived → true; `session_*` first/refetch → false; one redirect with both observers (F10) | hook new |
| 1–6 | `features/projects/components/project-list.spec.tsx` | skeleton; rows + counts + order; Load More after table, in root ref; failed line `en`/`uk` + Try again; Empty by status (kinds, `en`/`uk`); error Try again → `onRetry` (no `useRetryLoad`), busy; dimmed `aria-busy`/`opacity-60`; Archived badge + Edit query for All | component new |
| 2, 4 | `components/ui/load-more.spec.tsx` | idle label `en`/`uk`; click/Enter/Space; pending spinner, label, focus; pending/blocked ignore activation; blocked `aria-disabled`; failed alert (`failed` prop) + retry from `common.loadMore`; centered, `w-full sm:w-auto` | component new (replaces `goal-list-load-more.spec`) |
| 5 | `features/projects/components/project-list-create-action.spec.tsx` | link `en`/`uk` when visible; nothing when hidden; full width + icon | component `update` (rewritten) |
| 5, 6 | `features/projects/components/project-list-error.spec.tsx` | `retry` required: click → `onRetry`, busy from `isPending`; `useRetryLoad` must not run | component `update` |
| 1, 3 | `features/projects/components/project-table.spec.tsx` | fixture and counts from `goalCount` of the item; `dimmed` → `opacity-60` + `aria-busy`; default not | component `update` |
| 3, 5 | `app/[locale]/(protected)/projects/(list)/layout.spec.tsx` | header `en`/`uk`, create action in Suspense `null` with locale only, then children, then Suspense(`ProjectTableFallback`) with `ProjectList`; no data read; `notFound` | route new |
| 3, 5 | `app/[locale]/(protected)/projects/(list)/page.spec.tsx` | filter in its Suspense; no header/action/list/`h1`; locale only; tab title; `notFound`; `en`/`uk` key parity, `common.loadMore`, `projects.list.loadMore.failed` | route new (moves `projects/page.spec.tsx`) |
| 6 | `features/goals/hooks/use-create-goal-form.spec.tsx` | also invalidates `['projects']`; not on `session_ended` | hook `update` |
| — | `app/[locale]/(protected)/goals/(list)/page.spec.tsx` | `goals.list.loadMore` has only `failed`; `common.loadMore.label` `en`/`uk` | unit `update` |

Not written, with reason:

- Moved specs (`session-clear-path`, `focus-row-link`, `use-session-clear-redirect`): they travel with `git mv` (plan #4, #6), imports only; a copy now would duplicate them.
- Project hook specs: already assert `queryKey: ['projects']`; list key under the prefix is in `project-list-query.spec.ts`.
- `use-goal-list.spec`, `goal-list.spec`: unchanged and green; Goals behavior must not change.
- AC-2 keyboard in Chrome/Safari/Firefox and AC-3 real status change, 320 px: manual (below).

## Manual checks

| AC | Steps | Evidence | State |
| --- | --- | --- | --- |
| 2 | 55+ Projects; Chrome, Safari (Option+Tab), Firefox: Tab to Load more, Enter, then Space; focus stays, ring visible; last page → first new row link | browser + version, result per step | not met |
| 3, 5 | Throttled network, Active → Archived: dimmed rows, no skeleton; previous status empty → skeleton, not Empty; header Create stays; 320 px with Load More and failure line: no sideways scroll | recording, screenshot | not met |

## Stubs

Created so the tests resolve (IMPLEMENTATION fills or replaces each; all throw `not implemented` unless noted):

- `types/load-more.ts` (type only, final), `features/projects/types.ts` (+ `ProjectListItem`, `ProjectListPage`, `ProjectListPageOutcome`, `UseProjectList`: final per plan #10), `features/projects/index.ts` (+ `ProjectList` export; `ProjectListGate` still there until removed).
- `hooks/use-load-more-focus.ts`, `components/ui/load-more.tsx`, `features/projects/{hooks/use-project-list.ts, hooks/use-project-list-create-visibility.ts, requests/get-project-list-page.ts, utils/to-project-list-item.ts, utils/parse-project-list-query.ts, utils/project-list-query.ts, components/project-list.tsx}`.
- `app/[locale]/(protected)/projects/(list)/layout.tsx` (throws); `(list)/page.tsx` re-exports `../page` so its spec runs against today's page: IMPLEMENTATION `git mv`s `projects/page.tsx` over it (remove the stub first) and edits it.
- Not stubbed (missing export is the red reason): `GET` in `app/api/projects/route.ts`, `listProjectPage` in `lib/api/list-projects.ts`.

IMPLEMENTATION deletes with their code: `projects/page.spec.tsx`, `project-list-gate.spec`, `require-projects.spec`, `require-goal-counts.spec`, `goal-list-load-more.spec`.

## Red run

`pnpm exec vitest run` on the files above (apps/web): exit 1, 18 files failed, 270 failed. `test:int` on `route.int-spec.ts` (DB up): exit 1, 7 of 7 failed.

- Every new case fails: `GET is not a function` (route, int, `listProjectPage`), `not implemented` (stubs: hooks, request, utils, `LoadMore`, `ProjectList`, layout), or an assertion on the missing behavior (`goalCounts` map prop, `useRetryLoad` still used, async create action, `common.loadMore` keys absent, `['projects']` not invalidated).
- Existing POST cases of `route.spec`, `listProjects` cases and all other Goals specs stay green.
- `tsc --noEmit` is red only where production code is missing.

## Green on entry

Not a re-entry. Five cases of `(list)/page.spec.tsx` pass because today's page already does it (filter in its Suspense, tab titles, `notFound`, no `searchParams` read); they guard the move.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/app/[locale]/(protected)/goals/(list)/page.spec.tsx` | `9e91b878a67e1f5e37c26527dfbee22ab011fbbaedc23d1a0f6c0a38a95c2209` |
| `apps/web/src/app/[locale]/(protected)/projects/(list)/layout.spec.tsx` | `233bb1841605431fce5983293985de192fe2e9a02c7992740756a36160c956f6` |
| `apps/web/src/app/[locale]/(protected)/projects/(list)/page.spec.tsx` | `b73fc6c30da3d13bf9b7e88b1ef799c9aab64672ba342176aec7b465123b204d` |
| `apps/web/src/app/api/projects/route.int-spec.ts` | `c5b8e3eaaa5bbe82cb5ce4ab4b6d145fd390818cdfc79ef86467c15242474c26` |
| `apps/web/src/app/api/projects/route.spec.ts` | `78331efcd3f5ad755cb525023b0bdc7dffe5d665de31d896fe02c26289fcde31` |
| `apps/web/src/components/ui/load-more.spec.tsx` | `1c2768b720e0778dd3ecf8647b9069c616a0da5b8090808340b532a605f8d4c8` |
| `apps/web/src/features/goals/hooks/use-create-goal-form.spec.tsx` | `6df12b705b6eae7672a7c6e1503803eb73753bba44a693ecec0df2cb546080c1` |
| `apps/web/src/features/projects/components/project-list-create-action.spec.tsx` | `36c13254cdc993ae52be0be426f85a9dcedd911f24955f73d7516561ffbff2fe` |
| `apps/web/src/features/projects/components/project-list-error.spec.tsx` | `ae81213a0e67af8e631609e9d65901845c5e31ae786b230d83e0b7ca7bf96ce6` |
| `apps/web/src/features/projects/components/project-list.spec.tsx` | `ad194c8537a2dc2866bea0355d3380c4fbb9bfda5c48a1fe883217f75b6f5f04` |
| `apps/web/src/features/projects/components/project-table.spec.tsx` | `832bcacc5fd5f9158c8d25299bbe3956275d513df785991118eca5bdeff355aa` |
| `apps/web/src/features/projects/hooks/use-project-list-create-visibility.spec.tsx` | `b89bebcc78e64584c6735213ce20434af2cda0dd4be07a6b548c7052134aff4e` |
| `apps/web/src/features/projects/hooks/use-project-list.spec.tsx` | `6d209eb377313fc508a7bbc9851d55b9d86e27f630d318df6415bd97d179af3d` |
| `apps/web/src/features/projects/requests/get-project-list-page.spec.ts` | `2a22785b1e755ce0ef27e31a30e792cff4c49fdbfccb2fe1192b8ce16205bc64` |
| `apps/web/src/features/projects/utils/parse-project-list-query.spec.ts` | `b7015234df49929b570cbc34fa60529a6185abb4768b26b8d29668697d2bd7c9` |
| `apps/web/src/features/projects/utils/project-list-query.spec.ts` | `4e2fd0cf8583a44664e3d4a5cef00d98f2ed8a872d8c2a4811239e49564c6a53` |
| `apps/web/src/features/projects/utils/to-project-list-item.spec.ts` | `4c8c53fd0652f4cfd11511ee5dcea6adea8677507ed882cee2ffeaf724c3adde` |
| `apps/web/src/hooks/use-load-more-focus.spec.tsx` | `5fac3368c8a99bf8c14079302c08421e7d0a206b90b4a60aaf27c810b0ab5ad6` |
| `apps/web/src/lib/api/list-projects.spec.ts` | `558c6011ae9d88571ab46e40bb7e9d252e1f90da50834ff6ed5ed57cd7d6e8ce` |
