---
artifact_type: clarification
story: US-00-04-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-14T19:46:37Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 12 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 7eb57fc0e3ef }
---

# US-00-04-web — Clarification

## Hypothesis

The authenticated layout every app page renders in — header (logo, EN / УКР, profile button with
the account's name from `GET /api/v1/account`), D17 sidebar with Collapse, and a placeholder
Dashboard — plus the first authenticated `lib/api` call that sends the stored access token and
turns `session_invalid` into a sign-out.

## Questions

### Q1 [navigation] — Sidebar items whose pages do not exist yet

- **Status:** answered
- **Question:** Projects, Goals, Contributions, Weekly Focus, Reflection, Settings and Account have
  no pages until later stories. How do their sidebar items behave now?
- **Why it matters:** Links to missing pages show the 404; disabled items need a "not yet" state
  and copy, and are rewritten later.
- **Recommended:** Real links to their final paths (`/<locale>/projects`, `/goals`,
  `/contributions`, `/weekly-focus`, `/reflection`, `/settings`, `/account`, D-01-13 style); each
  shows the 404 until its story ships. No "coming soon" UI.
- **Answer:** "так"
- **Decision:** C1 — sidebar items are real links to their final paths; missing pages show the 404.

### Q2 [states] — Collapsed sidebar across navigation and reload

- **Status:** answered
- **Question:** Is the collapsed/expanded choice remembered?
- **Why it matters:** Server-rendered shell vs a flash after hydration; cookie vs client state.
- **Recommended:** Remembered in a cookie (1 year, like the locale cookie) read on the server, so
  the shell renders in the right state without a flash. Collapsed = icons only with accessible
  names and tooltips.
- **Answer:** "так"
- **Decision:** C2 — the collapsed state lives in a 1-year cookie read on the server; collapsed =
  icons with accessible names and tooltips.

### Q3 [a11y] — The shell at 360 px

- **Status:** answered
- **Question:** How do header and sidebar fit a 360 px viewport (NFR-006: Dashboard fully usable at
  360 px, no horizontal page scroll)?
- **Why it matters:** The mockup is desktop only; the narrow layout must be decided, not invented
  in code.
- **Recommended:** Below the `md` breakpoint the sidebar is hidden and opens as an overlay drawer
  from a menu button in the header; the header hides the Full Name text and keeps the initials
  avatar; the EN / УКР toggle stays.
- **Answer:** "так"
- **Decision:** C3 — below `md` the sidebar is an overlay drawer opened from a header menu button;
  the header shows initials only; the toggle stays; no horizontal page scroll at 360 px.

### Q4 [bff] — Account load fails for another reason

- **Status:** answered
- **Question:** When `GET /api/v1/account` fails with anything other than `session_invalid`
  (NestJS down, 5xx, timeout), what does the shell show?
- **Why it matters:** AC-5 covers only the ended session; a transient error must not sign the user
  out.
- **Recommended:** The shell still renders; the profile button shows a neutral fallback (no name,
  generic person icon) and the page content renders normally; details only in server logs once
  BFF logging has its ADR. No sign-out, no retry loop.
- **Answer:** "так"
- **Decision:** C4 — any failure other than `session_invalid` renders the shell with a neutral
  profile button; no sign-out, no retry loop.

### Q5 [copy] — Placeholder Dashboard content

- **Status:** answered
- **Question:** What does the placeholder Dashboard show (D-01-02)?
- **Why it matters:** `en`/`uk` keys; must not imitate EPIC-07 content.
- **Recommended:** Heading "Dashboard" / "Панель" and one line "Your alignment overview will
  appear here." / "Тут з'явиться огляд вашої відповідності." Nothing else.
- **Answer:** "краще дашборд"
- **Decision:** C5 — heading "Dashboard" / "Дашборд"; one line "Your alignment overview will
  appear here." / "Тут з'явиться огляд вашої відповідності."; the `uk` term for Dashboard is
  "Дашборд" everywhere (sidebar too).

### Q6 [design] — Initials rule

- **Status:** answered
- **Question:** How are the avatar initials built from the Full Name?
- **Why it matters:** Names are 2–100 chars, any script (Cyrillic), may have one word or many.
- **Recommended:** First letter of the first word + first letter of the last word, uppercased
  (`toLocaleUpperCase` of the UI locale); one word → its first letter only; letters taken by code
  point so emoji or surrogate pairs are not split. Decorative (`aria-hidden`); the Full Name is the
  accessible name.
- **Answer:** "так"
- **Decision:** C6 — initials = first letter of the first and of the last word (one word → one
  letter), uppercased, split by code point; `aria-hidden`, the Full Name is the accessible name.

### Q7 [bff] — Where the account is loaded and how a session end is handled

- **Status:** answered-from-repo
- **Answer:** Session-dependent shell parts (profile menu) are a nested Server Component inside
  `<Suspense>`; do not `await` the session at the top of a layout (web-patterns §6). A protected
  page calls `requireSession(locale)`, which redirects to `/api/session/clear?locale=…` (§11).
  Only `code: 'session_invalid'` means the session ended (§7). `lib/api` reads credentials only via
  `getSessionCredentials` (§11). Proxy only checks the cookie exists (§2).
- **Decision:** The account is read server-side through a new authenticated `lib/api` adapter;
  `session_invalid` → `/api/session/clear?locale=<locale>` (cookie and BFF session cleared) →
  `/<locale>/login`.

### Q8 [bff] — Contract of the account read

- **Status:** answered-from-repo
- **Answer:** `GET /api/v1/account` → `200 { fullName, email, emailVerified }` with
  `Cache-Control: no-store`; any credential failure `401 session_invalid` (US-01-13-api spec,
  C2–C4).
- **Decision:** The shell uses `fullName` only; `email`/`emailVerified` are for US-01-07-web /
  US-01-08-web. The adapter fetches with `cache: 'no-store'`.

### Q9 [design] — Profile menu content

- **Status:** answered-from-repo
- **Answer:** The menu holds only Log out in EPIC-01, added by US-01-05-web (D-01-07, story UI
  corrections); FR-045 shortcut items arrive with their EPIC-09 pages.
- **Decision:** This story's menu shows the Full Name and "Personal Workspace" only; no items.

### Q10 [design] — Active item, icons, language toggle

- **Status:** answered-from-repo
- **Answer:** The mockup highlights the current item (orange tint); icons are Lucide-style and
  `lucide-react` is already a dependency; the toggle is the existing `LocaleToggle` labelled
  EN / УКР (A4, web-patterns §10); `--primary` is `#c2410c` (D-01-14); light theme only (NFR-007).
- **Decision:** Active item marked by route (also `aria-current="page"`, not color alone); icons
  from `lucide-react`; reuse `LocaleToggle` and `Logo`.

### Q11 [copy] — Ukrainian labels of the shell

- **Status:** answered
- **Question:** Which `uk` labels do the sidebar, Collapse and the profile menu use?
- **Why it matters:** Every string ships `en` + `uk`; the terms recur in every later epic.
- **Recommended:** Projects «Проєкти», Goals «Цілі», Contributions «Внески», Weekly Focus
  «Тижневий фокус», Reflection «Рефлексія», Workspace «Робочий простір», Settings «Налаштування»,
  Account «Акаунт», Collapse «Згорнути» / Expand «Розгорнути», Personal Workspace «Особистий
  робочий простір», menu button «Меню».
- **Answer:** "так"
- **Decision:** D-01-18 — the recommended `uk` labels plus «Дашборд» (C5) are the app's navigation
  terms; recorded in the epic's decisions.md.

## Decisions

- C1 (Q1): sidebar links go to `/<locale>/dashboard`, `/projects`, `/goals`, `/contributions`,
  `/weekly-focus`, `/reflection`, `/settings`, `/account`; pages not built yet show the 404.
- C2 (Q2): sidebar collapsed/expanded is stored in a 1-year cookie and rendered by the server (no
  flash); collapsed shows icons only, each with an accessible name and a tooltip.
- C3 (Q3): below `md` the sidebar is hidden and opens as an overlay drawer from a menu button in
  the header (keyboard operable, closes on Escape and on navigation); the header shows the
  initials avatar without the name text; EN / УКР stays; no horizontal page scroll at 360 px.
- C4 (Q4): an account read failing with anything but `session_invalid` (network, 5xx, timeout,
  unexpected body) still renders the shell and page; the profile button shows a generic person
  icon and no name; no sign-out, no automatic retry; no BFF log until ADR-007 covers BFF logging.
- C5 (Q5): placeholder Dashboard = heading "Dashboard" / "Дашборд" + one line "Your alignment
  overview will appear here." / "Тут з'явиться огляд вашої відповідності."; `uk` "Дашборд" is
  used for the sidebar item too.
- C6 (Q6): initials = first code point of the first word + first code point of the last word of the
  trimmed Full Name, uppercased with the UI locale; one word → one letter; `aria-hidden`.
- D-01-18 (Q11, Q5): navigation terms en → uk: Dashboard «Дашборд», Projects «Проєкти», Goals
  «Цілі», Contributions «Внески», Weekly Focus «Тижневий фокус», Reflection «Рефлексія»,
  Workspace «Робочий простір», Settings «Налаштування», Account «Акаунт», Collapse «Згорнути»,
  Expand «Розгорнути», Personal Workspace «Особистий робочий простір», Menu «Меню».

## Assumptions

- A1 (Q7): until US-01-15-web adds renewal, an expired access token gets `session_invalid` and the
  user signs in again; Session Expired (US-01-04-web) is not shown yet.

## Out of scope

- Log out item (US-01-05-web); Account Settings, Security, Email, Preferences items (EPIC-09).
- Session renewal (US-01-15-web), Session Expired page (US-01-04-web).
- Unverified banner (US-01-07-web); Dashboard content (EPIC-07).

## Needs an ADR

- None.

## Spec checklist

- Route group `(protected)` layout with the shell; `/<locale>/dashboard` placeholder page calling
  `requireSession(locale)`; no auth check in the layout (web-patterns §2, §6, §11).
- Components in `components/layout`: header (Logo, `LocaleToggle`, profile button + menu), sidebar
  (D17 order, Workspace group, Collapse, active item with `aria-current`), mobile drawer (C3);
  `lucide-react` icons; tokens per D-01-14 / NFR-007.
- Authenticated `lib/api` adapter for `GET /api/v1/account`: credentials via
  `getSessionCredentials`, `Authorization: Bearer`, `cache: 'no-store'`, type-only imports from
  `@archipelago/api-client`, result values via the one mapper (§7); no token reaches the client.
- Profile part as a nested Server Component in `<Suspense>` (§6); `session_invalid` →
  `/api/session/clear?locale=…` → login (AC-5); other failures → neutral profile button (C4).
- Sidebar cookie: name, 1 year, `sameSite: lax`, read on the server; how it is written (Server
  Function like `setLocaleCookie`, or client cookie) — C2.
- Initials function (C6) as a pure util with unit tests (Cyrillic, one word, emoji, extra spaces).
- Menu keyboard behavior: opens on Enter/Space/ArrowDown, Escape closes and returns focus, focus
  visible (NFR-005); drawer focus handling (C3).
- `en` + `uk` keys per D-01-18 and C5; parity test.
- 360 px: no horizontal page scroll (NFR-006); manual check named.

## Story changes

- AC-1 changed to: Given a signed-in user on an app page, then the header shows the logo, the
  EN / УКР toggle and a profile button with the initials (C6) and the Full Name from the account;
  below `md` the button shows the initials only. _(FR-045, D17)_
- AC-2 changed to: Given the sidebar, then it lists Dashboard, Projects, Goals, Contributions,
  Weekly Focus, Reflection, then a Workspace group with Settings and Account, each a link to its
  final path, the current one marked; Collapse collapses and expands it and the choice survives
  navigation and reload; below `md` the sidebar opens as a drawer from a menu button and no page
  scrolls horizontally at 360 px. _(FR-045, NFR-006, C1–C3)_
- AC-4 changed to: Given `/<locale>/dashboard`, then a placeholder with the heading "Dashboard" /
  "Дашборд" and one line of text renders inside the shell. _(D-01-02, C5)_
- AC-5 changed to: Given the account read answers `session_invalid`, then no app content is shown
  and the user is sent to sign in; given it fails for any other reason, then the shell and page
  render with a neutral profile button and the user stays signed in. _(SES-04, web-patterns §7,
  C4)_
- Notes: add "Navigation terms en/uk: D-01-18. Decisions: `clarification.md` C1–C6."
- Out of scope added: Log out item (US-01-05-web); EPIC-09 menu items; session renewal
  (US-01-15-web) and Session Expired (US-01-04-web); Unverified banner (US-01-07-web).
