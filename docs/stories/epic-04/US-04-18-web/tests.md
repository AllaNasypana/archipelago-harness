---
artifact_type: test_report
story: US-04-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T22:10:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-18-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-18-web — Test report

Paths are under `apps/web/src/`. Level: `new` = cases added, `update` = existing file changed.

## Tests

| AC               | Test file                                                      | Test name (describe → case)                                                                                                                                                                                       | Level          |
| ---------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| AC-6             | `features/contributions/schemas/contribution-filters-schema.spec.ts` | `contributionTotalQuerySchema`: UUID kept, upper-case lower-cased, malformed/repeated dropped, four filters as before, `contributionFiltersSchema` still strips `excludeId`                                       | unit, update   |
| AC-6             | `app/api/contributions/total/route.spec.ts`                    | forwards the four filters (no limit/cursor/unknown); UUID `excludeId` forwarded lower-cased; `excludeId` alone; malformed dropped (`it.each`); reversed range still `400`                                          | route, update  |
| AC-6, AC-3       | `lib/api/get-contribution-total.spec.ts`                       | sends `excludeId` after the four filters; alone with a day; absent → no key; `400` on `excludeId` stays `unexpected` (kept, title tagged AC-6)                                                                    | server, update |
| AC-6             | `features/contributions/requests/get-contribution-total.spec.ts` | sends `excludeId` after the four filters when given; day + `excludeId` alone; none when absent                                                                                                                 | unit, update   |
| AC-1, AC-2, AC-3 | `features/contributions/utils/contribution-day-total-query.spec.ts` | Add key unchanged; Edit key differs, same day-total prefix, per entry; request carries `excludeId`; none when absent; empty Date disabled, `401` → `failed`                                                  | unit, update   |
| AC-1, AC-2, AC-3 | `features/contributions/hooks/use-day-total-warning.spec.tsx`  | `useDayTotalWarning with excludeId`: read carries it; over → sentence; exactly 1440 / invalid Duration → null; own cache vs Add; another Date; failures and loading → null                                        | hook, update   |
| AC-1..AC-3       | `features/contributions/hooks/use-edit-contribution-form.spec.tsx` | `the day-total warning of the form`: opening over 24 h, stored Duration never added, removed at ≤ 24 h / invalid Duration, moved Date read with `excludeId`, saves with warning, failures and `401` → none, no redirect. Old 24-hour case now asserts a read with `excludeId` | hook, update   |
| AC-1, AC-2, AC-3, AC-5 | `features/contributions/components/edit-contribution-dialog.spec.tsx` | `Edit dialog daily total warning`: en + uk sentence in `status` above the actions on opening, Save enabled and saves, removal and return, no stored-Duration add, moved Date, failures (`it.each`), loading, warning before save-failed banner. Old "reads no day total" case replaced | component, update |
| AC-4             | `features/contributions/components/edit-contribution-states.spec.tsx` | `the day-total warning after a conflict or a lock`: locked → none though over; `stale_write` follows reloaded Duration and reloaded Date, reads keep `excludeId`. Helper `crossWeekLine` takes the last of the two statuses (see Existing tests) | component, update |

Test helper changed: `test/edit-contribution-harness.tsx` (`update`): `routeUpdate` and `routeLive` take `total?: (url) => Response` (default: total 0), new `editDayTotal()` (first `status`, before the cross-week line), `totalCalls` comment.

## Existing tests changed

- Listed in spec: dialog `:149`, hook `:206`, route `:82`, adapter `:42` (and `:137` kept), request `:46`: changed as the spec says.
- Missed by the plan (follows from AC-1, AC-4, the view always mounts two polite statuses): `edit-contribution-states.spec.tsx` helper `crossWeekLine` used `getByRole('status')`; it would find two. Now `getAllByRole('status').at(-1)` (cross-week line is after the day-total status). Technical, no expectation changed; passes before and after.
- Checked, unchanged: `contribution-range-total.spec.tsx`, Add specs (`contribution-form.spec.tsx`: Add has one `status`), `use-edit-contribution-form.spec.tsx:139` (dialog closed).
- Plan note: other Edit specs now trigger a total read; the harness answers it with 0, so nothing else changes.

## Stubs

| File | Stub |
| ---- | ---- |
| `features/contributions/schemas/contribution-filters-schema.ts` | `export const contributionTotalQuerySchema = contributionFiltersSchema;` (alias, marked STUB: IMPLEMENTATION adds `excludeId`). Not exported through `server.ts` yet; route and adapter signatures unchanged. |

Signature changes (`excludeId` parameters of `contributionDayTotalQueryOptions`, `useDayTotalWarning`, `getContributionTotal`, `ContributionTotalQuery`) are not stubbed: `pnpm exec tsc --noEmit` reports TS2353/TS2554 only in the new spec lines that pass `excludeId`; IMPLEMENTATION clears them.

## Red run

`pnpm exec vitest run src/features/contributions src/app/api/contributions src/lib/api` (apps/web): exit 1, 42 failed / 2533 passed, 9 files fail. Lint of the changed files: clean.

| Failing group | Where it fails |
| ------------- | -------------- |
| route: UUID `excludeId` forwarded; `excludeId` alone (2) | `toEqual` on the NestJS URL: `excludeId` missing |
| adapter (2), request (2) | `toEqual` on the called URL: `excludeId` missing |
| schema `lower-cases`, `keeps a UUID excludeId` (2) | `toEqual`/`toBe`: `excludeId` stripped (stub) |
| query options: own key (2), request carries it (1) | keys equal / `excludeId` missing in the URL |
| `useDayTotalWarning` with `excludeId` (3) | `excludeId` missing in the URL; Add's cached total reused; sentence null |
| edit hook spec (13) incl. old 24-hour case | no total read at all (`waitFor` totalCalls) or `editDayTotal` status element absent |
| edit dialog spec (13) | same: no read, no day-total `status` element |
| edit states spec, AC-4 (3) | locked / stale: no day-total `status` element, no read |

## Green on entry

Pass now, as regression guards of behavior the story must keep (the parameter or markup is ignored today, or the case asserts "no key / dropped"): route malformed-`excludeId` drops, four-filters-only and `400 date_range_order` cases; adapter `400` on `excludeId`; request no-`excludeId`; query options Add key unchanged, no `excludeId` when absent, empty Date disabled; schema drop cases, four filters as before, `contributionFiltersSchema` strips `excludeId`; hook cases for exactly-1440, invalid Duration, failures and loading with `excludeId` (null with no warning source). Each also fails if the implementation breaks that behavior.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/web/src/app/api/contributions/total/route.spec.ts` | `22128c09814bb82d230572a0d53607b25ba5594b2854bf2cd905ff74629095d6` |
| `apps/web/src/features/contributions/components/edit-contribution-dialog.spec.tsx` | `07330f1f654315a9dba2e96fe8ab4a926aa09aa1f4fdd94eeeac35fbace4e1d0` |
| `apps/web/src/features/contributions/components/edit-contribution-states.spec.tsx` | `76cb38fcaec9e56e5acae675402448d3f0941ff5e88a33c1b9be7367bc424fb9` |
| `apps/web/src/features/contributions/hooks/use-day-total-warning.spec.tsx` | `814240cee7e476e17b33784d601a490897aecc4ce872ade074c8d1969a69cf0e` |
| `apps/web/src/features/contributions/hooks/use-edit-contribution-form.spec.tsx` | `a1f2c5daf16899dacabf7f63816507b0d81554aa70741cc6b3c169b9fdd34ffd` |
| `apps/web/src/features/contributions/requests/get-contribution-total.spec.ts` | `f2930f09457bec987e8e749ffcbe5d54988072a4a9431d56bd764f5b70915bcb` |
| `apps/web/src/features/contributions/schemas/contribution-filters-schema.spec.ts` | `6fe393d6010399dbd412a73b4874fc700d05d308982eab3559b578f2adab9a34` |
| `apps/web/src/features/contributions/utils/contribution-day-total-query.spec.ts` | `0f8e19c61ce96370df5090af37bf4f40597b54f65282bd2634707f8e28c5eab5` |
| `apps/web/src/lib/api/get-contribution-total.spec.ts` | `2e9f5838b65f2db33614c0c00a92c7028e70683d8242c1ca8b129f8ac38e633f` |
| `apps/web/src/test/edit-contribution-harness.tsx` | `f482ed6d96455b07ff4a6add49600ec1b8646903c98daebc7e3d2113c48ac32d` |
| `apps/web/src/features/contributions/schemas/contribution-filters-schema.ts` (stub) | `58926fd8787859fd723860429de0732e3f2961794210b7092d39a6b5c57b833c` |
