---
artifact_type: test_report
story: US-05-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T21:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-18-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-18-web/plan.md, version: 1 }
---

# US-05-18-web — Tests

Paths: `S/` = `apps/web/src/`, `F/` = `S/features/contributions/`, `C/` = `F/components/`.
`update` = an existing file changed (plan matrix). Level is Vitest + Testing Library unless noted.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1 | `C/goal-contributions/goal-contribution-table.spec.tsx` | 4 columns `en`/`uk`; Actions header classes; Duration `th`/`td` `hidden sm:table-cell`; Duration line `p.data-table-figures.sm:hidden` before Note line (also empty Note); Delete name, `aria-haspopup`, icon, cell classes; click hands row to owner; Tab order. Existing cases: columns case rewritten, Note cell is the one before Actions, fixture = full `ContributionListItem` + owner context | component, update |
| AC-1 | `C/contribution-list/contribution-table.spec.tsx` | narrow line `toHaveClass('data-table-figures')` | component, update |
| AC-1 | `C/goal-contributions/goal-contributions-view.spec.tsx` | "shows no row actions" → one Delete per editable row + Actions header; owner context on every populated render | component, update |
| AC-1 | `C/contribution-delete-action/index.spec.tsx` | moved from `contribution-list/`, assertions kept | component, update (moved) |
| AC-2 | `C/goal-contributions/goal-contribution-table.spec.tsx` | per restriction (finalized, goal/project/both archived, Completed, finalized+archived, archived+Completed) no button, one badge, `en` + `uk` text; no Restore; wrapping badge last in `span.data-table-tags mt-1.5`; editable row no badge; mixed rows | component |
| AC-2 | `C/goal-contributions/goal-contributions-view.spec.tsx` | read-only row: badge, no Delete | component, update |
| AC-2 | `C/contribution-restriction-badge/index.spec.tsx` | five restrictions `en`/`uk`, one badge, no button; `canWrap` reaches `LockBadge`; default nowrap | component |
| AC-2 | `S/components/ui/lock-badge/index.spec.tsx` | `canWrap`: no `whitespace-nowrap`, icon `shrink-0` | component, update |
| AC-3 | `C/goal-contributions/goal-contributions-delete.spec.tsx` | dialog content `en`/`uk` (entry line, 3 consequences, Cancel focus, page inert); row it was opened on; Cancel → no request, focus to row Delete; confirm → one DELETE, busy until re-read, Esc and second click ignored; closes with re-read total/count/rows, focus on page title, no toast, `en`/`uk`; Empty at count 0; no row removed before the api answers | component |
| AC-3, AC-4 | `C/goal-contributions/goal-contributions-gate.spec.tsx` | owner wraps the view, not the Add dialog, `latest` = `{ goalId, to: today }`; `to: ''` when today null; mocks `../delete-contribution` | component, update |
| AC-4 | `C/goal-contributions/goal-contributions-delete-refused.spec.tsx` | 409 `week_finalized`/`project_archived`/`goal_archived` locked; `goal_completed` text `en`/`uk`; confirm gone, Cancel focused; close focus on row Delete, else title; `stale_write`: Completed → locked text, finalized → locked, other version → stale banner naming re-read entry (`en`/`uk`), next confirm deletes it, missing from five → failed, same version → failed; 404 → closes, title focus; 500/403/502 body/network/timeout → failed, Delete kept; `uk` text; 401 x3 → redirect, no re-read | component |
| AC-4 | `F/utils/to-reloaded-latest-row.spec.ts` | no data / session_ended / failed / missing → `unchanged`; same version → `unchanged`; other version → `fresh`; finalized, archived, Completed, Project archived → `locked` | unit |
| AC-4 | `F/utils/latest-contributions-query.spec.ts` | `latestContributionsQueryKey` equals options' key | unit, update |
| AC-5 | `C/goal-contributions/goal-contributions-delete-refused.spec.tsx` | confirm succeeds, `latest` re-read fails → section Error with Try again, dialog closed, no old rows, no toast | component |
| AC-5 | `F/hooks/use-goal-contributions.spec.tsx` | fixture only (four new fields); the plan's hook case is covered by the existing mutation case (see Green on entry) | hook, update |
| AC-6 | `F/utils/to-latest-contributions.spec.ts` | keeps all eight fields whole, order, drops only the cursor | unit, update |
| AC-6 | `S/app/api/contributions/latest/route.spec.ts` | `200 { items }` of eight fields, `no-store`, no cookie write | route handler, update |
| AC-6 | `F/requests/get-latest-contributions.spec.ts` | each of eight fields missing → `failed`; wrong types (version, weekFinalized, null goal, goal without completed, numeric names, project archived number, project without name) → `failed`; full body → `items`; `200` bodies carry all eight | unit, update |
| support | `S/test/goal-delete-harness.tsx` | `renderGoalDelete`, `routeGoalDelete`, `GoalSource` (rows, total, hold, readFails), `latestCalls`, `goalDeleteCalls` | test support |
| support | `S/test/delete-contribution-harness.tsx` | import path of `ContributionDeleteAction` → `components/contribution-delete-action` (spec-review F7) | test support, update |

Fixture-only changes inside the updated files keep their assertions (spec → Tests made wrong).
Stay green unchanged: `C/delete-contribution/*.spec.tsx`, `contribution-row-restriction.spec.tsx`,
`F/utils/to-reloaded-row.spec.ts`, `F/hooks/use-delete-contribution.spec.tsx`.

## Stubs

Files created or changed only so tests compile; IMPLEMENTATION fills or replaces them.

- `F/utils/to-reloaded-latest-row.ts`: `toReloadedLatestRow(id, version, data)` throws `not implemented`.
- `F/utils/latest-contributions-query.ts`: exported `latestContributionsQueryKey(filters)` throws `not implemented` (the options still build their own key; implement and use it in both).
- `C/contribution-restriction-badge/index.tsx`: `ContributionRestrictionBadge({ restriction, locale, canWrap? })` throws `not implemented`.
- `C/contribution-delete-action/index.tsx`: re-exports `ContributionDeleteAction` from `../contribution-list/contribution-delete-action`. IMPLEMENTATION moves the body here, deletes the old file and updates `contribution-table.tsx` (plan #10, #11).
- Old `C/contribution-list/contribution-delete-action.spec.tsx` is removed (moved to the new folder, import `./index`).

## Red run

`pnpm exec vitest run src/features/contributions src/components/ui/lock-badge src/app/api/contributions/latest`
(from `apps/web`): exit 1, 101 failed, 1648 passed, 13 files failed. Every other file passes.

- `goal-contribution-table.spec.tsx` (28): headers lack Actions (expected 4 → received 3); no Delete button, no badge, no `.data-table-figures`, Duration/cell lack `hidden sm:table-cell` (class assertions); Note cell index assertions.
- `contribution-table.spec.tsx` (1): line lacks `data-table-figures`.
- `goal-contributions-view.spec.tsx` (2): no Delete buttons, no Actions header; no badge on read-only row.
- `contribution-restriction-badge/index.spec.tsx` (9): stub throws `not implemented`.
- `lock-badge/index.spec.tsx` (1): `canWrap` ignored, `whitespace-nowrap` present.
- `goal-contributions-gate.spec.tsx` (2): no `delete-owner` element.
- `latest/route.spec.ts` (1): body has four fields, expected eight.
- `get-latest-contributions.spec.ts` (11): `isEntry` accepts bodies lacking `version`, `weekFinalized`, `goal`, `project` or with wrong nested types (expected `failed`, received `items`).
- `latest-contributions-query.spec.ts` (1), `to-reloaded-latest-row.spec.ts` (10): stub call throws.
- `to-latest-contributions.spec.ts` (1): result has four fields.
- `goal-contributions-delete.spec.tsx` (9), `goal-contributions-delete-refused.spec.tsx` (25): the page renders (section, table, total from the fake api) but no `Delete:` button exists, so `findAllByRole` times out. These fail at the row's missing Delete action, in the arrange step of the helper, so the later assertions (busy state, banners, focus, re-read) are not yet proven reachable; REVIEW should treat the first green run of these two files as their first real check.

Checks: `node scripts/pattern-check.mjs --gate` prints nothing to fix. `pnpm exec tsc --noEmit` reports only the two missing signatures (`LockBadge` prop `canWrap`, `DeleteContribution` prop `latest`), both planned (#7, #9). `eslint` on the changed files: no warning. Prettier applied to every changed file.

## Green on entry

- `C/contribution-delete-action/index.spec.tsx`: a move; passes through the re-export stub.
- `F/hooks/use-goal-contributions.spec.tsx`: fixture only. The plan's delete-driven AC-5 hook case was not added: the existing "shows the error block when the reads fail after the tab's own mutation" case already exercises the same invalidation path and passes; the delete-driven case is the component test in `goal-contributions-delete-refused.spec.tsx` (AC-5), which is red.
- The `to-latest-contributions` order and empty-page cases, `route.spec.ts` forwarding cases, and the view/table cases for Note, Date row header and empty Note stay green (assertions unchanged).

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-1, AC-2 | Open `/en/goals/<id>` and `/uk/goals/<id>` at 320, 360 and 640 px, twice. First on a Goal with an editable October row of "23 h 59 min" / "23 год 59 хв" next to a Finalized row. Then on a Goal whose Goal and Project are both archived, and on one whose Project only is | No horizontal page scroll; the Delete button fully visible; the archived and Finalized badges wrap inside the Date cell | One screenshot per locale and width |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `S/app/api/contributions/latest/route.spec.ts` | 6d995e031c208713671ab444d3bd6c6b16bd29f9f79b4351f0a71ee31cc7896a |
| `S/components/ui/lock-badge/index.spec.tsx` | c24600c3efb5a6ea4b1d1e501b518190a12c97eb628c8f995e98cdac6ce43224 |
| `C/contribution-delete-action/index.spec.tsx` | ab342718c43bfcdebbea9106c580399d6afa119b05f47bfe66eadc212a8d0b2e |
| `C/contribution-list/contribution-table.spec.tsx` | be4df3ff7012f1b87da48809b973ce7135bf23f2c02ddc14aa5e52f628edb915 |
| `C/contribution-restriction-badge/index.spec.tsx` | 21ac0e6c6094bb5734c731f1e17490ba7d8fd20ecc93b2d5571bca692808e808 |
| `C/goal-contributions/goal-contribution-table.spec.tsx` | d095e43a110ccb1bacd8f74769ea8999f08fb4730bd95b166cb5ca4e1f3cc9b2 |
| `C/goal-contributions/goal-contributions-delete-refused.spec.tsx` | 9f1f7f2b8e49ecffaa9c29239f0e6cb02af6ececb1a2f24e3685d0b8d911240d |
| `C/goal-contributions/goal-contributions-delete.spec.tsx` | b7ac7c29c5c7c7cc24a46942c290c700c706296d8196509ef9240fe3b90ccee4 |
| `C/goal-contributions/goal-contributions-gate.spec.tsx` | 875b28c8d2dba04b46af99e576aa3f565ac064b0d2ccaeeba1846335b5b43b25 |
| `C/goal-contributions/goal-contributions-view.spec.tsx` | b17aa821bd44474dabcc75ab12138db4cba0c0af258e4bfa498bfa804743dec0 |
| `F/hooks/use-goal-contributions.spec.tsx` | 212ff5474af5be147c6d2579e444b5d85986ddfe4486e451a26d275f76311e61 |
| `F/requests/get-latest-contributions.spec.ts` | 07964c11ed5c15ca2a84eaadb3bde29e61672bf2e2191b85cd52ce659e49e85b |
| `F/utils/latest-contributions-query.spec.ts` | dfc35064d4b834d41465dae2c16421ba0ea47c1a591a713ef59ad3e0937e70f9 |
| `F/utils/to-latest-contributions.spec.ts` | d42be7899b835cea2d11bee750784ec89ca91c200b337e23fa9c6aa4f3bf2dab |
| `F/utils/to-reloaded-latest-row.spec.ts` | bf76c36bc88bf4c12533cca00c7c280682fa3e0c5f8d6d54a4db27535f6c394a |
| `S/test/delete-contribution-harness.tsx` | cd26790ca51c32da72503764874981982ff065290940e94e2ba7b8cf973ecadb |
| `S/test/goal-delete-harness.tsx` | 78319c01d1433d8dab22795391884ddefcde8b24abae4c264fc5a5542e0720cb |
