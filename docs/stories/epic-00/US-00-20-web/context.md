---
artifact_type: context
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T20:44:27Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 295a30111f24 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9920eda5a3f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-00-20-web — Context

## Story in one line

After a locale switch from the header (the 320–359 px languages menu or the EN / УКР toggle from
360 px, with or without the Unsaved Changes dialog in between), the keyboard focus must land on
the language control of the new-locale page (D-03-10), not on the body or the page title. The
keyboard pass (US-00-18-ops) found M-4, M-5, M-9 and D-7c `not met` in Chrome, Firefox and
Safari-on while every existing spec passes. The spec names the cause first. The tests then fail
for that cause before the fix.

## Sources

### docs/stories/epic-03/decisions.md

#### D-03-10 — Decision

> - **Decision:** After the language is changed from the header, the focus stays on the language
>   control: the chosen option of the EN / УКР toggle from 360 px, the menu button at 320–359 px.
>   It does not move to the page title. A landing elsewhere is a defect of the `web` layer. The
>   keyboard pass checks it as an expected result (rows M-4, M-5, M-9), no longer as an
>   observation. The pass found the build breaks it (M-4, M-5, M-9, D-7c in every full column);
>   US-00-20-web fixes it.

#### D-03-10 — Promote

> - **Promote at US-00-20-web HUMAN_ACCEPTANCE** (moved from US-00-18-ops by the owner, 2026-12-02,
>   so the rule and the behaviour land together): `apps/web/docs/patterns/09a-interactive-elements.md`
>   → Keyboard: "After a locale switch the focus stays on the language control (D-03-10). Default
>   Safari skips links and buttons on Tab (Option+Tab reaches them): never add `tabindex` to make
>   up for it."; the same sentence about the locale switch in design README → App shell, Header
>   menus.

#### D-03-01 — item 1 (Header menus)

> 1. **Header menus** (FR-045, D34, D38): one menu-button primitive on
>    `@radix-ui/react-dropdown-menu` (dependency approved by the owner on 2026-11-29); the
>    delivered profile menu moves to it and the languages menu of 320–359 px is built on it, in
>    the same story, with arrow-key navigation; the same story fixes the built header gap at
>    360–374 px (the Menu button shrinks to 22 px) → US-00-13-web.

#### D-03-01 — item 6 (no automated browser tests)

> Automated browser tests (Playwright) are **not** approved; they are
> considered at EPIC-11.

#### D-03-09 — item (6) (`browser-only` vs `covered`)

> (6) Every row is marked
> `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the
> accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every
> full column; a `covered` row runs in at least one and may be `n/a` in the others.

#### D-03-09 — Promote to 12-tests (already the rule of 12-tests.md)

> Keyboard rules: a jsdom spec proves the logic (key
> handling, focus moves, the focus trap). Only the keyboard pass
> (`docs/runbooks/keyboard-verification.md`) proves the visible ring, the real Tab order,
> browser Back and Safari; the epic's keyboard-pass story checks every new focusable control.

### docs/product/archipelago-business-requirements.md

#### FR-045 — header menus (D38)

> - Given a menu of the header (the profile menu, the languages menu at 320–359 px) is opened from the keyboard, then the focus moves to its first option; the Up and Down arrows move between the options, Home and End go to the first and the last one, Enter or Space chooses, Escape closes the menu and returns the focus to its button, and Tab closes it and moves on (D38).

#### FR-045 — languages by width (D34)

> - Given the viewport is narrower than 360 px (320–359 px), then the header offers the languages as a dropdown menu; from 360 px it shows the EN / УКР toggle (D34).

#### FR-050 — leaving a changed form

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — menus

> - Menus: arrow-key navigation as in FR-045.

#### NFR-005 — dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 — browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### D34

> - **Decision:** D34 — 320–359 px: the languages are a dropdown menu; from 360 px: the EN / УКР toggle. Affects FR-045, the app shell mockup; delivered by a story of EPIC-03.

### docs/epics/EPIC-03_Goals_Management.md

#### Carried over: keyboard accessibility — Header menus

> - **Header menus** (BRD FR-045, D38): one menu-button primitive on `@radix-ui/react-dropdown-menu` (dependency approved by the owner, 2026-11-29); the delivered profile menu is moved to it and the languages menu of 320–359 px (D34) is built on it, in the same story.

#### Carried over: keyboard accessibility — Browsers

> - **Browsers:** an `ops` story records a keyboard-only pass of the EPIC-02 screens and the header menus in Chrome, Safari and Firefox; the Goal screens are added to it before the epic review. Automated browser tests are considered at EPIC-11.

### docs/stories/epic-02/decisions.md

#### D-02-23 — the language toggle is a guarded exit

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action.

#### D-02-24 — focus after Stay

> After Stay, focus returns to the control that started
> the exit when it is still focusable, otherwise to the page title.

#### D-02-25 — an application exit closes the dialog

> - **Decision:** When the Unsaved Changes dialog is open (an exit is held) and the application
>   itself then leaves the page or resets the form — a save in flight succeeds, is refused with
>   `409 project_archived`, or the `409 stale_write` reload makes the form clean again — the dialog
>   closes and the held exit is dropped: the application's result wins and Discard never runs the
>   held exit from the new page.

### docs/design/README.md

#### App shell — Header below 360 px (choosing a language)

> Choosing a language acts as the toggle does (Unsaved Changes first on a changed
> form).

#### App shell — Header menus (focus)

> Enter, Space,
> ArrowDown or a click opens the menu and the focus moves to its first option; ArrowUp and
> ArrowDown move between the options, Home and End go to the first and the last, a typed letter
> goes to the option that starts with it; Enter or Space chooses; Escape or a click outside
> closes it and returns the focus to the button; Tab closes it and moves on.

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form.

#### Foundations — Forms

> - **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
>   Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25).

### docs/runbooks/keyboard-verification.md

#### M-4, M-5 (expected results)

> | M-4 | B | 320 | Down to УКР, Enter | menu closes, page in `uk`; the focus is on the languages menu button (D-03-10); elsewhere is `not met`, layer `web` |
> | M-5 | B | 320 | In `uk`: open, Space on EN | page back in `en`; the focus is on the languages menu button, as in M-4 |

#### M-9 (expected result)

> | M-9 | B | 360 | Tab to the EN / УКР toggle; Enter or Space on УКР, then EN | a toggle, not a menu; visible focus on the toggle (the ring); the locale switches; the focus stays on the chosen option (D-03-10); elsewhere is `not met`, layer `web` |

#### D-6c (expected result)

> | D-6c | B | 1280 | Same, leave by the language toggle | as D-6a; focus returns to the EN / УКР toggle |

#### D-7c (expected result)

> | D-7c | B | 1280 | Same as D-6c, Discard Changes | the locale changes; edits dropped; after Discard the focus is on the EN / УКР toggle (D-03-10); elsewhere is `not met`, layer `web` |

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>   - components with behavior (validation messages, disabled states, empty/error states),
>     queried by role and accessible name, not by CSS class;

### docs/adr/ADR-003-react-compiler.md

#### Decision 3 — code rules

> - no manual memoization for render performance;
>   - components and hooks follow the Rules of React (pure render, no mutation, hooks at the top
>     level);

## Existing code

Facts for the spec; the cause is not established here (story Notes, US-00-18-ops review R1).

| What                           | Where                                                                                                                                                 | Fact relevant to the cause                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useLocaleToggle`              | `apps/web/src/features/i18n/hooks/use-locale-toggle.ts`                                                                                               | `handleSelect(next)` → `request(() => void select(next))` of the leave guard; `select` awaits the Server Function `setLocaleCookie`, then `router.push(swapLocale(pathname, next) + window.location.search)`. Nothing handles focus. Shared by the toggle and the menu                                                                                                                                                                                                    |
| `LocaleToggle`                 | `features/i18n/components/locale-toggle.tsx`                                                                                                          | `role="group"` named by `localeToggle.label`; two `button`s with `lang` and `aria-pressed`; also used on auth pages (`components/layout/auth-layout.tsx`)                                                                                                                                                                                                                                                                                                                 |
| `LocaleMenu`                   | `features/i18n/components/locale-menu.tsx`                                                                                                            | `DropdownMenu` trigger named `localeToggle.menu` ("Language: EN" / "Мова: УКР"); `DropdownMenuRadioItem onChoose` → `handleSelect`                                                                                                                                                                                                                                                                                                                                        |
| `useDropdownMenu`              | `apps/web/src/hooks/use-dropdown-menu.ts`                                                                                                             | On a choice, `handleCloseAutoFocus` focuses the trigger and then runs the action, so the leave guard records the trigger as origin (09a header-menu rule)                                                                                                                                                                                                                                                                                                                 |
| `AppHeader`                    | `apps/web/src/components/layout/app-header.tsx`                                                                                                       | Renders both `LocaleToggle` (`hidden xs:flex`) and `LocaleMenu` (`xs:hidden`); CSS shows one. Two live instances in the DOM                                                                                                                                                                                                                                                                                                                                               |
| Root layout                    | `apps/web/src/app/[locale]/layout.tsx`                                                                                                                | The root layout is the dynamic `[locale]` segment. `I18nProvider`, `LeaveGuardProvider`, `QueryProvider` and every shell (header included, via `(protected)/layout.tsx`) sit under it, so a switch changes the param of the root segment                                                                                                                                                                                                                                  |
| Soft vs full navigation        | `apps/web/node_modules/next/dist/client/components/router-reducer/is-navigating-to-new-root-layout.js`                                                | Next 16.4.5 compares root-layout segments "ignoring dynamic param _values_": `/en/...` → `/uk/...` is a client (soft) navigation, not a full page load                                                                                                                                                                                                                                                                                                                    |
| `cacheComponents: true`        | `apps/web/next.config.ts` (asserted in `next.config.spec.ts`)                                                                                         | Per `apps/web/node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`, routes are hidden with React `<Activity>` (`display: none`) rather than unmounted; up to 3 routes are kept. The focused button of the old-locale tree may stay in the DOM, hidden, while the new tree shows another instance                                                                                                                                                          |
| Leave guard                    | `apps/web/src/hooks/use-leave-guard-state.ts`                                                                                                         | `request` records `document.activeElement` as origin. Stay: `restoreFocus(origin)`. Discard: `isFocusKept = true`, so the dialog's `onCloseAutoFocus` only prevents the default (no focus restore), then `leave()` pops the history sentinel and runs the held action after `popstate` + a macrotask (or 500 ms). Regression to keep green (D-02-25): spec "does not pull focus back to the old origin or the title after that close" in `use-leave-guard-state.spec.tsx` |
| `restoreFocus`                 | `apps/web/src/lib/utils/restore-focus.ts`                                                                                                             | Focuses the origin if connected and enabled, else `main h1` — the page-title landing D-03-10 forbids after a switch                                                                                                                                                                                                                                                                                                                                                       |
| Leave-guard provider and hooks | `providers/leave-guard-provider.tsx`, `providers/leave-guard-context.ts`, `hooks/use-leave-guard.ts`, `hooks/use-unsaved-changes-guard.ts`            | Shared, not a feature (module map); story allows changing it only if the cause lies there                                                                                                                                                                                                                                                                                                                                                                                 |
| Specs that pass today          | `features/i18n/components/locale-toggle.spec.tsx`, `locale-menu.spec.tsx`, `hooks/use-locale-toggle.spec.tsx`, `hooks/use-leave-guard-state.spec.tsx` | All mock `next/navigation` (`push` is a `vi.fn()`); no navigation, re-render or remount happens, so focus after the switch is never exercised                                                                                                                                                                                                                                                                                                                             |
| Test helpers                   | `apps/web/src/test/render-with-i18n`, `apps/web/src/test/fake-leave-guard` (`fakeLeaveGuard`, `guardWrapper`)                                         | Reuse in new specs                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Messages                       | `features/i18n/messages/{en,uk}.json` → `localeToggle.*`                                                                                              | No new strings (story)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Answered by the repository

| #   | Question                                                   | Answer                                                                                                                                                                                                                      | Source                                                          |
| --- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| R1  | Where did the focus land in the failing rows?              | Not recorded precisely: M-4/M-5 "no focus on the languages button", M-9 "the focus is lost", D-7c "no focus after Discard", in Chrome, Firefox and Safari-on, Dashboard (320/360) and Edit Project (1280). Not "page title" | `docs/stories/epic-00/US-00-18-ops/implementation.md` → Not met |
| R2  | Is a shared cause established?                             | No: "plausible but not established"                                                                                                                                                                                         | US-00-18-ops `review.md` R1                                     |
| R3  | Which control holds the focus after the switch at 360 px+? | The chosen option, which in the new locale is the active one (`aria-pressed="true"`)                                                                                                                                        | D-03-10, runbook M-9                                            |
| R4  | At 320–359 px?                                             | The languages menu button (closed), now named in the new locale                                                                                                                                                             | D-03-10, runbook M-4, M-5                                       |
| R5  | After Stay on Page?                                        | Unchanged: back to the toggle (D-02-24, runbook D-6c); covered by `use-leave-guard-state.spec.tsx` "returns focus to the control that started the exit"                                                                     | D-02-24                                                         |
| R6  | New strings, mockups, design changes?                      | None                                                                                                                                                                                                                        | story "UI"                                                      |
| R7  | Runbook change?                                            | None: it already expects D-03-10                                                                                                                                                                                            | story Notes                                                     |
| R8  | How is real browser focus proven?                          | Manual, `browser-only`: the human re-runs M-4, M-5, M-9, D-7c in Chrome, Firefox, Safari-on at HUMAN_ACCEPTANCE; no Playwright                                                                                              | D-03-01 item 6, D-03-09 (6), stage-contract → Manual checks     |
| R9  | Where does the D-03-10 rule get promoted, and by whom?     | 09a → Keyboard by the story at acceptance (review → Promote); the README sentence by the orchestrator (stories never write `docs/design/`)                                                                                  | D-03-10 Promote, story Notes                                    |
| R10 | Is `/en` → `/uk` a full page load?                         | No, a soft navigation in Next 16.4.5 (param values ignored)                                                                                                                                                                 | `is-navigating-to-new-root-layout.js`                           |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** The story asks for tests of AC-1…AC-4 that "fail before the fix for the reason
  the browser does". The specs run in jsdom with a mocked `next/navigation`, and automated browser
  tests are not approved (D-03-01 item 6). Is it acceptable that the spec names the cause and the
  test reproduces that mechanism in jsdom (for example: the old-locale header hidden or
  unmounted and a new-locale header mounted, as the router does) and asserts the focus there?
- **Why it matters:** It fixes what the TEST_FIRST red run must prove and keeps a spec that only
  checks `push` from passing as "proof".
- **Recommended:** Yes. The jsdom spec reproduces the named mechanism and must fail on today's
  code. The real focus after a real navigation stays `browser-only` (D-03-09 (6)). The human
  re-runs M-4, M-5, M-9 and D-7c in three browsers at HUMAN_ACCEPTANCE.

### Q2 [scope] — non-blocking

- **Question:** `LocaleToggle` is also on the signed-out auth pages (`auth-layout.tsx`), outside
  the app header. D-03-10 speaks of "the header". Should the fix (one hook) also keep the focus on
  the toggle there, and is that tested?
- **Why it matters:** One shared hook is likely to change behaviour on both. The spec must say
  whether the auth pages are in or out.
- **Recommended:** Same behaviour wherever the toggle appears, since it is one control and one
  hook. Test only the header rows of the ACs. Record the auth pages as covered by the same code
  path, not as a new AC.

## Needs an ADR

None.

## Drift

None. NFR-005 and the design README → Dialogs send the focus "to the page title when that
control no longer exists". D-03-10 does not contradict them: after a switch the language control
still exists, in the new locale, so the focus belongs on it.

## Mockups (web)

None. The story has no panel and the header controls are unchanged (design README → App shell,
Header menus).
