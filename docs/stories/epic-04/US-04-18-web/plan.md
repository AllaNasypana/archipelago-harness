---
artifact_type: implementation_plan
story: US-04-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T21:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-18-web — Plan

All paths are under `apps/web/src/`.

## Approach

`excludeId` is an optional fifth key of the existing day-total read, carried through the three hops:
browser request → BFF `GET /api/contributions/total` → server adapter (C2, AC-6). A new schema
`contributionTotalQuerySchema` extends the four-key filters schema for the route only, so the list
page's filters stay four keys. `contributionDayTotalQueryOptions` and `useDayTotalWarning` take an
optional `excludeId`; with it the query key gets one more element, so Edit never shares Add's cached
total (which counts the edited entry) yet stays under the day-total prefix and is refreshed by the
save's invalidation (R5). `useEditContributionForm` calls the hook with `reload.current.id` and
returns the text, `null` while locked. `ContributionFormView` and `DayTotalWarning` need no change.
No new string, class, dependency or ADR.

## Changes

| #   | File (create / modify)                                                   | What and why                                                                                                                                                                                                                                                                  | AC               |
| --- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | `features/contributions/types.ts` (modify)                               | Fix the `ContributionFormState` doc comment (Edit no longer holds none): Add and Edit both supply `dayTotalWarning`; `null` hides it (Edit gives `null` while locked). Field type unchanged. `ContributionFilters` unchanged                                                  | AC-4             |
| 2   | `features/contributions/constants.ts` (modify)                           | Comment of `CONTRIBUTION_DAY_TOTAL_QUERY_KEY`: day-total reads of the Add and Edit dialogs (F1). Value unchanged                                                                                                                                                              | AC-2             |
| 3   | `features/contributions/schemas/contribution-filters-schema.ts` (modify) | Add `contributionTotalQuerySchema = contributionFiltersSchema.extend({ excludeId: id.optional().catch(undefined) })` (reuses the file's `id`: UUID, lower-cased, malformed dropped). `contributionFiltersSchema` untouched                                                    | AC-6             |
| 4   | `features/contributions/server.ts` (modify)                              | Export `contributionTotalQuerySchema` next to `contributionFiltersSchema`                                                                                                                                                                                                     | AC-6             |
| 5   | `lib/api/get-contribution-total.ts` (modify)                             | `ContributionTotalQuery` gains `excludeId?: string`; the param loop sends it after the four filters when defined (a separate `QUERY_KEYS`-style list of five for sending; `apiFailure` `fields` stays the four filters, so a `400` on `excludeId` is `unexpected`)            | AC-6             |
| 6   | `app/api/contributions/total/route.ts` (modify)                          | Parse `contributionTotalQuerySchema`; `isDateRangeOrdered` as today; pass `excludeId` on. Update the doc comment (four filters plus `excludeId`; other keys ignored) (F1)                                                                                                     | AC-6             |
| 7   | `features/contributions/requests/get-contribution-total.ts` (modify)     | `getContributionTotal(filters: ContributionFilters & { excludeId?: string }, redirectIfEnded)`: query = `contributionFilterParams(filters)` (four keys) then `excludeId` appended when present. Never sent when absent                                                        | AC-6             |
| 8   | `features/contributions/utils/contribution-day-total-query.ts` (modify)  | `contributionDayTotalQueryOptions(date: string, excludeId?: string)`: key `[...DAY_TOTAL, date]` without it, `[...DAY_TOTAL, date, excludeId]` with it; `enabled: date !== ''`; request `{ from: date, to: date, excludeId }`; never redirects. Update doc (F1)               | AC-1, AC-2, AC-3 |
| 9   | `features/contributions/hooks/use-day-total-warning.ts` (modify)         | `useDayTotalWarning(date, hours, minutes, excludeId?: string): string \| null`: passes `excludeId` to the options; rest unchanged. Update doc (F1). Add's call (`use-contribution-form.ts`) unchanged                                                                         | AC-1, AC-2       |
| 10  | `features/contributions/hooks/use-edit-contribution-form.ts` (modify)    | Call `useDayTotalWarning(date, hours, minutes, reload.current.id)` unconditionally after the watch; return `dayTotalWarning: isLocked ? null : dayTotalWarning` next to `crossWeekLine`. The read is kept while locked (only hidden): simplest, no extra branch. No `useMemo` | AC-1..AC-5       |

Order as listed (types → schemas → BFF/adapter → request → utils → hooks). No component, route UI, message or style file changes; no regeneration (`GetContributionTotalData.query.excludeId` exists).

## Impact

- Add: its key, call and text unchanged (`excludeId` absent); `contribution-range-total.spec.tsx:154` stays right (page filters never carry `excludeId`).
- The save's `invalidateQueries(CONTRIBUTIONS_QUERY_KEY)` covers the Edit key; after a stale reload `reload.current.id` is the same id, the watched Date/Duration are the reset values, so the warning recomputes (AC-4).
- A moved Date reads that day with `excludeId`: NestJS leaves nothing out when the entry is not in that day (US-04-06-api AC-2, R4).
- Existing tests whose expectation changes are `update` rows below; no test needs only new setup.
- Edit now fetches on open: dialog and hook specs of Edit that count fetch calls or use a strict fetch mock must route `/api/contributions/total` (setup only, same helpers as Add's specs: `totalCalls`).

## Patterns

| §   | Topic             | How the plan follows it (Changes #)                                                                                                                              |
| --- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler    | No `useMemo`/`useCallback`; the hook is called unconditionally, the lock only changes the returned value: #10                                                    |
| 04  | Filters / schemas | `contributionFiltersSchema` keeps four keys; `excludeId` lives in a route-only extension, malformed dropped like the others: #3, #4, #6                          |
| 07  | BFF errors        | The read is a failure-as-value, never redirects; a `400` on `excludeId` stays `unexpected` (`fields` = four filters): #5, #7, #8                                 |
| 08  | File roles        | Schema in `schemas/`, query options in `utils/`, hook in `hooks/`, request in `requests/`, server export through `server.ts`; no type outside `types.ts`: #1–#10 |
| 09  | Styles            | No class added or changed: none                                                                                                                                  |
| 10  | Localization      | `contributions.form.dayTotalOver` reused (en + uk exist); no string added: #9, #10                                                                               |
| 11  | BFF session       | Route stays a `GET`: no `withSameOrigin`, no cookie, no session end: #6                                                                                          |
| 12  | Tests             | Role/name queries; BFF handler with the client mocked; hooks via `renderHook` with a test `QueryClient`: matrix                                                  |

## Migration

None.

## Decisions

- Query key `[...DAY_TOTAL, date, excludeId]`: a longer tuple under the same prefix; chosen over a separate prefix so the existing invalidation keeps working (spec Open points).
- Read kept while locked, warning hidden: one conditional in the return, no skip logic (spec Open points).
- Single optional parameter in each signature, no options object: one added input.
- Next.js: the route handler keeps the `GET` convention, `request.nextUrl.searchParams` — `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` (no new API).
- No new library; no ADR needed.

## AC → test matrix

| AC               | Test level    | Test file (`apps/web/src/`)                                                             | Cases                                                                                                                                                                                                                                                                                                                                                   |
| ---------------- | ------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-6             | unit          | `features/contributions/schemas/contribution-filters-schema.spec.ts`                    | `contributionTotalQuerySchema`: UUID kept; upper-case → lower-cased; malformed dropped; four filters as before; `contributionFiltersSchema` still strips `excludeId`                                                                                                                                                                                    |
| AC-6             | route handler | update `app/api/contributions/total/route.spec.ts` (line 82)                            | UUID `excludeId` forwarded lower-cased with the four filters; malformed dropped, read goes on; `limit`, `cursor`, unknown keys still dropped; reversed range still `400 date_range_order`                                                                                                                                                               |
| AC-6, AC-3       | unit (server) | update `lib/api/get-contribution-total.spec.ts` (lines 42, 137)                         | sends `excludeId` after the four filters when given, never `limit`/`cursor`; absent → not sent; NestJS `400` with `fieldErrors.excludeId` → `unexpected` (F2: the layer that answers a `400`); `401 session_*` unchanged                                                                                                                                |
| AC-6             | unit          | update `features/contributions/requests/get-contribution-total.spec.ts` (line 46)       | `excludeId` sent after the four keys when given; never when absent; `500 unexpected` → `failed` (F2); `401` with `() => false` → `failed`, with `() => true` → `session_ended`                                                                                                                                                                          |
| AC-1, AC-2       | unit          | `features/contributions/utils/contribution-day-total-query.spec.ts`                     | Add key unchanged; Edit key differs from Add's for one Date, both under the day-total prefix; `excludeId` passed to the request; empty Date → disabled                                                                                                                                                                                                  |
| AC-1, AC-2, AC-3 | hook          | `features/contributions/hooks/use-day-total-warning.spec.tsx`                           | with `excludeId`: over 1440 → text; exactly 1440 → `null`; empty/invalid Duration → `null`; failed read, `session_ended`, loading → `null`; read carries `excludeId`; no-`excludeId` call unchanged                                                                                                                                                     |
| AC-1..AC-4       | hook          | update `features/contributions/hooks/use-edit-contribution-form.spec.tsx` (line 206)    | opening over 24 h → text at once; change Hours/Date to ≤ 1440 → `null`; invalid Duration → `null`; failed read and `401` → `null`, no redirect, save works; locked → `null`; stale reload → read again with the same `excludeId`; the stored Duration never added (read mock excludes it) ; a 24-hour entry still saves (the old case, now with a read) |
| AC-1, AC-2, AC-5 | component     | update `features/contributions/components/edit-contribution-dialog.spec.tsx` (line 149) | `status` shown on opening with the day-total sentence, Save enabled and saves; removed after Hours lowered; AC-5: failed save shows warning before the save-failed banner; read URL carries `excludeId`                                                                                                                                                 |
| AC-3, AC-4       | component     | same file                                                                               | unreadable total → no `status` text, Save works; locked dialog → no warning                                                                                                                                                                                                                                                                             |

Manual checks: none (no new focusable control; NFR-005/006 unchanged, R10).

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then `pnpm --filter @archipelago/web lint`, `typecheck`, `test`.
- `pnpm format:check` on the changed files.
- `grep -rn "excludeId" apps/web/src` shows it only in the total read path (schema, route, adapter, request, query options, hooks) and never in `contribution-filters.ts` / URL filter code.
