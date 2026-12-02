---
artifact_type: review
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T21:01:07Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-20-web — Review

## Verdict

PASS. Every check passes, AC-1…AC-5 each have a passing jsdom spec that reproduces the cause the
spec names (a new `[locale]` tree, the old one hidden by `<Activity>`), the diff follows the plan
and the test files are byte-identical to `tests.md`. The browser re-run of M-4, M-5, M-9 and D-7c
is still open and is for the human (F1).

## Checks

Base commit `d799840`. The diff covers the working tree and untracked files.

| Command                                          | Exit | Result                                                                                                                                                               |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | services up                                                                                                                                                          |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                                                                                            |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                                                                                            |
| `pnpm format:check`                              | 0    | "All matched files use Prettier code style!"                                                                                                                         |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; api 1505 tests (82 files), web 4210 tests (281 files); web lint 0 errors, 2 warnings in untouched files (`edit-project.spec.tsx`, `priority-field.tsx`) |
| `pnpm --filter @archipelago/web test:int`        | 0    | 12 files, 260 tests passed                                                                                                                                           |

## AC coverage

| AC                  | Test (`apps/web/src/features/i18n/`)                                                                                                                                                    | Passing  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| AC-1                | `components/locale-menu.spec.tsx` "focuses the languages menu button of the new page after Enter on УКР": menu closed, `aria-expanded="false"`, "Мова: УКР" focused, toggle not focused | yes      |
| AC-2                | same file, "…after Space on EN in uk, then again on a revisited locale": "Language: EN" focused, then the revealed `uk` tree                                                            | yes      |
| AC-3                | `components/locale-toggle.spec.tsx` "focuses the chosen option after Enter on УКР, then Space on EN": the `aria-pressed` option focused each time, menu trigger not focused             | yes      |
| AC-4                | same file, "…not the title or the body, after Discard Changes": real `LeaveGuardProvider` + `useUnsavedChangesGuard`; dialog closed, `onDiscard` once, chosen option focused, not `h1`  | yes      |
| AC-5                | same file, "returns the focus to the toggle on Stay on Page and marks nothing"; `body` / `h1` asserts in the AC-1…AC-4 specs; `hooks/use-leave-guard-state.spec.tsx` unchanged, green   | yes      |
| —                   | `utils/pending-locale-focus.spec.ts` (6), `hooks/use-locale-focus.spec.tsx` (4), `hooks/use-locale-toggle.spec.tsx` (mark after cookie, before push; cookie fails; active locale)       | yes      |
| M-4, M-5, M-9, D-7c | manual, `tests.md` → Manual checks: no evidence (F1)                                                                                                                                    | not made |

Test repairs: the SHA-256 of all six files in `tests.md` → Test file hashes match the working
tree, and `implementation.md` → Test repairs lists none. The red run in `tests.md` failed on
focus assertions, not on missing modules. TEST_FIRST says the harness made those specs fail on
the code before the fix.

## Findings

| #   | Severity     | Part        | File:line                                         | Finding                                                                                                                                                                                                                         | Fix                                                              |
| --- | ------------ | ----------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| F1  | non-blocking | Correctness | `tests.md` → Manual checks                        | M-4, M-5, M-9 and D-7c (`browser-only`, D-03-09 (6)) have no evidence. The fix assumes the Next router remounts the `[locale]` tree on a push (spec → Cause 2). Only a real browser can confirm that. The specs cover the logic | The human runs them before accepting (For the human)             |
| F2  | non-blocking | Patterns    | `apps/web/docs/patterns/08-file-roles.md` example | The `features/i18n` example still calls `useLocaleToggle()` with no argument; it now takes the `LocaleControl` kind. The example no longer matches the code                                                                     | P2                                                               |
| F3  | non-blocking | Correctness | `features/i18n/utils/pending-locale-focus.ts:4`   | If a push never mounts a matching control, the mark stays in module state. A later mount of that kind and locale would take the focus. This is accepted in spec → Behavior rules and the next switch overwrites it. Low risk    | None now; revisit only if the browser re-run shows a stray focus |

Checked with nothing found:

- **Boundaries and security:** no BFF route, cookie, session or api change; `setLocaleCookie` is still awaited before the mark and the push.
- **08 File roles:** components only add a `ref`; state and effects live in hooks; the browser helper is in `utils/`; the new types are in `types.ts`; the harness imports `@/features/i18n` through its `index.ts`; the one-time effect uses `useMountEffect`.
- **01 React Compiler:** no memoization; the ref is read only in the effect and the mark is written only in the handler.
- **09a:** no `tabindex` and no new classes.
- **10 Localization:** no new strings.
- **13 Browser navigation:** `router.push` is unchanged.
- **Framework:** no new Next API. The doc paths cited in the spec exist: `01-app/02-guides/preserving-ui-state.md`, `03-api-reference/04-functions/use-router.md` → `bfcacheId`, `client/components/router-reducer/is-navigating-to-new-root-layout.js`. `ref` on `Button` reaches the `<button>` through the props spread (React 19), and the Radix `Slot` merges it.
- **Scope:** `features/i18n` and `src/test` only. The leave guard, `restoreFocus` and `useDropdownMenu` are unchanged.

## Promote

- **P1** — `apps/web/docs/patterns/09a-interactive-elements.md` → the "Keyboard (WCAG 2.1.1, 2.4.3,
  2.4.11)" bullet. Append (D-03-10 Promote, verbatim):
  "After a locale switch the focus stays on the language control (D-03-10). Default Safari skips
  links and buttons on Tab (Option+Tab reaches them): never add `tabindex` to make up for it."
  The index needs no new entry.
- **P2** — `apps/web/docs/patterns/08-file-roles.md` → the "Example — `features/i18n`" block. Replace
  `const { label, options, handleSelect } = useLocaleToggle();` with
  `const { label, options, handleSelect } = useLocaleToggle('toggle');`. This edits an existing
  example and adds no rule.
- Module map: no change. The `i18n` row already covers the toggle and the menu.
- The design README sentence (App shell, Header menus; D-03-10 Promote) is the orchestrator's to
  write at acceptance, because stories never write `docs/design/`.

## For the human

**Before accepting:** run `docs/runbooks/keyboard-verification.md` rows M-4, M-5, M-9 and D-7c in
Chrome, Firefox and Safari with Tab-to-links on. Use the Dashboard at 320 and 360 px and Edit
Project at 1280 px.

- M-4: at 320 px in `en`, open the languages menu, press ArrowDown to УКР and press Enter. Expect
  the page in `uk` and the focus on "Мова: УКР".
- M-5: at 320 px in `uk`, open the menu and press Space on EN. Expect the focus on "Language: EN".
- M-9: from 360 px, press Enter on УКР and then Space on EN. After each switch, expect the focus on
  the chosen option.
- D-7c: at 1280 px, change the Edit Project form, choose the other language and press Discard
  Changes. Expect the locale to change, the edits to be dropped and the focus on the chosen toggle
  option, not on the title or the body.

Record the pass line for each browser. If any row still loses the focus, the spec's cause is
wrong for that browser and the story goes back (spec → Open points).

- **What to look at:** the code change is small. `use-locale-toggle.ts` marks the control after the
  cookie and before `router.push`, `use-locale-focus.ts` takes the mark when the new control mounts,
  and both components only add a `ref`. The harness `src/test/locale-switch-harness.tsx` is new test
  support: it stubs `focus()` on hidden trees and blurs a hidden focused element, as a browser
  does.
- **Residual risk:** F3. The auth-page toggle uses the same code path and has no test of its own
  (C3).
