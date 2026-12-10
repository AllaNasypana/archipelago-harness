---
artifact_type: test_report
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T19:30:22Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-13-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/plan.md, version: 1 }
---

# US-04-13-web — Test report

Paths are under `apps/web/src/`; `F/` = `features/contributions/`. Level: unit, route, hook, component; `update` = existing file changed.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 1 | `F/utils/is-date-shape.spec.ts` | accepts YYYY-MM-DD; rejects 1-digit parts, empty, trailing/leading text, slashes, newline, non-strings | unit |
| 1 | `app/api/weeks/of/route.spec.ts` | 200 + no-store; one NestJS call with date and token; 400 for missing/empty/bad date with no call; no leak/log/cookie; 401 session_* passthrough, no cookie change; 500 unexpected | route |
| 1 | `F/requests/get-week-of-date.spec.ts` | 200 → week; bad shape, 401, 400, 500, unreadable, network → failed; no retry, never rejects | unit |
| 1 | `F/utils/week-of-query.spec.ts` | key `['weeks','of',date]` outside `contributions`; enabled false for ''; queryFn reads the route | unit |
| 1 | `F/hooks/use-cross-week-line.spec.tsx` | en/uk sentence with both ranges; same week → null; back to same week; pending, failed, session_expired, bad shape → null; '' reads nothing | hook |
| 2–5 | `F/utils/to-reloaded-row.spec.ts` | fresh; unchanged; locked (finalized, goal, project, same version); gone; page 2; undefined data → unchanged | unit |
| 2–5 | `F/utils/to-update-contribution-outcome.spec.ts` | **update**: week_finalized → own kind; stale_write → stale; contribution_not_found → deleted; goal/project_archived → not_editable; forbidden stays unexpected | unit, update |
| 2–5 | `F/requests/patch-update-contribution.spec.ts` | **update**: same four codes and week_finalized → new kinds; 403 stays unexpected | unit, update |
| 2 | `hooks/use-stale-edit.spec.tsx` | **update**: custom re-read replaces router.refresh; busy until it ends; true keeps flag, no toast; false clears flag, calls onUnchanged, no toast; no custom → unchanged behavior | hook, update |
| 2–5 | `F/hooks/use-edit-contribution-reload.spec.tsx` | stale: fresh / moved date (F4) / locked ×3 / gone / unchanged / no cache; URL-filter list only; dropSentinel before read; onSubmitStart; lock(); week_finalized: locked → 'locked', open / same / absent / no cache → 'under_date' | hook |
| 2–5 | `F/hooks/use-edit-contribution-form.spec.tsx` | **update**: the four codes leave the "destructive banner" table; the same-version-again test uses a 500 first (stale flow moved to the states spec) | hook, update |
| 1 | `F/components/edit-contribution-states.spec.tsx` | line names both ranges above the actions; removed on same week; Save never blocked; pending / failed / session_expired read → no line, no alert, no redirect | component |
| 2 | same | stale: stays open, one PATCH, one re-read, fresh values, banner, focus on Date, next save sends version 5; busy blocks Save and every close; moved date compares with the new date; same version → save-failed banner, values kept, focus on Save, guard armed | component |
| 3 | same | goal_archived / project_archived / week_finalized+finalized row: one alert, disabled fields with values, Close only and focused, no other notice; stale re-read of a finalized row shows fresh values locked; cross-week line hidden; Close, Esc, outside click, title close → close with no question, no beforeunload; focus on opener else title; trap kept | component |
| 4 | same | 404 and stale re-read without the row (A1): closes, no question, list re-read, focus on title not the Edit button, destructive toast (en); uk toast text | component |
| 5 | same | week_finalized + open row, + absent row (A1): error under Date, values kept, focus on Date, Save enabled | component |
| 6 | same | line above the one banner above the actions; stale and save-failed exclusive; next submit clears both | component |
| 1–4 | `features/i18n/messages/contribution-edit-strings.spec.ts` | **update**: six keys in `EXPECTED` (en + uk) | unit, update |
| 1–6 | `F/components/edit-contribution-dialog.spec.tsx`, `edit-contribution.spec.tsx` | **update** (setup): `useSearchParams` in the `next/navigation` mock; the dialog spec's "no day-total status" check reads the text (`/adds up to/`), not `role=status`, because the cross-week region is always mounted (spec → Components) | component, update |
| 6 | `F/components/day-total-warning.spec.tsx` | unchanged; must still pass with `.notice-line` | component |
| 1–4 | manual (below) | keyboard pass and 320 px | manual |

### Manual check (non-blocking, R10) — not met

| Check | Steps | Evidence | Result |
| --- | --- | --- | --- |
| M1 keyboard + 320 px | In a real browser at 320 px: open Edit; choose a Date in another week (cross-week line), then force a stale save, then an archived-goal save (locked). In each state: Tab through the dialog; confirm no horizontal scroll, Close reachable, focus order Date → Hours → Minutes → Note → actions (locked: Close only) | Screenshots of the three states; the recorded Tab order | not met |

## Stubs

Throw `not implemented`; IMPLEMENTATION fills them (names and signatures are the plan's):

- `F/utils/is-date-shape.ts`, `F/utils/week-of-query.ts`, `F/utils/to-reloaded-row.ts`
- `F/requests/get-week-of-date.ts`, `app/api/weeks/of/route.ts`
- `F/hooks/use-cross-week-line.ts`, `F/hooks/use-edit-contribution-reload.ts` (exports its option and result types)
- `F/types.ts` (type-only, real): new `UpdateContributionOutcome` kinds, `WeekOfOutcome`, `ReloadedRow`. The optional `ContributionFormState` fields (plan #1) are not added.

Harness (setup, not production): `test/edit-contribution-harness.tsx` gains `renderLiveEdit`, `openLive`, `routeLive`, `listCalls`, `weekCalls`, `weekOfDate`, `LiveSource` (the page list is a real `contributionListQueryOptions` query behind the faked `fetch`; `source.hold` keeps a read pending). `routeUpdate` now also answers `/api/weeks/of`. `save` takes `Pick<EditHarness,'user'>`.

## Red run

`pnpm --filter @archipelago/web test` → exit 1: 128 failed, 9256 passed, 12 failed files, all of them new or updated files. Every other spec passes.

- Stub call (`not implemented`): all of `is-date-shape` (13), `week-of-query` (3), `to-reloaded-row` (9), `get-week-of-date` (11), `use-cross-week-line` (12), `use-edit-contribution-reload` (19), `weeks/of/route` (14).
- `to-update-contribution-outcome` (5), `patch-update-contribution` (5): `unexpected`/`field_errors` received, `stale` / `not_editable` / `deleted` / `week_finalized` expected.
- `contribution-edit-strings` (7): six keys undefined (+ key-set parity).
- `use-stale-edit` (4): a custom re-read is ignored (`router.refresh` runs, `onUnchanged` never called).
- `edit-contribution-states` (26):
  - AC-1: `role="status"` region not found (3, plus the hook-level checks); week reads never made (3).
  - AC-2: stale banner never shown (4).
  - AC-3: locked banner never shown (10).
  - AC-4: dialog stays open instead of closing (3).
  - AC-6: region / banner not found (2).

`pnpm lint`: no warning in a changed file. `pnpm typecheck`: only `hooks/use-stale-edit.spec.tsx` lines 92, 103, 119, 137 (`useStaleEdit` takes one argument until IMPLEMENTATION adds the second, plan #11).

## Green on entry

Guards of delivered behavior that the new states must keep; they pass now:

- `edit-contribution-states` "same version after the re-read": today `stale_write` is `unexpected`, which already shows the save-failed banner, the values, the focus on Save and an armed guard.
- `edit-contribution-states` AC-5, both rows: `week_finalized` already shows the error under Date; the new code must not lock an open or absent row.
- `use-stale-edit` "without a custom re-read…": Edit Goal / Edit Project path stays as is.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `F/utils/is-date-shape.spec.ts` | bd62b8f64b6e856acb408c0265719e735fe78acc6bb2c242a5be0eedb12ca202 |
| `app/api/weeks/of/route.spec.ts` | d4f8d1f41966a6c20bcdbb561287d777c00cb5d5d740b4a6669bec87099d3def |
| `F/requests/get-week-of-date.spec.ts` | d423b3104ec46bb03598152d89ad48cc6bc6d3af0f8dc3597ffde42cde4d27cf |
| `F/utils/week-of-query.spec.ts` | 2e74088a45c95c0ca386cd8896ee620145f06343b84dca4332698a25b66a9572 |
| `F/hooks/use-cross-week-line.spec.tsx` | 14b4f93aa1b8812dbbbfa6a9671b041b1fe19996d80a023497adfcac32b93db2 |
| `F/utils/to-reloaded-row.spec.ts` | 32b2a375df88e124aa2284a6f669f35e63ba787d8f868027a04b60c9f0d61969 |
| `F/utils/to-update-contribution-outcome.spec.ts` | 9b510e47baf750bb29d858a2fb846970c04af83a87624158d0ffa89f9ac86036 |
| `F/requests/patch-update-contribution.spec.ts` | 746fba886a680d69693a82b76b7741d83c85229f4657822bfa73f3c078df43fc |
| `hooks/use-stale-edit.spec.tsx` | dc52d36744c6ea78b6b9a525d6269964553cf6e24798942d64b9195176a91bc4 |
| `F/hooks/use-edit-contribution-reload.spec.tsx` | 2deac6e882e4d077083cddf30d41d6d22b094e14d2fc215f02555f9298da4586 |
| `F/hooks/use-edit-contribution-form.spec.tsx` | 3dd0584d427773a0a9e66d8c3d546094fbf0f7c9132df2781770687535d704c2 |
| `F/components/edit-contribution-states.spec.tsx` | 8f22755d3584db3c9f3fb095354dd616b47485641deb248b7fe7be43fce44132 |
| `F/components/edit-contribution-dialog.spec.tsx` | b64b85c3de5cc94dbff2b8192d784463245f9cc8168a2775515b86561d1b8518 |
| `F/components/edit-contribution.spec.tsx` | b7bb2920cc8216efded87d06cfd97f6334fa32b6fde7b9c4c0793642ab6ff0fe |
| `features/i18n/messages/contribution-edit-strings.spec.ts` | bf9d4fc44d2432ed4259763dd54b607481dcb8af9f8f808b5e017dff562f3956 |
| `test/edit-contribution-harness.tsx` | 892fd902a2cc5e94eba6c6d19e5925e108048f5bd23ccd6819d09967b79b9445 |
