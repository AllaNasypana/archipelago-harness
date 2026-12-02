---
artifact_type: implementation_plan
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T21:30:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/spec-review.md, version: 1 }
---

# US-00-20-web — Plan

## Approach

A locale switch builds a new `[locale]` tree, so nothing focuses the control the user used (spec →
Cause). `useLocaleToggle.select` records which control kind and which target locale it used, just
before `router.push`. The new `LocaleToggle` / `LocaleMenu` instance calls `useLocaleFocus(kind)`,
which on mount takes the mark if kind and locale match and focuses its own button. The fix lives in
`features/i18n`; the leave guard, `restoreFocus` and `useDropdownMenu` are untouched, so Stay (no
`select`, no mark) and Discard (`isFocusKept`) need no change (AC-4, AC-5). A test harness remounts
the tree per locale, so the red run reproduces the browser cause.

## Changes

Order: types → utils → hooks → components → tests. All paths under `apps/web/src/`.

| #   | File (create / modify)                                      | What and why                                                                                                                                                                                                                                                                                                                                                                              | AC   |
| --- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| 1   | `features/i18n/types.ts` (modify)                           | Add `LocaleControl = 'toggle' \| 'menu'` and `LocaleFocusTarget = { kind: LocaleControl; locale: Locale }`.                                                                                                                                                                                                                                                                               | 1-4  |
| 2   | `features/i18n/utils/pending-locale-focus.ts` (create)      | Client-side browser helper (spec-review F4), one module variable. `markLocaleFocus(target: LocaleFocusTarget): void` overwrites; `takeLocaleFocus(target: LocaleFocusTarget): boolean` is true once on kind and locale match, then clears, else false and keeps; `clearLocaleFocus(): void`. Written only in the `select` handler, read only in an effect, never during render (ADR-003). | 1-5  |
| 3   | `features/i18n/hooks/use-locale-focus.ts` (create)          | `useLocaleFocus(kind: LocaleControl): RefObject<HTMLButtonElement \| null>`. `useRef` plus `useMountEffect` (`@/hooks/use-mount-effect`): if `takeLocaleFocus({ kind, locale })` then `ref.current?.focus()`; locale from `useI18n()`. No memoization (01-react-compiler).                                                                                                                | 1-4  |
| 4   | `features/i18n/hooks/use-locale-toggle.ts` (modify)         | `useLocaleToggle(kind: LocaleControl)`. `select` calls `markLocaleFocus({ kind, locale: next })` after the cookie, just before `router.push`. Return adds `focusRef` from `useLocaleFocus(kind)`. `request` / `handleSelect` unchanged.                                                                                                                                                   | 1-5  |
| 5   | `features/i18n/components/locale-toggle.tsx` (modify)       | `useLocaleToggle('toggle')`; `ref={option.isActive ? focusRef : undefined}` on the option buttons.                                                                                                                                                                                                                                                                                        | 3, 4 |
| 6   | `features/i18n/components/locale-menu.tsx` (modify)         | `useLocaleToggle('menu')`; `ref={focusRef}` on the trigger `Button` (React 19 `ref` prop; Radix `Slot` merges it).                                                                                                                                                                                                                                                                        | 1, 2 |
| 7   | `src/test/locale-switch-harness.tsx` (create, test support) | `LocaleSwitchHarness({ initialLocale, children })`: state `locale`; renders each visited locale in React `<Activity mode>` (visible only for the current one), each inside its own `TestProviders` (with `LeaveGuardProvider`) and its own `LocaleToggle` + `LocaleMenu` and `children`. Exposes `switchTo(locale)` (in `act`) for the spec's `push` mock.                                | 1-5  |
| 8   | Existing i18n specs (modify)                                | `use-locale-toggle.spec.tsx`, `locale-toggle.spec.tsx`, `locale-menu.spec.tsx`: pass the `kind` argument and add the new cases (matrix). No assertion weakened.                                                                                                                                                                                                                           | 1-5  |

## Impact

- `useLocaleToggle` gains a required argument; its only callers are `LocaleToggle` and `LocaleMenu`
  (also on the auth pages, same code path, no AC; clarification C3).
- Both header instances stay mounted; kind and locale matching keep the CSS-hidden one from consuming.
- Unchanged and must stay green: `use-leave-guard-state.spec.tsx` (including "does not pull focus
  back to the old origin or the title", D-02-25), `use-dropdown-menu`, strings `en` / `uk`.
- No BFF, api, cookie or session effect; `setLocaleCookie` stays awaited before the mark.

## Migration

None.

## Decisions

| Decision                                                   | Why                                                                                                                                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Module-level mark, not context, storage or URL state       | The mark must outlive the old tree; context lives in the tree that is replaced. One variable, written in a handler and read in an effect, is the simplest carrier (spec F4).                                                         |
| Focus on mount of the new instance, not in the leave guard | Leaves Stay and Discard untouched (spec → Behavior rules). `useMountEffect` re-runs when `<Activity>` reveals a cached tree, so a switch back to a visited locale is covered (F2).                                                   |
| No `tabindex`, no new library, no Next config              | Spec → Out of scope. No new Next API: `router.push` stays; the Activity and `bfcacheId` facts are cited in the spec from `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md` and `.../04-functions/use-router.md`. |
| Harness uses React `<Activity>` (React 19.3 export)        | Mimics the router's hidden old tree; a keyed `Fragment` alone tests only a fresh mount (F2).                                                                                                                                         |

No ADR is needed; no project-wide convention is introduced. Promotion at acceptance is limited to the
D-03-10 sentence in 09a → Keyboard (spec-review F6); the orchestrator writes the README line.

## AC → test matrix

Level: unit / component (jsdom, ADR-001). `next/navigation` and `setLocaleCookie` mocked; the `push`
mock calls the harness `switchTo`. Radix menu cases follow 12-tests (`pointerEventsCheck: 0`,
`waitFor` for focus). Red proof: on today's code the chosen control of the new-locale tree is not
focused (F1); if a spec passes before the fix, send it back (spec Open points A1).

| AC  | Test level | Test file (`apps/web/src/`)                                                                                | Cases                                                                                                                                                                                          |
| --- | ---------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | component  | `features/i18n/components/locale-menu.spec.tsx`                                                            | `en`: open, ArrowDown to УКР, Enter → menu closed, page `uk`, "Мова: УКР" focused, toggle buttons not focused                                                                                  |
| 2   | component  | same                                                                                                       | `uk`: open, Space on EN → "Language: EN" focused; then switch back to an already visited locale (Activity reveal) → trigger focused again                                                      |
| 3   | component  | `features/i18n/components/locale-toggle.spec.tsx`                                                          | Enter on УКР → the `aria-pressed="true"` button focused; Space on EN (visited locale, reveal) → same; menu trigger not focused                                                                 |
| 4   | component  | same, real `LeaveGuardProvider` inside each locale tree, form armed with `useUnsavedChangesGuard(true, …)` | УКР, Discard → dialog closed, locale switched, chosen option focused (`waitFor`, past `LEAVE_FALLBACK_MS`), not `h1`                                                                           |
| 5   | component  | same; existing `hooks/use-leave-guard-state.spec.tsx`                                                      | УКР, Stay on Page → focus on the toggle origin, `markLocaleFocus` not called; after a completed switch `activeElement` is neither `h1` nor `body` (end state, F5); regression spec stays green |
| 1-5 | unit       | `features/i18n/utils/pending-locale-focus.spec.ts`                                                         | take once then false; wrong kind keeps the mark; wrong locale keeps the mark; overwrite by a later mark; `clearLocaleFocus` empties; take with nothing marked → false                          |
| 1-5 | hook       | `features/i18n/hooks/use-locale-toggle.spec.tsx`                                                           | `select` marks `{ kind, locale: next }` before `push` (call order); no mark and no push for the active locale; kind `'menu'` and `'toggle'` each mark their own kind                           |
| 1-4 | hook       | `features/i18n/hooks/use-locale-focus.spec.tsx`                                                            | marked match → ref element focused on mount; other kind or locale → not focused, mark kept; no mark → not focused                                                                              |
| 1-5 | manual     | `tests.md` rows (recorded `not met`)                                                                       | M-4, M-5, M-9, D-7c of `docs/runbooks/keyboard-verification.md` in Chrome, Firefox, Safari-on; evidence: pass line per browser; made by the human at HUMAN_ACCEPTANCE (D-03-09 (6))            |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint`,
  `typecheck`, `test`; `pnpm format:check`.
- `pnpm --filter @archipelago/web test -- src/features/i18n src/hooks/use-leave-guard-state.spec.tsx`
  for the touched area; `pnpm build` before a PR.
