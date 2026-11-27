---
artifact_type: specification
story: US-02-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T20:40:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
---

# US-02-05-web — Archive and restore from Project Details

## Summary

Project Details (`/<locale>/projects/<id>`) gets **Archive** (Active only; opens a local confirmation dialog) and **Restore** (Archived only; runs at once, shows a "Project restored" toast). Both call new same-origin BFF `POST` routes that forward to the US-02-05-api endpoints, never retry, and re-read the page with `router.refresh()` so it shows the state the server holds.

## Acceptance criteria

- **AC-1** Given my Active Project's Details, when I choose **Archive**, then a modal dialog opens with focus on Cancel, names the Project and lists the four consequences (Goals keep statuses; no new Goals, Contributions or progress until restored; Weekly Focus Goals stay marked Archived; nothing is deleted). Archive is rendered only for an Active Project, Restore only for an Archived one. _(PRJ-AC-022, PRJ-AC-023, PRJ-BR-016, FR-015, UF-04 step 2, R15)_
- **AC-2** Given the dialog is open and idle, when I press Cancel, Esc or click outside, then nothing is sent, the Project stays Active and focus returns to Archive. While the request or the re-read after it is pending, Cancel is `aria-disabled` and Esc and outside click are ignored. _(PRJ-AC-024, FR-015, C3, C4)_
- **AC-3** Given I confirm, then a second submit while pending sends nothing; on success, once the re-read ends, the dialog closes, Details shows the Archived read-only state with Restore, focus is on the page title and no success toast appears. On failure the dialog stays open with an in-dialog alert and the page is re-read; if the re-read shows the Project Archived, the dialog closes, focus goes to the title and a destructive toast stays visible; no success message either way. _(PRJ-AC-029, PRJ-AC-040, BR-009, ADR-016 §6, NFR-003, C2, C3, R6)_
- **AC-4** Given my Archived Project's Details, when I choose **Restore**, then it runs at once with no dialog; on success, once the re-read ends, the page shows it Active with Edit and Archive, focus is on the title and a `success` toast "Project restored" stays until Close. On failure a destructive toast is shown and the page is re-read and shows whichever state comes back (focus on the title if Active); no success toast. _(PRJ-AC-030, PRJ-AC-031, PRJ-BR-023, UF-06, FR-015, D-02-14, C2, C3)_
- **AC-5** Given an archive or restore succeeded, when I go to the Projects list by a link (the "Projects" back link or the sidebar), then it shows the Project under its new status without a page reload. Browser Back may show the earlier list until refresh (Next.js Client Cache; a stated limit, not tested as a defect). `['projects']` is invalidated on settle. _(PRJ-AC-011, epic §8, D-02-13, ADR-019, C1)_
- **AC-6** Given either action, then the BFF route is same-origin guarded, forwards no body and never retries; a `session_invalid` / `session_expired` / `session_missing` answer redirects as pattern 07 says; every other failure (`400`/`403`/`404`/`5xx`/timeout/network) follows AC-3/AC-4 and re-reads (a missing or foreign Project then renders Not Found via `requireProject`). _(NFR-002, PRJ-AC-037, epic §9, ADR-008, ADR-016 §6, R11, R12)_
- **AC-7** Given `en` or `uk`, then every new string comes from both message files; actions and dialog are keyboard-operable with visible focus, status is not conveyed by color alone, and there is no horizontal page scroll at 360 px with the dialog open. _(BR-032, NFR-005, NFR-006, mobile gate, C5)_

## Out of scope

- Browser Back/Forward refreshing the Projects list (C1).
- Goals and Weekly Focus effects; the dialog only states them (D-02-01, D-02-03, PRJ-BR-013/014/017/018).
- The 403 Access Denied page (D-02-18, US-00-11-web): `403` re-reads and renders Not Found as today.
- Delete (PRJ-BR-006); `version` in the calls and any `409` (none, ADR-012, api spec); any api change.
- Mockup pending labels "Archiving…"/"Restoring…": the label stays, spinner and `common.loading` are added (pattern 09a, R5).

## Design — web

### Route

- No new page; `app/[locale]/(protected)/projects/[id]/page.tsx` is unchanged (`ProjectDetailsGate` → `requireProject` → `ProjectDetails`, Server Component). The dialog is local state, not a URL (epic §4, pattern 03, R3).
- New Route Handlers `app/api/projects/[id]/archive/route.ts` and `…/restore/route.ts` (`POST`): `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`.
- Re-read: `router.refresh()` inside `useTransition` (`…/03-api-reference/04-functions/use-router.md`); it keeps client state of components that stay mounted. Activity keeps Details mounted after navigating away, so dialog, error and outcome state reset in a `useLayoutEffect` cleanup (`…/02-guides/preserving-ui-state.md`, R13).

### Components

`features/projects/` (roles per pattern 08):

- `components/project-state-actions.tsx` (client, UI): rendered by `ProjectDetails` in the `actions` slot for **both** statuses so it stays mounted across the change. Props `{ id, name, status }`. Active: `Button variant="outline"` "Archive" (`Archive` icon, ref `archiveButton`) + `ArchiveProjectDialog`. Archived: default `Button` "Restore" (`ArchiveRestore` icon), `isLoading` + `keepFocus`.
- `components/archive-project-dialog.tsx` (UI): content on `ConfirmDialog` — title, name sentence, four-item list, `Banner tone="destructive"` when `hasError`, Cancel (`outline`, `keepFocus`, `aria-disabled` while busy), "Archive Project" (`default`, `isLoading`, `keepFocus`). Props `{ name, open, isBusy, hasError, onOpenChange, onConfirm, onCloseFocus }`.
- `hooks/use-project-state.ts`: `useProjectState({ id, status }) → { dialogOpen, openDialog, closeDialog, archive, restore, isBusy, hasArchiveError, archiveButton, onCloseFocus }`.
- `requests/post-project-transition.ts`: `postProjectTransition(id, action: ProjectTransition, redirectIfEnded): Promise<ProjectTransitionOutcome>`, never rejects. `POST /api/projects/<id>/<action>`, no body; `200` → `done`; `401` + `redirectIfEnded(json)` → `session_ended`; else or network error → `unexpected`.
- `types.ts`: `ProjectTransition = 'archive' | 'restore'`; `ProjectTransitionOutcome = {kind:'done'} | {kind:'session_ended'} | {kind:'unexpected'}`. `constants.ts`: `PROJECT_TITLE_ID = 'project-title'`.
- Changed `components/project-details.tsx`: `actions` = Edit link (Active only) then `ProjectStateActions`, in one `flex flex-wrap gap-2` row. Changed `components/project-page-header.tsx`: `h1` gets `id={PROJECT_TITLE_ID}` (already `tabIndex={-1}`).

Shared (`src/components/ui/`):

- New `confirm-dialog.tsx`: centered modal on the pinned `@radix-ui/react-dialog` (Foundations "Confirmation"; no new dependency, R4). Props `{ open, onOpenChange, isBusy, title, description, actions, onCloseAutoFocus, children }`. Overlay `fixed inset-0 z-40 bg-foreground/40`; content `fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border bg-card p-6` with a `max-h` so it fits a short 360 px screen; `aria-modal="true"`; `Dialog.Title` (`section-title`); `Dialog.Description` for the name sentence; `onOpenAutoFocus={focusFirstControl}` (Cancel is the first button); actions `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end`; no close "X". While `isBusy`, `onEscapeKeyDown` and `onInteractOutside` call `preventDefault()` (C4).
- Changed `banner.tsx`: new `tone: 'destructive'` (`role="alert"`, `border-destructive bg-card`, `CircleAlert` icon `text-destructive`); `description` optional (mockup 05 draws a title only). Info and warning tones unchanged.

Reused: `Button`, `showErrorToast`, `useErrorToast`, `useSessionEndedRedirect`, `focusFirstControl`, `formatMessage`, `PROJECTS_QUERY_KEY`.

### Behavior (`use-project-state.ts`)

- `archive()` / `restore()` return if `isLocked.current` (synchronous `useRef`, set before any await, released in `finally`; a convenience, ADR-016 §6) or the page is hidden. They clear the error toast and the dialog error, then run a `useMutation` over `postProjectTransition` (failures are values; `onSettled` invalidates `PROJECTS_QUERY_KEY` unless `session_ended`, D-02-13).
- `session_ended` → nothing more. `done` → `startRefresh(() => router.refresh())`, `reached = true`. `unexpected` → Archive: `hasArchiveError = true`; Restore: `errorToast.show({ tone: 'destructive', title: errors.unexpected })`; then the same refresh, `reached = false`. The mutation is never repeated automatically.
- `isBusy = mutation.isPending || isRefreshing`: the dialog stays open and non-closable and Restore stays `isLoading` until the re-read ends.
- One effect acts **once on the edge where the re-read ends** (`wasRefreshing` ref, as `use-edit-project.ts`), then reads the `status` prop:
  - Archive, `reached` or `status === 'archived'`: close the dialog, clear the alert, focus the title; if it was a failure also `showErrorToast({ tone: 'destructive', title: errors.unexpected })` directly (the dialog is gone). Otherwise the dialog stays open with its alert (C2).
  - Restore success: `showErrorToast({ tone: 'success', title: projects.details.restored })` directly (not `useErrorToast`, pattern 07) and focus the title. Failure with `status === 'active'`: focus the title (the error toast stays); with `'archived'`: no focus move.
- Focus: `focusTitle()` = `document.getElementById(PROJECT_TITLE_ID)?.focus()`. A close caused by success sets a ref so `onCloseFocus(event)` calls `preventDefault()` and focuses the title; any other close focuses `archiveButton.current` (C3). Toasts take no focus.
- The `useLayoutEffect` cleanup (Activity hide) closes the dialog, clears the alert, `mutation.reset()` and marks the page hidden so a late outcome is dropped (as `use-edit-project-form.ts`).

### Form

None: no field, no Zod schema, no shared vectors (api spec: none). The confirm is a button.

### UI states

- **Active:** priority badge; Edit and Archive, both `outline`.
- **Dialog open:** title, name sentence, four bullets, Cancel `outline`, "Archive Project" `default`; focus on Cancel.
- **Archive pending / re-read:** Confirm `isLoading` (spinner, label kept, `aria-busy`, `common.loading` for screen readers); Cancel `aria-disabled`; Esc and outside click ignored.
- **Archive error (old state):** dialog stays open with the destructive alert; Confirm usable again.
- **Archived:** Archived badge, existing info banner, Restore (`default`) the only action.
- **Restore pending / re-read:** Restore `isLoading`, keeps focus.
- **Restore success:** Active page with Edit and Archive, `success` toast. **Restore error:** destructive toast, page in the re-read state.
- **Loading, page error, Not Found:** unchanged.

### Design

- Mockup `docs/design/mockups/epic-02-projects/03-project-details.html`, states `active`, `archive`, `archive-pending`, `archive-error`, `archived`, `restoring`, `restored`, `restore-error`; content area only (BRD D17); dialog after `_shared/mockup.js` → `dialog()`.
- Corrections: Restore success on `/<locale>/projects/<id>` (epic §4); Archive failure inside the dialog and a `success` toast tone (README EPIC-02 Approved); one primary action per dialog (Foundations Actions); badges as today.
- Epic and patterns over the mockup: pending labels (pattern 09a); Radix `role="dialog"`, not the mockup's `alertdialog` (R4).
- Tokens reused: `section-title`, `badge-*`, `border-destructive`, `bg-card`, `bg-foreground/40`, `text-destructive`. No new token.

### Strings

New under `projects.details` in `en.json` and `uk.json` (`{name}` through `formatMessage`; key parity test applies):

- `archive`: Archive / Архівувати
- `restore`: Restore / Відновити
- `restored`: Project restored / Проєкт відновлено
- `archiveDialog.title`: Archive this project? / Архівувати цей проєкт?
- `archiveDialog.intro`: “{name}” will be archived. / Проєкт «{name}» буде архівовано.
- `archiveDialog.keepsStatuses`: Its goals keep their current statuses. / Його цілі збережуть свої поточні статуси.
- `archiveDialog.blocksWork`: You can't create goals, add contributions or update progress until you restore it. / Доки ви його не відновите, не можна створювати цілі, додавати внески чи оновлювати прогрес.
- `archiveDialog.weeklyFocus`: Goals in your current Weekly Focus stay there, marked Archived. / Цілі з поточного Тижневого фокусу залишаться в ньому з позначкою «Архівна».
- `archiveDialog.nothingDeleted`: Nothing is deleted. You can restore the project at any time. / Нічого не видаляється. Проєкт можна відновити будь-коли.
- `archiveDialog.cancel`: Cancel / Скасувати
- `archiveDialog.confirm`: Archive Project / Архівувати проєкт
- `archiveDialog.error`: Couldn't archive the project. Try again. / Не вдалося архівувати проєкт. Спробуйте ще раз.

Reused: `errors.unexpected`, `common.loading`, `toast.dismiss`, `projects.details.statusArchived`.

### BFF and data

- New `lib/api/project-transition.ts` (`server-only`): `postProjectTransition(id, path)` on the template of `update-project.ts` — `getLiveAccessToken`, `POST` with `Authorization`, no body, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`; `200` + `isProjectBody` → `{ ok: true, data: { id } }`, else `unexpectedFailure`; non-200 → `apiFailure(response, { expected: [[401,'session_invalid'],[401,'session_expired']], fields: [] })`; never throws, retries or logs.
- New `lib/api/archive-project.ts` and `restore-project.ts`: `archiveProject(id)`, `restoreProject(id)` → `Promise<Result<{ id: string }>>`; each holds its path constant `'/api/v1/projects/{id}/archive'` / `'…/restore'` `satisfies ArchiveProjectData['url']` / `RestoreProjectData['url']` (type-only imports from `@archipelago/api-client`, already generated).
- New routes `POST = withSameOrigin(async (_request, context?: RouteContext) => …)`: body never read; `!context` → `bffErrorResponse(unexpectedFailure)`; `{ id } = await context.params`; success → `Response.json({ id }, { status: 200 })`; failure → `await sessionFailureResponse(result)`; `catch` → `bffErrorResponse(unexpectedFailure)`.
- Errors shown by BFF `code`, never status (ADR-008): the three session codes → `useSessionEndedRedirect`; all else → the AC-3/AC-4 failure branch. `sessionFailureResponse` ends the BFF session for them; no token reaches the browser. The api answers a repeat of an already-reached state with `200` (api AC-3, ADR-016 §4), so the user's repeat after a lost response succeeds.

### Accessibility

- Keyboard: Tab to Archive/Restore, Enter/Space activates; the dialog traps focus, opens on Cancel and closes on Esc when idle; focus returns to Archive on cancel and goes to the title after a state change (NFR-005, C3).
- The dialog has an accessible name (title) and description (name sentence); the alert is `role="alert"`; the spinner is `aria-hidden`; the toast uses the existing polite live region.
- Status is carried by badge and banner text, not color.
- 360 px: the dialog is `w-[calc(100vw-2rem)]`, actions stack, content scrolls inside it; header actions wrap under the title (NFR-006, mobile gate).

## Open points

- Tests for the plan (ADR-001, pattern 12): both adapters and both route handlers (mapping, same-origin, session failure, no body, no retry); `postProjectTransition`; `useProjectState` via `renderHook` (lock, edge effect, C2 branches, Activity reset, `['projects']` invalidated); `ConfirmDialog` (Esc/outside blocked while `isBusy`); `ArchiveProjectDialog` and `ProjectStateActions` by role and name; `ProjectDetails` (action per status); `Banner` destructive tone; key parity.
- Manual checks (real browser): AC-5 by link navigation after Archive and Restore; 360 px with the dialog open; focus after Archive and Restore.
- The edge effect relies on the `status` prop changing in the render where `isRefreshing` turns false, as `use-edit-project.ts` relies on `version`; the plan proves it with a controlled `router.refresh`.
- `ProjectPageHeader` is shared with Edit and Create; the `id` is harmless there. Alternative without touching it: `document.querySelector('h1.page-title')`.
