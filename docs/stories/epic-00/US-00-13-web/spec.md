---
artifact_type: specification
story: US-00-13-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-29T20:29:39Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-29T20:17:28Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-11-29T20:24:34Z, from: SPEC_REVIEW, key: changes_required }
---

# US-00-13-web — Build the header menus on one menu-button primitive

## Summary

The profile menu (a disclosure today) and the new 320–359 px languages menu become real menu
buttons on one `components/ui` primitive over `@radix-ui/react-dropdown-menu`, with arrow-key
navigation. The header is narrowed below `sm` so the logo, the language control and the profile
button fit one row from 320 px and the Menu button keeps 36 px. The leave guard, the locale
switch and the Log out handler are unchanged; only their triggers change.

## Acceptance criteria

- **AC-1** Given a header menu (profile, languages), when it is opened with Enter, Space,
  ArrowDown or a pointer click, then the focus is on its first option. ArrowUp/ArrowDown move
  between options and stop at the first and the last (no wrap), Home/End go to the first/last, a
  typed letter goes to the option whose text starts with it, Enter or Space chooses. Escape or a
  click outside closes it and the focus is on its button; a click outside only closes the menu
  and reaches no control under the pointer (rule 3). Tab (and Shift+Tab) closes it and the
  focus moves on in the page order from the button. The label of the profile menu is never
  focusable and never matched by typeahead. _(FR-045 D38, NFR-005, R8, R9)_
- **AC-2** Given the profile menu, then the button is as built (avatar, name from `md`, chevron
  from `md`; named `appShell.profile` while the name loads) and the panel (`role="menu"`) holds a
  label with the name (when loaded) and "Personal Workspace", a separator, and one `menuitem`,
  **Log out** (danger look, LogOut icon). No other option. _(FR-045, FR-004, D-01-07, C1, C4, R14)_
- **AC-3** Given the header, then both language controls are rendered and CSS shows one: the
  toggle from `xs` (360 px), the menu below it. The menu button shows the current language
  (EN or УКР) and a chevron and is named "Language: EN" / "Мова: УКР"; the panel holds EN and УКР
  as `menuitemradio`, the current one `aria-checked="true"` with a check mark and the accent
  surface. Choosing the current language closes the menu and does nothing else; choosing the
  other switches as the toggle does. _(FR-045 D34, A4, R2–R4, R6)_
- **AC-4** Given a changed create or edit form (leave guard armed), when a language or Log out is
  chosen, then the menu closes, the focus is on the menu's button, and Unsaved Changes opens;
  Stay on Page returns the focus to that button; Discard runs the choice. Given an unchanged form,
  the language switches or the logout runs at once. A failed Log out shows the existing error
  toast. While a Log out is pending nothing new is shown, and choosing Log out again (after
  reopening the menu) sends no second request. _(FR-050, FR-049, FR-004, D-02-23, NFR-005, C3, C5)_
- **AC-5** Given the header at 320, 360, 374 and 375 px, then the logo, the language control and
  the profile button fit one row without horizontal page scroll, and the Menu button is
  `shrink-0` at every width. The narrow paddings (header `px-2`, logo link `px-1`, profile button
  `px-0`) apply below `sm`; from `sm` the built ones (`px-4`, `px-2`, `px-1`). _(NFR-006 D33, C2,
  README "Known gap …")_

## Out of scope

- Account Settings, Security, Email, Preferences in the profile menu (EPIC-09, D-01-07, C1).
- The sidebar and the nav drawer (navigation, R10); `LocaleToggle` from 360 px is unchanged.
- The signed-out layout (`auth-layout.tsx`, which renders `LocaleToggle`) is not changed: FR-045
  D34 and the README bind the app-shell header; the 320 px pass over the EPIC-01 pages is
  US-00-16-web (D-03-01 item 2).
- Real-browser checks of AC-1 and AC-5 (Chrome, Safari, Firefox): US-00-18-ops (R11, D-03-01
  item 6); no Playwright. AC-5's measurement is a manual check (Open points).
- FR-044 / BR-032 clipping in `uk`: met by the key set (Strings) and the 320 px width.
- Promotion (R12, at `HUMAN_ACCEPTANCE`, by the orchestrator): the menu rule to
  `09a-interactive-elements.md`; the §8 line on what `components/layout` may import from
  `@/features/i18n`, widened to `LocaleMenu`.

## Design — web

### Route

No new route, no new Next.js API or file convention. Both call sites keep their place and render
the new `ShellProfileMenu` (Components): the `(protected)` layout's Suspense fallback
(`fullName={null}`) and `ShellProfile`. `ProfileMenu` takes `onLogOut: () => void` instead of the
`logOut` slot. Server Components cannot pass a function, so a client component of `features/auth`
binds the handler (precedent `onCollapsedChange={setSidebarCookie}`, §8); `components/layout`
still imports no feature but `i18n`.

### Components

- `components/ui/dropdown-menu.tsx` (new, client): the primitive (below). Precedent:
  `tooltip.tsx`, `sheet.tsx`.
- `src/hooks/use-dropdown-menu.ts` (new): the primitive's logic (§8 — a component holds one hook
  call): controlled `open`, trigger ref, the pending close action (`choose` with its callback,
  or `tab` with its direction) read by `onCloseAutoFocus`, the open-focus and Tab handlers
  (rules 1–4); every `onCloseAutoFocus` clears the pending action. Imports no feature.
- `src/lib/utils/adjacent-tabbable.ts` (new): `adjacentTabbable(from: HTMLElement, direction:
'next' | 'previous'): HTMLElement | null`, the Tab target of rule 4 (pure DOM helper).
- `components/layout/profile-menu.tsx` (change): `ProfileMenu({ fullName, onLogOut })`:
  `DropdownMenu` + `DropdownMenuTrigger asChild` (`Button variant="ghost"`, `px-0 sm:px-1`) +
  `DropdownMenuContent` with `DropdownMenuLabel` (avatar, name, `appShell.personalWorkspace`),
  `DropdownMenuSeparator`, `DropdownMenuItem variant="danger" onChoose={onLogOut}` (LogOut icon,
  `appShell.logOut`). `initialsOf(fullName, locale)` inline.
- `src/hooks/use-profile-menu.ts` (delete): open state, outside click, keys are Radix's now.
- `features/auth/components/shell-profile-menu.tsx` (new, client): `ShellProfileMenu({ fullName:
string | null })`: one call `useLogOut()`, renders `<ProfileMenu fullName onLogOut={handleLogOut}
/>`. It sits above the Radix Root and stays mounted while the menu opens and closes, so the lock,
  the mutation and the toast id of `useLogOut` survive every close (C5, AC-4). `isPending` is not
  used (C5).
- `features/auth/components/shell-profile.tsx` (change): renders `ShellProfileMenu`.
- `features/auth/components/log-out-button.tsx` + spec (delete); `index.ts`: `LogOutButton`
  replaced by `ShellProfileMenu`. `use-log-out.ts` unchanged.
- `features/i18n/hooks/use-locale-toggle.ts` (change, additive): also returns `activeLabel`
  (`messages.localeToggle[current]`) and `menuName` (`formatMessage(localeToggle.menu, { language:
activeLabel })`), so the menu derives nothing itself (§8). `LocaleToggle` ignores both.
- `features/i18n/components/locale-menu.tsx` (new, client): one call `useLocaleToggle()` in the
  component that renders the Root, never in an item. Trigger text = `activeLabel` +
  `ChevronDown`, `aria-label={menuName}`; `DropdownMenuRadioGroup value={active locale}` with one
  `DropdownMenuRadioItem` per option (`lang` set, `onChoose={() => handleSelect(option.locale)}`).
  Exported from `features/i18n/index.ts`.
- `components/layout/app-header.tsx` (change): `px-2 sm:px-4`; toggle wrapped in `hidden xs:flex`,
  `LocaleMenu` in `xs:hidden`. Imports `LocaleMenu` from `@/features/i18n` (§8 exception widened,
  Promote).
- `components/layout/brand-link.tsx`, `nav-drawer.tsx` (change): logo link `px-1 sm:px-2` (via
  `cn`, replacing `px-2`); Menu button `shrink-0`.
- `src/styles/theme.css` (change): `--breakpoint-xs: 22.5rem` in `@theme` (README); no other token.
- `src/styles/theme.spec.ts` (change): pair `['accent-foreground', 'primary-soft', 4.5]`.

**Primitive parts** (named exports):

- `DropdownMenu`: Radix `Root`, **modal** (the default, `modal` not passed), `open`/`onOpenChange`
  from `useDropdownMenu`; provides that state to its parts. Modal effects while open: outside
  pointer events off (`body` `pointer-events: none`), page `aria-hidden` (`hideOthers`), scroll
  locked with scrollbar-gap padding (`RemoveScroll`), focus trapped — as the built `Dialog`.
- `DropdownMenuTrigger`: Radix `Trigger`; consumer passes `asChild` with a `Button`; ref to context.
- `DropdownMenuContent`: `Portal` + `Content`, `align="end"`, `sideOffset` 8, `loop={false}` set
  explicitly, `z-50`, `min-w-56 rounded-lg border border-border bg-card p-1 text-card-foreground
shadow-md`; wires rules 1–4.
- `DropdownMenuLabel`: Radix `Label`, non-focusable.
- `DropdownMenuItem`: Radix `Item`; `variant?: 'default' | 'danger'`, `onChoose: () => void`.
- `DropdownMenuRadioGroup/Item`: Radix `RadioGroup`/`RadioItem` (`menuitemradio`, `aria-checked`)
  with `onChoose`; `ItemIndicator` renders `Check` (`aria-hidden`).
- `DropdownMenuSeparator`: Radix `Separator`, `my-1 border-t border-border`.

**Rules the primitive owns.** Verified in the published source of `@radix-ui/react-dropdown-menu`
and `@radix-ui/react-menu` 2.2.1 (`dist/index.mjs`) and the installed `react-focus-scope` 1.3.1,
`react-dismissable-layer` 1.2.1 and `primitive` 1.2.0 (the versions menu 2.2.1 depends on, shared
with the installed `react-dialog` 1.3.1):

- Menu prevents Tab inside the panel, modal or not (menu l.342); our `onKeyDown` runs first.
- `onCloseAutoFocus` runs in focus-scope's `setTimeout(0)` after unmount (l.109), trap gone.
  Ours runs before the dropdown's, which focuses the trigger unless `hasInteractedOutsideRef`
  (dropdown l.114–123: right/ctrl click, or any outside interaction when not modal);
  `preventDefault` in ours skips it (`composeEventHandlers`).
- While open, the trap sends focus outside the panel back in (focus-scope l.50–66), so the
  trigger cannot be focused from `onSelect`.

1. **Focus on open.** Our `onOpenAutoFocus` calls `preventDefault` and focuses the first
   `menuitem`/`menuitemradio`, for keyboard and pointer opens alike (Radix alone focuses the panel
   on a pointer open: `onEntryFocus` is prevented without keyboard, menu l.321). Labels and
   separators are not items and are skipped.
2. **Choose.** The item's `onSelect` stores `{ kind: 'choose', run: onChoose }` and lets Radix
   close. `onCloseAutoFocus`: `preventDefault`, focus the trigger, then `run()`. The leave guard's
   `request()` thus records the trigger as the origin (C3, D-02-23), and Unsaved Changes opens
   after the menu is gone, so no close focus races it.
3. **Escape, outside click.** No override: Radix closes and focuses the trigger. Modal, a click
   outside reaches no control (outside pointer events off) and only dismisses, so no clicked
   control loses the focus and no product decision is needed (README "Header menus").
4. **Tab.** Content `onKeyDown` on Tab (no Alt/Ctrl/Meta): `preventDefault`, store `{ kind: 'tab',
direction: shiftKey ? 'previous' : 'next' }`, set `open` false. `onCloseAutoFocus`:
   `preventDefault`, then `adjacentTabbable(trigger, direction)?.focus()` (the trigger if none).
   The panel is portaled, so the page order is measured from the trigger. One press meets AC-1.
5. **Styles** (§9a): items `min-h-9 px-2 rounded-md flex items-center gap-2 text-sm
text-foreground focus-ring transition-colors`, `data-[highlighted]:bg-muted active:bg-pressed`;
   `danger`: `text-destructive`, `data-[highlighted]:underline`, `active:text-destructive-active`,
   no surface. A checked radio item keeps `bg-primary-soft text-accent-foreground` in every state
   (highlighted, pressed): no `muted`/`pressed` surface, its focus is shown by `focus-ring` only
   (sidebar active-item precedent). No hex, no opacity, no size change.

### Form

None. Both menus are controls, not fields (no Zod, no shared vectors).

### UI states

- **Profile closed:** button as built; `aria-haspopup="menu"`, `aria-expanded="false"` (Radix).
- **Profile open:** panel under the button, right-aligned: label (avatar, name, "Personal
  Workspace"), separator, Log out; focus on it.
- **Name loading:** button named `appShell.profile`, label only "Personal Workspace" (R14).
- **Languages closed (320–359 px):** "EN ⌄" / "УКР ⌄", named "Language: EN"; toggle hidden.
- **Languages open:** EN, УКР as radio options; current checked (mark, accent surface,
  `aria-checked`); focus on EN.
- **Unsaved Changes from a menu:** menu closed, focus on its button, dialog open; Stay → button.
- **Log out pending:** nothing new; choosing again sends nothing (`ShellProfileMenu` lock).
- **Log out failed:** toast `errors.unexpected` (FR-049); lock released, a new choice sends again.
- **Closed by Escape/outside:** focus on the button.

### Design

- Mockup `docs/design/mockups/foundations/app-shell.html`: "320–359 px · menu closed", "menu
  open", "From 360 px · toggle", "Live shell"; PNG `general/alignment-dashboard-profile-menu.png`.
  Layout reference only.
- Corrections: EN / УКР (A4); README "Header menus" (D38) over the mockup's disclosure note
  (`aria-current`, Tab through options); README "Known gap" over the mockup's `shrink-0
xs:shrink` (C2). App shell only from `general/` (BRD D17): unchanged.
- Tokens reused: `bg-card`, `border-border`, `bg-muted`, `bg-pressed`, `bg-primary-soft`,
  `text-accent-foreground`, `text-destructive`, `focus-ring`. New: only the `xs` breakpoint.

### Strings

One new key in `features/i18n/messages/{en,uk}.json`; reused: `localeToggle.label`, `.en`, `.uk`,
`appShell.profile`, `.personalWorkspace`, `.logOut`.

| Key                 | en                     | uk                 |
| ------------------- | ---------------------- | ------------------ |
| `localeToggle.menu` | `Language: {language}` | `Мова: {language}` |

`{language}` = `activeLabel`. Radix names the panel (`aria-labelledby` the trigger).

### BFF and data

No new route handler or api call. Log out keeps `postSignOut` → BFF → session revoke and
`useLogOut`; the locale switch keeps `setLocaleCookie` then `router.push(swapLocale(...) +
search)`. Dependency: `@radix-ui/react-dropdown-menu` in `apps/web/package.json`, pinned exactly
(D-03-01 item 1, R1) to `2.2.1`, the version rules 1–4 were verified against; another version is
re-checked against them at PLANNING.

### Accessibility

- Keyboard path of AC-1; Radix supplies `role="menu"`, `aria-haspopup`, `aria-expanded`, roving
  focus. Visible focus on every item; the current language is a check mark plus `aria-checked`,
  not color alone (WCAG 1.4.1).
- "Language: EN" contains the visible "EN" (WCAG 2.5.3); icons `aria-hidden`; each language option
  has `lang`; typeahead matches `textValue`, the item's trimmed `textContent` (menu l.463, l.471;
  no icon text), `toLowerCase` (l.832): "у" finds "УКР", "e" "EN", "l" "Log out".
- While a menu is open the page behind is `aria-hidden` and unreachable (modal, Primitive parts).
- Header controls keep 36/32 px (WCAG 2.5.8); the row fits at 320–375 px (AC-5, NFR-006 D33).

### Tests (Vitest + Testing Library, ADR-001; no Playwright)

- `dropdown-menu.spec.tsx` (AC-1): keys with `userEvent`, first-item focus on keyboard and click,
  stop at both ends, Tab/Shift+Tab (focus on the control after/before the trigger, menu closed),
  Escape, typeahead, label not focusable; outside click: menu closed, focus on the trigger, and
  `body` has `pointer-events: none` while open (jsdom does no hit test, so "no control gets the
  click" is part of the manual check). `adjacent-tabbable.spec.ts`.
- Test mechanics: while open `body` has inline `pointer-events: none`, so outside clicks use
  `userEvent.setup({ pointerEventsCheck: 0 })`; focus after a close (choose, Tab, Escape,
  outside) is asserted with `waitFor` (the `setTimeout(0)` of rule 2).
- `profile-menu.spec.tsx` rewritten (AC-2); `locale-menu.spec.tsx` (AC-3, current, `uk` name).
- AC-4 with a real `LeaveGuardProvider`: `shell-profile-menu.spec.tsx` and `locale-menu` (armed:
  focus on button before the dialog, Stay → button; unarmed: runs at once). With `postSignOut`
  mocked: (a) pending → choose, reopen, choose again → exactly one call; (b) failure after close →
  toast shown, a new choice → a second call.
- `app-header.spec.tsx` (AC-3/AC-5 classes: `closest('.xs\\:hidden')`, `px-2 sm:px-4`,
  `shrink-0`; jsdom applies no CSS); `theme.spec.ts` pair. Radix jsdom gaps (`ResizeObserver`,
  `hasPointerCapture`, `scrollIntoView`) go in `src/test` setup only if needed.

## Open points

- **Manual check (non-blocking, "Before accepting"):** the row at 320, 360, 374, 375 px in a real
  browser (no scroll, Menu button 36 px), the AC-1 keys, an outside click on a link that only
  closes the menu; IMPLEMENTATION measures if its tools
  can, the human confirms at acceptance (C2).
- Specs that name `LogOutButton` move to `ShellProfileMenu` / the menu item:
  `(protected)/layout.spec.tsx`, `shell-profile.spec.tsx`, `create-project-form.spec.tsx`,
  `edit-project-form.spec.tsx` (PLANNING lists them under Changes).

## Feedback addressed

- **F7** — modal menu: an outside click reaches no control and Radix focuses the trigger (rule
  3); AC-1, its test and the manual check state it. `modal={false}`'s premise was false (l.342).
- **F8** — one `onCloseAutoFocus` decides the focus after every close by the pending action
  (rules 2, 4); otherwise Radix focuses the trigger.
- **F9** — `useLocaleToggle` returns `activeLabel` and `menuName` (additive).
