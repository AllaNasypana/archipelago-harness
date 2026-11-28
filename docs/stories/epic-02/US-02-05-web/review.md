---
artifact_type: review
story: US-02-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-27T20:41:17Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-05-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-05-web — Review

## Verdict

PASS. Every check passes, every AC is covered by a passing test, and both blocking findings of v1 are resolved. The manual checks M1–M3 are still not made, so the human makes them at HUMAN_ACCEPTANCE.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 (§9 copied overlay classes) | resolved | New `components/ui/dialog-overlay.tsx` is the only place the set `fixed inset-0 z-40 bg-foreground/40` appears (grep over `src/`). `sheet.tsx` and `confirm-dialog.tsx` both render `<DialogOverlay />`. |
| F2 (§8 helper and type in the hook file) | resolved | `focusProjectTitle()` now lives in `features/projects/utils/focus-project-title.ts` and `PendingCall` in `features/projects/types.ts`. The hook file declares only `useProjectState` and `UseProjectStateArgs`. |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all matched files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api: 82 files, 1505 tests. web: 247 files, 3766 tests. web lint: 0 errors and 2 warnings, both in files the story did not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files, 257 tests |

Test repairs: 8 of the 12 hashes match `tests.md`. The other 4 (`confirm-dialog.spec.tsx`, `project-details.spec.tsx`, `use-project-state.spec.tsx`, `restore-project.spec.ts`) are the same files that v1 checked and accepted as technical repairs. None has changed since v1: their mtimes are earlier than the v1 review, and the F1/F2 rework touched only source files. They contain no `.skip`, `.only` or `.todo`.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `project-details.spec.tsx` (action per status), `archive-project-dialog.spec.tsx` (name, four bullets, focus on Cancel, en/uk), `project-state-actions.spec.tsx` | yes |
| AC-2 | `confirm-dialog.spec.tsx` (Esc and outside click blocked while busy), `project-state-actions.spec.tsx` (Cancel, Esc and outside click send nothing; focus returns to Archive), `use-project-state.spec.tsx` | yes; real-browser focus check M3 not made |
| AC-3 | `use-project-state.spec.tsx` (lock, held re-read, failure while Active and while Archived, toast, title focus), `archive-project-dialog.spec.tsx`, `banner.spec.tsx` | yes |
| AC-4 | `use-project-state.spec.tsx` (Restore success and failure, focus, toast), `project-state-actions.spec.tsx` | yes |
| AC-5 | `use-project-state.spec.tsx` (`['projects']` invalidated on done and on failure, not on `session_ended`) | partly; link navigation is manual check M1, not made |
| AC-6 | `archive/route.spec.ts`, `restore/route.spec.ts`, `call-project-transition.spec.ts`, `archive-project.spec.ts`, `restore-project.spec.ts`, `post-project-transition.spec.ts` | yes |
| AC-7 | component specs in en and uk, `messages.spec.ts` (key parity) | yes; 360 px check M2 not made |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Correctness | `apps/web/src/lib/api/call-project-transition.ts` | The spec names `lib/api/project-transition.ts`, but the code uses `call-project-transition.ts`, as the plan (F3) and the tests do. This deviation is justified and recorded in implementation.md. | none |
| F4 | non-blocking | Manual | `tests.md` M1–M3 | The manual checks have no evidence, so they count as not made. Automated tests cover the same ACs. | The human makes them (Before accepting). |

Nothing to report for the other parts:
- **Boundaries and security:**
  - The `lib/api` adapters are `server-only` and get the token only from `getLiveAccessToken`.
  - Both routes use `withSameOrigin`, never read the browser body, and answer failures with `sessionFailureResponse` or `bffErrorResponse`.
  - Nothing is logged, nothing retries, and only `{ id }` reaches the browser.
- **Contract:** the paths are checked with `satisfies ArchiveProjectData['url']` and `RestoreProjectData['url']`. The `401` session codes match the api spec. There is no `409` and no `version`.
- **Patterns:**
  - §8: roles are split across `requests/`, `hooks/`, `utils/` and `types.ts`.
  - §9: there are no raw colors or `style={{}}`, and the overlay classes have one home.
  - §9a: `isLoading` and `keepFocus` are used, and Cancel is `aria-disabled` while busy.
  - §10: every string comes from both message files, through `formatMessage`.
  - §07: toasts are shown with `showErrorToast` directly.
  - §03: the confirmation is local state, not a URL.
- **Framework:** the plan cites the docs for the Route Handler `POST` with a Promise `params`, for `router.refresh()` and for the Activity reset.

## Promote

- **P1** — `apps/web/docs/patterns/09-styles.md`, Banner bullet. After "`tone="warning"` (`role="alert"`, `TriangleAlert`, e.g. a conflict)" insert: `; tone="destructive"` (`role="alert"`, `CircleAlert`, `border-destructive bg-card`) for a failure shown inside a dialog; `description` is optional (title only). (US-02-05-web)`. No new index line.
- **P2** — `apps/web/docs/patterns/03-url-dialogs.md`. After the paragraph "Dialogs that are only a confirmation (archive, delete) stay local state…" insert: `A local confirmation uses `ConfirmDialog` (`components/ui/confirm-dialog.tsx`, Radix Dialog, centered `max-w-md`, backdrop `DialogOverlay`): focus starts on the first action (Cancel); while `isBusy`, Esc and outside click are ignored and Cancel is `aria-disabled`; the confirm is `Button isLoading keepFocus`. (US-02-05-web)`. No new index line.
- **P3** — `apps/web/docs/patterns/09a-interactive-elements.md`, Keyboard bullet. After "returns focus to its trigger" insert: `; when the action removes its trigger (a state change such as Archive or Restore), focus moves to the page title (`h1` with `tabIndex={-1}`) instead. (US-02-05-web)`. No new index line.

## For the human

**Before accepting** (manual checks from `tests.md`; run `pnpm dev` and use a real browser):
1. **M1 (AC-5):** Archive a Project, then follow the "Projects" back link, then the sidebar link. The list shows the Project as Archived without a reload. Restore it and repeat.
2. **M2 (AC-7):** At 360 px width, open the Archive dialog. There is no horizontal page scroll, the dialog content scrolls inside the dialog, and the header actions wrap under the title.
3. **M3 (AC-2, 3, 4):** Use the keyboard only. Cancel returns focus to Archive. After Archive succeeds and after Restore succeeds, focus is on the page title. Esc does nothing while a request is pending.

What to look at in the diff:
- `use-project-state.ts` judges the outcome once, when the re-read ends (the same approach as `use-edit-project.ts`). It also counts Activity hides in `visit`, so a late result from an earlier visit is dropped.

Residual risks:
- Browser Back may still show the earlier list. Spec AC-5 states this as a known limit.
- If a failed Archive is re-read as Not Found, the user sees only the Not Found page, with no toast. This matches AC-6.
