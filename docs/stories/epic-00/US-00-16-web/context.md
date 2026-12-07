---
artifact_type: context
story: US-00-16-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T12:49:49Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 6e8712bb30ba }
  - { path: docs/architecture/module-map.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 53bf44b262fc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 6e8712bb30ba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9920eda5a3f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7f2e51c438ba }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 6e8712bb30ba }
---

# US-00-16-web — Context

## Story in one line

A layout-only pass (D-03-01 item 2, BRD D33) over every page EPIC-01 and EPIC-02 delivered and
the three system pages, so that none has horizontal page scroll at 320 px in `en` and `uk`
(NFR-006, FR-044), Login and the Dashboard stay fully usable, and pages above 360 px do not
change; fixes are class changes, anything bigger is reported and split off.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### D33 (Q34)

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9. Affects every epic's mobile gate, EPIC-10, EPIC-11, the design README; the pages delivered by EPIC-01 and EPIC-02 are checked at 320 px by a story of EPIC-03.

#### FR-044

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### FR-045 — header below 360 px

> - Given the viewport is narrower than 360 px (320–359 px), then the header offers the languages as a dropdown menu; from 360 px it shows the EN / УКР toggle (D34).

#### BR-006 — Full Name length

> - **Rule:** Required; trimmed; 2–100 characters.

#### BR-007 — Project name length

> - **Rule:** Name required, trimmed, 2–100 chars; unique per Workspace ignoring case and surrounding whitespace (concurrency-safe); Description optional ≤1,000; Priority P1/P2/P3 required with no preselection.

### docs/epics/EPIC-03_Goals_Management.md

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 2

> 2. **320 px pass** over the pages delivered by EPIC-01 and EPIC-02 (NFR-006, D33): no horizontal
>    page scroll at 320 px → US-00-16-web.

#### D-03-01 — browser tests

> Automated browser tests (Playwright) are **not** approved; they are
> considered at EPIC-11.

#### D-03-01 — EPIC-01 keyboard

> The keyboard changes to the EPIC-01 authentication screens are not part of this epic (EPIC-10
> HARD-11, HARD-09 item 7).

### docs/design/README.md

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below.

#### Foundations — Tables (display)

> `table`, `tr`, `th` and `td` keep their table
> `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
> semantics.

#### Foundations — Messages (toast)

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049).

#### System pages — frames

> - **One block, two frames.** A page-level state is a status icon, the code (`404`, `403`; none
>   on Error), the `h1.page-title`, one sentence and at most two actions. Inside the app shell it
>   is a `.card` in the page column; without the shell it sits in the `AuthLayout` card under the
>   logo.

> - **Shell or not.** A signed-in user keeps the app shell on Not Found, Access Denied and a page
>   Error. The frame without the shell is only for a URL with no usable locale (English, no
>   toggle) and for an error of the shell itself.

#### App shell — other PNG mockups

> use those mockups for the **page content area only**.

#### App shell — header below 360 px

> Below 360 px the header is `px-2`, the logo link `px-1`, the
> profile button `px-0` and the Menu button does not shrink, so the logo, the language control
> and the profile button fit one row at 320 px.

#### EPIC-02 — List

> Below `sm` (640 px) the Goals column is hidden and the count is a small muted line under the Name, so the table fits 320 px
> (owner, 2026-11-28; drawn in mockup 01).

#### EPIC-02 — Actions row

> - **Actions row.** Cancel then Submit at every width: below `sm` Cancel sits above Submit, in
>   DOM and Tab order (`.form-actions`, US-00-14-web; owner, 2026-11-30). Mockups 02 and 04 and the
>   Goal forms of EPIC-03 are drawn this way.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

#### Decision 3 — Playwright

> 3. **Playwright** for a few end-to-end journeys (sign in, add a Contribution, finalize a week).
>    Added by the first story that delivers such a journey, not before.

No other ADR binds a layout-only story (ADR-002…020 decide api, data, formatting and session
matters this story does not touch; ADR-003 applies only if a component is added).

## Existing code

Paths under `apps/web/src/`. Frames first: a fix in a frame fixes every page that uses it.

| What                                                                                                                  | Where                                                                                                                                                                                                                                         | Use                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthFrame` (`px-4 py-6`, `max-w-md`, `.card` = `p-5`)                                                                | `components/layout/auth-frame.tsx`; used by `AuthLayout` (`(auth)`, `(public)`, `(onboarding)` layouts) and bare system pages                                                                                                                 | Frame of Login, Create Account, Forgot Password, Check Your Inbox, Session Expired, Reset Password, Verify Email, Terms, Privacy, Welcome; content about 246 px wide at 320 |
| `AppShell` (`main` = `min-w-0 flex-1 p-4 md:p-6`)                                                                     | `components/layout/app-shell.tsx`                                                                                                                                                                                                             | Frame of Dashboard, Account, Projects pages, in-shell system pages; sidebar is a drawer below `md` (`nav-drawer.tsx`)                                                       |
| `AppHeader`                                                                                                           | `components/layout/app-header.tsx`                                                                                                                                                                                                            | Owned by US-00-13-web (DONE, its AC-5 covers 320/360/374/375 px); checked here, not changed                                                                                 |
| `LocaleToggle`, `LocaleMenu`                                                                                          | `features/i18n/components/`                                                                                                                                                                                                                   | Header and auth-frame language controls                                                                                                                                     |
| `.page-column`, `.form-actions`, `.card`, `.page-title`                                                               | `styles/components.css`                                                                                                                                                                                                                       | Shared classes; a fix here changes every page (09-styles)                                                                                                                   |
| `--breakpoint-xs: 22.5rem` (`xs:`)                                                                                    | `styles/theme.css`                                                                                                                                                                                                                            | The only sub-`sm` breakpoint (09-styles, US-00-13-web)                                                                                                                      |
| `ProjectPageHeader` (title `break-words`, actions stack below `sm`)                                                   | `features/projects/components/project-page-header.tsx`                                                                                                                                                                                        | Header of Create, Details, Edit Project                                                                                                                                     |
| `ProjectTable`, `ProjectTableFallback`                                                                                | `features/projects/components/project-table.tsx`, `project-table-fallback.tsx`                                                                                                                                                                | Already fitted to 360 px by US-02-09-web: `wrap-anywhere` name link, `hidden sm:table-cell` columns, `w-3/4 sm:w-40` skeleton bars                                          |
| `ProjectStatusFilter`                                                                                                 | `features/projects/components/project-status-filter.tsx`                                                                                                                                                                                      | Pill-link filter row of the Projects List                                                                                                                                   |
| `ConfirmDialog` (`w-[calc(100vw-2rem)] max-w-md`, `max-h-[calc(100dvh-2rem)]`, actions `flex-col-reverse` below `sm`) | `components/ui/confirm-dialog.tsx`; `UnsavedChangesDialog`, `ArchiveProjectDialog` use it                                                                                                                                                     | Archive and Unsaved Changes dialogs                                                                                                                                         |
| `Toaster` (sonner 2.0.8, `offset` = `mobileOffset` = top 4rem, right 1rem)                                            | `components/ui/toaster.tsx`, `error-toast.tsx`                                                                                                                                                                                                | Error toast state of AC-2                                                                                                                                                   |
| `PageStateBlock` (actions full width below `sm`), `StateBlock`, `Banner`                                              | `components/ui/`                                                                                                                                                                                                                              | System pages, Empty / Error states, banners                                                                                                                                 |
| `UnverifiedBanner`                                                                                                    | `features/auth/components/unverified-banner.tsx`                                                                                                                                                                                              | Dashboard banner state                                                                                                                                                      |
| Google button, consent line, alert                                                                                    | `features/auth/components/google-button.tsx`, `google-consent.tsx`, `google-sign-in-alert.tsx`                                                                                                                                                | Google states of AC-1                                                                                                                                                       |
| System pages                                                                                                          | `components/layout/not-found-page.tsx`, `access-denied-page.tsx`, `page-error-page.tsx`, `app-error-page.tsx`; `app/global-not-found.tsx`, `app/global-error.tsx`, `app/[locale]/error.tsx`, `app/[locale]/(protected)/{error,forbidden}.tsx` | AC-3 in and outside the shell                                                                                                                                               |
| Messages                                                                                                              | `features/i18n/messages/en.json`, `uk.json`                                                                                                                                                                                                   | The `uk` texts of AC-4; no string change expected                                                                                                                           |
| Class-assertion precedent                                                                                             | `features/projects/components/project-table.spec.tsx` (`toHaveClass('hidden', 'sm:table-cell')`, `wrap-anywhere`)                                                                                                                             | Model for "automated assertions where a class decides the layout"                                                                                                           |

## Answered by the repository

| #   | Question                                            | Answer                                                                                                                                                                                                                                                                                              | Source                                                                      |
| --- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| R1  | How are widths verified?                            | Vitest runs in jsdom, which has no layout, and Playwright is not approved in this epic. So AC-1…AC-4 are manual-check rows (exact steps, recorded `not met` until made; the human makes them at HUMAN_ACCEPTANCE), plus `toHaveClass` assertions on each class a fix adds or that decides a layout. | ADR-001 Decision 1, 3; D-03-01; story Notes; stage-contract "Manual checks" |
| R2  | Class assertions vs "not by CSS class"?             | ADR-001 Decision 2 is about querying elements; asserting a layout class on an element found by role is the accepted practice since US-02-09-web.                                                                                                                                                    | `project-table.spec.tsx`; 09-styles (US-02-09-web line)                     |
| R3  | What if a page needs more than a class change?      | It is reported in `implementation.md` and split off by a backlog amend; the story does not grow.                                                                                                                                                                                                    | story Notes                                                                 |
| R4  | May the header change?                              | No. It is checked at 320 px; a defect is reported (R3).                                                                                                                                                                                                                                             | story Notes; US-00-13-web AC-5                                              |
| R5  | Keyboard behaviour of the EPIC-01 screens?          | Not changed here.                                                                                                                                                                                                                                                                                   | D-03-01; story Notes                                                        |
| R6  | Does AC-4 apply to Global Not Found ("No locale")?  | No: it is English only, with no toggle.                                                                                                                                                                                                                                                             | design README → System pages "Shell or not"; 10-localization                |
| R7  | Mobile mockups for EPIC-01 / EPIC-02?               | None exist and none are required. The 320 px layout follows Foundations "Mobile" (one column below `sm`, columns hidden as muted lines).                                                                                                                                                            | EPIC-03 mobile gate; design README → Foundations "Mobile"                   |
| R8  | How does a table fit?                               | Hide columns with `hidden sm:table-cell` (never change the table `display`), and use `wrap-anywhere` for user names in cells.                                                                                                                                                                       | design README → Tables; 09-styles                                           |
| R9  | Which sub-`sm` breakpoint may a fix use?            | Only `xs:` (360 px); no new breakpoint token without a new rule.                                                                                                                                                                                                                                    | 09-styles; theme.css                                                        |
| R10 | Add Contribution and Reflection (named in NFR-006)? | They do not exist yet. Their epics carry the gate.                                                                                                                                                                                                                                                  | story Notes                                                                 |
| R11 | Strings?                                            | None expected. A new string would need `en` and `uk` keys in the same change.                                                                                                                                                                                                                       | story "Strings: none expected"; 10-localization                             |
| R12 | Is US-00-18-ops affected?                           | It depends on this story: the keyboard pass runs on the layout this story leaves.                                                                                                                                                                                                                   | backlog (US-00-18-ops depends on US-00-16-web)                              |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** AC-5 says a changed page "still matches its mockup at 360, 640, 1024 and 1440
  px". EPIC-02 and the system pages have HTML mockups at those widths. The EPIC-01 mockups are
  desktop PNG boards, valid for content only (design README → App shell). What does AC-5 mean
  for an EPIC-01 page?
- **Why it matters:** it decides the manual-check rows for AC-5 and what the reviewer compares
  against.
- **Recommended:** For EPIC-01 pages, AC-5 means "no visible change from 360 px up compared with
  the build at the base commit", checked by hand side by side. For EPIC-02 and the system pages
  the HTML mockups are the reference. A fix scoped to below `xs` or `sm` keeps this true by
  construction.

### Q2 [states] — blocking

- **Question:** Does the 320 px check data include the longest user-authored values: a
  100-character Project name with no spaces (BR-007) and a 100-character Full Name (BR-006)?
  These would appear in the Projects table, the Details and Edit titles, the Archive dialog text,
  the profile menu and the Account page.
- **Why it matters:** user-authored names are the most likely source of overflow (09-styles
  added `wrap-anywhere` for this reason). Without them, a page can pass with sample data and
  still scroll sideways for a real user.
- **Recommended:** Yes. Each page that shows a user name gets one row with an unbroken
  100-character name, in addition to its normal sample data.

### Q3 [copy] — non-blocking

- **Question:** A `uk` text may still clip at 320 px after a layout fix, for example a long
  button label on one line. Is it reported (R3), or may the story change the `uk` wording?
- **Why it matters:** the story expects no string changes. Rewording touches FR-044 copy, which
  is the owner's decision.
- **Recommended:** Let the text wrap; never truncate or shorten it. If wrapping cannot fix it
  with a class change, report it and split it off (R3). Do not change any wording.

### Q4 [acceptance] — non-blocking

- **Question:** NFR-006 says Login and the Dashboard are "fully usable" at 320 px. What does the
  check verify beyond "no horizontal scroll"?
- **Why it matters:** this turns AC-1's second half into concrete check steps.
- **Recommended:** Every control and text is visible without horizontal scroll or zoom. Nothing
  is clipped or overlapped. Every control can be operated, with targets of at least 24 by 24 px
  (09a, WCAG 2.5.8). On Login this covers the email form, Google, the alerts and the links. On
  the Dashboard it covers the header, the drawer, the banner and its dismiss control.

### Q5 [scope] — non-blocking

- **Question:** Who makes the manual 320 px checks, in which browser, and what evidence do they
  record?
- **Why it matters:** the list is long: about 19 pages, their states, and two locales. Under the
  contract a web manual check without evidence becomes a "Before accepting" step for the human.
- **Recommended:** `tests.md` holds one checklist grouped by frame (auth frame, app shell, bare
  system frame), listing page × state, with `en` and `uk` checked at 320 px. The implementor
  makes it if its tools can drive a browser. Otherwise the human makes it at acceptance in
  Chrome's device toolbar at 320 px, recording pass or fail per row and a screenshot only for a
  failure. Safari and Firefox belong to the keyboard pass (US-00-18-ops), not here.

## Needs an ADR

None.

## Drift

- `ADR-001 Decision 3 vs D-03-01 item 6`: ADR-001 adds Playwright with the first journey story.
  The owner's D-03-01 (2026-11-29) does not approve automated browser tests in this epic. D-03-01
  is in force here, so no Playwright is added (R1).
- `EPIC-03 mobile gate heading cites D9`: the text says 320 px, which matches D33. D33 supersedes
  the 360 px of D9 inside the BRD. No conflict in substance.

## Mockups (web)

- `docs/design/mockups/foundations/index.html`: Foundations, including Mobile.
  `foundations/app-shell.html`: the header at every width (checked, not changed).
- `docs/design/mockups/epic-02-projects/01-projects-list.html`: Active, Archived, All, Empty,
  Empty · Archived, Loading, Error. `02-create-project.html`: Default, Validation, Duplicate
  name, Loading, Error, Unsaved changes. `03-project-details.html`: Active, Archive dialog (+
  pending, error), Archived, Restore (+ pending, error), Loading, Error. `04-edit-project.html`:
  Default, Validation, Duplicate name, Loading, Error, Changed elsewhere, Unsaved changes.
- `docs/design/mockups/system-pages/01-not-found.html` (Unknown page, Resource, No locale),
  `02-access-denied.html`, `03-error.html` (Page error, Retrying, App error).
- EPIC-01 PNG boards, content only (`docs/design/mockups/epic-01-auth/`):
  - `login-page.png` and `sign-in-states.png`: Login.
  - `create-account.png` and `registration-states.png`: Create Account, Check Your Inbox.
  - `forgot-password-states.png`: Forgot Password.
  - `password-reset-states.png`: Reset Password.
  - `email-verification.png`: Verify Email.
  - `session-management-flow.png`: Session Expired.
  - `google-sign-in-screens.png`: the Google button, consent line and alert.
  - `sign-in-welcome.png`: Welcome.
  - `account-settings-profile.png`: Account.
