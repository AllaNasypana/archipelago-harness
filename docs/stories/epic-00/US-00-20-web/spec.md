---
artifact_type: specification
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T21:10:00Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/clarification.md, version: 1 }
---

# US-00-20-web — Keep the focus on the language control after a locale switch

## Summary

After a locale switch from the header the page is rendered by a new tree, so the control that held
the focus is gone and nothing focuses its counterpart. The feature remembers which control was
used and the new tree focuses the same control on mount. One cause, one fix in `features/i18n`;
the leave guard is unchanged.

## Cause (named before the fix)

Evidence is from code and Next docs; the browser symptom is the US-00-18-ops "Not met" list
(R1: focus lost, not on the title). Real-browser confirmation is the manual re-run (C2).

1. The root layout is the dynamic `[locale]` segment (`app/[locale]/layout.tsx`); `AppHeader`,
   `LocaleToggle` and `LocaleMenu` sit under it. `/en/…` → `/uk/…` is a soft navigation, not a full
   load (`node_modules/next/dist/client/components/router-reducer/is-navigating-to-new-root-layout.js`,
   param values ignored; R10).
2. The segment is created afresh by that push, so the whole subtree is a new set of instances; the
   old tree is kept hidden (`display: none`, React `<Activity>`) per
   `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md` (`cacheComponents: true`),
   and `useRouter().bfcacheId` changes with a fresh segment
   (`.../03-api-reference/04-functions/use-router.md` → `bfcacheId`). A hidden element cannot keep
   the focus, so `document.activeElement` becomes `body`.
3. `useLocaleToggle.select` ends with `router.push(...)` and handles no focus (existing code, context
   table). The new `LocaleToggle` / `LocaleMenu` mount unfocused.
4. One cause for M-4, M-5, M-9 and D-7c: D-7c only adds the Unsaved Changes dialog before the same
   `select`. Discard sets `isFocusKept`, so the dialog's close does not restore focus or land on the
   title (`use-leave-guard-state.ts`); the focus is then lost by the switch itself. The leave guard
   is not the cause and is not changed.

## Acceptance criteria

- **AC-1** Given the languages menu (320–359 px) in `en`, when I open it, move to УКР and press
  Enter, then the menu closes, the page is in `uk` and the focus is on the languages menu button
  of the new page (named "Мова: УКР"). _(D-03-10, NFR-005, FR-045 D38; runbook M-4)_
- **AC-2** Given the languages menu in `uk`, when I open it and press Space on EN, then the page
  is in `en` and the focus is on the languages menu button ("Language: EN"). _(D-03-10; runbook M-5)_
- **AC-3** Given the EN / УКР toggle (from 360 px), when I press Enter or Space on УКР and then on
  EN, then the locale switches each time and the focus is on the chosen option (the one with
  `aria-pressed="true"` in the new locale). _(D-03-10, NFR-005, FR-045 D34; runbook M-9)_
- **AC-4** Given a changed form and the toggle, when I choose the other language and press
  Discard Changes, then the locale changes, the edits are dropped and the focus is on the chosen
  toggle option, not on the page title or the body. _(D-03-10, FR-050, D-02-23…25; runbook D-7c)_
- **AC-5** Given a locale switch from the header, then the focus never lands on the page title or
  the body; Stay on Page still returns the focus to the toggle, unchanged. _(D-03-10, NFR-005,
  D-02-24; runbook D-6c)_

Auth pages: the same `LocaleToggle` and the same hook give the same behavior; no AC, no test of
their own (C3).

## Out of scope

- Playwright / automated browser tests (D-03-01 item 6; EPIC-11). Real focus after a real
  navigation is `browser-only` (D-03-09 (6), C2).
- Changes to the leave guard, `restoreFocus`, `useDropdownMenu`, the runbook, the design README
  text (the orchestrator promotes it at acceptance), strings, mockups (R6, R7).
- A `tabindex` to compensate for Safari's Tab (D-03-10 Promote).
- Context quotes not acted on, by design: FR-045 (menu keys, Escape, Tab) and NFR-005 dialogs
  are unchanged and covered by existing specs; D-03-01 item 1 is delivered (US-00-13-web).

## Design — web

### Route

No route or file convention changes. Existing client code only: `router.push` from
`next/navigation` in `useLocaleToggle` stays. The Next facts above are cited in Cause.

### Components

Files by role (08-file-roles); `features/i18n` only.

| File                                              | Change                                                                                                                                                                                                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils/pending-locale-focus.ts` (new)             | Module state, pure: `markLocaleFocus(target: LocaleFocusTarget): void`; `takeLocaleFocus(target: LocaleFocusTarget): boolean` (true once when kind and locale match, then clears; else false and keeps it); `clearLocaleFocus(): void` for specs. No React    |
| `hooks/use-locale-focus.ts` (new)                 | `useLocaleFocus(kind: LocaleControl): RefObject<HTMLButtonElement \| null>`; `useMountEffect` (`@/hooks`): if `takeLocaleFocus({ kind, locale: current })` then `ref.current?.focus()`. Locale from `useI18n()`                                               |
| `hooks/use-locale-toggle.ts`                      | Signature `useLocaleToggle(kind: LocaleControl)`; `select` calls `markLocaleFocus({ kind, locale: next })` after the cookie and just before `router.push`; returns `focusRef` from `useLocaleFocus(kind)`. `request`/`handleSelect` unchanged (AC-5, D-02-24) |
| `components/locale-toggle.tsx`                    | `useLocaleToggle('toggle')`; `ref={option.isActive ? focusRef : undefined}` on the option buttons                                                                                                                                                             |
| `components/locale-menu.tsx`                      | `useLocaleToggle('menu')`; `ref={focusRef}` on the trigger `Button` (React 19 `ref` prop; the Radix `Slot` merges it)                                                                                                                                         |
| `types.ts`                                        | `LocaleControl = 'toggle' \| 'menu'`; `LocaleFocusTarget = { kind: LocaleControl; locale: Locale }`                                                                                                                                                           |
| `src/test/locale-switch-harness.tsx` (new, tests) | See Tests                                                                                                                                                                                                                                                     |

Behavior rules:

- The kind is the control the user used, so only that instance takes the focus: at 320–359 px the
  menu (the toggle is CSS-hidden and cannot take focus), from 360 px the toggle. Both instances are
  mounted in `AppHeader`; matching on kind and target locale keeps the other from consuming.
- The target is the new locale, so a hidden old-locale tree re-shown by `<Activity>` (old locale)
  never consumes it.
- Toggle: the focus goes to the option whose locale is the new one, i.e. the `isActive` button of
  the new tree. Menu: the trigger button, closed, named in the new locale.
- No `tabindex`, no manual memoization, refs read only in the effect (ADR-003, 01-react-compiler).
- If the push fails or never mounts a control, the mark stays until a control of that kind and
  locale mounts or another switch overwrites it; it never focuses a different control or locale.
- Focus is set by the instance itself on mount, not by the leave guard, so Stay (no `select`, no
  mark) is untouched (AC-5) and Discard needs no change (AC-4): `isFocusKept` still keeps the
  dialog from restoring focus.

### Form

None.

### UI states

No visible change. Only the focus target after a switch. Menu closed, toggle `aria-pressed` and
the `lang` attributes as today.

### Design

No mockup panel; header controls unchanged (design README → App shell, Header menus). Corrections:
none. No new token or class.

### Strings

None. `en` and `uk` unchanged.

### BFF and data

No BFF route, api call or session effect. `setLocaleCookie` (Server Function) is awaited before
the mark and the push, as today.

### Accessibility

- Keyboard path: unchanged opening and choosing (FR-045 D38; D34); after the choice the focus is
  on the language control of the new page, so the next Tab continues from there (WCAG 2.4.3).
- The new-locale accessible names ("Мова: УКР") are announced because the focused control is the
  same control with a new name; state is `aria-pressed`, not color alone.
- 360 px (BRD D9): header unchanged.
- `browser-only` rows (manual): M-4, M-5, M-9, D-7c in Chrome, Firefox, Safari-on at
  HUMAN_ACCEPTANCE (D-03-09 (6); runbook already expects D-03-10).

## Tests (for the plan's AC → test matrix)

All jsdom (ADR-001; 12-tests "Keyboard rules"); `next/navigation` mocked, `setLocaleCookie` mocked,
Radix menu specs follow 12-tests (`pointerEventsCheck: 0`, `waitFor` for focus).

- **Harness** `src/test/locale-switch-harness.tsx`: renders `AppHeader`-like content (both
  `LocaleToggle` and `LocaleMenu`, no CSS hiding) under `I18nProvider` for a state `locale`, inside
  `<Fragment key={locale}>`, so a locale change gives new instances as the router does. The old tree
  may be kept as a hidden sibling to mimic `<Activity>`. The spec's `push` mock calls its
  `switchTo(locale)` (in `act`) from the pushed path. This is the mechanism named in Cause; a spec
  that only checks `push` is not proof (C1).
- **Red proof (TEST_FIRST):** on today's code `document.activeElement` is `body` after the switch,
  so AC-1…AC-4 specs fail for the reason the browser does. A passing spec on today's build is a
  defect of the spec.

| AC   | Spec (file next to the code)                                                                                                           | Asserts                                                                                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | `locale-menu.spec.tsx` with the harness: open, ArrowDown to УКР, Enter                                                                 | menu closed; page `uk`; `getByRole('button', { name: 'Мова: УКР' })` focused (`waitFor`); toggle buttons not focused               |
| AC-2 | same file: harness in `uk`, open, Space on EN                                                                                          | `Language: EN` button focused                                                                                                      |
| AC-3 | `locale-toggle.spec.tsx` with the harness: Enter on УКР, then Space on EN                                                              | after each switch the button of the chosen locale (`aria-pressed="true"`) is focused; menu trigger not focused                     |
| AC-4 | `locale-toggle.spec.tsx` with the real `LeaveGuardProvider` and a form armed by `useUnsavedChangesGuard(true, …)`: УКР, Discard        | dialog closed; locale switched; chosen toggle button focused (`waitFor`, past `LEAVE_FALLBACK_MS` if needed); not `h1`, not `body` |
| AC-5 | same spec: УКР, Stay on Page; existing `use-leave-guard-state.spec.tsx` "returns focus to the control that started the exit"           | focus on the toggle origin; no `markLocaleFocus` call on Stay; focus never on `h1` or `body` after a completed switch              |
| —    | `utils/pending-locale-focus.spec.ts`; `hooks/use-locale-toggle.spec.tsx` (kind argument, mark before push, none for the active locale) | take once, kind and locale must match, other target keeps the mark; `select` marks then pushes                                     |
| —    | regression, unchanged: `use-leave-guard-state.spec.tsx` "does not pull focus back to the old origin or the title after that close"     | stays green (D-02-25)                                                                                                              |

Existing `locale-toggle.spec.tsx`, `locale-menu.spec.tsx`, `use-locale-toggle.spec.tsx` that call
`useLocaleToggle()` or render the components are updated for the `kind` argument only; no assertion
is weakened.

Manual checks (recorded as `not met` in `tests.md` until made, stage-contract → Manual checks):
M-4, M-5, M-9, D-7c of `docs/runbooks/keyboard-verification.md`, in Chrome, Firefox and Safari-on,
exact steps from the runbook; evidence: the pass line per browser.

## Open points

- A1 (clarification): the cause is reproduced in jsdom by the remount harness. If TEST_FIRST finds
  the specs pass on today's code, that is a blocking finding back to CLARIFICATION, not a weaker
  red run.
- The cause rests on the Next docs and code reading; if the manual re-run shows the focus still
  lost with the fix (for example a transition that mounts the control before the old tree hides),
  the fix is revisited at REVIEW or HUMAN_ACCEPTANCE, not guessed now.
- Promote at HUMAN_ACCEPTANCE (D-03-10 Promote): one sentence in
  `apps/web/docs/patterns/09a-interactive-elements.md` → Keyboard, and the "remember the control,
  focus it on mount of the new tree" mechanism in `10-localization.md` or the same topic; the
  README sentence is the orchestrator's.
