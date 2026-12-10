---
artifact_type: test_report
story: US-04-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T18:24:30Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-07-web — Tests

Paths under `apps/web/src/`; `F/` = `features/contributions/`. Every new test is red at a stub call
or at an assertion. Typecheck is red until IMPLEMENTATION lands plan #1 (`ContributionRow` widened:
fixtures carry `version` and `archived`) and #20 (`FormDialog state`, `initialFocus`).

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 1, 3 | lib/api/list-contributions.spec.ts | trims rows keeping version + both archived flags; rejects a row missing version / either flag / non-boolean | unit, update |
| 1, 3 | app/api/contributions/route.spec.ts | GET JSON has version and both archived flags | route, update |
| 1, 3 | app/api/contributions/route.int-spec.ts | same, through a real session | int, update |
| 1 | F/utils/is-editable-contribution.spec.ts | open; finalized / goal / project archived; Completed row (flags only) | unit |
| 1 | F/components/contribution-table.spec.tsx | Edit button name en+uk per open row, icon hidden, in .data-table-actions; none when finalized / archived / owner offers none; click hands row + event; Goal name untranslated; old "Actions cell empty" test now asserts no button/link | component, update |
| 1, 2, 6 | F/components/edit-contribution.spec.tsx | row Edit opens Edit not Add; header + empty-block Add open Add; today null → no Edit, Add opens; opening row snapshot kept on re-read; focus to row Edit, else page title; hook returns Provider value, throws without | component |
| 1 | app/[locale]/(protected)/contributions/(list)/layout.spec.tsx | ContributionEditGate wraps only the list, inside the table Suspense and the Add owner (en, uk) | component, update |
| 1 | F/components/contribution-edit-gate.spec.tsx | passes today + children; unreadable → null today; redirect propagates | component |
| 1, 2 | features/i18n/messages/contribution-edit-strings.spec.ts | four keys en + uk equal the spec table; same key set | unit |
| 2 | F/utils/to-edit-values.spec.ts | 150→2/30, 120→2/00, 5→0/05, 1→0/01, 1440→24/00; null note → ''; goalId | unit |
| 2 | F/components/edit-contribution-dialog.spec.tsx | title/submit/hint en+uk, no Goal control; Goal text box not a Tab stop; focus on Date; prefill; uk date; Date max = today, no min; no day-total status, no /total read; Tab wrap, outside aria-hidden, outside focus pulled back | component |
| 2, 6 | components/ui/form-dialog.spec.tsx | external `state` opens/closes, focus back to opener; `initialFocus` selector; default focus kept | component, extend |
| 3, 4 | F/schemas/contribution-form-schema.spec.ts | `updateContributionRequestSchema`: valid; note null/absent/blank; unknown keys (goalId, requestId) stripped; date, duration (0, 1441, 1.5, vectors), note vectors, version 0 / 2147483648 / "1" / missing | unit, extend |
| 3 | F/utils/parse-update-contribution-body.spec.ts | four keys; bad version → no fieldErrors; bad fields under their field | unit |
| 3–5 | F/requests/patch-update-contribution.spec.ts | URL + encoded id; 200 → updated; date codes / 400 → field_errors; stale/404/archived/403 → unexpected; session 401 → session_ended; throw → unexpected | unit |
| 4 | F/utils/to-update-contribution-outcome.spec.ts | date codes + 400 fields → field_errors; every other code, garbage → unexpected | unit |
| 3 | F/hooks/use-edit-contribution-form.spec.tsx | exact body {date,durationMinutes,note,version}, closes, invalidates ['contributions'], no toast / status / refresh, focus to row; blank note → null; row version; Ctrl+Enter + double submit once; saving blocks Esc/outside/close/Cancel | component |
| 4 | same file | 3 date codes under Date + Date focus + values kept + no banner; picking a date clears it; same version on next Save; 400 Duration/Note under field; stale_write, contribution_not_found, goal_archived, project_archived, forbidden, 500, unknown, version 400, timeout, network → banner + Save focus + invalidate + no retry; banner cleared at next submit; client-invalid Duration / Note send nothing and focus the field | component |
| 5 | same file | 3 session codes → redirect, guard disarmed, no banner, no invalidation | component |
| 6 | same file | unchanged closes silently (focus to row); changed asks via Esc / outside / close; Hours, Minutes, Note, raw space, Date count; restore = unchanged; Stay / Discard; Cancel silent; Back; beforeunload; Enter Hours→Minutes→Note; page title when row gone | component |
| 3, 4 | app/api/contributions/[id]/route.spec.ts | origin; forwarding; four-key body; invalid body 400; 200 {id}; date codes with fieldErrors.date; stale/404/archived/403 pass through; throw → 500; session end; privacy | route |
| 3, 4 | lib/api/update-contribution.spec.ts | method, URL, Bearer, body; token failure; date codes → fieldErrors.date; 400 duration → duration_range; 400 version → unexpected; 5xx, timeout, bad 200; no logs | unit |
| 3–5 | app/api/contributions/[id]/route.int-spec.ts | PATCH + Bearer + four fields; week_finalized, stale_write; 400 note; 401 ends session; no token in answers | int |
| 7 | manual | see below | manual |
| 1, 3 | F/hooks/use-contribution-list.spec.tsx, F/requests/get-contribution-list-page.spec.ts | fixtures gain version + archived flags; expectations unchanged | unit, update (setup only) |
| 1 | F/components/contribution-list.spec.tsx | list rendered inside an Edit Provider with `open: null`; expectations unchanged | component, update (setup only) |

"Completed Goal row opens" (plan, AC-1/2): the row carries no status, so it is covered by `is-editable-contribution` (flags only) and the fixed-Goal box asserting no status.

Manual check AC-7 (not met): open `/en/contributions` at 320 px with rows; open Edit from a row. Evidence: two screenshots (list with Edit actions, open dialog) showing no horizontal page scroll. NFR-006.

## Stubs

Files created only so tests compile; IMPLEMENTATION fills or replaces them (each throws `not implemented` unless noted):

- `lib/api/update-contribution.ts`, `app/api/contributions/[id]/route.ts`
- `F/utils/is-editable-contribution.ts`, `to-edit-values.ts`, `parse-update-contribution-body.ts`, `to-update-contribution-outcome.ts`
- `F/requests/patch-update-contribution.ts`
- `F/hooks/use-edit-contribution.ts`, `F/components/edit-contribution.tsx`, `contribution-edit-gate.tsx`, `contribution-edit-action.tsx`
- `F/components/edit-contribution-context.ts`: complete (one line), not a throwing stub.
- `F/schemas/contribution-form-schema.ts`: `updateContributionRequestSchema` stub appended.
- `F/types.ts`: new types added structurally (`EditableContribution` as an object, not the plan's `Pick`, until `ContributionRow` is widened).
- `F/index.ts`: exports `ContributionEditGate` (the stub), so the layout spec can name it.
- Test support (hashed): `test/edit-contribution-harness.tsx`.

## Red run

`pnpm exec vitest run` in apps/web (all unit specs): exit 1; 9265 tests, 307 fail, 8958 pass; every failure is in a file listed above, none elsewhere.

- Stub call (`not implemented`): update-contribution (39), use-edit-contribution-form (45), patch-update-contribution (18+4 resolve-expected), contribution-form-schema update block (57), edit-contribution-dialog (16), edit-contribution (7), contribution-edit-gate (4), is-editable-contribution (6), parse-update-contribution-body (13), to-edit-values (8), to-update-contribution-outcome (25), [id]/route.spec (39).
- Assertion: list-contributions.spec (7: trimmed rows lack version/archived; missing-flag rows accepted), contribution-table.spec (7: Edit button not found), route.spec (1: GET JSON lacks the three fields), form-dialog.spec (4: dialog "Owned thing" not found / focus), contribution-edit-strings.spec (5: keys undefined), layout.spec (2: no ContributionEditGate in the tree).
- `API_BASE_URL=http://localhost:3999 pnpm exec vitest run --config vitest.config.integration.ts src/app/api/contributions`: route.int-spec 1 fails (assertion: no version/archived), [id]/route.int-spec 9 fail (stub call).
- Lint on every changed file: exit 0, no warnings. `tsc --noEmit`: 7 errors, all the two cases named at the top.

## Green on entry

None: not a re-entry. The three setup-only files above still pass (fixtures only).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| app/[locale]/(protected)/contributions/(list)/layout.spec.tsx | 4c899109bcea85471a6a26b8137b90d1366a00c5c41e1f8cab50936a26d10c97 |
| app/api/contributions/[id]/route.int-spec.ts | 237ae6bb246eb1ca791f934bd90aa6d7904f762ba19751d146fb95aed1bf5e21 |
| app/api/contributions/[id]/route.spec.ts | 7c4a3f0f96b13be80f270dce5c6e6951d0efed463006883189373e8bb68cd4d9 |
| app/api/contributions/route.int-spec.ts | 92a2f5142e7369c3630adda4e86a7656a29fb760d267cf761af3003e4876d621 |
| app/api/contributions/route.spec.ts | 8f6695f3399d89885b2461e37e9cc4df9d67c528966f57c77b0eb1f605e0e692 |
| components/ui/form-dialog.spec.tsx | adc6e795bf9dd8dd7392850a88d443438c1e32e299c1403666de00dedcd7f30c |
| features/contributions/components/contribution-edit-gate.spec.tsx | 669088a8c02619c51324b54a33e76102bb952959157eddf6fdb80fb9bd601603 |
| features/contributions/components/contribution-list.spec.tsx | 45af2b39afa0aa700d5e7f333926b53eea07147636e86bd68b5067defa19e4c0 |
| features/contributions/components/contribution-table.spec.tsx | 880415c571e1462a16e5793e5abf8e942eee7cf76f1406a073acf5a2ec4f16a4 |
| features/contributions/components/edit-contribution-dialog.spec.tsx | c5163490b5c0c69bbfb394ae6c03a71218cd070cb0ab8c9eedc3f11c56852b2f |
| features/contributions/components/edit-contribution.spec.tsx | 4a011f7d59e59999490d4566b5cf6335e28372207452c4adf45a319eeaecf4a7 |
| features/contributions/hooks/use-contribution-list.spec.tsx | bab9242d65c03b0026b0485d512e84d128a5b438e2d7e8331013a9759263c55b |
| features/contributions/hooks/use-edit-contribution-form.spec.tsx | 9ec783cd212d61c52bc903f6e30fc9a0c1bd52c536b602b6403d44656717bf3c |
| features/contributions/requests/get-contribution-list-page.spec.ts | 18535e5732b338e6e6821433db0e536714d94bb8694cf3d56fbf3082761e8702 |
| features/contributions/requests/patch-update-contribution.spec.ts | d703ca9c6669039b74cc32fabbe9e8912082c9d14004c27e2ba7a5074648635d |
| features/contributions/schemas/contribution-form-schema.spec.ts | f856dd4e3eae38485f3b9c3fed87bd6bc9d9d89796898c32f897a8377d14e73c |
| features/contributions/utils/is-editable-contribution.spec.ts | e1a0518fcc5fd4287279dee0d3342b2a209620b00624a510c6a3c261ba72e117 |
| features/contributions/utils/parse-update-contribution-body.spec.ts | 9a399f2dbd0f11d33fd83c717f1c5d1bf792fa0b4d519c1c973bea3a265613bc |
| features/contributions/utils/to-edit-values.spec.ts | 9f3f65950de60a7dd50e1bdb40e886fb11cda01a9fe94d7597f198c1b1338768 |
| features/contributions/utils/to-update-contribution-outcome.spec.ts | 79479000f5bcb1e048c8cde3cc4c1bd3ea3dfe1c68dead80bc5e59dd5de6357d |
| features/i18n/messages/contribution-edit-strings.spec.ts | bdd09ee4562d72795f32700ae6022f55af9178647f6f804a44c403b23ce9d839 |
| lib/api/list-contributions.spec.ts | 2147bd1f59ce00e367ad89c41b9365fafda15f77f00ba7fadb57f79afa37efed |
| lib/api/update-contribution.spec.ts | a99aa56052c3930ad646826f4bc5dbe7b98d10f7e803a357eecc927a17e9bd2f |
| test/edit-contribution-harness.tsx | 9e78aebf3a618b01d1f46fdc4bfff24ca718f5ae99b2f4e27637585f99ee3e6d |
