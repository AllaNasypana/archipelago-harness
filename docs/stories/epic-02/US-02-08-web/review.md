---
artifact_type: review
story: US-02-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T17:27:13Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-02/US-02-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-08-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-08-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-08-web/implementation.md, version: 1 }
---

# US-02-08-web — Review

## Verdict

PASS — every check passes, every AC has passing automated tests, and the diff follows the spec and plan. The manual browser checks for AC-2, AC-3 and AC-5 still have to be made at acceptance.

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 82 files / 1505 tests; web 274 files / 4010 tests |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 257 tests |
| Plan grep: `attachLeaveListeners` | — | no match left in the codebase |
| Plan grep: `window.history` outside guard files | — | the diff adds none (`use-leave-guard-state.ts` only) |

## AC coverage

| AC | Test | Passing |
|---|---|---|
| AC-1 | `edit-project-form.spec.tsx` "leave guard" (back link, sidebar, logo, toggle, Log out, focus on Stay, Stay/Escape keep values); `use-edit-project-form.spec.tsx` arming per field and added space; outside click via the unchanged `unsaved-changes-dialog.spec.tsx` | yes |
| AC-2 | `leave-listeners.spec.ts` `attachUnloadConfirm`; `edit-project-form.spec.tsx` `beforeunload` only while changed. Manual part (tab close, reload, typed URL, external link) not made | yes (unit); manual pending |
| AC-3 | `use-edit-project-form.spec.tsx` `leave()` before `replace`, `handleCancel` order; `edit-project-form.spec.tsx` Cancel changed/clean/changed-back, Ctrl/Meta click, Save `updated`, Discard history calls. Manual history check not made | yes (unit); manual pending |
| AC-4 | `use-leave-guard-state.spec.tsx` "application exit with a request held", "leave races"; `edit-project.spec.tsx` dialog open + `updated` / `project_archived` / `stale_write`, Discard under way + `updated`; `edit-project-form.spec.tsx` `project_archived` → toast, one `back()`, Details | yes |
| AC-5 | `use-leave-guard-state.spec.tsx` "dropSentinel"; `use-edit-project-form.spec.tsx` stale order, hidden during the pop, re-arm once; `edit-project.spec.tsx` slow re-read, same-version re-read, clean remount. Manual part not made | yes (unit); manual pending |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| N1 | non-blocking | Correctness | `tests.md` → Manual checks | The manual checks for AC-2, AC-3 and AC-5 were planned and recorded as `not met`; the implementor did not make them. Automated tests cover the same ACs | The human makes them at acceptance (For the human) |
| N2 | non-blocking | Test repairs | 3 spec files | Hashes differ from `tests.md` for `use-edit-project-form.spec.tsx`, `edit-project-form.spec.tsx` and `edit-project.spec.tsx`, and for no other test file. All three files are listed under Test repairs. The TEST_FIRST versions were never committed, so I could not diff them. Instead I checked each listed repair at its place in the code (sync `act` plus a release in an async `act`, `hidden: true` selector, `<Toaster />`, the `reloaded.name` link, `waitFor` on the reloaded Name). Each is a setup, selector or await change, and the assertions stay as stated | None |
| N3 | non-blocking | Readability | `features/projects/hooks/use-edit-project-form.ts:83-88` | The same-version re-arm calls `arm(() => {})`, which overwrites the `onDiscard` that `useUnsavedChangesGuard` registered. It is harmless today because both are empty. If Edit ever gets a real `onDiscard`, it would be lost after a same-version re-read | If that ever happens, re-arm with the same handler. No change now |
| N4 | non-blocking | Correctness | `use-edit-project-form.ts:181-185` | Cancel now uses `router.replace` on Edit, while Create's Cancel uses `push`. The spec (AC-3, Open points) asks for this, but the two forms now differ. This is F14 in the plan | Decide at acceptance (For the human) |

Boundaries, security and contract: nothing found. There is no BFF, route handler, session, cookie or api change. No token or session ID appears in the code, and nothing is logged. `window.history` stays inside the guard (web-patterns §13). Patterns: §1 holds (no `useMemo`/`useCallback`), and §8 holds (the logic is in the hook; the Cancel `onClick` one-liner mirrors Create). There are no new strings, so §10 is unaffected. §10a holds: the Activity-hide reset is kept. The `LeaveGuard` literal outside `fakeLeaveGuard` was updated and typecheck is green. Framework: no new Next.js API. The cited `01-app/01-getting-started/04-linking-and-navigating.md` → "Native History API" exists, and so do `app-router-instance.js:151-154` (a navigate or restore action discards a pending refresh).

## Promote

- **P1** — `apps/web/docs/patterns/08-file-roles.md`, the bullet that starts "A create or edit page form arms the leave guard…". Replace its sentence "Its Cancel calls `leave()` before it navigates." with:
  "Every exit the form makes itself (Cancel, the redirect after a save or a refusal) awaits `leave()` before `router.replace`/`push`, so no sentinel entry is left behind. An edit form answering `409 stale_write` awaits `dropSentinel()` before the re-read, and arms again if the re-read brings no new version. (US-02-08-web)"
  The index entry for §8 does not change.

## For the human

**Before accepting** (real browser, manual checks from `tests.md`):

1. **AC-2:** open Edit Project and change a value. Then close the tab, reload, type a URL and follow an external link: each should show the browser's confirmation. Repeat with no change: none should appear.
2. **AC-3:** from the list and from Details, open Edit and press Cancel; then open Edit, change a value and Save. In both cases one Back should reach the page before Edit. Change a value and change it back: one Back should leave Edit. Then try Discard from each exit: a link, the back link, the sidebar, the drawer, the brand link or the language toggle → Back lands on Edit; browser Back → the page before Edit; Log out → the page before Edit.
3. **AC-5:** force a `stale_write` and let the form reload: one Back should leave Edit. Slow the re-read down and click the sidebar while it runs: the dialog should open.

What to look at in the diff:

- `hooks/use-leave-guard-state.ts`. This is the shared guard, so Create is affected too. `disarm()` now closes an open dialog. `popSentinel()` lets two callers share one pending `history.back()`. `dropSentinel()` is new. Discard drops its held exit when the `version` counter moves while it waits.
- Owner points carried from the plan: F10 (where Back lands after a Discard, per exit kind, as in step 2 above); F13 (record the F9 answer, "Back during a `stale_write` re-read leaves silently", as D-02-26); F14 (Cancel by `replace` on Edit, `push` on Create; finding N4).

Residual risks:

- Accepted gap F9: browser Back during the `stale_write` re-read leaves Edit without asking. Edits are lost only if the re-read then brings no new version.
- `leave()` has a 500 ms fallback, which matters only in a throttled background tab (plan Impact).
