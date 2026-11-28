---
artifact_type: implementation_plan
story: US-02-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T19:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-04-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
---

# US-02-04-web — Plan

Paths under `apps/web/src/`; `F/` = `features/projects/`. The working tree already holds the v2-spec build (uncommitted). **new** / **change** rows are the v4 delta (return target, hide-reset, AC-7); "Exists" rows stay.

## Approach

The Edit page is the Create form with stored values, saved by one BFF `PATCH` with the `version` read. A Server gate reads the Project (`requireProject`), replaces an Archived one with Details, else renders Client `EditProject`, which gets a **return target** parsed from the URL (`from=list`, `status=all`; set by the list-row link only). Save, Cancel and the back link go to that target (AC-3); `archived` always goes to Details (AC-5). `EditProject` owns the stale flag; the form is keyed by `project.version`, so `router.refresh()` after `409 stale_write` remounts it with reloaded values and keeps the URL, hence the target. `useEditProjectForm` stays a **sibling** of `useCreateProjectForm` (outcomes, hide-reset and late-outcome drop differ; Create's code and tests untouched, D-01-09). AC-7 adds one integration spec running the route against the real NestJS.

## Changes

Order: types → utils/schemas → requests → hooks → components → route → BFF → int test.

1. `lib/api/get-project.ts` — `Project` and `isProjectBody` carry `version` (integer ≥ 1) (AC-1, 4, 7).
2. `F/constants.ts` — `PROJECT_VERSION_MAX = 2147483647` (AC-4). Exists.
3. `F/schemas/create-project-schema.ts` — exports `nameField`, `descriptionField`, `priorityField`; no behavior change (AC-2). Exists.
4. `F/schemas/update-project-schema.ts` — `updateProjectSchema`, `updateProjectRequestSchema` (+ `version` 1…`PROJECT_VERSION_MAX`; unknown keys stripped) (AC-2). Exists.
5. **new** `F/schemas/edit-return-schema.ts` — `editReturnSchema`: `from: z.enum(['list'])`, `status: z.enum(PROJECT_STATUS_FILTERS)`, each `.optional().catch(undefined)` (AC-3).
6. `F/types.ts` — `UpdateProjectValues`, `UpdateProjectFormInput`, `UpdateProjectOutcome` (`updated | field_errors | stale | archived | session_ended | unexpected`); **new** `EditReturnTarget = { href: string; toList: boolean }` (AC-2…6).
7. **new** `F/utils/edit-return-target.ts` — `editReturnTarget(locale: Locale, projectId: string, query: Record<string, string | string[] | undefined>): EditReturnTarget`; parses with `editReturnSchema`; `from=list` → `projectListHref(locale, status === 'all' ? 'all' : 'active')`, else `/${locale}/projects/${projectId}`; no query value becomes a path (AC-3).
9. `F/utils/to-update-project-outcome.ts`, `F/utils/parse-update-project-body.ts` — by `code` only; body rebuilt to `name, priority, description, version`; form-field errors only (AC-2…6). Exist.
10. `F/server.ts` — re-exports `parseUpdateProjectBody` (AC-2). Exists.
11. `F/requests/patch-update-project.ts` — `patchUpdateProject(id: string, values: UpdateProjectValues & { version: number }, redirectIfEnded: (body: unknown) => boolean): Promise<UpdateProjectOutcome>`; `PATCH /api/projects/{id}` (id encoded) (AC-3…6). Exists.
12. `F/hooks/use-edit-project-form.ts` — **change**: signature `useEditProjectForm({ project, returnHref, isStale, onStale, onSubmitStart })`; `updated` → success toast then `router.replace(returnHref)`; `archived` → `router.replace(Details)` whatever `returnHref`; lock also while `isRefreshing`; **hide-reset**: unguarded `useLayoutEffect` cleanup on every hide resets form, mutation, succeeded lock; an outcome resolving while hidden is dropped (visible ref), `onSettled` still invalidates (AC-1…6).
13. `F/hooks/use-edit-project.ts` — `useEditProject(): { isStale, isRefreshing, onStale, onSubmitStart }`; hide cleanup clears the flag. Verify it already does (AC-1, 4).
14. `components/ui/banner.tsx` — optional `tone?: 'info' | 'warning'` per spec Components. Exists (AC-4).
15. `F/components/project-edit-link.tsx` — `ProjectEditLink({ locale, id })`: `outline` `ButtonLink`, `Pencil`; bare URL (no query) (AC-1). Exists.
16. `F/components/project-details.tsx` — `ProjectPageHeader actions` Edit link, Active only (AC-1). Exists.
17. **change** `F/components/project-list-gate.tsx` — passes `status` to `ProjectTable` (AC-3).
18. **change** `F/components/project-table.tsx` — props gain `status: ProjectStatusFilter`; the Active-row Edit link `href` = `${href}/edit` plus `?from=list` and, for `status === 'all'`, `&status=all` (same format as `projectListHref`); icon link not `hidden` below `sm` (AC-1, 3).
19. **change** `F/components/edit-project-form.tsx` — props `{ project, returnHref, isStale, onStale, onSubmitStart }`; Cancel `ButtonLink` outline → `returnHref` (was Details) (AC-3).
20. **change** `F/components/edit-project.tsx` — props `{ project, returnTo: EditReturnTarget }`; back link → `returnTo.href`, label `appShell.nav.projects` when `toList`, else Project name; passes `returnTo.href` to the form; banner `tone="warning"` while `isStale`; `key={project.version}` (AC-1, 3, 4).
21. `F/components/edit-project-fallback.tsx` — Client skeleton + `sr-only` `common.loading` (AC-1). Exists.
22. **change** `F/components/edit-project-gate.tsx` — props `{ locale, id, searchParams: Promise<…> }`; awaits `searchParams`, calls `editReturnTarget`; `requireProject`; `null` → `ProjectLoadError`; Archived → `redirect(Details, RedirectType.replace)`; else `EditProject` (AC-1, 3).
23. `F/index.ts` — exports `EditProjectGate`, `EditProjectFallback`. Exists.
24. `features/i18n/messages/en.json`, `uk.json` — the 11 keys of spec Strings, `en`/`uk` parity (all). Exist; verify each value.
25. **change** `app/[locale]/(protected)/projects/[id]/edit/page.tsx` — not async; unawaited `params` and `searchParams` into `<Suspense fallback><EditProjectGate/></Suspense>`; `generateMetadata` (AC-1, 3).
26. `lib/api/update-project.ts` — `updateProject(id: string, body: UpdateProjectRequestDto): Promise<Result<{ id: string }>>` per spec BFF and data (AC-2…7). Exists.
27. `app/api/projects/[id]/route.ts` — `PATCH` in `withSameOrigin`, `params` awaited, never `500` for a valid request (AC-2…7). Exists.
28. **new** `app/api/projects/[id]/route.int-spec.ts` — `// @vitest-environment node`; shape of `app/api/auth/sign-in/route.int-spec.ts` (`next/headers` mocked with `fakeCookies`, session in `archipelago_bff_test`); `fetch` **not** mocked; user registered and Project created through the real NestJS at `API_BASE_URL` (sign-up returns the first session, api pattern 08); each AC-7 case through `PATCH`, stored value read back with `GET`; fails, never skips, when NestJS is down (AC-7).

## Impact

- `Project` gains `version`: fixtures typed `Project` (list-projects, get-project, require-project, gate, table, details specs) carry it; no runtime change for list or Details.
- `ProjectTable` gains a required `status` prop: its specs and `project-list-gate.spec.tsx` updated.
- `EditProjectGate` and `EditProject` signatures change (`searchParams`, `returnTo`); their specs and the page spec update with them.
- `create-project-schema.ts` only gains exports; Create's hook, form, schema and specs unmodified and green (D-01-09).
- No api, OpenAPI, `packages/api-client` (`UpdateProjectRequestDto` exists), `bff` schema or `next.config.ts` change; no `staleTimes`.
- `test:int` now also needs NestJS at `API_BASE_URL`.

## Migration

None.

## Decisions

No new library, no ADR (ADR-004, 012, 015, 016 applied).

- Sibling hook, not extraction: ~30 repeated lines beat a shared hook with options.
- Return target as URL query parsed by a Zod schema into two fixed destinations: survives `router.refresh()`, no state, no open redirect. `searchParams` in a page: `next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`.
- `router.refresh()` in `startTransition` (`isPending` = `isRefreshing`); dynamic default `staleTimes` 0 s re-reads the gate and the list: `.../04-functions/use-router.md`, `.../05-config/01-next-config-js/staleTimes.md`.
- Archived edit URL: Server `redirect(url, RedirectType.replace)`: `.../04-functions/redirect.md`.
- Hide-reset by unguarded `useLayoutEffect` cleanup, no `bfcacheId`: `01-app/02-guides/preserving-ui-state.md`.
- `notFound()` in `requireProject`: `.../03-file-conventions/not-found.md`.
- Spec-review F6: accepted, the late outcome is dropped. F11, F12: HUMAN_ACCEPTANCE notes.
- AC-7 uses NestJS over HTTP only (AGENTS.md §3.4). If registration cannot give a usable session without e-mail verification, TEST_FIRST returns BLOCKED with that question.

## AC → test matrix

Specs sit next to the file. Vectors: `storedNameVectors`, `descriptionVectors` from `@archipelago/shared/validation-vectors`, never copied.

| AC | Level | Test file | Cases |
| --- | --- | --- | --- |
| AC-1, 4, 7 | unit | `lib/api/get-project.spec.ts` | `version` returned; missing, `0`, `1.5`, `"3"` → unexpected |
| AC-1, 3 | component | `F/components/edit-project-gate.spec.tsx` | Active → `EditProject` with stored values and target from `searchParams`; Archived → `replace` redirect, no form (also with `from=list`); `null` → load error; `notFound` propagates|
| AC-1 | component | `F/components/project-details.spec.tsx` | Active → Edit link, no query; Archived → none|
| AC-1, 3 | component | `F/components/project-table.spec.tsx` | Active row "Edit {name}" link, not hidden; Archived none; Active filter → `?from=list`; All → `?from=list&status=all`; `uk` |
| AC-3 | component | `F/components/project-list-gate.spec.tsx` | passes `status` to the table (Active, All) |
| AC-1 | component | `F/components/project-edit-link.spec.tsx` | `outline`, target, `en`, `uk` |
| AC-1 | component | `F/components/edit-project-fallback.spec.tsx` | heading, `sr-only` status, `aria-busy` |
| AC-1, 3 | route | `app/[locale]/(protected)/projects/[id]/edit/page.spec.tsx` | metadata `en`/`uk`; gate in `Suspense`; not async |
| AC-1, 3 | component | `F/components/edit-project-form.spec.tsx` | stored values (`null` → empty), Priority preselected; Cancel `href` = `returnHref` (Details, Active list, All list); `<Activity>` hidden → visible: draft → stored, no field error, not locked after `field_errors`, `updated`, `archived`, `stale` |
| AC-1, 3, 4 | component | `F/components/edit-project.spec.tsx` | back link label and `href` per target (Project name / "Projects"); banner survives the remount, clears at the next submit; after `stale` hide → visible: no banner, no focus |
| AC-1…6 | hook | `F/hooks/use-edit-project-form.spec.tsx` | rows below, one file |
| AC-1 | | (same) | reset on every hide; outcome resolving while hidden dropped (no toast, no navigation), invalidate still runs |
| AC-2 | | (same) | invalid form sends no request; `field_errors` → `setError` + focus first; `project_name_taken` → Name error; editing clears error |
| AC-3 | | (same) | `updated` → success toast then `replace(returnHref)` for Details and list targets; `['projects']` invalidated; unchanged still sends; body carries `version` |
| AC-4 | | (same) | `stale` → `onStale`, invalidate, locked while refreshing, `onSubmitStart` per submit, no toast, target kept; same `version` after refresh → input kept, unlocked, `errors.unexpected` toast |
| AC-5 | | (same) | `archived` → warning toast, `replace` to Details even with a list target |
| AC-6 | | (same) | double submit sends once; `unexpected` → focus Name, destructive toast, values and `version` kept, no refresh, no retry; `session_ended` → redirect only, no invalidate |
| AC-4 | hook | `F/hooks/use-edit-project.spec.tsx` | `onStale` sets flag + `router.refresh()`; `isRefreshing` until the transition ends; `onSubmitStart` and hide clear the flag |
| AC-4 | component | `components/ui/banner.spec.tsx` | default unchanged; `tone="warning"` → `role="alert"`, warning classes |
| AC-2 | unit | `F/schemas/update-project-schema.spec.ts` | both vector sets accept (`stored`) / reject; Priority P1…P3; `version` 1 and `2147483647` ok, `0`, `2147483648`, `1.5`, missing rejected; unknown keys stripped; absent description → blank |
| AC-3 | unit | `F/schemas/edit-return-schema.spec.ts` | `from=list` ok; `from=x`, `status=x`, missing → `undefined`; `status=archived` parses |
| AC-3 | unit | `F/utils/edit-return-target.spec.ts` | `from=list` → Active list; `&status=all` → All list; `status=archived` → Active list; none, `from=x`, `status=x`, `from=//evil.example`, array values → Details; `en`, `uk` |
| AC-2 | unit | `F/utils/parse-update-project-body.spec.ts` | rebuilt body only; form-field errors only; bad `version` → `400` no `fieldErrors`; non-object |
| AC-2…6 | unit | `F/utils/to-update-project-outcome.spec.ts` | each code → outcome; `validation_failed` without form fields → `unexpected`; unknown, non-object |
| AC-3…6 | unit | `F/requests/patch-update-project.spec.ts` | URL (id encoded), method, body; 200; 401 `session_*` ended / not; 409 codes; throw |
| AC-2…6 | adapter | `lib/api/update-project.spec.ts` | URL, headers, body, timeout; 200 ok / bad shape; `400`; `401` ×2; `409` ×3; name field error; `403`, `404`, `400` on `id`/`version` → unexpected; no logging |
| AC-2…6 | route handler | `app/api/projects/[id]/route.spec.ts` | foreign origin; body rebuilt; `params` awaited; `400`; `200 { id }`; session failure; throw |
| AC-7 | integration | `app/api/projects/[id]/route.int-spec.ts` | valid rename → `200 { id }`, `GET` shows new name and `version` + 1; name `"F"` → `400 validation_failed` + `fieldErrors.name`; taken name → `409 project_name_taken` + `fieldErrors.name`; old `version` → `409 stale_write`; never `500`; NestJS down → fails |
| all | unit | i18n messages parity spec (existing) | the 11 keys in `en` and `uk` |
| AC-3…7 | manual | `tests.md` row, **Before accepting** | first: restart `pnpm dev`, rename a Project: saves, no 500; rename from list (All filter too) and from Details (lands on origin, toast, new name); two-tab stale save; archive elsewhere then save; 360 px list and edit page, no horizontal scroll |

## Checks

Baseline plus:

- `pnpm --filter @archipelago/web prisma:generate` before web typecheck, test, build.
- `pnpm --filter @archipelago/web test`: includes `features/server-entries.spec.ts` and the i18n parity spec.
- `pnpm db:up`, NestJS running, then `pnpm --filter @archipelago/web test:int` (AC-7 and the existing int specs).
- Create specs unmodified and green.
- The manual checks, with evidence.
