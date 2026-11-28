---
artifact_type: test_report
story: US-02-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T21:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
---

# US-02-05-web — Tests

Paths are under `apps/web/src/`. Style follows `use-edit-project-form.spec.tsx`, `update-project.spec.ts` and the `[id]/route.spec.ts` of the PATCH route.

## Tests

| AC         | Test file                                                                                   | Test name (summary)                                                                                                                                                                                                   | Level     |
| ---------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1, 4       | `features/projects/components/project-details.spec.tsx` (modified)                          | Archive only for Active, Restore only for Archived (en/uk); Edit then Archive in one `flex flex-wrap gap-2` row; `h1#project-title`; dialog opens from header; state survives a status rerender (D4)                | component |
| 1, 2, 3, 7 | `features/projects/components/archive-project-dialog.spec.tsx`                              | name, description, four bullets (en/uk); focus on Cancel; outline Cancel + one default confirm; alert on `hasError`; busy: Cancel `aria-disabled`, confirm `aria-busy`, Esc ignored; keyboard confirm                  | component |
| 1, 2, 4, 7 | `features/projects/components/project-state-actions.spec.tsx`                               | per-status buttons; Archive opens; Cancel/Esc/outside send nothing and focus Archive; confirm POST, dialog locked until re-read, then closes, title focus; failure alert; reached-Archived toast; Restore flow en/uk  | component |
| 2, 7       | `components/ui/confirm-dialog.spec.tsx`                                                     | modal name/description/`aria-modal`; focus on first button; no close "X"; Esc/outside close when idle, blocked when busy; `onCloseAutoFocus` called                                                                  | component |
| 3          | `components/ui/banner.spec.tsx` (modified)                                                  | destructive tone: `role="alert"`, `border-destructive`, hidden icon; title-only (no `<p>`)                                                                                                                           | component |
| 3, 4, 5, 6 | `features/projects/hooks/use-project-state.spec.tsx`                                        | lock (one request for two calls); Archive done/failure branches with a held `router.refresh`; `onCloseFocus`; Restore success/failure/focus/toast dismissal; `['projects']` invalidated; `session_ended`; Activity hide | hook      |
| 3, 4, 6    | `features/projects/requests/post-project-transition.spec.ts`                                | URL for both actions, `POST`, no body, id encoded; 200; three session codes; unhandled 401; 400/403/404/500/unreadable/network/timeout resolve `unexpected` with one fetch                                            | unit      |
| 6          | `lib/api/call-project-transition.spec.ts`                                                   | bearer, `POST`, no body, `no-store`, timeout; 200 valid/malformed; 401 codes; 4xx/5xx; network; token failure; no logging                                                                                            | unit      |
| 6          | `lib/api/archive-project.spec.ts`, `lib/api/restore-project.spec.ts`                        | right path, `POST`, id encoded, returns `{id}`                                                                                                                                                                        | unit      |
| 6          | `app/api/projects/[id]/archive/route.spec.ts`, `…/restore/route.spec.ts`                    | foreign/missing/null origin 403; forwards once, no body, never reads browser body; no context, rejected params → 500; 200 `{id}`; every failure 500 `unexpected`; session codes end session; no logs/credentials        | route     |
| 7          | `features/i18n/utils/messages.spec.ts` (existing, unchanged)                                | en/uk key parity; the new strings are asserted in en and uk by the component specs above                                                                                                                              | unit      |
| 5          | manual M1 below                                                                             | not met                                                                                                                                                                                                               | manual    |

### Manual checks (not met; no hash)

| ID  | AC         | Steps (real browser, `pnpm dev`)                                                                                                                         | Evidence                       |
| --- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| M1  | 5          | Archive a Project, follow the "Projects" back link, then the sidebar link; the list shows it Archived without reload. Restore and repeat.                | notes or screenshot            |
| M2  | 7          | At 360 px open the Archive dialog: no horizontal page scroll, content scrolls inside the dialog, header actions wrap under the title.                    | screenshot                     |
| M3  | 2, 3, 4    | Keyboard only: Cancel returns focus to Archive; Archive success and Restore success put focus on the title; Esc ignored while pending.                  | notes                          |

## Stubs

Created so imports resolve; each throws `not implemented` (IMPLEMENTATION fills them, keeping the signatures). Also added: `ProjectTransition`, `ProjectTransitionOutcome` in `features/projects/types.ts` and `PROJECT_TITLE_ID` in `features/projects/constants.ts` (plan rows 1-2, final).

- `features/projects/requests/post-project-transition.ts`
- `features/projects/hooks/use-project-state.ts`
- `features/projects/components/archive-project-dialog.tsx`, `project-state-actions.tsx`
- `components/ui/confirm-dialog.tsx`
- `lib/api/call-project-transition.ts`, `archive-project.ts`, `restore-project.ts` (start with `import 'server-only'`)
- `app/api/projects/[id]/archive/route.ts`, `…/restore/route.ts` (`POST(request, context?)`)

## Red run

Commands: `pnpm exec vitest run <spec>` per new spec in `apps/web` (exit 1 for each); `pnpm --filter @archipelago/web prisma:generate` ran first.

- New specs: 29 + 19 + 16 + 8 + 26 + 17 + 2 + 2 + 23 + 23 = 165 tests, all failing with `not implemented` (the stub throws), none from a syntax, import or setup error.
- `banner.spec.tsx`: 2 new tests fail (`TONES['destructive']` is undefined); 54 existing pass.
- `project-details.spec.tsx`: 8 fail (no Archive/Restore button, no `id` on the title, no dialog); 18 pass (unchanged behavior, now rendered inside the providers the client actions need).
- `pnpm --filter @archipelago/web typecheck` reports only the missing `tone: 'destructive'` of `Banner` (banner.spec.tsx, 2 lines); IMPLEMENTATION adds it. `lint`: 0 errors, 17 warnings (unused `_` parameters of the stubs).

## Green on entry

None (not a re-entry).

## Notes for IMPLEMENTATION

- Plan D3 wins over the spec text: the "reached" toast title after a failed Archive is `projects.details.archiveDialog.error` ("Couldn't archive the project. Try again."); a failed Restore uses `errors.unexpected`.
- Hook specs hold `router.refresh` with a pending promise and change `status` through `rerender` in the same `act` that resolves it; `onCloseFocus` is tested with a plain cancelable `Event`, `archiveButton.current` assigned by the test.
- `ConfirmDialog` and `ArchiveProjectDialog` specs use `userEvent.setup({ pointerEventsCheck: 0 })` because Radix sets `pointer-events: none` on `body` while modal.
- The hook and component specs could not be run green here; a selector or timing defect found in them is a technical repair IMPLEMENTATION records.

## Test file hashes

| Test file                                                          | SHA-256                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `src/app/api/projects/[id]/archive/route.spec.ts`                  | 7d04121538bc6269d0a83436fa7cd2770cb1a199659aa5ce6d12ee2a6428b777 |
| `src/app/api/projects/[id]/restore/route.spec.ts`                  | b60c26aa53bfdaa20fdb9dd4875cc0aeb60318d94ea915e0a60925a698fd551e |
| `src/components/ui/confirm-dialog.spec.tsx`                        | ee6ace3e6c2dab7af16a30ba537f44cf99d041a5a0e7feaf64dd3d07410c1deb |
| `src/components/ui/banner.spec.tsx`                                | ef6a976e9e544f3d4d63ea5e42389b12eed04ff1412fda70ca144ddd9325202a |
| `src/features/projects/components/archive-project-dialog.spec.tsx` | 0d1a2d52366557740c1924baea2fda706c9a1d757a34f6dde80325272e8d8bfe |
| `src/features/projects/components/project-state-actions.spec.tsx`  | d9fe2d7d074ab9fe18f35337357ed5163fd5046c8bf2a66aa6fda96e9deb8c65 |
| `src/features/projects/components/project-details.spec.tsx`        | 420a60d712da6055c4cda292daa12313f2c61a1f602da4d1e42ac6ee3bcd316d |
| `src/features/projects/hooks/use-project-state.spec.tsx`           | ef85bd812c52b24a8823ab4aca2d6f42170c29eef0bb42ac4705ad59825be1bf |
| `src/features/projects/requests/post-project-transition.spec.ts`   | a49b79412dd474d76e8594da96dab1444e803c5ca2e7fb0afc6c9d241ea9dd94 |
| `src/lib/api/archive-project.spec.ts`                              | 63202fd7cdacb88a7e11e522cfb0431ce5f6ae970f355adc7d784509c466acf1 |
| `src/lib/api/restore-project.spec.ts`                              | e4be43690f6f0e5488970e131073f81c09cf9c7aafb27efe65e6025d5c01797c |
| `src/lib/api/call-project-transition.spec.ts`                      | c1fe164a17a0a1d0b45b78d305acf8c36fea6488c1e1141d2587d64d9eb6ace2 |
