---
artifact_type: review
story: US-00-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-06T21:59:21Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-21-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/tests.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/implementation.md, version: 3 }
verdict: PASS
---

# US-00-21-web — Review

## Verdict

PASS. Every check passes and every AC has a passing jsdom test. No test file changed after
TEST_FIRST, and the source diff stays within plan rows 1 and 3. The Safari amendment (C4, D-03-40)
needs no code branch and has none. The real-browser check has no evidence. It is listed under
For the human → Before accepting. Version 1 had no blocking findings to carry over.

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files match Prettier |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (Turbo cache hits, keyed on the current files); api 2088 tests; web 389 files / 6696 tests (matches implementation.md); web lint 0 errors, 3 warnings in files this story does not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 13 files, 275 tests |
| `grep showPicker apps/web/src` (plan → Checks) | — | production code: only `select-enter-keydown.ts`; the other hits are stubs in specs |
| SHA-256 of the 5 test files vs `tests.md` | — | all 5 match; no test repairs |

## AC coverage

| AC | Test | Passing |
|---|---|---|
| AC-1 | `select-enter-keydown.spec.ts`: Enter, Shift+Enter and Alt+Enter are prevented, call `showPicker` once and keep focus. A repeated Enter is prevented with no call. A missing `showPicker` still prevents. A thrown `NotAllowedError` is swallowed. `select.spec.tsx` covers the same cases through `Select`. `create-goal-form.spec.tsx`: Enter on the Project select is prevented, makes one call, keeps focus and sends no fetch. | yes; real opening and Safari: manual (F1) |
| AC-2 | `goal-filter-bar.spec.tsx` "opens the Status/Project/Priority list, leaves the URL alone…": `push` is not called and focus stays | yes; real opening: manual (F1) |
| AC-3 | `select.spec.tsx`: ArrowUp, ArrowDown and Space are not prevented, and `onChange` still fires. `goal-filter-bar.spec.tsx` "still pushes the href when an option is chosen afterwards", plus the existing change cases | yes; choosing in the open list: manual (F1) |
| AC-4 | `select-enter-keydown.spec.ts` / `select.spec.tsx`: Ctrl+Enter, Cmd+Enter, `isComposing` and keyCode 229 are left alone; the event bubbles; a caller's `onKeyDown` is called once. `form-enter-keydown.spec.tsx`: in a form with a `Select`, Ctrl/Cmd+Enter submits and plain Enter does not. The existing native-select case is unedited and green. | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| F1 | non-blocking | Correctness (manual) | tests.md → Manual check | The browser check (spec "Manual check" 1–4) is `not met`. The owner's 2026-12-06 observation gives no browser versions, so it does not count as evidence. jsdom proves only the key handling (R5, R6). | The human makes the check before accepting (below). US-03-15-ops re-runs it (GF-7, GL-4). |
| F2 | non-blocking | Correctness (spec vs code) | `components/ui/select.tsx:22-25` | The spec says to skip `openSelectOnEnter` when the caller has already called `preventDefault()`. Plan → Decisions → Composition drops that clause, and the code always runs the helper. It is design text, not an AC, and no caller passes `onKeyDown` (R2). | None now. If a later caller needs to opt out, that story decides how. |
| F3 | non-blocking | Correctness (open point) | `lib/utils/select-enter-keydown.ts` | Nothing guards against an Enter pressed in an open list reaching the closed select and reopening it in Chrome or Firefox. Safari cannot reopen the list, because `showPicker` opens nothing there. The plan leaves this to manual step 2. | Check it in step 2 below. If a browser reopens the list, the owner chooses between a guard and an amendment to D-03-37. |
| F4 | non-blocking | Readability | `lib/utils/select-enter-keydown.ts:3,11` | `IME_PROCESS_KEY` and the composition guard repeat the code in `form-enter-keydown.ts`. It is two lines. | Optional: share an `isImeEnter(event)` helper in `lib/utils` if a third handler needs it. |
| F5 | non-blocking | Readability | `lib/utils/select-enter-keydown.spec.ts:1-25` | This spec builds its DOM with `createElement` in a `.ts` file. Other rendering specs use `.tsx` and JSX. | Optional: convert it in a later story. It is a test file, so this story cannot change it. |

- **Boundaries and security:** no BFF, session, cookie, request or data change.
- **Styles (09) and strings:** no string, token, class or style added.
- **`'use client'` on `Select`:** both callers are Client Components, the build passes, and the cited doc `01-app/01-getting-started/05-server-and-client-components.md` exists.
- **Patterns (plan rows 01, 04, 08, 09, 09a, 10a, 12):** they hold in the diff. The helper is in `lib/utils/` for a `components/ui` primitive (08). Nothing is memoized (01). `onChange` / `handleSelect` are untouched (04).
- **D-03-40:** no browser sniffing.
- **Scope:** only plan rows 1–7 changed, all in `apps/web`.

## Promote

- **P1**: `apps/web/docs/patterns/10a-form-primitives.md` (D-03-37 Promote, with the Safari limitation D-03-40 requires):
  - In the `handleFormEnterKeyDown` bullet, replace "A textarea, `select`, button, link and IME composition keep Enter." with "A textarea, button, link and IME composition keep Enter."
  - Add this bullet after it: "- Enter, Shift+Enter and Alt+Enter on a closed `Select` never submit (D-03-37). `Select` runs its caller's `onKeyDown`, then `openSelectOnEnter` (`lib/utils`). The helper calls `preventDefault()`, then `showPicker()` when it exists. It skips the call on a repeat and swallows any error. Ctrl/Cmd+Enter falls through to `handleFormEnterKeyDown`. Safari opens no native select by script, so there the list stays closed and Space or the Arrow keys open it (D-03-40). A spec stubs `showPicker` on `HTMLSelectElement.prototype`. (US-00-21-web)"
  - At the end of the `Select` line in the fields list, add: "Enter opens it, except in Safari (see the Enter rule)."
  - Index line: unchanged. Module map: no change, because no feature or module was added.

## For the human

**Before accepting** (F1; spec "Manual check"): on the dev server, check the Create Goal Project select (opened from the Goals List) and the Status, Project and Priority filters. Use current Chrome, Firefox and Safari.

1. Focus the closed select. Press Enter, then Escape.
   - Chrome and Firefox: the list opens.
   - Safari: the list stays closed.
   - All three: nothing is submitted, the URL does not change, and focus stays on the select.
   - Repeat with Shift+Enter and Alt+Enter. Hold Enter: the list does not reopen.
2. Open the list (Enter in Chrome and Firefox; Space or Arrow Down in Safari). Choose an option with the Arrow keys and Enter, or Space.
   - The select takes the option, the list closes and stays closed (F3), and focus stays.
   - On a filter, the URL and the list change.
3. On the Create Goal select, Ctrl+Enter (Cmd+Enter on macOS) submits the form.
4. Record each browser's version and whether the list opened. The expected result is yes, yes, no. A submit or a focus move anywhere is a failure.

Also:

- The design README → Foundations → Forms rewrite (D-03-37 Promote, naming the Safari limitation per D-03-40) is applied at acceptance next to P1.
- After acceptance, D-03-40 calls for a backlog amend that adds the non-native `Select` story.
- To look at in the diff: `components/ui/select.tsx` (the composed `onKeyDown` comes after `{...props}`) and the 24-line helper.
- Follow-up: US-03-15-ops rewrites runbook GF-7 ("does not submit") and re-runs GL-4 and GL-5.
