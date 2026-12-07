---
artifact_type: test_report
story: US-00-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-29T20:44:34Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-13-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-13-web/plan.md, version: 1 }
---

# US-00-13-web — Tests

Paths under `apps/web/`. Vitest + Testing Library (ADR-001); no api call, no mirrored rule, no shared vectors.
Outside clicks use `userEvent.setup({ pointerEventsCheck: 0 })`; focus after a close is asserted with `waitFor`.

## Tests

| AC | Test file | Test name (summary) | Level |
|----|-----------|---------------------|-------|
| 1 | `src/lib/utils/adjacent-tabbable.spec.ts` | next/previous; skips disabled, `tabindex=-1`, `hidden`, `display:none`, hidden parent, non-focusable; null after last / before first | unit |
| 1 | `src/components/ui/dropdown-menu.spec.tsx` | open by Enter/Space/ArrowDown/click → first option focused; roles and check mark; Up/Down stop at ends; Home/End; typeahead e, l, у; label not focusable nor matched; Enter/Space/click choose; choice runs after close with focus on trigger; no replay; Escape and outside click → focus on trigger; body `pointer-events: none` while open; Tab / Shift+Tab → next / previous tabbable, trigger when none | component |
| 2 | `src/components/layout/profile-menu.spec.tsx` (rewritten) | button parts, `aria-haspopup`/`aria-expanded`; null name → `Profile`, label only; `role=menu`, label, separator, one `menuitem` Log out (danger, icon), no other option; `onLogOut`; `uk` | component |
| 2 | `src/features/auth/components/shell-profile.spec.tsx` | renders `ShellProfileMenu` with the name; `fullName: null` when unreadable | component |
| 2 | `src/app/[locale]/(protected)/layout.spec.tsx` | Suspense fallback is `ShellProfileMenu fullName={null}` around `ShellProfile` | unit |
| 3 | `src/features/i18n/components/locale-menu.spec.tsx` | `en`/`uk` button text and name; radio options, `lang`, `aria-checked`, check mark; keys and typeahead; choose other → cookie then push with search; choose current → closed, nothing called | component |
| 3 | `src/features/i18n/hooks/use-locale-toggle.spec.tsx` | `activeLabel`, `menuName` per locale; old cases unchanged | unit |
| 3,5 | `src/components/layout/app-header.spec.tsx` | both controls rendered; toggle in `.xs\:flex` + `hidden`, menu in `.xs\:hidden`; `px-2 sm:px-4`; Menu button `shrink-0` | component |
| 3 | `src/styles/theme.spec.ts` | pair `accent-foreground` on `primary-soft` ≥ 4.5; `--breakpoint-xs: 22.5rem` | unit |
| 4 | `src/features/auth/components/shell-profile-menu.spec.tsx` | fake guard: menu closed + focus on button when `request` runs; real guard armed: dialog, no request, Stay → button, Discard → one `postSignOut`; unarmed → at once; pending → reopen, choose → one call, nothing new shown; failure → error toast, next choice → second call; toast dismissed on unmount | component |
| 4 | `src/features/i18n/components/locale-menu.spec.tsx` | fake guard: closed + focus on button; armed: dialog, Stay → button, Discard → switch; unarmed → at once | component |
| 4 | `create-project-form.spec.tsx`, `edit-project-form.spec.tsx` (under `src/features/projects/components/`) | Log out through the menu: asks first, nothing sent; Stay → focus on the menu button (create: replaces "focus on the title"; edit: new case) | component |
| 5 | `brand-link.spec.tsx`, `nav-drawer.spec.tsx`, `profile-menu.spec.tsx` | `px-1 sm:px-2`; `shrink-0`; `px-0 sm:px-1` (classes; jsdom applies no CSS) | component |
| 1,5 | manual | row below | manual |

### Manual check (non-blocking, "Before accepting"; `not met`)

Real browser, header signed in. Evidence: screenshots or widths measured with the dev tools.

1. At 320, 360, 374, 375 px: logo, language control and profile button on one row, no horizontal page scroll, Menu button 36 px wide.
2. Below 360 px the language menu shows; from 360 px the EN / УКР toggle shows.
3. Each menu: Enter, Space, ArrowDown, click open it with the first option focused; arrows, Home/End, typed letter, Escape, Tab, Shift+Tab as AC-1.
4. With the profile menu open, click a sidebar or header link: the menu only closes, no navigation.

Status: not met (IMPLEMENTATION measures if its tools can; the human confirms at acceptance; US-00-18-ops repeats it in three browsers).

## Stubs

| File | Content |
|------|---------|
| `src/lib/utils/adjacent-tabbable.ts` | planned signature, throws `not implemented` |
| `src/components/ui/dropdown-menu.tsx` | the eight named parts, each throws `not implemented` (no Radix import: the package is not installed yet, plan row 1) |
| `src/features/i18n/components/locale-menu.tsx` | `LocaleMenu`, throws `not implemented` |
| `src/features/auth/components/shell-profile-menu.tsx` | `ShellProfileMenu` renders the old `ProfileMenu` + `LogOutButton`, so only the new menu behavior fails |
| `src/features/auth/index.ts` | exports `ShellProfileMenu` (`LogOutButton` stays until IMPLEMENTATION swaps it, plan row 16) |

Left for IMPLEMENTATION (plan rows 12, 15, 21, 22): `log-out-button.tsx` and its spec are not deleted by me; the `LogOutButton: () => null` line in the `(protected)/layout.spec.tsx` mock exists only while `layout.tsx` still renders it: drop it with the swap. `src/test/setup.ts` jsdom stubs (`hasPointerCapture`, `scrollIntoView`) are not added: they can only be proven needed against the real Radix menu.

## Red run

Command: `pnpm exec vitest run <the 14 test files> "src/app/[locale]/(protected)/layout.spec.tsx"` in `apps/web`; exit 1; 85 of 258 tests in these files fail, none from a syntax, import or setup error.

- `adjacent-tabbable.spec.ts` (10) and `dropdown-menu.spec.tsx` (26), `locale-menu.spec.tsx` (12): `not implemented` (stub).
- `profile-menu.spec.tsx` (12 of 17): no `role=menu` / `menuitem` / `aria-haspopup`, `px-0 sm:px-1` missing (disclosure still built). The 5 that pass keep behavior the story does not change (initials, name classes, unknown-name button).
- `shell-profile-menu.spec.tsx` (8 of 9): no `menuitem` "Log out" (old inline button); the one that passes is the unchanged unknown-name button.
- `shell-profile.spec.tsx` (2), `layout.spec.tsx` (1): element type is `ProfileMenu`, not `ShellProfileMenu`.
- `use-locale-toggle.spec.tsx` (2): `activeLabel`, `menuName` undefined.
- `app-header.spec.tsx` (5): no "Language: EN" button, no `xs:` wrappers, header `px-4`, Menu button not `shrink-0`.
- `brand-link.spec.tsx` (1), `nav-drawer.spec.tsx` (1): classes `px-1 sm:px-2`, `shrink-0` missing.
- `theme.spec.ts` (1): `--breakpoint-xs` missing (the `accent-foreground` pair already passes: contrast holds).
- `create-project-form.spec.tsx` (2), `edit-project-form.spec.tsx` (2): no `menuitem` "Log out" after opening the menu.

`tsc --noEmit` reports exactly the missing behavior: `onLogOut` prop of `ProfileMenu`, `activeLabel` / `menuName` of `useLocaleToggle`.

## Green on entry

Not a re-entry. Unchanged-behavior cases that pass are named in the Red run.

## Test file hashes

| Test file | SHA-256 |
|-----------|---------|
| `apps/web/src/lib/utils/adjacent-tabbable.spec.ts` | 6db5a9c3fe7119caa7c93608c8ec245edad0eca862d80c6cf930905bd40c037f |
| `apps/web/src/components/ui/dropdown-menu.spec.tsx` | f78d8ae0264c27bf44500e9ce00218ead7997b8bb1688f0358cf7b70df57e2c1 |
| `apps/web/src/components/layout/profile-menu.spec.tsx` | 59d00e9ae40ff812588d2c86783f72eacb0b02b8d92faa3168f498ca7b29c90b |
| `apps/web/src/features/i18n/components/locale-menu.spec.tsx` | ffdc98e138953f14b0abd16a13e3cbce8be58526c3b172580fdae4b66bb22316 |
| `apps/web/src/features/auth/components/shell-profile-menu.spec.tsx` | eb15ba1895e4be0624ac75d0c6b26da5c07b19bc757b1bc8126af30b88060486 |
| `apps/web/src/features/auth/components/shell-profile.spec.tsx` | 686b14412e74f06c3c15897ecc026a92a859f70b3ebf8cf3255ded96bc83f166 |
| `apps/web/src/app/[locale]/(protected)/layout.spec.tsx` | d923892a06adcd9cd2d0ac127c8954e1b5f31df5a6f9ef3e598087dd2e0daae7 |
| `apps/web/src/features/i18n/hooks/use-locale-toggle.spec.tsx` | 8e8296dc15b930fe087374ae4bfd6b342e8f01a206f7220bba7bee9e0af36d39 |
| `apps/web/src/components/layout/brand-link.spec.tsx` | 5eb909d400b1076afe440ea0c97095b5af78741266a6686bba0f111bb8d5f999 |
| `apps/web/src/components/layout/nav-drawer.spec.tsx` | d8481dc28791ed81ffe4d201f46b1c2170dc7d6e2a820aff9dd5b3e4dc6bc3f1 |
| `apps/web/src/styles/theme.spec.ts` | 1de2ea070cb50d7b7a1902aafcf937f82fc656883e0d2e177e9cd8269433178f |
| `apps/web/src/components/layout/app-header.spec.tsx` | b93baf6e1f211c20910af6af7cae26b989af3fbc5c4b46504e8a43d34886b9c6 |
| `apps/web/src/features/projects/components/create-project-form.spec.tsx` | 176b6c4259c109ea22e0e7a60094e1c38eff536feb4ba3ea1bac6beeb71eebe8 |
| `apps/web/src/features/projects/components/edit-project-form.spec.tsx` | 399ee1cb863735e75ee983cbfcf2592a57c3bceb441a71ba061d43b35a65c714 |
