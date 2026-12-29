# Design — Mockups

Mockups for the MVP, grouped by epic: PNG boards (EPIC-01) and HTML mockups (EPIC-02…08). Light theme, white/gray surfaces with an
orange accent, Grafana-inspired compact layout.

**Mockups are visual references, not requirements.** When a mockup disagrees with an epic
specification, the BRD or the PRD, the written document wins. Each epic lists its approved
design corrections; sample names, numbers, dates, IDs and domains in mockups are illustrative.

Originals are archived unchanged in `start/docs/input/` (outside this repo); the "Source" column
gives the original filename so the trace back is unambiguous.

## HTML mockups (EPIC-02 onwards)

From EPIC-02 on, the layout reference of an epic is a set of **HTML mockups**, not a PNG. They are
built from the real color tokens (`apps/web/src/styles/theme.css`) and the same Tailwind classes
as `apps/web`, and each screen shows its URL, screen name and UI state (EPIC-02 §4).

- Open a file in a browser (internet access is needed for the Tailwind and icon scripts). The dark
  bar on top is the annotation, not part of the product: it switches the **state** and carries
  the notes of that state. The language control in the page header (the **EN / УКР** toggle, a
  menu below 360 px) switches the language. Resize the window to check 320–1440 px.
- Start at [foundations/index.html](mockups/foundations/index.html); each epic folder has an
  `index.html` with every screen and state.
- **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
  component choice, spacing and copy where those documents are silent. A note marked
  **PROPOSAL** is not approved until the story's clarification confirms it.
- When an epic's HTML mockups are approved, its PNG boards are removed. EPIC-01 keeps its PNG
  mockups and corrections as they are.
- A design change after approval is made in the mockup first, then in the story.
- `mockups/_shared/mockup.js` holds the app shell and copies of the shared class strings
  (`button-variants.ts`, `field-surface.ts`, `utilities.css`, `components.css`). Stories never
  write `docs/design/` (`stage-map.yaml` → `write_paths`), so the copies are brought in line with
  `apps/web` when the next epic's mockups are prepared (step 1 below).

## Preparing an epic's mockups (before `/so:epic`)

The delivery workflow draws nothing: `BACKLOG_SYNC` and the web stages only read this file and
the mockups. An epic with screens therefore gets its HTML mockups **before** it is sliced.
Mockups approved after the backlog cost rework stories (EPIC-02: US-02-06-web, US-00-08-web).
The owner does this with an agent in an ordinary session; it is not a workflow stage.

1. **Sync the shared copies.** Bring `mockups/_shared/mockup.js` in line with `apps/web` as it
   is now (`button-variants.ts`, `field-surface.ts`, `utilities.css`, `components.css`, the
   tokens of `theme.css`).
2. **Draw** `mockups/epic-<nn>-<slug>/`: one HTML file per screen of the epic's screen
   inventory with every UI state it lists, an `index.html`, and one `<slug>.js` with the sample
   data and render functions. Sources: the epic (inventory, flows, design corrections), the
   Foundations and the app shell from `_shared`. The PNG boards are a hint for content only.
   Where the epic is silent the mockup proposes, and the note is marked **PROPOSAL**.
3. **Owner review.** Corrections go into the mockup. A correction that changes behavior goes
   into the epic first (precedence above).
4. **Approve.** Rewrite the epic's section below in the EPIC-02 shape: the line
   `**Reference: the HTML mockups**` with the index link and the approval date, the screen table
   (file, route, states) and the decisions the mockups make where the epic is silent. Remove the
   epic's PNG boards. A rule every later epic must follow goes to Foundations.
5. **Commit** as `docs(design): …` on `dev`, or on the current epic branch while an epic is
   still in delivery (it reaches `dev` with that epic). `/so:epic` looks for the line of step 4
   and asks when it is missing (`story-orchestrator` → `epic-flow.md` → Preconditions).

## Foundations

Shown in [foundations/index.html](mockups/foundations/index.html). They bind every page inside
the app shell from EPIC-02 on.

- **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
  starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.
- **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
  on the right from `sm` and stacked full-width below. A page under a list (create, details,
  edit) has a **back link** above the title that names its parent; there are no breadcrumbs.
- **Templates.** List: header, filter row, a table in `.card` (`p-0`). Details: header, optional
  banner, one `.card` per section. Form: header, the form in `.card p-6 sm:p-8`, fields
  `gap-6`, the actions last with no divider line, Cancel left of the submit. Confirmation: a
  centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.
- **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
  icon actions in a table row are `ghost` `icon` controls with an accessible name: a link when
  they navigate, a button when they act on the page (web-patterns §9a). The confirm
  button of an action that removes data is the filled `destructive` variant (white on
  `--destructive`) with the trash icon (owner, 2026-12-07; first used by Delete Contribution);
  Archive is not such an action and keeps the primary button.
- **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
  page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
  `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
  and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
  `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
  semantics. The exceptions are the Plan form below 400 px (EPIC-06) and Weekly Attention By
  goal and Goal progress below 640 px (EPIC-08): their parts change display and each carries
  its explicit table role.
- **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
  is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
  control that opened the dialog, or to the page title when the action removed that control;
  Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
  (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
  control in the title row and opens with the focus on its first field that needs input; its
  padding is 16 px below 360 px.
- **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
  Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
  color alone.
- **Filters in the URL.** A view filter (Active / Archived / All) is a row of pill links with
  `aria-current`; other filters are the shared Select or DatePicker; no counts.
- **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
  `badge-warning` with a clock icon.
- **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
  failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
  success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
  shown inside its dialog. A banner reports a lasting state of the page and may carry one link
  under its text; a state block (icon, title, text, optional action) replaces the content for
  Empty and load Error, and skeleton rows for Loading.
- **Forms.** Leaving a changed create or edit form by anything but Cancel opens the Unsaved
  Changes dialog, Stay on Page / Discard Changes (BRD FR-050, D-02-23…25). Enter in a single-line
  field or a group of options moves the focus to the next field and does not submit (from a
  group of options it leaves the group; arrows choose inside it); with no field after it, the
  focus moves to the submit button (D37); in a multi-line field it is a new line; the form is
  submitted by its button or Ctrl/Cmd+Enter (BRD FR-051). Enter is left alone on a button and a
  link, and while an input method is composing text; Enter on a closed select opens its list and
  does not submit, in every browser (D-03-37). Sign in, registration and the password forms keep
  Enter as submit. A choice from a list is the shared `Select`, a listbox on
  `@radix-ui/react-select` (D-03-46), with the field surface.
- **Dates.** Every date field is the shared `DatePicker` (owner decision, 2026-12-07; it replaces
  the native date input, whose format and calendar differ by browser and system): a button with
  the field surface that shows the date in the language of the page (ADR-020, "Nov 28, 2026" /
  "28 лист. 2026 р.") and opens our calendar — `react-day-picker` in a
  `@radix-ui/react-popover` panel, both dependencies approved with the decision; versions are
  pinned by the story that adds them. The date is chosen in the calendar and is not typed, so
  D-03-19 (a partly typed date) no longer applies. The week starts on Monday in both languages
  (BRD BR-018); today has a ring, the chosen day is filled, a day outside the allowed range is
  dimmed. Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
  on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
  Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.
  Options of the one component: the first and last day that can be chosen ("today" is the
  date the server gives, in the timezone of the current week — BRD BR-013 — never the browser clock); Clear for an optional date; a
  month and a year Select in the caption for a date that may be far away (Deadline). Drawn in
  [Foundations](mockups/foundations/index.html) → Date picker.
- **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
  horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
  and 1440 px. A table that does not fit hides columns and shows their values as a muted line
  under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
  viewport).
- **Header languages.** 320–359 px: a menu; from 360 px: the EN / УКР toggle (App shell below).

## System pages

Pages no epic owns: what the user sees when a URL matches nothing, a resource is not theirs, or
the app fails. Index: [system-pages/index.html](mockups/system-pages/index.html). Drawn on
2026-11-27 and confirmed by the owner (D-02-18, D-02-19): what is marked PROPOSAL below is
decided as drawn.

| #   | File                                                                | Shown when                                        | States                                       |
| --- | ------------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------- |
| 01  | [01-not-found.html](mockups/system-pages/01-not-found.html)         | a URL matches no route; a resource does not exist | Unknown page, Resource (as built), No locale |
| 02  | [02-access-denied.html](mockups/system-pages/02-access-denied.html) | NestJS answers `403 forbidden` (ADR-011)          | Access denied                                |
| 03  | [03-error.html](mockups/system-pages/03-error.html)                 | an unexpected error is thrown while rendering     | Page error, Retrying, App error              |

- **One block, two frames.** A page-level state is a status icon, the code (`404`, `403`; none
  on Error), the `h1.page-title`, one sentence and at most two actions. Inside the app shell it
  is a `.card` in the page column; without the shell it sits in the `AuthLayout` card under the
  logo.
- **Shell or not.** A signed-in user keeps the app shell on Not Found, Access Denied and a page
  Error. The frame without the shell is only for a URL with no usable locale (English, no
  toggle) and for an error of the shell itself.
- **Actions.** Not Found and Access Denied: **Go to Dashboard** (primary). Page Error: **Try
  again** (primary) and Go to Dashboard (`outline`). App Error: Try again only.
- **Access Denied.** `403` of a resource read by ID is its own in-shell page (screen 02); it
  names no resource and shows nothing of it. `404` and a malformed id stay Not Found (D-02-18,
  web-patterns §6).
- **Error is not the load-error state.** A read that fails in an expected way stays the Error
  state block of its page (Foundations → Messages). Screen 03 is for a thrown error only and
  shows no error text, code or stack.

## App shell — the only correct layout

The header and left sidebar are correct **only** in the two PNG mockups below and in the shell
of the HTML mockups (`_shared/mockup.js`; the header at every width:
[foundations/app-shell.html](mockups/foundations/app-shell.html), approved by the owner on
2026-11-28). Headers and sidebars in every other PNG mockup (e.g. "Home" item, user block at the
sidebar bottom, no top header, different order) are wrong: use those mockups for the **page
content area only**.

| Reference                                                                                    | Shows                                                          |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [alignment-dashboard.png](mockups/general/alignment-dashboard.png)                           | Full app shell                                                 |
| [alignment-dashboard-profile-menu.png](mockups/general/alignment-dashboard-profile-menu.png) | Profile dropdown with **Log out** (EPIC-01 UF-04 / BRD FR-004) |

- **Header:** logo (left), which links to the Dashboard for a signed-in user (BRD FR-045, D28); language toggle and profile button (avatar initials + full name + chevron) on the right.
  The toggle is labelled **EN / УКР**, not "EN / UK" as drawn (BRD A4).
- **Header below 360 px** (BRD FR-045, D34): at 320–359 px the languages are a menu. Its button
  shows the current language (EN or УКР) and a chevron and is named "Language: EN"; the panel
  lists EN and УКР as `menuitemradio`, the current one with a check mark and `aria-checked`. It
  is a menu button like the profile menu (Header menus below). Choosing a language acts as the toggle does (Unsaved Changes first on a changed
  form). The breakpoint is the theme variable `--breakpoint-xs: 22.5rem` (`xs:`); both controls
  are rendered and CSS shows one. Below 360 px the logo is the mark alone — the name "Archipelago"
  is hidden visually and stays for assistive technology. Below `sm` the header is `px-2`, the logo
  link `px-0` and the profile button `px-0` (web-patterns §9), and the Menu button does not shrink, so the logo, the
  language control and the profile button fit one row at 320 px.
- The 360–374 px gap of the EPIC-01 header (the Menu button shrank to 22 px) was closed by
  US-00-13-web (D-03-01).
- **Header menus** (BRD FR-045, D38; replaces the disclosure built by EPIC-01): the profile menu
  and the languages menu are menu buttons built on one primitive
  (`@radix-ui/react-dropdown-menu`, approved by the owner on 2026-11-29). Enter, Space,
  ArrowDown or a click opens the menu and the focus moves to its first option; ArrowUp and
  ArrowDown move between the options, Home and End go to the first and the last, a typed letter
  goes to the option that starts with it; Enter or Space chooses; Escape or a click outside
  closes it and returns the focus to the button; Tab closes it and moves on. The name and
  "Personal Workspace" are a label of the menu, not an option. The sidebar is navigation, not a
  menu: a list of links reached with Tab. After a locale switch the focus stays on the language
  control (D-03-10).
- **Profile dropdown:** name + "Personal Workspace"; Account Settings, Security, Email, Preferences; **Log out** (the only logout entry point).
- **Sidebar:** Dashboard, Projects, Goals, Contributions, Weekly Focus, Reflection; a **Workspace** group with Settings and Account;
  Collapse control at the bottom.
- Auth pages and Welcome/onboarding have no sidebar (EPIC-01 UI-AC-06).

Decision: BRD Q19 / D17 (FR-045, A9).

## Naming

HTML: `docs/design/mockups/epic-<nn>-<slug>/<NN>-<screen>.html` (`NN` = the screen's number in the
epic's inventory), plus `index.html` and `<slug>.js`. PNG:
`docs/design/mockups/<epic-folder>/<screen-or-set>.png`. Kebab-case, no spaces. Multi-screen
boards whose header says "Set N/4" keep that number as `-set-N`.

## General

| File                                                                                         | Source                                     | Notes                                                           |
| -------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------- |
| [alignment-dashboard.png](mockups/general/alignment-dashboard.png)                           | `Archipelago Alignment Dashboard.png`      | **App-shell reference.** Page content: the EPIC-07 HTML mockups |
| [alignment-dashboard-profile-menu.png](mockups/general/alignment-dashboard-profile-menu.png) | `Alignment Dashboard Profile Menu.png`     | **App-shell reference** — profile dropdown with Log out         |
| [workspace-welcome-screen.png](mockups/general/workspace-welcome-screen.png)                 | `Archipelago Workspace Welcome Screen.png` | **Superseded** — Welcome has no sidebar (EPIC-01 UI-05, C11)    |

## EPIC-01 — Authentication & Onboarding

Spec: [EPIC-01](../epics/EPIC-01_Authentication_and_User_Onboarding.md) §8 (mockup inventory UI-01…).

| File                                                                              | Source                                                                                                                      |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [login-page.png](mockups/epic-01-auth/login-page.png)                             | `Archipelago SaaS Login Page.png`                                                                                           |
| [sign-in-welcome.png](mockups/epic-01-auth/sign-in-welcome.png)                   | `Archipelago Sign-In Welcome Screen.png`                                                                                    |
| [sign-in-states.png](mockups/epic-01-auth/sign-in-states.png)                     | `Archipelago Sign-In States UI Mockup.png`                                                                                  |
| [create-account.png](mockups/epic-01-auth/create-account.png)                     | `Archipelago Create Account UI Mockup.png`                                                                                  |
| [registration-states.png](mockups/epic-01-auth/registration-states.png)           | `Archipelago Registration States Mockup.png`                                                                                |
| [email-verification.png](mockups/epic-01-auth/email-verification.png)             | `Archipelago Email Verification UI Board.png`                                                                               |
| [forgot-password-states.png](mockups/epic-01-auth/forgot-password-states.png)     | `Archipelago Forgot Password States-1.png`                                                                                  |
| [password-reset-states.png](mockups/epic-01-auth/password-reset-states.png)       | `Archipelago Password Reset States(1).png`                                                                                  |
| [session-management-flow.png](mockups/epic-01-auth/session-management-flow.png)   | `Archipelago Session Management Flow.png` (identical copy `… Flow (1).png` dropped)                                         |
| [onboarding-journey.png](mockups/epic-01-auth/onboarding-journey.png)             | `Archipelago Onboarding Dashboard Journey.png` — superseded for the wizard by the HTML mockups of EPIC-06 (UI-05, UI-15…17) |
| [account-settings-profile.png](mockups/epic-01-auth/account-settings-profile.png) | `Archipelago Account Settings Profile Dashboard.png` — no avatar in MVP (D5)                                                |
| [google-sign-in-screens.png](mockups/epic-01-auth/google-sign-in-screens.png)     | `Archipelago EPIC-01 Workflow Screens.png` — **reference** for Continue with Google (UI-01…03, UI-19, UI-20)                |
| [google-sign-in-flow.png](mockups/epic-01-auth/google-sign-in-flow.png)           | `Archipelago Google Sign-In UX Flow.png` — **superseded** by the board above, except the corrections below                  |

### Continue with Google — corrections (D18–D21, 2026-11-10)

Both boards show the same 8 states: Login, Create Account, Session Expired, Redirecting, Google error on Login and on
Register, Account (Google-only), Delete Account re-auth. `google-sign-in-screens.png` is the reference because it keeps the
explicit consent checkbox for the email form (REG-01) and the language toggle on auth pages (slice Q5).

- **Layout (owner-confirmed 2026-11-10):** Continue with Google sits at the top, above the "or" divider and the email form on Login, Create Account and Session
  Expired. On Session Expired, the email path is labelled **Log in with Email**.
- **Consent on Create Account (D19):** add the line from `google-sign-in-flow.png` under the Google button, worded for
  Google: "By continuing with Google, you agree to the Terms of Service and Privacy Policy." The email form keeps its own
  checkbox. The flow board's single line "By creating an account, you agree…" without a checkbox is **not approved**: it
  would drop explicit consent for email registration.
- **Redirecting:** the title "Signing in with Google…" and the disabled button with a spinner are the reference.
- **Google errors:** the alert text is "Couldn't sign in with Google. Try again or use your email." (GOOG-07), and the alert
  can be dismissed (×). Entered email-form values are kept.
- **Session Expired copy:** the text depends on the reason. Inactivity or the 30-day limit is drawn; also add "signed in on
  another device" for a replaced session (UI-03, SES-01).
- **Account (Google-only):** the "Account Access — Signed in with Google · Active" card is the reference, with no Change
  Password (GOOG-08). Email is read-only. **Timezone belongs on Settings, not Account** (A9), so drop the row drawn here.
  Users with both a password and Google show Change Password as well.
- **Delete Account:** the modal asks for Continue with Google or Cancel and names the deleted data (FR-046, D21). Users with
  a password re-enter it instead.
- **App shell:** on both boards it is not authoritative. Use D17: sidebar Dashboard … Reflection plus a Workspace group with
  Settings and Account. The toggle label is **EN / УКР** (A4), not "EN UK".
- **Google button:** follows Google's sign-in branding guidelines (official "G" logo, white button, "Continue with Google"),
  not the orange accent.

## EPIC-02 — Projects

Spec: [EPIC-02](../epics/EPIC-02_Projects_Management.md) (§10 screen inventory + approved design corrections).

**Reference: the HTML mockups**, index [epic-02-projects/index.html](mockups/epic-02-projects/index.html).
Approved by the owner on 2026-11-26; the earlier PNG collage was removed.

| #         | File                                                                        | Route                 | States                                                                                          |
| --------- | --------------------------------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------- |
| 01        | [01-projects-list.html](mockups/epic-02-projects/01-projects-list.html)     | `/projects`           | Active, Archived, All, Empty, Empty · Archived, Loading, Error                                  |
| 02        | [02-create-project.html](mockups/epic-02-projects/02-create-project.html)   | `/projects/create`    | Default, Validation, Duplicate name, Loading, Error, Unsaved changes                            |
| 03, 05–07 | [03-project-details.html](mockups/epic-02-projects/03-project-details.html) | `/projects/[id]`      | Active, Archive dialog (+ pending, error), Archived, Restore (+ pending, error), Loading, Error |
| 04        | [04-edit-project.html](mockups/epic-02-projects/04-edit-project.html)       | `/projects/[id]/edit` | Default, Validation, Duplicate name, Loading, Error, Changed elsewhere, Unsaved changes         |

Decisions these mockups make where the epic is silent:

- **List.** Columns: Name, Priority, Goals, Actions (PRJ-BR-002). Below `sm` (640 px) the Goals
  column is hidden and the count is a small muted line under the Name, so the table fits 320 px
  (owner, 2026-11-28; drawn in mockup 01). The Name is the link to
  Details. Actions are View (always; hidden below `sm`, where the Name link is the way in) and
  Edit (Active rows only); Archive and Restore stay on Details (UF-04, UF-06). In the All filter
  an Archived row has the Archived badge. No filter counts, no sort control, no "N projects"
  footer. The list shows 50 rows, then Load More (PRJ-BR-026; EPIC-03 → Load More, mockup 17).
- **Goals (D-02-01, option b).** The Goals column shows `0` and Details has a Goals section with
  "No goals yet" until EPIC-03 delivers Goals, the real count (PRJ-BR-012) and Create Goal
  (EPIC-03 mockups 17 and 18).
  Details has no Activity tab, no aggregate progress and no "Last updated" (PRJ-BR-005).
- **Details.** Priority badge next to the title; Edit and Archive as `outline` actions. Archived:
  Archived badge, an info banner, and Restore as the only action.
- **Archive dialog** (BRD D43, D45; owner, 2026-12-17): one dialog. Its list says how many Goals are
  archived with the Project and restored with it, and names the weeks whose plans will need a
  review; a line that does not apply is absent. The button opens the dialog at once; while the
  data load, Archive Project is `aria-disabled`; when they cannot be read, the dialog shows an
  error with Try again and the button stays `aria-disabled`.
- **Create and Edit.** One form; no divider line above the actions. The page column is
  left-aligned (`max-w-6xl`, card `max-w-3xl`), with a back link to Projects above the title
  (Create was brought in line by US-02-06-web).
- **Toasts** are top right for the whole product (built by US-00-08-web, web-patterns §7) and
  shown only for errors (BRD FR-049, D-02-22). After Save Changes and after Restore the page is
  state 03 Active with no notification; the "Save success" and Restore "success" states were
  removed on 2026-11-28.
- **Unsaved changes** (BRD FR-050): leaving Create or Edit with changed values opens the Unsaved
  Changes dialog (Stay on Page / Discard Changes); Cancel leaves without it. Drawn as the state
  "Unsaved changes" of mockups 02 and 04.
- **Enter** in Create and Edit Project follows BRD FR-051 (Foundations → Forms).
- **Actions row.** Cancel then Submit at every width: below `sm` Cancel sits above Submit, in
  DOM and Tab order (`.form-actions`, US-00-14-web; owner, 2026-11-30). Mockups 02 and 04 and the
  Goal forms of EPIC-03 are drawn this way.
- **Approved** (owner, 2026-11-26): the row actions above and the Archive failure shown inside
  the dialog. The `success` toast tone for Save and Restore was withdrawn on 2026-11-28 (BRD
  FR-049, D31). The message after `409 stale_write` on Edit was settled by US-02-04-web
  (web-patterns §7).

## EPIC-03 — Goals

Spec: [EPIC-03](../epics/EPIC-03_Goals_Management.md) (§6 screen inventory, §6.1 design corrections).

**Reference: the HTML mockups**, index [epic-03-goals/index.html](mockups/epic-03-goals/index.html).
Approved by the owner on 2026-11-28; the earlier PNG boards were removed.

| #            | File                                                                     | Route              | States                                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01–05        | [01-goals-list.html](mockups/epic-03-goals/01-goals-list.html)           | `/goals`           | Default, Filtered, All, Archived, Empty · Archived, Empty · filtered, Empty · no goals, Loading, Error, Load More (+ loading, error)                                                                                                                              |
| 06–08        | [06-create-goal.html](mockups/epic-03-goals/06-create-goal.html)         | `/goals/create`    | Default, From Project, Validation, Duplicate name, Loading, Error, Project archived meanwhile, Project not available, No active project, Unsaved changes                                                                                                          |
| 09–12, 14–16 | [09-goal-details.html](mockups/epic-03-goals/09-goal-details.html)       | `/goals/[id]`      | Active, Overdue, Active at 100%, Completion dialog (+ pending, error), Completed, Reopen (pending, reopened, error), Archive dialog (+ pending, error), Archived, Restore (pending, restored, error), Project archived, Goal and Project archived, Loading, Error |
| 13           | [13-edit-goal.html](mockups/epic-03-goals/13-edit-goal.html)             | `/goals/[id]/edit` | Default, Completed goal, Validation, Duplicate name, Loading, Error, Changed elsewhere, Unsaved changes                                                                                                                                                           |
| 17           | [17-projects-list.html](mockups/epic-03-goals/17-projects-list.html)     | `/projects`        | Active, All — the real Goals count (D-02-01); Load More (+ loading, error) (D-03-39)                                                                                                                                                                              |
| 18           | [18-project-details.html](mockups/epic-03-goals/18-project-details.html) | `/projects/[id]`   | Active with goals, Active without goals, Archived — the Goals section (D-02-01)                                                                                                                                                                                   |

Numbers 01–16 follow EPIC-03 §6; 17 and 18 are the parts EPIC-02 left for this epic (D-02-01) and
are not in that inventory. Dates, percentages and plural forms follow
[ADR-020](../adr/ADR-020-locale-aware-formatting.md): `en-US` "Nov 23, 2026", `uk-UA` "23 лист. 2026 р.".

Decisions these mockups make where the epic is silent (owner, 2026-11-28):

- **List.** Columns Name, Project, Priority, Status, Progress, Actions (GOAL-AC-12). Below `sm`
  the table has Name, Priority and Actions, and a muted line under the Name carries "Project ·
  Status · Progress"; the Progress value appears from `sm`, the Status column and the progress
  bar from `lg`, the Project column from `xl`. Row actions as in EPIC-02: View (hidden below
  `sm`) and Edit (only for a Goal that can be edited); Mark as Completed, Reopen, Archive and
  Restore stay on Goal Details. No sort control, no filter counts, no "N goals" line. In the All
  view an archived row has the Archived badge and keeps its own Status.
- **Load More** (owner, 2026-12-05, D-03-39; ADR-013). The Goals List and the Projects List show
  their first 50 rows; an `outline` button **Load more**, centered under the table (full width
  below `sm`), adds the next 50 and is absent when no rows remain. No page numbers, no "N of M"
  count, no loading on scroll, no virtualization. While loading, the rows stay usable and only
  the button is pending; on a failure the rows stay, one error line appears under the table and
  the button becomes Try again. Drawn as the states "Load More", "Load More · loading" and
  "Load More · error" of mockups 01 and 17. Settled (D-03-44): label "Load more" / "Завантажити ще"; pending = spinner, label kept, focus kept (pattern 9a); failure "Couldn't load more goals." / "Не вдалося завантажити більше цілей." and Try again; focus after the last page → first new row's name link, only if it was on the control.
- **Filters.** The archive view (`view`) is the row of pill links of the Projects List; Status,
  Project and Priority are three selects; Clear filters appears when the URL has a filter
  parameter. The Project filter lists every Project, archived ones marked "(archived)". The
  labels of the epic stay: "Active" is both a view and a status.
- **A Goal of an archived Project** is archived with it (BRD D43), so it is in the Archived view,
  with "Archived" next to its Project, and has no Edit.
- **Empty states.** Archived view: "No archived goals" with Clear filters (inventory row 3); any
  other filter with no result: "No goals match these filters" with Clear filters; no Goal in the
  Workspace: "No goals yet" with Create Goal and no filters.
- **Create and Edit.** One column in the form card, as the Project forms: Name, Project, Priority
  (the cards of the Project form), Description with its counter, Deadline; Create ends with the
  read-only Progress 0% (GF-01), Edit shows the Project as text that cannot be changed and has no
  Progress. Errors appear on submit and the button is not disabled. The Unsaved Changes dialog
  and Enter follow Foundations → Forms.
- **Create from a Project.** The Project is preselected and shown as text that cannot be
  changed, as on Edit Goal (D-03-36); the back link and Cancel return to that Project. An unusable `projectId` (not a UUID, missing, archived, foreign)
  opens the form with no Project selected and one warning banner with the same text for every
  reason. With no Active Project a block "Create a project first" replaces the form. A Project
  archived while the form was open is an error under the Project field.
- **Edit.** Save, Cancel and the back link return to where Edit was opened (D-03-26, as D-02-20 for Projects). The edit URL of an
  archived Goal or of a Goal in an archived Project opens Goal Details. `409 stale_write` shows
  the banner of Edit Project.
- **Details.** Title badges: Priority, Status and, when archived, Archived. Sections: Details
  (Project as a link, Description, Priority, Status, Deadline), Progress (the value only; the hint
  for 100% and for a locked Completed Goal) and an empty Contributions section — EPIC-04 fills
  Contributions, EPIC-05 adds Update Progress and the Progress History; no tabs, no Activity feed
  (§6.1 correction 8). Actions: Active — Edit and Archive, plus Mark as Completed (primary) only
  at 100% (BRD FR-019); Completed — Reopen Goal, Edit, Archive, all `outline`; Archived — Restore
  Goal (primary) only.
- **Overdue** (BRD FR-021) is a badge next to the Deadline on Goal Details only.
- **Dialogs.** Mark as Completed and Archive are confirmation dialogs with the consequences as a
  list; a failure is shown inside the dialog. The list names the weeks whose plans will need a
  review; Mark as Completed says separately, without a warning, that the Goal stays in this week's
  plan as completed. A line that does not apply is absent; loading and a failed read are those of
  the Archive Project dialog (EPIC-02; BRD D44, D45). Archive never looks like Delete (§6.1 correction
  7). Reopen and Restore run at once, with no confirmation and no success notification: the
  changed status is the confirmation (BRD FR-049).
- **Archived parent.** Every Goal of an archived Project is archived (BRD D43). Archived together
  with it: the banner "Project archived" names the Project, has the link "Go to the project" and
  says that restoring the project restores the goal too; no actions. Archived before its Project:
  the banner gives the order (Project first, then the Goal), and Restore Goal stays visible but
  disabled. The banner texts of the mockups of EPIC-03, EPIC-04 and EPIC-05 predate this rule.
- **Projects (D-02-01).** The Projects List shows the real Goals count, archived Goals included;
  below `sm` the line under the Name is a plural message ("1 goal", "3 goals"; "1 ціль", "3
  цілі", "5 цілей") instead of "Goals: {count}". Project Details lists every Goal of the Project
  with its own status, archived ones included, in the order of the Goals List, with no row
  actions or filters; Create Goal is an `outline` button in the section header, a primary button
  in the empty block, and absent on an archived Project.

## EPIC-04 — Contributions

Spec: [EPIC-04](../epics/EPIC-04_Contributions_Management.md) (§9 screen inventory).

**Reference: the HTML mockups**, index [epic-04-contributions/index.html](mockups/epic-04-contributions/index.html).
Approved by the owner on 2026-12-07; the earlier PNG boards were removed.

| #            | File                                                                                     | Route                     | States                                                                                                                                                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01–05, 14–16 | [01-contributions-list.html](mockups/epic-04-contributions/01-contributions-list.html)   | `/contributions`          | Default, Saved outside the list, Filtered, Only To, Range error, Date calendar, Load More (+ loading, error), Empty · this week, Empty · filtered, Empty · no active goal, Loading, Error, Finalized rows, Archived Goal / Project (+ restoring), Error notification |
| 06, 08, 09   | [06-add-contribution.html](mockups/epic-04-contributions/06-add-contribution.html)       | `/contributions` (dialog) | Default, Date calendar, Filled, Validation, Duration 24 h 01 min, Future date refused, Daily total over 24 h, Earlier week, Week finalized, Goal not active on the date, Goal not available, Saving, Server error, Unsaved changes                                   |
| 07           | [07-goal-details.html](mockups/epic-04-contributions/07-goal-details.html)               | `/goals/[id]`             | Active with contributions, No contributions, Add Contribution (goal preselected), Completed goal, Archived goal, Project archived                                                                                                                                    |
| 10–12        | [10-edit-contribution.html](mockups/epic-04-contributions/10-edit-contribution.html)     | `/contributions` (dialog) | Default, Completed goal, Cross-week change, Finalized target week, Goal not active on the date, Changed elsewhere, No longer editable, Saving, Server error, Unsaved changes                                                                                         |
| 13           | [13-delete-contribution.html](mockups/epic-04-contributions/13-delete-contribution.html) | `/contributions` (dialog) | Confirmation, Deleting, Delete error, Deleted                                                                                                                                                                                                                        |

Numbers 01–16 follow EPIC-04 §9. Dates, ranges and durations follow
[ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 23 – 29, 2026", "2 h 30 min" /
"2 год 30 хв".

Decisions these mockups make where the epic is silent (owner, 2026-12-07):

> **Not drawn yet (owner, 2026-12-11).** Mockups 06, 07 and 10, the Form dialog and From Goal
> Details items below and EPIC-04 §6 predate the Project field. Until they are redrawn, these
> entries of `docs/stories/epic-04/decisions.md` stand in for them and win over the mockups:
> D-04-32 and D-04-33 (a Project select above Goal in Add Contribution; read-only in Edit and
> from Goal Details), D-04-41 (its order, first focus and unsaved change), D-04-43 (a Goal option
> shows its name, and "{goal} — {project}" only when another offered Goal has the same name),
> D-04-34 and D-04-42 (the Goal Details link is
> `/contributions?to=<today>&projectId=…&goalId=…`, so the list opens with the Project chosen).

- **List.** Columns Date, Goal, Project, Duration, Note, Actions (CON-AC-33), newest first, no
  sort control. Below `sm` the table has Goal and Actions: the Goal cell is the row header, with
  "date · duration" above the name and the Project and the Note as muted lines under it; Date
  and Duration are columns from `sm`, Project from `lg`, Note from `xl`. The Goal name links to
  Goal Details. Row actions Edit and Delete open dialogs on the page. 25 rows, then **Load
  more** as in EPIC-03 (ADR-013, D-03-39).
- **Range and total.** From and To show the current week although the URL has no dates (D15).
  The line under the filters names the range ("This week · Nov 23 – 29, 2026") and the total
  time of every row that matches the filters, not only of the rows loaded.
- **Filters.** From and To are shared DatePickers with no day after today and no Clear (Clear
  filters removes the dates); one of them alone is allowed. Below `sm` every filter takes the
  full width, so a date is never cut. Project and Goal are Selects; the
  Goal filter lists the Goals of the selected Project, or every Goal; archived ones are marked
  "(archived)". Clear filters appears when the URL has a filter parameter. A From later than
  To is an error and is not applied (owner, 2026-12-07): both fields are marked, one message
  under them says "From can't be later than To.", the URL and the rows keep the last valid
  range and no request is sent; the api refuses such a pair too. A URL opened with such a pair
  shows the same message and a block instead of rows. A Goal that is not of
  the selected Project gives an empty result; the Goal filter is not cleared (D-04-06).
- **Empty states.** Current week with no row: "No contributions this week" with Add
  Contribution, filters kept; filters with no result: "No contributions match these filters"
  with Clear filters; no Goal that can receive a Contribution (Active, not archived, in an
  Active Project): a block that says so, and Add Contribution is not offered.
- **Form dialog.** Add and Edit are one form in a dialog wider than a confirmation (`max-w-lg`),
  with a close control in the title row, one column, Cancel left of the one primary button; at
  320 px it fills the width with a 16 px margin and scrolls inside. Goal is the shared Select of
  the Goals that can receive a Contribution, labelled by name, and "{goal} — {project}" only when
  another offered Goal has the same name (D-04-43); Date is the shared
  DatePicker, today by default; Hours and Minutes are two text inputs with the numeric
  keyboard, an empty one counts as 0; Note has a "/ 500" counter. Errors appear on submit under
  their fields and the button is not disabled; one message under Duration names the allowed
  total. Enter and Unsaved Changes follow Foundations → Forms. A failed save is shown inside the
  dialog. No success notification (BRD FR-049).
- **Daily total over 24 h** (CON-AC-09) is a warning above the actions that appears as soon as
  the Date and the Duration give more than 24 hours; it never blocks the save.
- **Refused dates.** "Week finalized", "Goal was not active on this date" and "Future dates are
  not allowed" are answers of the api, shown under Date with the values kept. The calendar does
  not mark finalized weeks or the days before the Goal existed. A Contribution in an earlier
  open week gets no explanation box.
- **Saved outside the list** (owner, 2026-12-08; CON-AC-11). A success shows no notification (BRD
  FR-049). When the Contribution just added is not in the list as shown (its date outside the
  dates, its Goal or Project outside the filters), one inline status line under the filters says
  it was saved and links to its week ("Show that week"); it has Close and disappears on the next
  change of a filter. An entry that is in the list gets no line.
- **From Goal Details.** The Contributions section shows the total time and the number of
  entries, the five newest entries (Date, Duration, Note, Actions: the list's Edit and Delete; a read-only row shows the list's one restriction badge, with no Restore, D-05-17, D-05-29), and a link to
  the Contributions List with the Goal and To = today, no From (`?to=<today>&projectId=…&goalId=…`, D-04-42): only
  To means everything up to that day, so the list shows every Contribution of the Goal and the
  line under the filters says "Up to Nov 28, 2026". Add Contribution is an `outline` button in the section heading; in its dialog the
  Goal is text that cannot be changed. A Completed Goal has no Add Contribution and one muted
  line that says Reopen unlocks it; an archived Goal or Project has none.
- **Edit.** The Goal is text that cannot be changed. A Date in another week shows a status line
  that names both weeks. An entry that stopped being editable while the dialog was open shows
  one warning, the fields disabled and Close as the only action. A Contribution has a
  `version` (owner, 2026-12-07; ADR-012 as amended): after `409 stale_write` the dialog stays
  open, reloads the saved values and shows the "changed somewhere else" banner of Edit Goal;
  nothing is retried. An entry deleted in another tab closes the dialog with the error toast.
- **Delete.** The dialog names the entry (duration, date, Goal) and lists the consequences:
  totals recalculated, Progress and its history unchanged, cannot be undone. The confirm button
  is a new filled `destructive` button variant with the trash icon — the first action that
  removes data; Archive dialogs keep the primary button. After the delete the focus moves to the
  page title.
- **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
  actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
  Project** button in the row (Project first when both are archived; it also restores a Goal archived
  together with it, BRD D43) that restores at once, with no confirmation; a failure is the error toast.

## EPIC-05 — Progress Tracking

Spec: [EPIC-05](../epics/EPIC-05_Progress_Tracking.md) §6 (screen inventory 01–16).

**Reference: the HTML mockups**, index [epic-05-progress/index.html](mockups/epic-05-progress/index.html).
Approved by the owner on 2026-12-12; the earlier PNG boards were removed.

| #                          | File                                                                        | Route                  | States                                                                                                                                                                                                                                                |
| -------------------------- | --------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01, 04, 07, 09–13, 15      | [01-goal-details.html](mockups/epic-05-progress/01-goal-details.html)       | `/goals/[id]`          | Active, Progress History, Load More (loading, error, all loaded), Active at 100%, Completed, Archived goal, Project archived, Goal and Project archived, Finalized history, Empty history (+ read-only), After a save, History loading, History error |
| 02, 03, 05, 06, 08, 14, 16 | [02-update-progress.html](mockups/epic-05-progress/02-update-progress.html) | `/goals/[id]` (dialog) | Default, Changed, Validation (out of range, not a whole number, empty, note over 500), Decrease, Same value, Saving, Server error, Concurrent update conflict, Reloading, Conflict · reloaded, Goal no longer updatable, Unsaved changes              |

Numbers 01–16 follow EPIC-05 §6. Dates with time, percentages and the signed change follow
[ADR-020](../adr/ADR-020-locale-aware-formatting.md): "Nov 27, 2026, 6:42 PM" / "27 лист. 2026 р.,
18:42". The time of an Event is the server's save time in the timezone of the Event's week
(ADR-014).

Decisions these mockups make where the epic is silent (owner, 2026-12-12):

- **Goal Details.** The cards are Details, Progress, Progress History, Contributions. Update
  Progress is an `outline` button in the heading row of the Progress section (full width below
  360 px), as Add Contribution is in its section; Mark as Completed stays the one primary action.
  A Completed or archived Goal and a Goal of an archived Project have no Update Progress; the
  banners and the lock line of EPIC-03 explain why, and Restore Project is reached through the
  banner's link to the Project.
- **Progress History.** A card with a table: Date and time, Progress ("65% → 72%"), Change
  ("+7%"), Note, newest first, no row actions. Below `sm` the table has Date and time (the Note
  under it) and Progress (the Change under it); Change is a column from `sm`, Note from `lg`.
  "Showing 10 of 14" stands in the heading row and counts the rows shown; **Load more** is the
  control of EPIC-03 (D-03-39) and is absent after the last page. A decrease has no warning
  color. An Event of a finalized week has the "Finalized" badge of a Contribution row under its
  date; there is no label for the whole history. The history is read apart from the Goal:
  skeleton rows while it loads, an inline Error block with Try again when it fails.
- **Empty history.** "No progress updates yet" with a primary Update Progress when the Goal can
  be updated, and without it otherwise.
- **Update Progress dialog.** The form dialog of EPIC-04: the Goal with its Project and the
  current percentage, New progress as a native range slider (accent color, no new dependency)
  beside a text field with the numeric keyboard, the Note with a "/ 500" counter, Cancel and
  Save Progress. The error appears while typing — one message, "Enter a whole number from 0 to
  100." — and the slider keeps the last valid value. Save Progress is disabled (`aria-disabled`)
  for an invalid value, the current value and a Note over 500 characters; a muted line says so
  for the current value. A failed save is shown inside the dialog. No success notification (BRD
  FR-049); Enter and Unsaved Changes follow Foundations → Forms.
- **Conflict.** After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
  shows a warning with the current percentage and **Reload Current Progress**; the value it
  opened with is marked Outdated, the slider and the field are disabled and the Note stays
  editable. After the reload the current and the new value are the server's, the Note is kept
  and Save Progress waits for another value. A Goal that was completed or archived meanwhile
  shows one warning, the fields disabled and Close as the only action.

## EPIC-06 — Weekly Focus Planning

Spec: [EPIC-06](../epics/EPIC-06_Weekly_Focus_Planning.md) §7 (screen inventory 01–16).

**Reference: the HTML mockups**, index [epic-06-weekly-focus/index.html](mockups/epic-06-weekly-focus/index.html).
Approved by the owner on 2026-12-15; the earlier PNG boards were removed.

| #             | File                                                                                            | Route                               | States                                                                                                                                                                                                                                                                                                                               |
| ------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01–07, 15, 16 | [01-plan-draft.html](mockups/epic-06-weekly-focus/01-plan-draft.html)                           | `/weekly-focus?week=<Monday>`       | Empty, Week calendar, Create Draft (no goals, filling, reorder from the keyboard, several goals), Allocation 100%, Needs Review, Overallocation, Invalid value, Carry Forward Draft (+ started from empty, after Cancel), Ineligible carried Goals, Future week (+ draft), Unsaved Changes, Saving, Save failed, Loading, Load error |
| 04, 08–10, 15 | [08-plan-confirmed.html](mockups/epic-06-weekly-focus/08-plan-confirmed.html)                   | `/weekly-focus?week=<Monday>`       | Original Plan Confirmed, Needs Review after confirmation, Edit (unchanged, changed, retained inactive Goal), Save New Version, Goal later completed, Conflict, Future week confirmed                                                                                                                                                 |
| 11–14         | [11-history-comparison.html](mockups/epic-06-weekly-focus/11-history-comparison.html)           | `/weekly-focus?week=<Monday>&tab=…` | Version History, Read-only snapshot (v1, v2), Current vs Actual, Original vs Actual, Unplanned Attention (+ none), No Actual Data (current, future), Comparison and History without a plan, Past week (not finalized: Plan and Comparison; finalized; no confirmed plan)                                                             |
| UI-05         | [ui-05-welcome.html](mockups/epic-06-weekly-focus/ui-05-welcome.html)                           | `/welcome`                          | Welcome with Create First Project                                                                                                                                                                                                                                                                                                    |
| UI-15         | [ui-15-create-first-project.html](mockups/epic-06-weekly-focus/ui-15-create-first-project.html) | `/onboarding/project`               | Default, Validation, Saving, Save failed, Skip Setup with unsaved changes                                                                                                                                                                                                                                                            |
| UI-16         | [ui-16-create-first-goal.html](mockups/epic-06-weekly-focus/ui-16-create-first-goal.html)       | `/onboarding/goal`                  | Default, Validation, Deadline calendar, Saving, Save failed, Skip Setup with unsaved changes                                                                                                                                                                                                                                         |
| UI-17         | [ui-17-set-weekly-focus.html](mockups/epic-06-weekly-focus/ui-17-set-weekly-focus.html)         | `/onboarding/weekly-focus`          | Default, Allocation 100%, Needs Review, Invalid value, No goals, Saving, Save failed, Skip Setup with unsaved changes                                                                                                                                                                                                                |

Numbers 01–16 follow EPIC-06 §7; UI-05 and UI-15…17 are the onboarding wizard EPIC-06 carries
over from EPIC-01 (D-01-01), and these mockups replace `onboarding-journey.png` for them. The
sample dates follow the "today" of the other mockups (Sat, Nov 28, 2026: the current week is
Nov 23 – 29), not the Nov 9 of EPIC-06 §7; in every state the URL and the week control show the
same week. Dates, percentages and plurals follow
[ADR-020](../adr/ADR-020-locale-aware-formatting.md); a confirmation time is the server's, in
the timezone of the week (ADR-014).

Product rules decided at the review and written into the BRD (v1.9) and EPIC-06: plans at most
4 weeks ahead and no limit backwards (D40); the Focus Goals can be reordered and the order is
not part of a version (D41); Back in the onboarding wizard opens the step before for editing
(D42).

Decisions these mockups make where the epic is silent (owner, 2026-12-15):

- **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
  `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
  the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
  empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
  Version History button and no "⋯" menu in the header.
- **Week control.** Previous week, the range of the week in the URL, Next week — navigation to
  `?week=<Monday>` — and "Go to the current week" on any other week; a badge beside the title
  names the kind of week. The range is a button that opens a week calendar built on the shared
  DatePicker: a day chooses its whole week, the caption has the month and year Selects. On the
  last plannable week Next week is `aria-disabled`; the calendar dims the later weeks and
  states the limit. A later week opened by its URL shows "This week is not open for planning
  yet", not the Not Found page.
- **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
  the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
  numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
  yet in the plan; Remove is an icon button. At 100 Goals (BR-019, D46), or when no eligible Goal is left,
  the Select gives way to a hint. The lines under the Select — the counter of selected Goals and
  that hint — do not name the upper limit (D-06-38). Below 400 px a row stacks: handle, Goal and Remove on the first
  line, the field with its label under the Goal; from 400 px the table keeps its columns, below `sm`
  four of them: handle, Goal (Project and Expected under its name), Planned, Remove (owner,
  2026-12-21; replaces the four columns at every width of US-06-06-web C1, which did not fit 320 px). In a
  stacked row the Tab order stays handle, Planned, Remove, as at every other width, although Remove
  is drawn on the first line: an accepted exception to "the Tab order follows the visual order"
  of NFR-005 for this row only, and no story reorders it (D-06-41).
- **Reordering.** The handle is a button named "Reorder: <goal>". Pointer and touch drag it;
  from the keyboard Space or Enter picks the row up, the arrow keys move it, Space or Enter
  drops it, Esc cancels; every step is announced in a live region and shown in a line under the
  table. With one Goal the handle is disabled.
- **Where the order lives.** The order is saved with Confirm or Save Changes. An order-only
  change enables Save Changes, a hint says that no version will be created, and none is; the
  read view keeps its version badge and time. Every snapshot in History is listed in the
  current order of the plan.
- **Validation.** One field message, "Enter a whole number from 1 to 100.", while typing; the
  Total is a live status; one line under the table says what blocks or qualifies the plan
  (missing value, over 100%, ineligible Goals, Needs Review, fully allocated). Confirm and Save
  are `aria-disabled` when blocked.
- **Carry Forward.** The page opens on the filled form with a banner naming the source week and
  version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
  Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
  week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
  nothing on leaving.
- **Confirmed view.** The plan as read-only rows with the total, the version badge (Original ·
  Current v1, or Current vN), Needs Review beside it when the plan needs a review, and Edit Plan
  as an `outline` button in the heading row; no Expected column.
- **Needs Review** (BRD BR-019, D44; owner, 2026-12-17). The badge has up to two reasons, each one
  line under the table: the share that is not allocated, and the inactive Goals ("Some goals are
  no longer active. Edit the plan to remove them, or restore or reopen them."). The row of each
  Goal that causes it is highlighted and keeps its state badge. A Goal completed during the plan's
  own week has only its Completed badge. While editing, a retained inactive Goal does not block
  Save Changes. A past week and an earlier version in History have the badge by their total only.
- **No success notification.** §7 state 10 asks for "confirmation feedback"; BRD FR-049 forbids a
  success toast, so the feedback is the page itself with the focus on the page title.
- **Comparison.** One table at a time; the compared version is chosen with pills (Current by
  default, Original), page state. Unplanned Attention is always a row and lists the outside
  Goals with their share and time. Below `sm` Planned is a line under the Goal.
- **Actual percentages** follow BRD BR-026, as on the Dashboard and in Reflection: from exact
  minutes, one decimal, no row adjusted to reach 100.0%; an info button beside the Total opens
  the shared Tooltip with the rounding explanation. Planned stays a whole percent. A share that
  is not zero and rounds to 0.0% reads "<0.1%". (The whole-percent rounding first chosen at the
  review was withdrawn the same day because it contradicted BR-026.)
- **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
  disclosure). Goal names are read live; allocations are the stored ones.
- **Past weeks.** A banner above the tabs and the title badge tell Not finalized from Finalized;
  a past week without a plan shows "No confirmed plan". The banner of a week that is not
  finalized carries a link to its Reflection page (drawn with the EPIC-08 mockups).
- **Conflict.** `409 stale_write` shows one warning with Reload Current Plan and disables the
  form; the unsaved numbers are lost.
- **Onboarding wizard.** No sidebar; a card wider than AuthFrame (`max-w-2xl`) with the logo,
  Skip Setup, the progress indicator of three steps and the step heading around the form the
  product uses elsewhere; no illustrations. Routes `/onboarding/project`, `/onboarding/goal`,
  `/onboarding/weekly-focus`, with the ids of the saved records in the URL so that Back,
  Forward and a reload keep the step. Back stands at the left of the actions in place of the
  form's Cancel (to Welcome from step 1). A reopened step reads "Review your first …" with Save
  and Continue, which only moves on when nothing changed. Back and Skip Setup with a changed
  form ask Unsaved Changes first. Step 3 names the current week, has the Goal of step 2 as a
  row with an empty field and the button Confirm and Finish, and is not reopened after Confirm.
  Step 1 renders on any visit by a signed-in user; step 2 or 3 opened without a usable id of the
  earlier saved record (missing, unknown, of another Workspace, malformed or archived) redirects
  to the Dashboard (D-06-05, D-06-36).

## EPIC-07 — Alignment Dashboard

Spec: [EPIC-07](../epics/EPIC-07_Alignment_Dashboard.md) §8 (screen inventory 01–16).

**Reference: the HTML mockups**, index [epic-07-alignment-dashboard/index.html](mockups/epic-07-alignment-dashboard/index.html).
Approved by the owner on 2026-12-23; the earlier PNG boards were removed.

| #                | File                                                                                         | Route                        | States                                                                                                                                                                                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01–04, 08, 13–16 | [01-dashboard.html](mockups/epic-07-alignment-dashboard/01-dashboard.html)                   | `/dashboard?period=current`  | Default Current Week, Original vs Actual, Focus Goals Overview (Completed, Archived), Rule-based Insights (more than four valid; none), Unplanned Attention, Negative Deviation, Positive Deviation (tie), Underallocated Plan, Updated, Rounding tooltip, Unverified email, Loading, Load error |
| 05–07            | [05-dashboard-empty.html](mockups/epic-07-alignment-dashboard/05-dashboard-empty.html)       | `/dashboard?period=current`  | No Weekly Plan + Activity, Empty Dashboard (eligible Goal; no Project; one Project without a Goal; several Projects without Goals; no eligible Goal), Plan + No Actual Data                                                                                                                      |
| 09–12            | [09-dashboard-previous.html](mockups/epic-07-alignment-dashboard/09-dashboard-previous.html) | `/dashboard?period=previous` | Not Finalized, Finalized, No Confirmed Plan, Updated Actual, Previous Week before the first week of use, Finalized without a confirmed plan                                                                                                                                                      |

Numbers follow EPIC-07 §8; every state is the one page `/dashboard`. The sample dates follow the
"today" of the other mockups (Sat, Nov 28, 2026: the current week is Nov 23 – 29, the previous
one Nov 16 – 22), not the Nov 2 – 8 of EPIC-07 §8, and the sample plan and minutes are those of
the EPIC-06 Comparison tab. Every figure is computed in `dashboard.js` by the formulas of
EPIC-07 §4 and the Insights Rules of §5, so each state is consistent with its data. Durations,
percentages and plurals follow [ADR-020](../adr/ADR-020-locale-aware-formatting.md).

Decisions the mockups make where the epic is silent, approved with them:

- The period switch is two pill links under the page header (Foundations → Filters in the URL);
  there are no ‹ › arrows around the date range (A6 only limits what such arrows may do).
- The baseline switch is the two pills of the Weekly Focus Comparison tab, Current Plan v\<n> /
  Original Plan v1, in the Attention Comparison heading; with one confirmed version it is not
  drawn; without a confirmed plan both pills are drawn disabled (decision 24).
- Focus Goals shows Goal, Project, Priority, the time recorded on the Goal in the selected week
  and in all weeks (BRD D73, AD-AC-54), and Progress. Planned and Actual are not repeated there:
  they stand in the Attention Comparison directly above (BRD D74, FR-036).
- Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
  and no valid insight the Insights section says so in one line.
- For a past week the plan link reads **View Plan** instead of Edit Plan.
- The Updated notice is a status line under the period switch that disappears after 5 seconds
  and has no Close control.
- The banner of a finalized Previous Week says that its plan and recorded time are locked. It
  does not say that the values of the page no longer change: a Goal's time in all weeks, its
  Progress and its state are shown as they are now (AD-AC-54, BRD D73; owner, 2026-12-23).
- Δ is coloured by its sign (owner, 2026-12-23): above the plan `text-info`, below it
  `text-warning-text`, a Δ that reads 0.0 pp muted. Blue and orange, not green and red: the
  success green does not reach 4.5:1 as text, and a deviation is not a good or a bad result.
- Empty Dashboard with Goals of which none is eligible (all Completed or archived): a block
  that links to Goals, with neither Create Weekly Plan nor Add Contribution.

Product rules decided at the review and written into the BRD (v1.16) and EPIC-07: each Goal of
Focus Goals shows the time recorded on it in the selected week and in all weeks (D73,
AD-AC-54); Focus Goals does not repeat Planned and Actual (D74).

## EPIC-08 — Weekly Reflection & Finalization

Spec: [EPIC-08](../epics/EPIC-08_Weekly_Reflection.md) §10 (16 UI states) and §5.3 (Weekly Attention).

**Reference: the HTML mockups**, index [epic-08-weekly-reflection/index.html](mockups/epic-08-weekly-reflection/index.html).
Approved by the owner on 2026-12-25; the earlier PNG boards were removed.

| #         | File                                                                                         | Route                       | States                                                                                                                                                                                                                                                                                                                                                         |
| --------- | -------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01, 16    | [01-reflection-overview.html](mockups/epic-08-weekly-reflection/01-reflection-overview.html) | `/reflection`               | Overview with several pending weeks, Load more (loading, failed), No past week yet, Loading, Load error                                                                                                                                                                                                                                                        |
| 02–09, 15 | [02-reflection-week.html](mockups/epic-08-weekly-reflection/02-reflection-week.html)         | `/reflection?week=<Monday>` | Pending Week review, Weekly Attention (By day with its tooltip, By goal, a goal filtered out), Original vs Actual, Historical Goal Progress, Editing answers (Saving…), Saved, Answer at the limit, Autosave failed, Draft version conflict, No Confirmed Plan / No Actual Data, Plan + No Actual Data, No Weekly Plan, Ready to Finalize, Loading, Load error |
| 10–14     | [10-reflection-finalize.html](mockups/epic-08-weekly-reflection/10-reflection-finalize.html) | `/reflection?week=<Monday>` | Finalize Confirmation Dialog, Finalizing…, Finalized read-only (11 and 12), Finalized without a plan and answers, Concurrent Changes Conflict, Finalization Server Error                                                                                                                                                                                       |

Numbers follow EPIC-08 §10. The sample dates follow the "today" of the other mockups (Sat,
Nov 28, 2026): the reviewed week is Nov 16 – 22, the account's first week is Oct 5 – 11. The
summary cards and the Attention Comparison are drawn by the EPIC-07 functions of
`dashboard.js` (EPIC-08 §5.1), so their figures follow the same formulas.

Decisions the mockups make where the epic is silent, approved with them:

- **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
  Attention, Attention Comparison, Your Reflection, the finalization (the Goal Progress table
  between the comparison and Your Reflection was removed on 2026-12-28, BRD D77). The boards' tabs (Plan &
  Results / Reflection / Summary) and the History tab (A7) are not drawn.
- **Weekly Attention** (BRD D76, EPIC-08 §5.3, WR-AC-54…57; owner, 2026-12-25). A section between the cards and the Attention Comparison with two views of the time recorded
  in the week by day and Goal: **By day**, a stacked bar per day with a segment per Goal and a
  tooltip with the day's times; **By goal**, a grid of Goals and days with the minutes of each
  cell, also as a step of one hue. The chips under it are the legend and a filter of this
  section only, with Select all. Drawn in the product with Recharts. The bars are 24 px wide below a 960 px viewport and 40 px from it on (owner, at the acceptance of US-08-04-web), not the mockup's 28 px. Eight Goal colours in a
  fixed order, checked for colour-vision deficiency; a Goal keeps its colour when others are
  filtered; from the ninth Goal on, one grey "Other goals" (changed on 2026-12-28, next item). The grid is blue, not the brand
  orange, which is a Goal colour. The view is not kept in the URL; the section is not drawn
  for a week with no recorded time.
- **Weekly Attention, corrections of 2026-12-28** (owner; BRD D77, EPIC-08 §5.2, §5.3, WR-AC-57, 58).
  They win over the mockup and over the item above.
  - Up to 11 Goals each has its own chip and colour; from 12 on, ten have and the rest is one grey
    "Other goals". The Goals of the Current Plan come first and are never in "Other goals", also
    when they are more than ten; the places left go to the Goals outside the plan with the most
    time. The palette therefore needs more than the eight colours above; the story that builds it
    chooses them and checks them for colour-vision deficiency.
  - In a chip the name of a Goal stays on one line and is cut with an ellipsis (`truncate`); a
    name that occurs more than once has the name of its Project under it, in the muted small
    text, not after it.
  - In the rows of By goal and Goal progress a name is on one line too, cut with an ellipsis: in By goal as
    "Goal (Project)" for a repeated name, in Goal progress with the Project under it, cut in the same way.
    From 1024 px the name in Goal progress has at least 240 px. In the card of a day a name still wraps.
  - A third view, **Goal progress**, after By day and By goal, replaces the Goal Progress table.
    One row per Goal: the name (the Project under it for a repeated name) on the left; a track
    from 0% to 100% with dashed guides at every 25%; a hollow dot at Start and a filled dot at
    End, joined by a line, each with its percent, one dot when they are equal; the Change in
    whole pp on the right. A rise is `text-info` with its line in the same blue, 0 pp is muted, a fall
    is red (`text-destructive`, line and Change) and keeps its minus sign. A legend names the
    two dots, Start and End. Every Goal of the view is a row; there is no "Other goals", and
    the chips are not shown with this view. Not drawn in the mockup: the owner's sketch of
    2026-12-28 is described here.
- **The title of a week page is the week**, with the status badge **Pending Reflection**
  (`badge-warning`, hourglass) or **Finalized** (`badge-neutral`, lock) and a back link to the
  overview. There is no "Ready to Finalize" status.
- **Overview.** A table of Week, Status and the time of finalization; no Pending / Finalized
  filter and no figures of the week; 25 weeks, then Load more (ADR-013).
- **Autosave status** stands in the heading of Your Reflection; each field shows its count
  against 2,000 and stops at the limit. A draft version conflict is a warning banner in the
  section with **Load the latest answers**; the fields are read-only until then.
- **Finalize Week** is the one primary action, in a row under the answers, with a line that
  says what it locks or why it is disabled. The confirm button of the dialog is primary, not
  destructive.
- **Finalized** answers are text, not fields; a blank one reads "No answer". The banner gives
  the time of finalization. Screens 11 and 12 are one page state (BRD FR-049).
- **Finalization conflict and server error** are shown on the page, not in the dialog (an
  exception to Foundations → Messages): a banner above the refreshed review; after a server
  error the primary action reads **Retry Finalization** and opens no second dialog.

Links from the earlier epics, drawn with these mockups: **Review Week** of the Dashboard
(EPIC-07 AD-AC-09) and the link of the past-week banner of Weekly Focus (EPIC-06 → Past weeks)
open the week page.

The chart colours are tokens in `theme.css`: the eleven Goal colours, in this order, are
`#257de0`, `#f47230`, `#00b894`, `#f2a600`, `#ee7fac`, `#008a17`, `#6a4ce2`, `#ec4647`, `#5c3b1e`, `#123f8c`, `#8a1250` (repeated from the twelfth named Goal; Other goals is `#868e96`); the
grid steps are `#cce3fd`, `#9dc8f7`, `#6aabf1`, `#2370cd`, `#0f4a96` (white text on the last
two). Four of the Goal colours are below 3:1 on white, which is why the By goal grid and the
chips always name the Goals.
Product rule decided at the review and written into the BRD (v1.18) and EPIC-08: Weekly
Attention on the week page (D76, §5.3).
