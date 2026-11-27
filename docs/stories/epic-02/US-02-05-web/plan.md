---
artifact_type: implementation_plan
story: US-02-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T21:00:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
---

# US-02-05-web — Plan

## Approach

Two thin BFF `POST` routes (archive, restore) copy the `updateProject` / `PATCH` template, with no body. In the browser one request helper, one hook (`useProjectState`) and two UI components hang off the `actions` slot of `ProjectDetails`. A generic `ConfirmDialog` is built on the pinned Radix Dialog (as `sheet.tsx` is). The page is re-read with `router.refresh()` in a transition and the hook acts once on the edge where the re-read ends (as `use-edit-project.ts`). No Zod, form, vectors or new dependency. Review notes F1–F5 are settled under Decisions. Paths below are under `apps/web/src/`; behavior, props and strings are in spec → Design.

## Changes

Order: types → request → hook → components → route → BFF.

| #   | File                                                                    | What and why                                                                                                                                                                                | AC      |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | `features/projects/types.ts` (modify)                                   | `ProjectTransition`, `ProjectTransitionOutcome` (spec → Components)                                                                                                                         | 3, 4    |
| 2   | `features/projects/constants.ts` (modify)                               | `PROJECT_TITLE_ID = 'project-title'`                                                                                                                                                        | 3, 4    |
| 3   | `features/projects/requests/post-project-transition.ts` (create)        | `postProjectTransition(id: string, action: ProjectTransition, redirectIfEnded: (body: unknown) => boolean): Promise<ProjectTransitionOutcome>`; `POST /api/projects/<id>/<action>`, no body | 3, 4, 6 |
| 4   | `features/projects/hooks/use-project-state.ts` (create)                 | `useProjectState({ id, status })` returning the spec's API; behavior per spec → Behavior, refined by D1–D3                                                                                  | 1–5     |
| 5   | `components/ui/banner.tsx` (modify)                                     | `tone: 'destructive'`, `description?` optional (spec → Shared)                                                                                                                              | 3       |
| 6   | `components/ui/confirm-dialog.tsx` (create)                             | `ConfirmDialog` (spec → Shared); imports no feature                                                                                                                                         | 1, 2, 7 |
| 7   | `features/projects/components/archive-project-dialog.tsx` (create)      | `ArchiveProjectDialog` (spec props); alert uses `archiveDialog.error`                                                                                                                       | 1–3, 7  |
| 8   | `features/projects/components/project-state-actions.tsx` (create)       | `ProjectStateActions({ id, name, status })`; one hook call; dialog always mounted (D1)                                                                                                      | 1, 3, 4 |
| 9   | `features/projects/components/project-page-header.tsx` (modify)         | `h1` gets `id={PROJECT_TITLE_ID}`                                                                                                                                                           | 3, 4    |
| 10  | `features/projects/components/project-details.tsx` (modify)             | `actions` row: Edit link (Active, conditional first sibling) then `ProjectStateActions` (D4)                                                                                                | 1, 4    |
| 11  | `features/i18n/messages/en.json`, `uk.json` (modify)                    | New `projects.details` keys (spec → Strings)                                                                                                                                                | 7       |
| 12  | `lib/api/call-project-transition.ts` (create)                           | `callProjectTransition(id: string, path: string): Promise<Result<{ id: string }>>`, server-only, template of `update-project.ts` (F3 name)                                                  | 6       |
| 13  | `lib/api/archive-project.ts`, `restore-project.ts` (create)             | `archiveProject(id)`, `restoreProject(id)`; path `satisfies ArchiveProjectData['url']` / `RestoreProjectData['url']`                                                                        | 6       |
| 14  | `app/api/projects/[id]/archive/route.ts`, `…/restore/route.ts` (create) | `POST = withSameOrigin(…)`, body never read (spec → BFF and data)                                                                                                                           | 6       |

`packages/api-client`: no change (types already generated); if missing at IMPLEMENTATION, `specification_gap`.

## Impact

- `ProjectDetails` (Server Component) now renders client components; `project-details.spec.tsx` needs the router, QueryClient and i18n wrappers its sibling specs use.
- `Banner` info/warning output and `ProjectPageHeader` in Edit/Create are unchanged apart from the harmless `id`.
- Unchanged: page route, `requireProject`, Edit flow, list, `bff` schema.

## Migration

None.

## Decisions

No new library or ADR. ADR-016 §6, ADR-008, ADR-019 apply as specced.

- **D1 (F1):** `ArchiveProjectDialog` stays mounted for both statuses. The edge effect closes it and calls `focusTitle()` itself; `onCloseFocus` calls `preventDefault()` after a success or "reached" close. `archiveButton.current` may be `null` when Archived, so that fallback is skipped. Focus after success and after "reached" is tested.
- **D2 (F2):** the Restore failure toast and the "reached" toast use `showErrorToast` directly, not `useErrorToast`, so they survive a Not Found re-read (pattern 07).
- **D3 (F4):** the "reached" toast title is `archiveDialog.error` (one message per attempt; no new key). Restore failure keeps `errors.unexpected`.
- **D4 (F5):** `ProjectStateActions` sits at a stable position in the actions row (Edit link is a conditional sibling before it). A `project-details.spec.tsx` test rerenders with a changed status and proves hook state survives.
- **Next.js docs:** Route Handler `POST` + `params` Promise `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`; `router.refresh()` `…/04-functions/use-router.md`; Activity reset `…/02-guides/preserving-ui-state.md`.
- Patterns: 08 roles, 09a (`isLoading`, `keepFocus`, `aria-disabled`), 09 (no new token), 10 (`formatMessage`), 07, 11.

## AC → test matrix

Specs sit next to their file (pattern 12), reusing the wrappers of `use-edit-project-form.spec.tsx`.

| AC         | Level     | Test file                                                                | Cases                                                                                                                                                  |
| ---------- | --------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1, 4       | component | `features/projects/components/project-details.spec.tsx` (modify)         | Active: Edit + Archive; Archived: Restore only; state survives a status rerender (D4)                                                                  |
| 1, 2, 3, 7 | component | `features/projects/components/archive-project-dialog.spec.tsx`           | role/name/description; four bullets; focus on Cancel; `hasError` alert; busy: Cancel `aria-disabled`, no close; confirm `aria-busy`; en + uk           |
| 1, 2, 4, 7 | component | `features/projects/components/project-state-actions.spec.tsx`            | Archive opens; Cancel/Esc/outside send nothing, focus to Archive; Restore runs with no dialog; keyboard                                                |
| 2, 7       | component | `components/ui/confirm-dialog.spec.tsx`                                  | focus on first button; Esc/outside close when idle, blocked when `isBusy`; `aria-modal`; `onCloseAutoFocus`                                            |
| 3          | component | `components/ui/banner.spec.tsx` (modify)                                 | destructive: `role="alert"`, title only; info/warning unchanged                                                                                        |
| 3, 4, 5, 6 | hook      | `features/projects/hooks/use-project-state.spec.tsx`                     | see list below                                                                                                                                         |
| 3, 4, 6    | unit      | `features/projects/requests/post-project-transition.spec.ts`             | URL both actions, `POST`, no body, id encoded; 200; 3 session codes; unhandled 401; 400/403/404/500/unreadable/network/timeout → unexpected, one fetch |
| 6          | unit      | `lib/api/call-project-transition.spec.ts`                                | bearer, `POST`, no body, `no-store`, timeout; 200 valid/malformed; 401 codes; 4xx/5xx; network; token failure                                          |
| 6          | unit      | `lib/api/archive-project.spec.ts`, `restore-project.spec.ts`             | right path, id encoded                                                                                                                                 |
| 6          | route     | `app/api/projects/[id]/archive/route.spec.ts`, `…/restore/route.spec.ts` | foreign origin rejected; 200 `{id}`; session failure; other failure; throw; no body read; no context                                                   |
| 7          | unit      | `features/i18n/utils/messages.spec.ts` (existing)                        | en/uk key parity                                                                                                                                       |
| 5          | manual    | `tests.md`                                                               | M1                                                                                                                                                     |

`use-project-state.spec.tsx` cases: second call while pending sends once; Archive done keeps the dialog open until the controlled `router.refresh` ends, then closes, title focused, no toast; failure + `active` → dialog and alert stay; failure + `archived` → closes, destructive toast, title focused; Restore done → "Project restored" toast after re-read, title focused; Restore failure → destructive toast, re-read, title focused if Active; `session_ended` → no refresh, no toast; `['projects']` invalidated on done and failure, not on `session_ended`; Activity hide resets and drops a late outcome; no retry.

### Manual checks (real browser; evidence = notes or screenshots)

- **M1 (AC-5):** Archive, then the "Projects" back link and the sidebar link: list shows the new status without reload; same after Restore.
- **M2 (AC-7):** 360 px with the dialog open: no horizontal page scroll, dialog scrolls inside, header actions wrap.
- **M3 (AC-2, 3, 4):** focus after Cancel (Archive), Archive success (title), Restore success (title); keyboard-only run.

## Checks

Baseline plus `pnpm --filter @archipelago/web prisma:generate` first, then `pnpm --filter @archipelago/web test` (new specs, `messages.spec.ts` parity, `server-entries.spec.ts` stays green). No `test:int`: no session or DB change.
