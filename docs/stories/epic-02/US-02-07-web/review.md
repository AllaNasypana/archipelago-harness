---
artifact_type: review
story: US-02-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-28T16:25:27Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-07-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-07-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-07-web/implementation.md, version: 3 }
verdict: PASS
---

# US-02-07-web — Review

## Verdict

PASS: every check passes, every AC has a passing unit or component test, and there are no blocking findings. The code is the same as in review v2; implementation v3 changed only its own front matter (STALE_INPUT). Manual checks M1 and M2 are left for the human at acceptance.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| R1 (blocking) | resolved | `use-leave-guard-state.ts:118` builds the guard once in a lazy `useState` initializer. `use-unsaved-changes-guard.ts:20` lists `[isDirty, arm, disarm, leave]`. The story's code has no `useMemo`, `useCallback` or `eslint-disable` (§1, §8). |
| R4, R6, R7, R8 | still open (non-blocking) | Carried over to Findings below. |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | All matched files use Prettier code style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks successful (all 12 were turbo cache hits, keyed on the current inputs). web: 274 files, 3962 tests passed. api: 82 files passed. web lint: 0 errors, 2 warnings, both in code this story did not add |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files, 257 tests passed |
| plan grep `popstate\|beforeunload\|history.(push\|back)` outside specs | — | only `history-sentinel.ts`, `leave-listeners.ts`, `use-leave-guard-state.ts` (§13) |
| plan check: `hooks`, `components/ui`, `providers`, `lib` import no feature except `@/features/i18n` | — | holds: only `unsaved-changes-dialog.tsx` imports `@/features/i18n` |

## AC coverage

| AC | Test (under `apps/web/src/`) | Passing |
| --- | --- | --- |
| AC-1 | `components/ui/guarded-link.spec.tsx` (including modified clicks), `brand-link`/`sidebar-nav`/`nav-drawer.spec.tsx`, `project-page-header.spec.tsx`, `hooks/use-leave-guard-state.spec.tsx` (Back), `create-project-form.spec.tsx` "asks before %s leaves" | yes |
| AC-2 | `unsaved-changes-dialog.spec.tsx` (order, variants, initial focus, Esc/outside), `leave-guard-provider.spec.tsx`, `restore-focus.spec.tsx`, `create-project-form.spec.tsx` Stay / Discard | yes |
| AC-3 | `features/i18n/hooks/use-locale-toggle.spec.tsx`, `features/auth/hooks/use-log-out.spec.tsx`, `create-project-form.spec.tsx` toggle / Log out (F5) | yes |
| AC-4 | `lib/utils/leave-listeners.spec.ts`, `create-project-form.spec.tsx` `unloadPrevented`; manual M1 not made | yes (unit); M1 left for the human |
| AC-5 | `use-session-ended-redirect.spec.tsx`, `use-signed-out-listener.spec.tsx`, `use-log-out.spec.tsx` (no beforeunload), `use-create-project-form.spec.tsx` Cancel / changed back / success | yes |
| AC-6 | `use-leave-guard-state.spec.tsx` (leave pops the sentinel), `use-create-project-form.spec.tsx`, `create-project-form.spec.tsx` (Cancel, create, Discard); manual M2 not made | yes (unit); M2 left for the human |
| AC-7 | `use-unsaved-changes-guard.spec.tsx` (changed back leaves once), `history-sentinel.spec.ts`; manual M2 not made | yes (unit); M2 left for the human |

**Test repairs.** I recomputed the hashes: 37 of the 39 in `tests.md` match. Two differ: `unsaved-changes-dialog.spec.tsx` (a macrotask wait in `beforeEach`; still expects 1 call) and `create-project-form.spec.tsx` (the input is captured before the modal sets `aria-hidden`; still `toHaveValue('A')`). Both are listed in `implementation.md` → Test repairs, and both are technical. The `next/navigation` mock added to `project-load-error` and `project-not-found` (not hashed) only fixes a missing mock. The TEST_FIRST wiring changes, such as the Provider wrap in `edit-project-form.spec.tsx` and the `layout.spec.tsx` lookup, leave every assertion in place.

**Deviations.** D-impl-1 (`onClick` + `isModifiedClick` instead of `onNavigate`) is justified. `link.md` line 499 says "`onClick` executes for all click events", and Next skips navigation on `defaultPrevented`. D-impl-2 (`useWatch` "any value non-empty" instead of RHF `isDirty`) is correct for Create, because its opening values are all blank (UF-01 step 2). It is not reusable as is (see "For the human").

**Boundaries and security.** The story does not change the BFF, cookies, the session or the api. Discard runs Log out and the locale switch unchanged (R8). Nothing is logged or stored, no token reaches client code, and the diff holds no secret. Every new string is in both `en` and `uk`, and the copy matches D-02-24. Scope: only `apps/web` files from the plan, plus `lib/utils/is-modified-click.ts` (D-impl-1). Every `window` call sits in a hook or a `lib/utils` helper, inside a handler or an effect (§13). Local types in hook and util files follow existing precedent (`use-nav-items.ts`, `use-sidebar-collapse.ts`).

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| R4 | non-blocking | Patterns §8 | `apps/web/src/features/projects/components/create-project-form.tsx:39` | The Cancel `onClick` filters modified clicks in the UI file. | Move the filter into the hook in US-02-08-web. |
| R6 | non-blocking | Correctness (tests) | `apps/web/src/hooks/use-leave-guard-state.ts:118` | No test checks that the guard keeps its identity across Provider re-renders. If a later change rebuilt it on each render, `arm`/`disarm` would re-run and could push a stray sentinel. | In US-02-08-web, assert that `result.current.guard` is the same object before and after `request` and Stay. |
| R7 | non-blocking | Correctness (tests) | `apps/web/src/lib/utils/is-modified-click.ts:11` | The pure util has no spec of its own (ADR-001 Decision 2). Alt, `target="_blank"` and `download` are untested. | In US-02-08-web, add `is-modified-click.spec.ts` with one case per branch. |
| R8 | non-blocking | Patterns §8 | `apps/web/src/components/ui/guarded-link.tsx:21` | The inline `onClick` has three steps, which is at the edge of a "trivial inline handler". | Optional: move the filter into `useGuardedNavigate`. That would also absorb R4. |

## Promote

- **P1**: `apps/web/docs/patterns/13-browser-navigation.md`, a new table row after "Remove a one-time value from the URL":
  `| Ask before leaving a page with unsaved changes (browser Back, tab close) | the leave guard (src/hooks/use-leave-guard-state.ts): popstate + one history.pushState sentinel, beforeunload while armed | Next.js has no API to block Back or unload; onNavigate misses router.push and Back |`
  and one bullet below the table: "In-app links that a guarded page can reach are `GuardedLink` (`components/ui`). It holds the click in `onClick` with `isModifiedClick` (`lib/utils`), not in `onNavigate`, which does not fire outside the App Router. (US-02-07-web)"
- **P2**: `apps/web/docs/patterns/08-file-roles.md`, after the `src/hooks` / `@/features/i18n` line: "A create or edit page form arms the leave guard with `useUnsavedChangesGuard(hasChanges, onDiscard)` (`src/hooks`), where `hasChanges` compares the raw values with the opening ones. Its Cancel calls `leave()` before it navigates. Exits owned elsewhere consult `useLeaveGuard()`: links use `GuardedLink`, actions wrap their body in `request(...)`, and the application's own full-document exits call `disarm()` first. (US-02-07-web)"
- Index (`web-patterns.md`): no new row. The "Read it when…" column of §13 already covers it.

## For the human

**Before accepting** (these manual checks have no evidence yet; see `tests.md` → Manual checks):

- **M1 (AC-4)**: In Chrome and Safari, open Create Project and change a field. Close the tab, reload, type another URL and click an external link: each should show the browser prompt. Repeat with an untouched form, after Cancel and after a create: none should prompt.
- **M2 (AC-1, 5, 6, 7)**: In Chrome and Safari, start from a page before Create.
  - (a) Change a value and press Back: the dialog opens. Choose Stay, press Back again and choose Discard: you land on the previous page.
  - (b) Change a value, change it back, then press Back once: you land on the previous page with no dialog.
  - (c) Leave by Cancel, by a create and by Discard, then press Back each time: you land on the page before Create.
  - (d) Cancel, open Create again, change a value and press Back: the dialog opens.
  - (e) Change a value, reload (confirm the prompt), then press Back.
  - (f) Let the session end while the form is changed, then press Back: expect one extra step back to Create (plan D5).
  - In every case, check that Back neither reloads nor remounts the page (D6).

**Look at:** `leave()` in `use-leave-guard-state.ts`. It waits for `popstate` plus one macrotask, and falls back after 500 ms.

**Follow-ups for US-02-08-web:** `hasChanges` = "any value non-empty" is correct only for a form that opens blank, so Edit Project must compare against its loaded values. Also R4, R6, R7 and R8.

**Residual:** spec F4. If Log out fails after Discard, the form stays unguarded until its values change again.
