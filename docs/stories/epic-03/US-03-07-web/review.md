---
artifact_type: review
story: US-03-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T20:56:24Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-07-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-07-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-07-web — Review

## Verdict

PASS. Every check passes, every AC is covered by a passing test, and F1 is resolved. Five
non-blocking findings remain. The manual check M-1 is for the human.

## Previous findings

| #     | Status                   | Evidence                                                                                                                                                   |
| ----- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1    | resolved                 | `.consequence-list` is in `styles/components.css` inside `@layer components`. Both `archive-goal-dialog.tsx:57` and `archive-project-dialog.tsx:55` use it |
| F2–F6 | still open, non-blocking | They are unchanged (see Findings)                                                                                                                          |

## Checks

Base `a9dd6f5`. Paths under `apps/web/src/`.

| Command                                          | Exit | Result                                                       |
| ------------------------------------------------ | ---- | ------------------------------------------------------------ |
| `pnpm db:up`                                     | 0    | postgres and mailpit healthy                                 |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                    |
| `pnpm format:check`                              | 0    | all files clean                                              |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 1941, web 6262 passed (374 files); build OK |
| `pnpm --filter @archipelago/web test:int`        | 0    | 13 files, 275 tests passed                                   |
| plan → Checks: grep for `focusProjectTitle`      | 1    | no match (expected)                                          |
| Test SHA-256 vs `tests.md`                       | —    | all 13 match; the implementation lists no test repairs       |

- Web lint: 0 errors. The 3 warnings are in files this story does not touch.
- The `archive-project-dialog` and `use-project-state` specs pass unchanged after the class swap
  and the `focusPageTitle` move.

## AC coverage

Mapped by what the tests assert, not by their tags (F3).

| AC   | Tests                                                                                         | Passing |
| ---- | --------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `goal-state-actions`, `archive-goal-dialog` (copy en/uk, focus on Cancel), `goal-details`     | yes     |
| AC-2 | `goal-state-actions` (cancel ×3, pattern 12 dialog set, confirm, alert), `use-goal-state`     | yes     |
| AC-3 | `goal-state-actions` (Restore, failure toast, focus), `use-goal-state`, `goal-details`        | yes     |
| AC-4 | `goal-state-actions` (aria-disabled, described, no call), `goal-banner`, `banner`             | yes     |
| AC-5 | `use-goal-state` (lock, Activity, repeat 200), `archive-goal-dialog` (busy), `messages`       | yes¹    |
| AC-6 | `use-goal-state` (toast order, focus), `post-goal-transition`, `call-goal-transition`, routes | yes     |

¹ The 320 px part of AC-5 is manual check M-1, which has no evidence yet (F6).

## Findings

| #   | Severity     | Part        | File:line                                      | Finding                                                | Fix                                         |
| --- | ------------ | ----------- | ---------------------------------------------- | ------------------------------------------------------ | ------------------------------------------- |
| F2  | non-blocking | Readability | `post-goal-transition.ts:21`                   | An inline `code` cast duplicates `bffErrorCode` (§8)   | `bffErrorCode(json) === 'project_archived'` |
| F3  | non-blocking | Correctness | `archive-goal-dialog.spec.tsx:112–179`         | The test tags say AC-3 and AC-7 for dialog behaviour   | Retag them at the next test-writer pass     |
| F4  | non-blocking | Readability | `call-goal-transition.ts`, `use-goal-state.ts` | These are near-copies of the project files (plan D2)   | Revisit if US-03-08-web copies them again   |
| F5  | non-blocking | Readability | `use-project-state.ts:17`                      | An `@/` import sits after the relative imports         | Move it next to the other `@/` imports      |
| F6  | non-blocking | Manual      | `tests.md` M-1                                 | There is no evidence for the 320 px real-browser check | The human makes it ("For the human")        |

### What is clean

- **BFF boundary:**
  - The adapters are `server-only`, and the routes use `withSameOrigin`.
  - The browser body is never read, the token stays on the server, and nothing is logged.
- **Error mapping (pattern 07):** `409 project_archived` is the only extra expected code. Everything
  else maps to `unexpected`.
- **Behaviour:** the hook matches the spec rules table. The Archive `409` toast is shown only after
  the dialog has closed and the focus is on the title.
- **Patterns:**
  - 01: there is no manual memoization.
  - 09: the new class is in its home, and no raw colour or `style={{}}` is used.
  - 08: types are in `types.ts`.
- **Strings:** the `en` and `uk` text matches the spec verbatim.
- **Next.js:** `router.refresh` and the route handler `POST` are used. The cited docs exist:
  - `01-app/03-api-reference/04-functions/use-router.md`
  - `03-file-conventions/route.md`
- **Scope:** the story changes `apps/web` only. The `focusPageTitle` move and the change to
  `archive-project-dialog.tsx` are as planned or required by §9.

## Promote

- **P1** — In `apps/web/docs/patterns/09a-interactive-elements.md`, find the Keyboard bullet. After
  "focus moves to the page title (`PAGE_TITLE_ID`, `h1` with `tabIndex={-1}`) instead
  (US-02-05-web)", insert: "through `focusPageTitle()` (`src/lib/utils/focus-page-title.ts`); a
  feature never keeps its own copy (US-03-07-web)". The index row does not change.
- **P2** — In `docs/architecture/module-map.md`, replace the row of the web feature `goals` with:

  `| \`goals\` | Goals List page (read on the server, ADR-019, URL filters \`view\`/\`status\`/\`projectId\`/\`priority\`, Archived and filtered empty states, Edit row action on editable Goals), Goal Details page (read on the server; Edit; Archive with a confirmation dialog and Restore Goal via BFF \`POST /api/goals/[id]/archive\` and \`/restore\`, re-read by \`router.refresh()\`; Restore disabled while the Project is archived), Create Goal page (from the list or from a Project via \`?projectId=\`) and its reusable form (\`onCreated\`, D-01-09), Edit Goal page (\`/goals/[id]/edit\`, BFF \`PATCH /api/goals/[id]\`, returns to its origin per D-03-26, archived Goal or Project → Details, \`stale_write\` banner); later Goals pages, Update Progress, Progress History | delivered | EPIC-03, 05 |`

- **P3** — In `apps/web/docs/patterns/09-styles.md`, add a bullet after the `Banner` bullet:
  "The list of consequences in a confirmation dialog uses `.consequence-list` (`components.css`:
  disc list, `space-y-1`, `pl-5`, `text-sm text-foreground`). (US-03-07-web)". The index row does
  not change.

## For the human

### Before accepting: manual check M-1

Run `pnpm dev`, sign in, and open an Active Goal in a 320 px viewport. Do it in `en`, then in `uk`:

1. Edit and Archive appear with no horizontal scroll.
2. Open the dialog. There is no horizontal scroll, and Tab and Shift+Tab stay inside it.
3. Press Esc. The focus returns to Archive.
4. Confirm. The focus lands on the title.
5. Press Restore Goal. It runs at once, and the focus lands on the title.
6. Archive the Project in another tab, then press Archive or Restore. A warning toast appears.

Keep screenshots of the page and the dialog.

### Where to look in the diff

- `use-goal-state.ts` lines 77–99: the edge where the re-read ends.
- `goal-details.tsx`: the island stays mounted in an `empty:hidden` wrapper.

### Residual risk

The focus and toast timing is proven in jsdom only. The real-browser order of Radix
`onCloseAutoFocus` and `focusPageTitle` depends on M-1.

### Follow-up

US-03-08-web: the Complete dialog should use `.consequence-list` and `focusPageTitle`. Revisit F4
if a third copy of the lifecycle appears.
