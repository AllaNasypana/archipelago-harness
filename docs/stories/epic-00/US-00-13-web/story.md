---
id: US-00-13-web
epic: EPIC-00
layer: web
title: Build the header menus on one menu-button primitive
risk: normal
depends_on: null
brd_refs: [FR-045, FR-004, FR-050, NFR-005, NFR-006, BR-032]
epic_refs: [D-03-01]
version: 2
---

# US-00-13-web — Build the header menus on one menu-button primitive

**As** a signed-in user who works with the keyboard or on a narrow phone **I want** the profile
menu and the language control to behave as real menus **so that** I can reach every option with
the arrow keys and the header fits my screen.

- **AC-1** Given a header menu (the profile menu, the languages menu), when it is opened with
  Enter, Space, ArrowDown or a click, then the focus moves to its first option; ArrowUp and
  ArrowDown move between the options, Home and End go to the first and the last, a typed letter
  goes to the option that starts with it, Enter or Space chooses; Escape or a click outside closes
  it and returns the focus to its button; Tab closes it and moves on. _(FR-045 D38, NFR-005)_
- **AC-2** Given the profile menu, then it shows the user's name and "Personal Workspace" as a
  label of the menu, not an option, and one option, **Log out**, below a divider with the
  destructive look; Log out stays the only logout entry point. Account Settings, Security, Email
  and Preferences are added by EPIC-09. _(FR-045, FR-004, D-01-07)_
- **AC-3** Given a viewport of 320–359 px, then the header shows the languages as a menu whose
  button shows the current language (EN or УКР) with a chevron and is named "Language: EN"
  (Ukrainian equivalent in `uk`); the panel lists EN and УКР as radio options, the current one
  checked and marked; from 360 px the EN / УКР toggle is shown as today. _(FR-045 D34)_
- **AC-4** Given a changed create or edit form, when a language is chosen from the menu or Log out
  is chosen from the profile menu, then the menu closes, the focus moves to its button and the
  Unsaved Changes dialog opens, exactly as with the toggle today; Stay on Page returns the focus
  to that button; an unchanged form switches or logs out at once. A failed Log out shows the
  error toast. _(FR-050, FR-049, D-02-23)_
- **AC-5** Given the header at 320, 360, 374 and 375 px, then the logo, the language control and
  the profile button fit one row with no horizontal page scroll, and the Menu button never
  shrinks below its 36 px size; the narrow paddings apply below `sm`. _(NFR-006 D33; design
  README → "Known gap of the built header, 360–374 px")_

UI: `docs/design/mockups/foundations/app-shell.html` (the header at every width) and
`docs/design/README.md` → App shell: "Header below 360 px", "Header menus", "Known gap of the
built header, 360–374 px", "Profile dropdown". Corrections: the toggle reads EN / УКР (A4); the
sidebar is navigation, not a menu, and is unchanged. Strings: `en` + `uk` for the language menu
button name.

Notes:

- Dependency `@radix-ui/react-dropdown-menu`, approved by the owner on 2026-11-29 (D-03-01 item
  1); pinned to an exact version like the other `@radix-ui/*` entries in `apps/web/package.json`.
- The primitive lives in `components/ui/`; the profile menu (`components/layout/profile-menu.tsx`)
  and the languages menu (`features/i18n`, next to `locale-toggle.tsx`) use it. Justified size
  exception: one primitive and its two consumers change together (owner: "in the same story").
- Breakpoint `--breakpoint-xs: 22.5rem` (`xs:`); both controls are rendered and CSS shows one
  (design README). Below 360 px: header `px-2`, logo link `px-1`, profile button `px-0`, the Menu
  button does not shrink.
- Risk normal: Log out keeps its handler and the leave guard; only its trigger changes (EPIC-02 v5
  precedent).
- The browser checks of AC-1 and AC-5 are part of US-00-18-ops; AC-5 is also checked by hand at
  acceptance. Promotes the menu rule to `09a-interactive-elements.md`.
