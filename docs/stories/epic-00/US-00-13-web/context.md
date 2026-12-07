---
artifact_type: context
story: US-00-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-29T20:00:13Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 5055a55519c8 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9920eda5a3f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 0d5fa89999ae }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-00-13-web — Context

## Story in one line

Replace the built disclosure profile menu with a real WAI-ARIA menu button on one shared
primitive (`@radix-ui/react-dropdown-menu`). Build the 320–359 px languages menu on the same
primitive. Close the 360–374 px header gap. The leave guard (FR-050), the locale switch and the
Log out handler stay as they are (FR-045 D34 D38, NFR-005, NFR-006 D33).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-045 — menus from the keyboard (D38)

> - Given a menu of the header (the profile menu, the languages menu at 320–359 px) is opened from the keyboard, then the focus moves to its first option; the Up and Down arrows move between the options, Home and End go to the first and the last one, Enter or Space chooses, Escape closes the menu and returns the focus to its button, and Tab closes it and moves on (D38).

#### FR-045 — profile dropdown

> - Given the user clicks the avatar/name in the header, then a dropdown opens with the user's name and "Personal Workspace" and a **Log out** action (FR-004) — the only logout entry point; it also offers shortcuts Account Settings, Security, Email (→ Account) and Preferences (→ Settings) per A9.

#### FR-045 — languages below 360 px (D34)

> - Given the viewport is narrower than 360 px (320–359 px), then the header offers the languages as a dropdown menu; from 360 px it shows the EN / УКР toggle (D34).

#### FR-004 — Sign out

> - **Acceptance criteria:** Given a signed-in user, when Log out is selected in the header profile menu (FR-045), then the server session is revoked, other tabs lose access, and Login shows "You have been signed out".

#### FR-050 — leaving a changed form

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-044 — no clipping

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Menus: arrow-key navigation as in FR-045.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### A4 — toggle labels

> - `A4 (S13):` The language toggle shows "EN" / "УКР" (not "UK", which reads as United Kingdom); the locale code stays `uk`.

#### A9 — Account / Settings split, profile menu shortcuts

> - `A9 (D17):` Content split between the two Workspace pages: **Account** = Full Name, email status/resend, Change Password, account deletion (FR-008 name part, FR-010, FR-011, FR-046); **Settings** = timezone and interface language (FR-008 timezone part, FR-009). Profile menu: Account Settings / Security / Email → sections of Account; Preferences → Settings.

#### D33

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9. Affects every epic's mobile gate, EPIC-10, EPIC-11, the design README; the pages delivered by EPIC-01 and EPIC-02 are checked at 320 px by a story of EPIC-03.

#### D34

> - **Decision:** D34 — 320–359 px: the languages are a dropdown menu; from 360 px: the EN / УКР toggle. Affects FR-045, the app shell mockup; delivered by a story of EPIC-03.

#### D38

> - **Decision:** D38 — Header menus are navigated with the arrow keys (FR-045). Supersedes the "Tab goes through the options" behaviour of the delivered profile menu and of D34's languages menu. Affects FR-045, NFR-005, the design README; delivered by a foundation story of EPIC-03.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over: keyboard accessibility — Header menus

> - **Header menus** (BRD FR-045, D38): one menu-button primitive on `@radix-ui/react-dropdown-menu` (dependency approved by the owner, 2026-11-29); the delivered profile menu is moved to it and the languages menu of 320–359 px (D34) is built on it, in the same story.

#### Carried over: keyboard accessibility — promotion

> The rules settled by these stories are promoted to `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their acceptance.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 1 — Header menus

> 1. **Header menus** (FR-045, D34, D38): one menu-button primitive on
>    `@radix-ui/react-dropdown-menu` (dependency approved by the owner on 2026-11-29); the
>    delivered profile menu moves to it and the languages menu of 320–359 px is built on it, in
>    the same story, with arrow-key navigation; the same story fixes the built header gap at
>    360–374 px (the Menu button shrinks to 22 px) → US-00-13-web.

#### D-03-01 item 6 — no automated browser tests

> Automated browser tests (Playwright) are **not** approved; they are
> considered at EPIC-11.

#### D-03-01 — promotion

> The rules settled by items 1, 3, 4 and 5 are promoted to
> `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their
> acceptance (epic → Carried over: keyboard accessibility).

#### D-03-02 — the keyboard pass

> US-00-18-ops (EPIC-02 screens and header menus, right after
> the foundation web stories, so a defect is fixed before the Goal screens copy it)

> A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).

### docs/design/README.md

#### Foundations — Header languages

> - **Header languages.** 320–359 px: a menu; from 360 px: the EN / УКР toggle (App shell below).

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### Foundations — Dialogs

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;

#### App shell — Header

> - **Header:** logo (left), which links to the Dashboard for a signed-in user (BRD FR-045, D28); language toggle and profile button (avatar initials + full name + chevron) on the right.
>   The toggle is labelled **EN / УКР**, not "EN / UK" as drawn (BRD A4).

#### App shell — Header below 360 px

> - **Header below 360 px** (BRD FR-045, D34): at 320–359 px the languages are a menu. Its button
>   shows the current language (EN or УКР) and a chevron and is named "Language: EN"; the panel
>   lists EN and УКР as `menuitemradio`, the current one with a check mark and `aria-checked`. It
>   is a menu button like the profile menu (Header menus below). Choosing a language acts as the toggle does (Unsaved Changes first on a changed
>   form). The breakpoint is the theme variable `--breakpoint-xs: 22.5rem` (`xs:`); both controls
>   are rendered and CSS shows one. Below 360 px the header is `px-2`, the logo link `px-1`, the
>   profile button `px-0` and the Menu button does not shrink, so the logo, the language control
>   and the profile button fit one row at 320 px.

#### App shell — Known gap of the built header, 360–374 px

> - **Known gap of the built header, 360–374 px:** the row is 14 px too wide and the Menu button
>   shrinks to 22 px (WCAG 2.5.8 asks for 24 px); the mockup does not redesign it, a story of
>   EPIC-03 fixes it together with the narrow header.

#### App shell — Header menus

> - **Header menus** (BRD FR-045, D38; replaces the disclosure built by EPIC-01): the profile menu
>   and the languages menu are menu buttons built on one primitive
>   (`@radix-ui/react-dropdown-menu`, approved by the owner on 2026-11-29). Enter, Space,
>   ArrowDown or a click opens the menu and the focus moves to its first option; ArrowUp and
>   ArrowDown move between the options, Home and End go to the first and the last, a typed letter
>   goes to the option that starts with it; Enter or Space chooses; Escape or a click outside
>   closes it and returns the focus to the button; Tab closes it and moves on. The name and
>   "Personal Workspace" are a label of the menu, not an option. The sidebar is navigation, not a
>   menu: a list of links reached with Tab.

#### App shell — Profile dropdown

> - **Profile dropdown:** name + "Personal Workspace"; Account Settings, Security, Email, Preferences; **Log out** (the only logout entry point).

### docs/adr/ADR-001-web-testing.md

#### Decision 1–2

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

### docs/adr/ADR-003-react-compiler.md

#### Decision 3

> - no manual memoization for render performance;

## Existing code

| What                                                                                                                                                                                                                                                                                          | Where                                                                                            | Use                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProfileMenu({ fullName, logOut: ReactNode })`: a disclosure (`aria-expanded`/`aria-controls`, the panel is a `div`, focus stays on the button). The panel shows the name, "Personal Workspace" and the `logOut` slot.                                                                        | `src/components/layout/profile-menu.tsx`                                                         | Move to the primitive. The slot is a `<button>` today; a menu item needs an action instead. `components/layout` may import no feature except `i18n` (§8), so the route passes it in as a prop, as with `onCollapsedChange={setSidebarCookie}`. |
| `useProfileMenu`: open state, outside-pointer close, ArrowDown/Escape, `initials`                                                                                                                                                                                                             | `src/hooks/use-profile-menu.ts`                                                                  | Radix replaces the open/keyboard part. Only `initialsOf` (`src/lib/utils/initials.ts`) is still needed.                                                                                                                                        |
| Composition: `ProfileMenu` in the `(protected)` layout's Suspense fallback (`fullName={null}`, `logOut={<LogOutButton />}`) and in `ShellProfile`                                                                                                                                             | `src/app/[locale]/(protected)/layout.tsx`, `src/features/auth/components/shell-profile.tsx`      | Both call sites change with the prop shape.                                                                                                                                                                                                    |
| `LogOutButton` (`danger` variant, `aria-disabled`/`aria-busy` while pending), `useLogOut().handleLogOut` → `request(() => logOut())`; lock, `window.location.replace`, error toast                                                                                                            | `src/features/auth/components/log-out-button.tsx`, `src/features/auth/hooks/use-log-out.ts`      | Keep the handler and the guard. Only the trigger changes (story Notes, risk).                                                                                                                                                                  |
| `LocaleToggle` (`role="group"`, name `localeToggle.label`, `aria-pressed` buttons) + `useLocaleToggle` → `{ label, options, handleSelect }`; `handleSelect` ignores the current locale and wraps the switch in `request(...)`; `setLocaleCookie` then `router.push(swapLocale(...) + search)` | `src/features/i18n/components/locale-toggle.tsx`, `src/features/i18n/hooks/use-locale-toggle.ts` | Unchanged from 360 px (AC-3). The languages menu reuses the hook, so AC-4 comes for free. `LocaleToggle` is exported from `features/i18n/index.ts`.                                                                                            |
| `AppHeader`: `header … px-4 py-2`, `NavDrawer`, `BrandLink` (`ghost` + `px-2`), `LocaleToggle`, divider, `profile` slot                                                                                                                                                                       | `src/components/layout/app-header.tsx`, `brand-link.tsx`                                         | Add the languages menu and the narrow paddings (AC-3, AC-5).                                                                                                                                                                                   |
| `NavDrawer` Menu button `Button variant="ghost" size="icon"` (36 px), `md:hidden`, no `shrink-0`                                                                                                                                                                                              | `src/components/layout/nav-drawer.tsx`                                                           | AC-5: the button must not shrink.                                                                                                                                                                                                              |
| Leave guard: `request(action)` records `document.activeElement` as the focus origin; the dialog's `handleCloseAutoFocus` calls `restoreFocus(origin)`, which falls back to `main h1` when the origin is gone (D-02-23)                                                                        | `src/hooks/use-leave-guard-state.ts`, `src/lib/utils/restore-focus.ts`                           | A menu item that is removed when the menu closes is the origin → see Q3.                                                                                                                                                                       |
| Messages: `localeToggle.label` "Language"/"Мова", `localeToggle.en/uk` "EN"/"УКР", `appShell.profile`, `appShell.personalWorkspace`, `appShell.logOut`, `appShell.menu`; `formatMessage(template, values)`                                                                                    | `src/features/i18n/messages/{en,uk}.json`, `utils/format-message.ts`                             | The new menu button name (`Language: {language}`) gets one key in both files (§10).                                                                                                                                                            |
| Radix: `@radix-ui/react-dialog` 1.3.1 and `@radix-ui/react-tooltip` 1.4.1, pinned exactly. `@radix-ui/react-dropdown-menu` is **not installed**. Wrapper precedent: `components/ui/tooltip.tsx`, `sheet.tsx`                                                                                  | `apps/web/package.json`, `src/components/ui/`                                                    | Add it pinned exactly (D-03-01). The version is chosen at PLANNING.                                                                                                                                                                            |
| `theme.css` has no `--breakpoint-*`                                                                                                                                                                                                                                                           | `src/styles/theme.css`                                                                           | Add `--breakpoint-xs: 22.5rem` (README).                                                                                                                                                                                                       |
| Header spec asserts responsive classes with `closest('.md\\:hidden')` (jsdom applies no CSS)                                                                                                                                                                                                  | `src/components/layout/app-header.spec.tsx`                                                      | Pattern for the AC-3/AC-5 class assertions. Both controls are in the jsdom DOM.                                                                                                                                                                |
| Pages: `/account` exists, with one email section. `/settings` has no route: it falls to `(protected)/[...rest]` → not found                                                                                                                                                                   | `src/app/[locale]/(protected)/`                                                                  | See Q1.                                                                                                                                                                                                                                        |
| Earlier decisions on the profile menu: D-01-07 ("Log out only for now; other items arrive with their EPIC-09 pages") and EPIC-09 §2 (the profile menu gains its shortcuts in EPIC-09)                                                                                                         | `docs/stories/epic-01/decisions.md`, `docs/epics/EPIC-09_Settings_and_Localization.md`           | Cited only; see Q1.                                                                                                                                                                                                                            |

**PLANNING must check** the installed `@radix-ui/react-menu` source (in `node_modules`) against
AC-1 before choosing props:

- Tab: Radix menus may prevent the default Tab inside the content. AC-1 wants "closes it and
  moves on".
- Click: a pointer open may focus the content instead of the first item. AC-1 and the README
  want the first option.
- Typeahead uses `textValue`; check it for "УКР".
- The `modal` default: it makes outside pointer events inert and hides the rest of the page from
  assistive technology.
- Closing restores focus to the trigger (`onCloseAutoFocus`). Check that this does not race the
  Unsaved Changes dialog's focus.

## Answered by the repository

| #   | Question                                     | Answer                                                                                                                                                                  | Source                                                    |
| --- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| R1  | Is a new dependency approved?                | Yes: `@radix-ui/react-dropdown-menu`, pinned exactly. No ADR is needed.                                                                                                 | D-03-01 item 1, epic Carried over                         |
| R2  | Roles in the languages panel?                | `menuitemradio` with `aria-checked` and a check mark on the current language. The mockup note's `aria-current` links are superseded (Drift).                            | README Header below 360 px, D38                           |
| R3  | Name of the languages menu button?           | "Language: EN" / "Мова: УКР". It contains the visible text, so WCAG 2.5.3 is met. The text comes from `localeToggle.label` + current label through one new message key. | README, app-shell mockup (`t('Language','Мова')`), §10    |
| R4  | Which width shows which control?             | Both are rendered. Toggle `hidden xs:flex`, menu `xs:hidden`, `xs` = `--breakpoint-xs: 22.5rem`. No `matchMedia`, nothing jumps on hydration.                           | README, app-shell mockup note                             |
| R5  | Paddings below 360 px?                       | Header `px-2`, logo link `px-1`, profile button `px-0`, Menu button does not shrink. Measured: 9 px free at 320 px with УКР.                                            | README, app-shell mockup note                             |
| R6  | Choosing the current language?               | Nothing happens; the menu closes (`handleSelect` returns early).                                                                                                        | `use-locale-toggle.ts`                                    |
| R7  | Unsaved Changes on a menu choice (AC-4)?     | Comes from the reused `handleSelect` / `handleLogOut`, which already call `request(...)`.                                                                               | `use-locale-toggle.ts`, `use-log-out.ts`, FR-050, D-02-23 |
| R8  | Is the name/"Personal Workspace" an option?  | No. It is a menu label, not focusable, and typeahead skips it.                                                                                                          | README Header menus, story AC-2                           |
| R9  | Does click open also focus the first option? | Yes. The story and README include a click; FR-045 names only the keyboard, so this extends it and does not conflict.                                                    | README Header menus, story AC-1                           |
| R10 | Is the sidebar or the nav drawer a menu?     | No. It is navigation and does not change.                                                                                                                               | README Header menus, story UI line                        |
| R11 | Who checks AC-1 and AC-5 in real browsers?   | US-00-18-ops (Chrome, Safari, Firefox), and a manual check of AC-5 at acceptance. Here: Vitest + Testing Library only; no Playwright.                                   | story Notes, D-03-01 item 6, D-03-02                      |
| R12 | Where does the menu rule go?                 | Into `09a-interactive-elements.md` at acceptance.                                                                                                                       | story Notes, epic, D-03-01                                |
| R13 | Where does the primitive live?               | In `components/ui/`. The profile menu stays in `components/layout/profile-menu.tsx`; the languages menu goes in `features/i18n` next to `locale-toggle.tsx`.            | story Notes, §8                                           |
| R14 | Profile button while the name loads?         | The fallback has `fullName={null}`, so the button is named `appShell.profile` and the label shows only "Personal Workspace". This stays.                                | `profile-menu.tsx`, `(protected)/layout.tsx`              |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** AC-2 lists Account Settings, Security, Email and Preferences "with their
  delivered targets". Which options does the profile menu get in this story?
- **Why it matters:** FR-045 and A9 name the four shortcuts. D-01-07 deferred them ("other items
  arrive with their EPIC-09 pages"). EPIC-09 §2 says the profile menu gains its shortcuts there.
  In the repository, `/settings` does not exist (it opens Not Found), and `/account` has only
  the email section, with no Security or Account Settings section. The answer changes AC-2,
  the menu's items and tests, and the `en`/`uk` keys.
- **Options:**
  - (a) **Recommended:** the label (name + "Personal Workspace") and Log out only. The four
    shortcuts arrive with EPIC-09 on this primitive, as D-01-07 and EPIC-09 §2 say. AC-2 then
    reads "label + Log out". No item leads to a missing page.
  - (b) All four now: Account Settings, Security, Email → `/account`; Preferences → `/settings`.
    Preferences would open Not Found until EPIC-09.
  - (c) Account Settings, Security and Email → `/account` now; Preferences later.

### Q2 [design] — blocking

- **Question:** How is the 360–374 px gap closed (AC-5)? The README says the mockup does not
  redesign it, and the mockup's Menu button is `shrink-0 xs:shrink`, which keeps the built
  shrink.
- **Why it matters:** the exact classes and the AC-5 tests depend on it. The row is 14 px too
  wide at 360 px. Header `px-2` instead of `px-4` gives back 16 px.
- **Recommended:** Menu button `shrink-0` at every width. Keep the narrow paddings (header
  `px-2`, logo `px-1`, profile `px-0`) until the row fits, i.e. switch them at `sm` instead of
  `xs`; the language control still switches at `xs`. IMPLEMENTATION confirms by measuring at
  360, 374 and 375 px, and the human checks it at acceptance. The other option is a second
  breakpoint at 375 px, which adds a theme variable for one case.

### Q3 [a11y]

- **Question:** A language or Log out is chosen from a menu on a changed form, and Unsaved
  Changes opens. Where does the focus go after **Stay on Page**?
- **Why it matters:** the leave guard records the focused element (the menu item) as the
  origin. The item is removed when the menu closes, so `restoreFocus` falls back to `main h1`.
  NFR-005 and README Dialogs say the focus goes to the control that opened the dialog.
- **Recommended:** the menu's button, the control the user still sees. Close the menu and move
  the focus to its button before calling `request(...)`, so the existing guard records the
  button.

### Q4 [design]

- **Question:** Does Log out keep its destructive look (`danger` text, LogOut icon) as a menu
  item, separated from the label by the divider?
- **Recommended:** yes, as built and as the profile dropdown PNG shows. The item gets the menu
  item's focus and highlight states from the primitive, not its own (§9a).

### Q5 [states]

- **Question:** Log out is chosen, the menu closes, and the request is pending or fails. What
  does the user see?
- **Why it matters:** today the pending state is shown on the button inside the open panel
  (`aria-busy`). A menu closes on choice, so that state is not visible.
- **Recommended:** the menu closes on choice. A pending request shows nothing new: the page is
  replaced on success, and a second choice is ignored by the existing lock. A failure shows the
  existing error toast (FR-049).

## Needs an ADR

None. The dependency is approved (D-03-01 item 1), and no new project-wide convention is
needed.

## Drift

- `docs/design/mockups/foundations/app-shell.html`, note of "320–359 px · menu open", against
  BRD D38 and README Header menus. The note describes a disclosure: the focus stays on the
  button, Tab moves through the options, `aria-current`. D38 and the README win: a menu button
  with arrow keys, `menuitemradio` and `aria-checked`. The mockup itself names this option.
- The mockup's Menu button `shrink-0 xs:shrink` reproduces the known gap. Story AC-5 and the
  README "Known gap" win (Q2).
- Story AC-2 against D-01-07 / EPIC-09 §2 on when the shortcuts arrive: Q1.

## Mockups (web)

- `docs/design/mockups/foundations/app-shell.html` has these states. The notes for paddings,
  breakpoint and measurements are in its first lines.
  - "320–359 px · menu closed": frames 320 EN, 320 УКР, 359 УКР.
  - "320–359 px · menu open": 320 EN and УКР; the check mark and accent surface on the current
    language.
  - "From 360 px · toggle": 360, 375, 768 УКР; shows the gap.
  - "Live shell": resize across 360 px.
- `docs/design/mockups/general/alignment-dashboard-profile-menu.png`: the profile dropdown,
  with Log out at the bottom.
- `docs/design/mockups/_shared/mockup.js` `shell()`: the header classes as drawn (layout
  reference only; the README corrections win).
