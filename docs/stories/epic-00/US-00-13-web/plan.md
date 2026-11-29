---
artifact_type: implementation_plan
story: US-00-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-29T20:45:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-13-web/spec-review.md, version: 3 }
---

# US-00-13-web — Plan

Paths are under `apps/web/` unless absolute from the repo root.

## Approach

One `components/ui/dropdown-menu.tsx` primitive wraps `@radix-ui/react-dropdown-menu` (modal, like
the built `Dialog`). Its logic (open state, trigger ref, pending close action, open-focus and Tab
handlers) is one hook, `use-dropdown-menu.ts`, shared with the parts by context (`use(Context)`,
§5). `ProfileMenu` and the new `LocaleMenu` are plain consumers. `ProfileMenu` takes `onLogOut`; a
client `ShellProfileMenu` in `features/auth` owns the one `useLogOut()` and stays mounted above the
Radix Root, so the lock and toast survive every close. `LocaleMenu` reuses `useLocaleToggle` (two
additive returns). The header gets the `xs` breakpoint, narrow paddings and `shrink-0` as classes
only. No api, BFF, cookie, Prisma or route change.

## Changes

Order: dependency, tokens/strings, utils, hook, primitive, consumers, composition.

| # | File | What and why | AC |
|---|------|--------------|----|
| 1 | `package.json` (modify), `pnpm-lock.yaml` (regenerate) | `pnpm --filter @archipelago/web add -E @radix-ui/react-dropdown-menu@2.2.1`: exact like the other `@radix-ui/*`; the version the spec verified. Lockfile by pnpm only. | 1,3 |
| 2 | `src/styles/theme.css` | `--breakpoint-xs: 22.5rem` (README); no other token. | 3,5 |
| 3 | `src/styles/theme.spec.ts` | Add pair `['accent-foreground', 'primary-soft', 4.5]`. | 3 |
| 4 | `src/features/i18n/messages/{en,uk}.json` | `localeToggle.menu` (spec Strings), both files. | 3 |
| 5 | `src/lib/utils/adjacent-tabbable.ts` (create) | `adjacentTabbable(from: HTMLElement, direction: 'next' \| 'previous'): HTMLElement \| null`: next/previous tabbable in document order (visible, enabled, `tabindex` ≥ 0); `null` at the ends. | 1 |
| 6 | `src/hooks/use-dropdown-menu.ts` (create) | `useDropdownMenu()` → `{ open, onOpenChange, triggerRef, choose(run), handleOpenAutoFocus, handleKeyDown, handleCloseAutoFocus }`; spec rules 1–4; pending action in a ref, cleared by every `onCloseAutoFocus`. No feature import. | 1,4 |
| 7 | `src/components/ui/dropdown-menu.tsx` (create) | Parts per spec "Primitive parts" (Root, Trigger, Content, Label, Item with `variant`/`onChoose`, RadioGroup, RadioItem with `Check`, Separator); one context typed by the hook's return; styles per §9a; precedent `tooltip.tsx`. | 1–4 |
| 8 | `src/features/i18n/hooks/use-locale-toggle.ts` | Additive: also return `activeLabel` and `menuName` (spec Components). `handleSelect` unchanged. | 3,4 |
| 9 | `src/features/i18n/components/locale-menu.tsx` (create) | `LocaleMenu()`: one `useLocaleToggle()` call; trigger and radio group per spec. | 3,4 |
| 10 | `src/features/i18n/index.ts` | Export `LocaleMenu`. | 3 |
| 11 | `src/components/layout/profile-menu.tsx` | `ProfileMenu({ fullName, onLogOut }: ProfileMenuProps)`, `ProfileMenuProps = { fullName: string \| null; onLogOut: () => void }`; per spec Components; `px-0 sm:px-1`. | 2,4,5 |
| 12 | `src/hooks/use-profile-menu.ts` (delete) | Radix replaces it. | 1 |
| 13 | `src/features/auth/components/shell-profile-menu.tsx` (create) | `ShellProfileMenu({ fullName }: { fullName: string \| null })`: one `useLogOut()`, renders `ProfileMenu` with `onLogOut={handleLogOut}`; no `isPending` (C5). | 2,4 |
| 14 | `src/features/auth/components/shell-profile.tsx` | Render `ShellProfileMenu`. | 2 |
| 15 | `src/features/auth/components/log-out-button.tsx` + spec (delete) | Replaced by the menu item; cases move to `shell-profile-menu.spec.tsx`. | 4 |
| 16 | `src/features/auth/index.ts` | `LogOutButton` → `ShellProfileMenu`. | 2 |
| 17 | `src/app/[locale]/(protected)/layout.tsx` | Suspense fallback `<ShellProfileMenu fullName={null} />`; drop the `ProfileMenu`/`LogOutButton` imports. | 2 |
| 18 | `src/components/layout/app-header.tsx` | `px-2 sm:px-4`; toggle in `hidden xs:flex`, `LocaleMenu` in `xs:hidden`; import from `@/features/i18n` (§8 exception widened: Promote). | 3,5 |
| 19 | `src/components/layout/brand-link.tsx` | Link class `px-1 sm:px-2` via `cn`. | 5 |
| 20 | `src/components/layout/nav-drawer.tsx` | Menu button `shrink-0`. | 5 |
| 21 | `src/test/setup.ts` (only if needed) | jsdom stubs (`hasPointerCapture`, `scrollIntoView`) next to `ResizeObserver`, only what a failing spec proves. | 1 |
| 22 | Specs `layout.spec.tsx`, `shell-profile.spec.tsx`, `create-project-form.spec.tsx`, `edit-project-form.spec.tsx` | `LogOutButton` / `ProfileMenu logOut` → `ShellProfileMenu`; the Log out click becomes open menu, then `menuitem` "Log out". | 2,4 |

## Impact

- `ProfileMenu` props change (`logOut` slot → `onLogOut`); both call sites (rows 14, 17) change.
  `LogOutButton` and `useProfileMenu` go; no other importer (grep: layout, shell-profile, two
  project form specs).
- Unchanged: `useLogOut`, the leave guard, `setLocaleCookie` + `router.push`, `LocaleToggle` from
  360 px, sidebar, nav drawer behavior, `auth-layout.tsx`, BFF routes, `postSignOut`.
- By design: a pending Log out shows nothing in the panel (C5); no `aria-controls` on the profile
  button; Tab no longer walks the options (D38).

## Migration

None (no `bff` schema change).

## Decisions

- **Dependency** `@radix-ui/react-dropdown-menu` 2.2.1, exact (D-03-01 item 1, R1; no ADR). Own
  menu rejected: focus, typeahead and roving are what Radix gives.
- **Modal menu** (Radix default): an outside click only dismisses (spec rule 3, F7).
- **One `onCloseAutoFocus`** reads the pending action; that is how the leave guard records the
  trigger as origin (C3, D-02-23). No timers of ours.
- **Hook + context**: §8 (one hook call per component), §5 `use(Context)`; no manual memoization
  (§1, ADR-003).
- **`--breakpoint-xs`** in `theme.css`, named by the README (no ADR). No `matchMedia`: both
  controls render, CSS shows one (R4).
- **Next.js:** no Next.js API, file convention or config flag is added.
- If the installed Radix menu is not 2.2.1, re-check spec rules 1–4.

## AC → test matrix

Vitest + Testing Library (ADR-001). Outside clicks use `userEvent.setup({ pointerEventsCheck: 0 })`;
focus after a close is asserted with `waitFor`. No api call, no mirrored rule: no shared vectors.

| AC | Level | Test file | Cases |
|----|-------|-----------|-------|
| 1 | unit | `src/lib/utils/adjacent-tabbable.spec.ts` | next/previous; skips disabled, `tabindex=-1`, hidden; none after last → null; none before first → null |
| 1 | component | `src/components/ui/dropdown-menu.spec.tsx` | open by Enter, Space, ArrowDown, click → first item focused; Up/Down stop at ends (no wrap); Home/End; typeahead "e", "l", "у" → УКР; Enter/Space choose; label not focusable nor matched; Escape → focus on trigger; outside click → closed, focus on trigger, `body` `pointer-events: none` while open; Tab → closed, focus on next tabbable after trigger; Shift+Tab → previous; none → trigger |
| 2 | component | `src/components/layout/profile-menu.spec.tsx` (rewrite) | button parts, `aria-haspopup`/`aria-expanded`; `fullName=null` → name `appShell.profile`, label only "Personal Workspace"; `role="menu"`, label, separator, one `menuitem` Log out (danger), no other option; `onLogOut` on choose; `uk` |
| 2 | component | `src/features/auth/components/shell-profile.spec.tsx` | renders `ShellProfileMenu` with the full name; `null` when the account is unreadable |
| 2 | unit | `src/app/[locale]/(protected)/layout.spec.tsx` | Suspense fallback is `ShellProfileMenu` `fullName={null}` around `ShellProfile` |
| 3 | component | `src/features/i18n/components/locale-menu.spec.tsx` | `en` "EN" / "Language: EN"; `uk` "УКР" / "Мова: УКР"; `menuitemradio` EN, УКР, current `aria-checked` + check; `lang`; choose other → cookie + push with search; choose current → closed, nothing called |
| 3 | unit | `src/features/i18n/hooks/use-locale-toggle.spec.tsx` | `activeLabel`, `menuName` per locale; old cases unchanged |
| 3,5 | component | `src/components/layout/app-header.spec.tsx` | both controls rendered; toggle in `.xs\:flex`, menu in `.xs\:hidden`; header `px-2 sm:px-4`; Menu button `shrink-0` |
| 3 | unit | `src/styles/theme.spec.ts` | pair ≥ 4.5; `--breakpoint-xs: 22.5rem` |
| 4 | component | `src/features/auth/components/shell-profile-menu.spec.tsx` | real `LeaveGuardProvider`, armed: choose Log out → menu closed, focus on button, dialog open, no request; Stay → button; Discard → `postSignOut` once; unarmed → at once; pending → reopen, choose → one call; failure → error toast, next choice → second call |
| 4 | component | `locale-menu.spec.tsx` | armed: menu closed, focus on button, dialog; Stay → button; Discard → switch; unarmed → at once |
| 4 | component | `create-project-form.spec.tsx`, `edit-project-form.spec.tsx` | existing Log out cases through the menu: asks first, nothing sent until Discard; usable after Stay, focus on the menu button |
| 5 | component | `brand-link.spec.tsx`, `nav-drawer.spec.tsx`, `profile-menu.spec.tsx` | `px-1 sm:px-2`; `shrink-0`; `px-0 sm:px-1` (classes; jsdom applies no CSS) |
| 1,5 | manual | `tests.md` row; evidence: widths/screenshots | at 320, 360, 374, 375 px: one row, no horizontal scroll, Menu button 36 px; AC-1 keys; an outside click on a link only closes the menu. Non-blocking ("Before accepting"); US-00-18-ops repeats it in three browsers |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then web `lint`, `typecheck`, `test`, `build`;
  `pnpm format:check`.
- `grep -rn "LogOutButton\|useProfileMenu" apps/web/src` is empty; `package.json` shows
  `"@radix-ui/react-dropdown-menu": "2.2.1"` without `^`.
