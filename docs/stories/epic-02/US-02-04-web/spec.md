---
artifact_type: specification
story: US-02-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T19:07:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-web/clarification.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
feedback:
  - { at: 2026-11-27T16:54:11Z, from: SPEC_REVIEW, key: changes_required }
  - {
      at: 2026-11-27T18:43:24Z,
      from: HUMAN_ACCEPTANCE,
      comment: '1) rename gives 500 (BFF PATCH -> unexpected): reproduce against the real API, fix. 2) Cancel, back link and save return to where Edit was started (list or Details).',
    }
  - { at: 2026-11-27T19:01:08Z, from: SPEC_REVIEW, key: clarification_gap }
---

# US-02-04-web — Edit Project page

## Summary

A signed-in user edits an Active Project at `/<locale>/projects/<id>/edit` in the Create form, saved by a BFF `PATCH` with the `version` read. Save, Cancel and the back link return to where Edit was started (list or Details); a stale or archived Project is re-read and shown, never retried or overwritten (ADR-012, NFR-003).

## Acceptance criteria

- **AC-1** Given my Active Project, when I choose Edit on its Details (`outline` action) or its list row (`ghost icon` link "Edit {name}"), then the form shows Name, Priority (preselected) and Description from the stored values. Each time the page is shown again (Edit, return after Cancel or the back link, browser Back, after AC-4…AC-6) it shows the stored values it was rendered with: no earlier draft, field error, stale banner or locked button. An Archived Project shows no Edit action in either place; its edit URL replaces itself with its Details, no form rendered. _(PRJ-AC-016, PRJ-BR-007, PRJ-BR-015, C1)_
- **AC-2** Given an edit, when I submit, then validation and the duplicate-name error behave as on Create: same Zod fields, same shared vectors, inline errors from api codes, `409 project_name_taken` as the Name field error, an invalid form sends no request. _(PRJ-AC-017, PRJ-AC-006, PRJ-BR-008…011, D-02-07, D-02-08, D-02-12, ADR-004, ADR-015, D-01-20)_
- **AC-3** Given a valid change (or none, C6), when I save, then I land (`replace`) on the **return target**, which shows the saved values, with a `success` toast "Changes saved" that stays until Close, and `['projects']` is invalidated. Cancel and the back link are plain links to the same target. Return target: the Projects list in the filter it showed (Active or All) when Edit was chosen on a list row; Details when chosen on Details, opened by URL, or with an unknown or tampered origin. _(PRJ-AC-019, PRJ-BR-022, UF-03, D-02-13, D-02-14, C6, C9, D-02-20)_
- **AC-4** Given the Project changed since the form loaded, when I save (`409 stale_write`), then nothing is overwritten, the page re-reads it (`router.refresh()`), save stays blocked until the re-read completes, the form shows the reloaded values and `version`, a `warning` banner (`role="alert"`) shows above the form until the next submit, focus moves to Name, my unsaved input is dropped, a new save carries the new `version`, and the return target is kept. _(PRJ-AC-020, NFR-003, ADR-012, ADR-016 §1, C2, C3)_
- **AC-5** Given the Project was archived since the form loaded, when I save (`409 project_archived`), then nothing is saved and I land (`replace`) on its **Details**, whatever the return target (D-02-20), with a `warning` toast "This project was archived, so your changes weren't saved."; my input is discarded. _(PRJ-AC-020, FR-014, BR-009, UF-03 step 6, D-02-17, D-02-20, C1, C8)_
- **AC-6** Given a timeout, network error, 5xx or other unexpected failure, then the submit is locked while pending (no second request), a destructive `errors.unexpected` toast shows, the entered values and their `version` stay, no success shows, nothing is retried and the form is not re-read. A `session_*` failure takes the session-ended redirect. _(PRJ-AC-040, PRJ-AC-008, NFR-003, ADR-016 §6, D-01-20, C4, C5)_
- **AC-7** Given the running NestJS API, when the BFF `PATCH /api/projects/<id>` gets a valid rename of my Project, then it answers `200 { id }` and the Project then carries the new name and `version` + 1; an invalid name gives `400 validation_failed` with `fieldErrors.name`, a taken name `409 project_name_taken` with `fieldErrors.name`, an old `version` `409 stale_write`; never `500 unexpected`. _(HUMAN_ACCEPTANCE 2026-11-27T18:43:24Z item 1, clarification feedback, PRJ-AC-019, PRJ-AC-040, ADR-012)_

## Out of scope

- Archive, Restore (US-02-05-web) and their return rule; Access Denied and the `requireProject` switch for `403` (US-00-11-web, D-02-18); disabling an unchanged save (C6).
- Any api change; a new vector set.
- `project_archived` against the real API (AC-7): no archive endpoint yet (US-02-05-api) and the web never writes the `app` schema (AGENTS.md §3.4); the mocked tests cover it.
- Promotion of the `stale_write` handling, hide-reset and return target (HUMAN_ACCEPTANCE).

## Design — web

### Route

- `app/[locale]/(protected)/projects/[id]/edit/page.tsx`: not `async`; unawaited `params` and `searchParams` go to `<Suspense fallback={<EditProjectFallback />}><EditProjectGate …/></Suspense>` (pattern 06; `searchParams`: `next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`); `generateMetadata` from `projects.edit.pageTitle`; no `loading.tsx`, no `instant` (D-02-05).
- Gate (Server): `resolveLocale`, `requireProject(locale, id)`. `null` → `ProjectLoadError`. Archived → `redirect(Details, RedirectType.replace)` (`.../04-functions/redirect.md`). Else `EditProject` with the parsed return target.
- `notFound()` and the `session_*` redirect stay in `requireProject`; `[id]/not-found.tsx` covers the child segment (`.../03-file-conventions/not-found.md`).
- No `staleTimes`: the dynamic default 0 s re-reads the gate on every `Link`/`replace` into the route and the list on return (`.../05-config/01-next-config-js/staleTimes.md`). Browser Back may restore older props; a stale save follows AC-4.

### Return target (AC-3, D-02-20, C9)

- Edit URL query, set only by the list-row link: `from=list`, plus `status=all` when the list shows All (`projectListHref`'s format). The Details link adds none.
- `schemas/edit-return-schema.ts`: `from: z.enum(['list'])`, `status: z.enum(PROJECT_STATUS_FILTERS)`, each `.optional().catch(undefined)`.
- `utils/edit-return-target.ts`: `editReturnTarget(locale, projectId, query): EditReturnTarget` (`{ href: string; toList: boolean }`). `from=list` → `projectListHref(locale, status === 'all' ? 'all' : 'active')`; else Details. Nothing from the query becomes a path (no open redirect).
- `router.refresh()` keeps the URL, so AC-4 keeps the target. AC-5 and the archived redirect go to Details.

### Components (`features/projects/`, pattern 08)

- `components/edit-project-gate.tsx`: Server (Route).
- `components/edit-project-fallback.tsx`: Client; back-link skeleton, `projects.edit.heading`, form-card skeleton like `ProjectDetailsFallback`, `sr-only` `common.loading` (C7).
- `components/edit-project.tsx`: Client, one hook call (`useEditProject`); props `project`, `returnTo`; `ProjectPageHeader` (back link → `returnTo.href`, label `appShell.nav.projects` when `toList`, else the Project name), a `max-w-3xl` column: conflict `Banner` (when `isStale`), `card p-6 sm:p-8` with `<EditProjectForm key={project.version} …/>`.
- `components/edit-project-form.tsx`: Client, one hook call (`useEditProjectForm`); `ProjectFields`, Cancel (`ButtonLink` outline → `returnHref`), submit "Save Changes" / "Saving…" (`Check`, `isLoading`); no divider.
- `components/project-edit-link.tsx`: Details Edit `ButtonLink` (`outline`, `Pencil`), Active only.
- `hooks/use-edit-project.ts`: stale flag (survives the `version` remount), `onStale` (set + `router.refresh()` in a transition), `isRefreshing`, `onSubmitStart` and hide cleanup (clear).
- `hooks/use-edit-project-form.ts`: form, lock, mutation, outcomes, focus, toasts, hide reset; takes `returnHref`.
- `requests/patch-update-project.ts`, `utils/to-update-project-outcome.ts`, `utils/parse-update-project-body.ts` (via `server.ts`), `schemas/update-project-schema.ts`, `types.ts` (`UpdateProjectOutcome`, `UpdateProjectValues`, `EditReturnTarget`).
- Changed: `ProjectListGate` passes `status` to `ProjectTable`; `ProjectTable` (Edit `ghost icon` `Pencil` link with the return query on Active rows, visible below `sm`); `create-project-schema.ts` exports its field schemas; `lib/api/get-project.ts` (`Project`, `isProjectBody` gain `version`, integer ≥ 1); `components/ui/banner.tsx` (optional `tone: 'info' | 'warning'`, default `info`; `warning`: `border-warning bg-warning-soft`, `TriangleAlert` `text-warning`, `role="alert"`).

### Form

- Fields in tab order, the `defaultValues`: `name`, `priority` (saved; PRJ-BR-011's "no preselection" binds creation only), `description` (`null` → `''`).
- Zod: Create's field schemas, no fork (PRJ-AC-017; messages are api codes, pattern 10a); specs iterate `storedNameVectors` and `descriptionVectors` (accept entries assert `stored`, D-02-09). `version` is a prop, sent as `{ …values, version }`.
- Submit: sync `useRef` lock plus `isLoading` until the route changes (pattern 10a), also while `isRefreshing`; `noValidate`; the `register` wrapper clears an error on edit.
- Activity reset (AC-1): both hooks reset in a `useLayoutEffect` cleanup on **every** hide, no succeeded guard (`02-guides/preserving-ui-state.md`): `reset()`, `resetMutation()`, succeeded lock and stale flag cleared. Deliberate difference from Create (pattern 10a): an Edit draft is tied to a `version`.
- An outcome resolving while hidden is dropped (no toast, navigation or state); `onSettled` still invalidates.
- Outcomes:
  - `updated`: `showErrorToast` `success` "Changes saved", then `router.replace(returnHref)` (pattern 07).
  - `field_errors`: `setError` per field, focus the first.
  - `stale`: `onStale()`; invalidate `['projects']`; locked until the refresh ends; the new `version` remounts the form, which focuses Name only while the flag is set. Same `version` after the refresh → flag cleared, input kept, unlocked, `errors.unexpected` toast. A re-read finding it Archived takes the gate redirect; a failed one renders `ProjectLoadError`.
  - `archived`: `showErrorToast` `warning`, then `router.replace` Details.
  - `session_ended`: nothing more.
  - `unexpected`: `setFocus('name')`, `nextMacrotask`, destructive `errors.unexpected` toast; no refresh.
- `onSettled` invalidates `['projects']` unless `session_ended` (D-02-13).

### UI states

Loading: `EditProjectFallback`. Default: filled form, Save enabled even unchanged (C6). Submitting: "Saving…". Others: per Outcomes. Load error: `ProjectLoadError`.

### Design

- Mockups 04 content area (Changed elsewhere approved, C3), 03 Active and Saved, 01 row Edit icon. Shell from `general/` (D17).
- README: "Create and Edit", Page header, Actions, Messages. The back link names its parent (Foundations): "Projects" from the list (as Create), the Project from Details.
- New tokens: none. 360 px: no horizontal page scroll (Mobile gate, NFR-006).

### Strings (`en.json` and `uk.json`, same keys, parity test)

- `projects.edit.pageTitle`: Edit Project · Archipelago / Редагувати проєкт · Archipelago
- `projects.edit.heading`: Edit Project / Редагувати проєкт
- `projects.edit.subtitle`: Change the name, priority or description. / Змініть назву, пріоритет або опис.
- `projects.edit.submit`: Save Changes / Зберегти зміни
- `projects.edit.submitting`: Saving… / Збереження…
- `projects.edit.saved`: Changes saved / Зміни збережено
- `projects.edit.archivedNotSaved`: This project was archived, so your changes weren't saved. / Цей проєкт заархівували, тому зміни не збережено.
- `projects.edit.stale.title`: This project was changed somewhere else / Цей проєкт змінили в іншому місці
- `projects.edit.stale.text`: The form now shows the latest saved values. Make your changes again and save. / Форма показує останні збережені значення. Внесіть зміни ще раз і збережіть.
- `projects.details.edit`: Edit / Редагувати
- `projects.list.edit`: Edit {name} / Редагувати {name}
- Reused: `projects.form.cancel`, `appShell.nav.projects`, `errors.unexpected`, `common.loading`, `toast.dismiss`.

### BFF and data

- Route `app/api/projects/[id]/route.ts`: `PATCH` in `withSameOrigin`; `params` awaited; body parsed down to `name`, `priority`, `description`, `version` (integer 1…2147483647; unknown keys stripped); failure → `400 validation_failed` with `fieldErrors` for form fields only (bad `version` → client `unexpected`); success `200 { id }`; failures via `sessionFailureResponse`; a throw → `bffErrorResponse(unexpectedFailure)`.
- Adapter `lib/api/update-project.ts`: `updateProject(id, body: UpdateProjectRequestDto): Promise<Result<{ id: string }>>`; `PATCH /api/v1/projects/{id}` (`satisfies UpdateProjectData['url']`), `getLiveAccessToken`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `no-store`, no retry, never throws or logs; 200 body checked with `isProjectBody`. Expected: `400 validation_failed` (`name`, `description`, `priority`), `401 session_*`, `409 project_name_taken` (adds `fieldErrors.name`), `409 stale_write`, `409 project_archived`; anything else (`403`, `404`, `400` on `id`/`version`) is `unexpected` (C5).
- Client `patchUpdateProject(id, values, redirectIfEnded)` → `UpdateProjectOutcome` (`updated | field_errors | stale | archived | session_ended | unexpected`), by `code` only.
- Read: `requireProject` only (no TanStack query, no BFF GET; D-02-18). Session: `session_*` → `useSessionEndedRedirect`; no token in the browser; nothing logged (AGENTS.md §7).

### The 500 on rename (AC-7)

Reproduced 2026-11-27, local stack, real session:

- NestJS `PATCH /api/v1/projects/:id`, valid body with `description: null` → `200`, a body `isProjectBody` accepts.
- The running `next dev` (up since 11:03, before the route existed) → `500 unexpected` for a valid body, a name `"F"`, a non-JSON body and a request with no cookie (none reaches NestJS): it throws before the adapter.
- `next start` of a build of this source → `400` for `"F"`, `200 { id }` for a valid rename, `409 stale_write` for an old `version`.

AC-7 passes on this source. The check that the 500 is gone is the first **Before accepting** step, on a restarted `pnpm dev`; it must show `200` and the new name on a valid rename.

### Accessibility

- Tab path: back link, Name, Priority, Description, Cancel, Save. Row icon `aria-hidden`, name "Edit {name}".
- Field errors are text under the field; the banner is `role="alert"`, not color alone (NFR-005); toasts never take focus (D-01-20, D-02-14). Focus goes to Name after an error or conflict.

## Tests (input to the plan's matrix; ADR-001, pattern 12)

- AC-1: gate (form / archived redirect / load error / `notFound`); `ProjectDetails`, `ProjectTable` (Edit only when Active, `en`, `uk`); page spec; Activity hidden → visible (draft, errors, `archived`, `updated`, `stale` → stored values, no banner, no focus; late outcome dropped).
- AC-2: schema spec over both vector sets; `parse-update-project-body`; hook `field_errors`.
- AC-3: `editReturnTarget` + schema (`from=list` → Active list, `&status=all` → All list, none / `from=x` / `status=x` / `from=//evil.example` → Details or Active list); `ProjectTable` link query per filter; `EditProject` back label and href per target; Cancel href; hook `updated` → toast, then `replace(returnHref)`.
- AC-4…AC-6: hook per outcome (double submit sends once; refresh + banner + locked; same `version`; `archived` from a list target → Details; unexpected keeps values, no refresh); `EditProject` (banner survives the remount, clears at next submit); `Banner` tone.
- AC-7: `app/api/projects/[id]/route.int-spec.ts` (shape of `app/api/auth/sign-in/route.int-spec.ts`: `next/headers` mocked, session in `archipelago_bff_test`) with `fetch` **not** mocked: user registered and Project created through the real NestJS at `API_BASE_URL`, each AC-7 case through the route, the stored value read back with `GET`. It fails, never skips, when NestJS is down.
- BFF unit: outcome mapper, request, route handler, adapter (each code, name field error, shape check), `get-project` `version`.
- Manual, **Before accepting** (first step: restart `pnpm dev`, rename a Project: it must save, no 500): rename from the list (All filter too) and from Details (lands on its origin, toast, new name); two-tab stale save; archive elsewhere then save; 360 px list and edit page.

## Open points

- D-02-20 overrides PRJ-BR-022, PRJ-AC-019, UF-03 step 4, epic §4 and C8 for the list origin only; D-02-13 and D-02-14 are unchanged. It binds US-02-05-web and the epic review.
- AC-7 makes `test:int` need NestJS running besides `pnpm db:up`; ADR-001's mocked route tests stay. Promotion of this test level is for HUMAN_ACCEPTANCE.
- Sharing lock, `register` wrapper, toasts with `useCreateProjectForm`: plan's choice.

## Feedback addressed

- F8: AC-3 cites C9 and D-02-20 (CLARIFICATION Q9 confirmed readings (a)–(d)); the "orchestrator records" sentence is replaced in Open points.
- F9: conditional IMPLEMENTATION fix dropped; the `pnpm dev` restart is the first Before-accepting step.
- F10: "The 500 on rename" states the fact; TEST_FIRST records it.
- F6, F7: non-blocking, unchanged.
