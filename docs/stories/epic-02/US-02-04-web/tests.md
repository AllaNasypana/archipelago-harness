---
artifact_type: test_report
story: US-02-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T19:19:04Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
---

# US-02-04-web — Tests

Paths under `apps/web/src/`; `F/` = `features/projects/`. The working tree already held the v2-spec build and its tests (uncommitted); this round adds the plan v2 / spec v4 delta (return target, hide-reset, AC-7) and keeps the rest. Vectors: `storedNameVectors`, `descriptionVectors` imported, never copied (ADR-004).

## Tests

Rows of plan v2 unchanged since the previous round (their specs are as before): `get-project`, `project-details`, `project-edit-link`, `edit-project-fallback`, `banner`, `update-project-schema`, `parse-update-project-body`, `to-update-project-outcome`, `patch-update-project`, `lib/api/update-project`, `app/api/projects/[id]/route.spec.ts`, i18n parity.

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-3 | `F/schemas/edit-return-schema.spec.ts` (new) | `from=list` ok; `from=x`, `//evil.example`, array, missing → `undefined`; `status=x`, array, missing → `undefined` without failing; `archived` parses | unit |
| AC-3 | `F/utils/edit-return-target.spec.ts` (new) | `from=list` → Active list; `&status=all` → All list; `archived`/unknown status → Active list; none, `from=x`, status only, `//evil.example`, `https://…`, array → Details; `en`, `uk` | unit |
| AC-1, 3 | `F/components/edit-project-gate.spec.tsx` (ch.) | `searchParams` → `returnTo` per query (`en`, `uk`, tampered); Archived → `replace` Details also with `from=list` | component |
| AC-3 | `F/components/project-list-gate.spec.tsx` (ch.) | table gets `status` (Active, Archived, All) | component |
| AC-1, 3 | `F/components/project-table.spec.tsx` (ch.) | Active/Archived filter → `?from=list`; All → `?from=list&status=all` (`en`, `uk`); Archived row none | component |
| AC-1, 3 | `app/[locale]/(protected)/projects/[id]/edit/page.spec.tsx` (ch.) | gate gets unawaited `params` and `searchParams` | route |
| AC-3 | `F/components/edit-project-form.spec.tsx` (ch.) | Cancel `href` = `returnHref` (Active, All list); save → `replace(returnHref)`; `archived` → Details; hide → unlocked after `stale` too | component |
| AC-1, 3, 4, 5 | `F/components/edit-project.spec.tsx` (ch.) | back link "Projects"/"Проєкти" → list target; Cancel → target; target kept through the stale re-read, save returns to it; `archived` → Details with a list target | component |
| AC-3, 5 | `F/hooks/use-edit-project-form.spec.tsx` (ch.) | `updated` → toast then `replace(returnHref)` (3 targets); `archived` → Details with a list target; hide after `stale` / `field_errors` → unlocked, sends again | hook |
| AC-4 | `F/hooks/use-edit-project.spec.tsx` (ch.) | `isRefreshing` until the re-read promise ends | hook |
| AC-7 | `app/api/projects/[id]/route.int-spec.ts` (new) | real NestJS, `fetch` not mocked: register + create through the BFF routes; rename → `200 { id }`, `getProject` shows name and `version`+1; `"F"` → `400` + `fieldErrors.name`; taken → `409 project_name_taken` + `fieldErrors.name`; old `version` → `409 stale_write`, nothing stored; no `500` | integration |
| AC-3…7 | manual | Manual checks | manual |

## Stubs

Throw `not implemented` (the schema one throws on parse); IMPLEMENTATION fills them per plan 5, 7.

- `F/schemas/edit-return-schema.ts`, `F/utils/edit-return-target.ts`
- `F/types.ts`: the type `EditReturnTarget` (plan 6), no runtime.

## Red run

`pnpm --filter @archipelago/web exec vitest run src` → exit 1; 49 failed, 3535 passed. `test:int` for `src/app/api/projects` → 5 passed (see Green on entry). Every failure is the missing delta, not setup:

- `edit-return-schema.spec` (9) and `edit-return-target.spec` (12): `not implemented`.
- `edit-project-gate.spec` (6): `returnTo` undefined (gate ignores `searchParams`).
- `project-list-gate.spec` (4): table props have no `status`.
- `project-table.spec` (5): Edit `href` has no `?from=list` / `&status=all`.
- `edit-project-form.spec` (4): Cancel `href` and `replace` target are Details (`returnHref` ignored).
- `edit-project.spec` (5): back link named by the Project, Cancel and save go to Details.
- `use-edit-project-form.spec` (3): `replace` called with Details, not `returnHref`.
- `page.spec` (1): `searchParams` not passed to the gate.

## Green on entry

The working tree holds the v2-spec build, so what it already does passes:

- `route.int-spec.ts` (5): AC-7 passes on this source (spec "The 500 on rename"); it proves the route against NestJS at `API_BASE_URL`, and fails (register rejects) when NestJS is down. It leaves two users' Projects in the `app` dev database per run (unique e-mail `edit-int-<run>`).
- Hide-reset after `stale` / `field_errors` (form spec 1 extra case, hook spec 2): the unguarded `useLayoutEffect` cleanup exists.
- Gate: Archived with `from=list` → Details; `use-edit-project` `isRefreshing`; late outcome dropped (already in the spec).
- Guards: all earlier specs stay green; Create's specs untouched.

## Notes for IMPLEMENTATION

- Plan 22 lists the gate props `{ locale, id, searchParams }` but plan 25 and the spec Route pass unawaited `params` and `searchParams`: tests use `{ params, searchParams }`, as the gate has today.
- `useEditProject` takes `project.version` today (same-version rule) and the spec calls it with none: both pass; keep the same-version check through `EditProject` (spec of `edit-project`).
- `ProjectTable` and `useEditProjectForm`/`EditProjectForm`/`EditProject` fixtures now pass `status`, `returnHref`, `returnTo`; typecheck fails until the components take them.

## Manual checks

All `not met` until IMPLEMENTATION or the human makes them. Evidence: a note per step.

| # | Steps | Evidence |
| --- | --- | --- |
| M1 (AC-4) | Open Edit in two tabs; save a rename in tab A; in tab B change Description and Save | tab B: warning banner above the form, reloaded values, focus in Name, nothing overwritten (check Details) |
| M2 (AC-5) | Open Edit; archive the Project in another tab; Save | lands on Details (Archived), warning toast "This project was archived, so your changes weren't saved." |
| M3 (AC-4) | In M1, observe Save during the re-read | Save is locked (busy) until the reloaded form shows (a pending `router.refresh()` is not observable in jsdom) |
| M5 (AC-3) | Choose Edit on a list row with the All filter; Save, then repeat with Cancel and the back link; repeat from Details | lands on the list with the All filter (from Details: on Details); Save shows the toast |
| M0 (AC-7) | Restart `pnpm dev`; rename a Project through the page | saves, no 500, new name shown (first step of Before accepting) |
| M4 (AC-1, NFR-006) | At 360 px open the Projects list (Active row) and the edit page | no horizontal page scroll; Edit icon in the row visible |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/[locale]/(protected)/projects/[id]/edit/page.spec.tsx` | 64e007b7e716822617e84ab5949716d8518a16f84c5ad76e31d4e4a8adb2b730 |
| `app/api/projects/[id]/route.int-spec.ts` | fa5642efb108f9fd77021b92368143c926fd47f9079c588404287089c54d8dbc |
| `app/api/projects/[id]/route.spec.ts` | f64dadd76dcc19a69eeff5313cdecdec0778c5bbb5e4ae1ec0f2a4e81ab77d62 |
| `components/ui/banner.spec.tsx` | 0f9fd46f8541398d810543a4ae51c5271801f1e034a15b7d6081d892df248378 |
| `F/components/edit-project-fallback.spec.tsx` | d5e27c22aaf093c9906120337a041b8914d0e309063fff8f6b743626e57cfff3 |
| `F/components/edit-project-form.spec.tsx` | 0b20247f7d765c74dc6eddf006905c25791d1195b4de4f4b7afb2e2c3011e9fc |
| `F/components/edit-project-gate.spec.tsx` | 15efb486584dd2cd12195b42dcdbadf0badfcaa22603819390ad26b516507d5f |
| `F/components/edit-project.spec.tsx` | e58bf95ea9d3a9be9234f8002beb83fdd34650594b44e9f6f43472fb3fe8856c |
| `F/components/project-details-gate.spec.tsx` | e4b59e6b69faa259805334d6faae378a7d27d3fdcb5d2e80f222c51ac66884b0 |
| `F/components/project-details.spec.tsx` | fb70485da293d6a336fff744048389bd25cdbcd25c29de47905463befd0b8b35 |
| `F/components/project-edit-link.spec.tsx` | eaa8ff774393e603bdcfdc15c47103fc9177f3ec7b18e5b91d4ac77577fd1b81 |
| `F/components/project-list-gate.spec.tsx` | bcd39c102003054c47533c96a01372005bdf1da25cdf088e5519d2f9c8c51edc |
| `F/components/project-table.spec.tsx` | f08fa1ecb62c9a009b6aa1890e4f5df298dba8958d955e422ca2237007b63588 |
| `F/hooks/use-edit-project-form.spec.tsx` | 252d0f29f408d86ea64ea9f3524bb8d77b75f01fe57c33f79a1ea943d12801c9 |
| `F/hooks/use-edit-project.spec.tsx` | 005c17afb666a117a7e17ec2cebce746288262da9c77166fea8a62e07d3969aa |
| `F/requests/patch-update-project.spec.ts` | 935d0b050f40d2e7b7d0333681440441db068d88c0801b59bd8c61fe3168deb3 |
| `F/schemas/edit-return-schema.spec.ts` | c9afc081dedc394c1193fe21e19e22fa746bb6c913b5d1416a872293cbca6234 |
| `F/schemas/update-project-schema.spec.ts` | 2259e1b161cbbdc1d95b797d2b426b24a14a2cdf847d8fa331099c2c73d31f76 |
| `F/utils/edit-return-target.spec.ts` | ec465798da3a740bfa0ac788ebe3ddbd5613735c00813657ae626e63f097ea2c |
| `F/utils/parse-update-project-body.spec.ts` | 26603a7829ccbcf8b2c104db6a57c2eff32dfea11b32230a6585c577158c89f3 |
| `F/utils/require-project.spec.ts` | 9076162c404f4abc499ad636d90437f31eb8fe2b42514aad675482104631ec8c |
| `F/utils/to-update-project-outcome.spec.ts` | a2a2f8cf24a32fe2f85127bf6edc0c70ce446c1a1c6fd7eb849a3eb40b128276 |
| `lib/api/get-project.spec.ts` | 6c6e4a6dcbadf8b2b0181823a649c13137978de42d78b6313bb6ade1dfb008c3 |
| `lib/api/update-project.spec.ts` | 1925ed8a8b30605164cd1a40f9fedef288b8281b7d65a5f69203a4db9459f35b |
