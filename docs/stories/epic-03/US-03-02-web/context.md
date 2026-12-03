---
artifact_type: context
story: US-03-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T11:33:03Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: a6517287a159 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 295a30111f24 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: d9920eda5a3f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-02-web — Context

## Story in one line

A read-only Goal Details page at `/<locale>/goals/[id]`: a server gate reads `GET /api/v1/goals/{id}`
(US-03-02-api) and renders the title with Priority, Status and Archived badges, the Details,
Progress and empty Contributions sections, the archived / parent-archived banners, and the Not
Found, Access Denied, Loading and Error states — no actions yet (US-03-06/07/08-web add them, Overdue
is US-03-12-web). It is the first web story that formats a Deadline and a percentage, so it adds the
ADR-020 functions to `features/i18n` and the `Intl` scan.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-010

> - **Rule:** Status (Active/Completed) and Archived are independent. **Mark as Completed** only for an Active, non-archived Goal at 100% with confirmation; reaching 100% never completes automatically. Completed locks progress and blocks new Contributions until **Reopen**, which keeps progress and creates no Progress Event. Completed Goals may still have metadata edited.

#### BR-011

> - **Rule:** A Goal under an archived Project cannot be edited, completed, reopened, restored, progressed or receive Contributions. If both are archived: Restore Project, then Restore Goal.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### FR-049 — success shows no notification

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

### docs/epics/EPIC-03_Goals_Management.md

#### §2.1 Goal fields (rows)

> | Deadline | Optional calendar date; past, present and future dates allowed. |
> | Status | `Active` or `Completed`. |
> | Archived | Independent archive flag, separate from status. |
> | Progress | Percentage 0–100; initially 0%. |

#### §2.2 items 3, 4, 7

> 3. Progress reaching 100% does **not** automatically set status to `Completed`.
> 4. An Active Goal may remain at 100% indefinitely if completion is not confirmed.

> 7. A Completed Goal's progress is locked. The user must **Reopen Goal** before updating progress.

#### §2.3 items 3, 12

> 3. Archived Goals are read-only: no metadata edits, new Contributions, or progress updates.

> 12. Delete Goal is not offered in the UI or public MVP API.

#### §2.4 archived parent

> - An archived parent Project prevents editing Goal metadata, adding Contributions, updating progress, completing, reopening or restoring the Goal while the parent remains archived. The child's own status and archive flag are unchanged.

#### §3 Goal Details route

> | Goal Details | `/goals/[id]` | Active, Completed, Archived and parent-archived states; the state after Restore and Reopen. |

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID. Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10, D-01-10). The sample domain in mockups is not an approved production hostname.

#### GOAL-AC-22, 25, 29, 37, 39, 42

> - **GOAL-AC-22:** Progress reaching 100% does not automatically complete the Goal.

> - **GOAL-AC-25:** Completed Goals block progress changes and new Contributions until Reopen.

> - **GOAL-AC-29:** Archived Goals are read-only and block metadata edits, Contributions and progress updates.

> - **GOAL-AC-37:** Delete Goal is absent from the MVP UI and public API.

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §6.1 corrections 1, 6, 7, 8, 9

> 1. Use white/gray/orange Archipelago palette; **not blue**.

> 6. Distinguish Goal Archived (Restore Goal) from parent Project Archived (Restore Project first).
> 7. Archive icons and labels must not imply Delete; deletion is excluded from MVP.
> 8. Progress/Activity and Contribution tabs in illustrative mockups are not approved as detailed EPIC-03 feature requirements; their final content belongs to EPIC-04/05. A "Recent activity" feed is out of MVP scope (A7).
> 9. The archived-Goal mockup text "remove it … in Reflection" is incorrect: plan changes happen only in Weekly Focus (C13).

#### §7 fresh data and "today"

> - **Fresh data after mutations:** the Goals List and Goal Details are read on the server (ADR-019) and show the saved state after every mutation; views read with TanStack Query invalidate their affected queries.

> - **Overdue and "today":** the Overdue indicator (§2.5) compares the Deadline with today in the profile timezone. "Today" comes from the `weeks` module contract (ADR-014), which owns timezone arithmetic; the story that shows Overdue depends on the first slice of that module, so the backlog orders it accordingly. Workspace scoping, `version` and the list envelope follow ADR-011, ADR-012 and ADR-013.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place and the scan

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans `src/` for those calls outside `features/i18n`. _(detail)_

#### Decision — locale tags

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`. The formatters always receive that tag, never the default locale of the runtime or the browser. _(detail: `en-US` matches the dates drawn in the mockups, "Nov 23, 2026")_

#### Decision — calendar dates

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday) are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local time.

#### Decision — named styles

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026 р."), a date range, a date with time, an integer, a percentage. A story that needs a new style adds it there with its `en` and `uk` expectation in the spec. _(detail)_

#### Decision — numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A duration ("2 h 30 min") is a message with two numbers, not a number format.

#### Decision — server and client

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and the timezone are always explicit, the server and the browser are given the same input; a Client Component that renders a date during hydration uses the same function. Where the two runtimes could still differ (the ICU data of an old browser), the value is formatted in a Server Component and passed down as text. _(detail)_

#### Decision — what the web does not do

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue state: those come from the api (ADR-014). Formatting is display only.

#### Consequences — first story

> - The first EPIC-03 web story that shows a Deadline adds the functions, their spec (fixed `en` and `uk` expectations; the output of `Intl` may contain no-break spaces, so the spec compares normalized whitespace) and the scan. It is a normal-risk web story.
> - The expectations depend on the ICU data of the pinned Node version (`.nvmrc`). A Node upgrade that changes a formatted string fails the spec and is reviewed there, not found in production.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — calendar dates

> - **Calendar dates** (a day, e.g. a week's local Monday): PostgreSQL `date`, a `YYYY-MM-DD` string in code and on the wire, never a `Date`. When the day depends on a timezone, the IANA timezone name (e.g. `Europe/Kyiv`) is stored next to it.

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as opaque; no ordering or time semantics are promised.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — a single resource by ID

> - **A single resource by ID** is loaded by ID, then checked:
>   1. no row → `404 <resource>_not_found`;
>   2. a row of another Workspace → `403 forbidden`, with no detail about the resource;
>   3. otherwise the use case continues.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states), queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/stories/epic-03/decisions.md

#### D-03-15 — Goal response shape

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description: string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean, progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no Project name or Project state, and a read story adds what its screen needs. Create answers `201` with it and no `Location` header (D-02-10 precedent).

#### D-03-17 — Goal details shape

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract. `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete, Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends D-03-15's "a read story adds what its screen needs".

#### D-03-05 — progress belongs to EPIC-05

> - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.

### docs/design/README.md

#### Foundations — page header and Details template

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions on the right from `sm` and stacked full-width below. A page under a list (create, details, edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

> - **Templates.** List: header, filter row, a table in `.card` (`p-0`). Details: header, optional banner, one `.card` per section.

#### Foundations — badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status: Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the color alone.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue `badge-warning` with a clock icon.

#### Foundations — messages

> A banner reports a lasting state of the page and may carry one link under its text; a state block (icon, title, text, optional action) replaces the content for Empty and load Error, and skeleton rows for Loading.

#### Foundations — mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024 and 1440 px.

#### System pages — shell

> - **Shell or not.** A signed-in user keeps the app shell on Not Found, Access Denied and a page Error. The frame without the shell is only for a URL with no usable locale (English, no toggle) and for an error of the shell itself.

> - **Error is not the load-error state.** A read that fails in an expected way stays the Error state block of its page (Foundations → Messages). Screen 03 is for a thrown error only and shows no error text, code or stack.

#### EPIC-03 — formats

> Dates, percentages and plural forms follow [ADR-020](../adr/ADR-020-locale-aware-formatting.md): `en-US` "Nov 23, 2026", `uk-UA` "23 лист. 2026 р.".

#### EPIC-03 — Details

> - **Details.** Title badges: Priority, Status and, when archived, Archived. Sections: Details (Project as a link, Description, Priority, Status, Deadline), Progress (the value only; the hint for 100% and for a locked Completed Goal) and an empty Contributions section — EPIC-04 fills Contributions, EPIC-05 adds Update Progress and the Progress History; no tabs, no Activity feed (§6.1 correction 8).

#### EPIC-03 — Archived parent

> - **Archived parent.** Project archived: a warning banner that names the Project, with the link "Go to the project", and no actions. Goal and Project archived: the banner gives the order (Project first), and Restore Goal stays visible but disabled.

## Existing code

- **`GET /api/v1/goals/{id}` (`getGoal`), `GoalDetailsResponseDto`, `GoalProjectDto`, `GetGoalData`** — `packages/api-client/src/generated/types.gen.ts` (US-03-02-api) → type-only imports in the `lib/api` adapter; errors `400 validation_failed` (`fieldErrors.id`), `401 session_invalid`/`session_expired`, `403 forbidden`, `404 goal_not_found` — `dependency_spec` §Errors
- **`getProject`, `isProjectBody`, `apiFailure`, `unexpectedFailure`, `getLiveAccessToken`, `API_TIMEOUT_MS`** — `apps/web/src/lib/api/get-project.ts`, `errors.ts`, `live-access-token.ts`, `config.ts` → template for `lib/api/get-goal.ts` (shape check, only the UI fields returned)
- **`requireProject` (`cache`, `redirectIfSessionEnded`, `forbidden()`, `notFound()`)** — `features/projects/utils/require-project.ts` → template for `requireGoal`; codes `goal_not_found`, `validation_failed` → Not Found
- **Project Details page, gate, fallback, load error, not found** — `app/[locale]/(protected)/projects/[id]/page.tsx`, `not-found.tsx`, `projects/layout.tsx`; `features/projects/components/project-details*.tsx`, `project-load-error.tsx`, `project-not-found.tsx` → the shape of the Goal page; Try again = `useRetryProjectLoad` (`router.refresh()` in a transition)
- **`ProjectPageHeader` (back link, `h1` `tabIndex={-1}`, badges, actions), `DetailRow`, `PriorityBadge` + `priorityBadgeClass`** — `features/projects/components/`, `utils/` → needed by a second feature: see Q3
- **Priority labels and hints (`P1 · Високий фокус`)** — `messages/*.json` → `projects.form.priorityOptions` → Details "Priority" row (mockup: `P1 · hint`)
- **`Banner` (`info` / `warning` / `destructive`, title + description, no link)** — `components/ui/banner.tsx` → archived / parent-archived banners; needs a link slot (R4)
- **`StateBlock` (`inline`), `PageStateBlock`, `.skeleton`, `.numeric`, `.page-column`, `.section-title`, `badge-*`** — `components/ui/`, `styles/components.css` → Contributions empty block, load Error, Loading, percentage
- **`AccessDeniedPage` via `(protected)/forbidden.tsx`** — `components/layout/access-denied-page.tsx` → `403` (pattern 06, D-02-18) — no new code
- **`GuardedLink`, `ButtonLink`, `link` utility** — `components/ui/` → back link, Project link, "Go to the project"
- **`getMessages`, `useI18n`, `resolveLocale`, `formatMessage`, parity test** — `features/i18n` → strings; no date/number function exists yet
- **`Intl.DateTimeFormat().resolvedOptions()`** — `features/auth/utils/browser-time-zone.ts` (+ two specs) → collides with the ADR-020 scan: Q1
- **`goals` feature folder (empty), no `app/[locale]/(protected)/goals/`** — `apps/web/src/features/goals/` → created by this story
- **Next.js `forbidden()`, `notFound()`, `generateMetadata`** — `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/forbidden.md`, `not-found.md`, `generate-metadata.md` → as used by Project Details (`authInterrupts` already on)

## Answered by the repository

- **R1** Where is the Goal read? — Server gate (async Server Component) inside `<Suspense>`; the page is not `async` and passes unawaited `params`; no BFF route, no TanStack Query _(pattern 06, `projects/[id]/page.tsx`, epic §7)_
- **R2** What do `404`, `400`, `403`, session codes do? — `goal_not_found`, `validation_failed` → `notFound()` (segment `not-found.tsx`, in-shell "Goal not found" block); `forbidden` → `forbidden()` → existing Access Denied; `session_*` → `redirectIfSessionEnded`; other failures → the page's load-Error block with Try again _(pattern 06 (D-02-18), pattern 07, ADR-011)_
- **R3** Which response fields does the page use? — `id`, `name`, `description`, `priority`, `status`, `archived`, `progress`, `deadline`, `project { id, name, archived }`; `version`, `createdAt`, `projectId` not needed (adapter returns only UI fields) _(D-03-17, pattern 07)_
- **R4** How does a banner carry "Go to the project"? — Extend the shared `Banner` with one optional link slot under the text (approved in mockup 09 note "Project archived"); used by both parent-archived variants _(README Foundations → Messages, mockup 09)_
- **R5** Which banner when? — Goal archived, Project active: `info` "This goal is archived"; Project archived, Goal not: `warning` naming the Project + link; both: `warning` "Restore the project … first, then restore the goal." + link _(README → Archived parent, mockup 09, §6.1 corr. 6)_
- **R6** Goal status badges and the gendered `uk` copy — Active `badge-success` "Активна"; Completed `badge-info` + check icon "Виконана"; Goal Archived `badge-neutral` "Архівна"; Project Archived badge next to the Project link "Архівний" — new `goals` keys, not `projects.details.status*` _(README Badges, mockup `goals.js`)_
- **R7** Is the status or a rule computed in the web? — No: `status`, `archived`, `project.archived` are shown as read; no Overdue, no "today" _(AGENTS.md §3.2, ADR-020, ADR-014, D-03-05)_
- **R8** Progress hints — `completed` → lock icon + "Progress is locked while the goal is completed. Reopen the goal to change it."; `active` at 100 → "The goal is at 100%. It stays active until you mark it as completed." (texts and `uk` in mockup 09) _(README → Details, BR-010, §2.2)_
- **R9** Actions, Edit, Delete, tabs, Activity, Overdue — None on this page: actions with US-03-06/07/08-web, Overdue with US-03-12-web; no Delete, tabs or Activity feed ever _(story UI line, GOAL-AC-37, §6.1 corr. 8)_
- **R10** Formatting — `en` → `en-US`, `uk` → `uk-UA`; Deadline `medium` with `timeZone: 'UTC'`; percentage `Intl.NumberFormat` `percent`. On Node 24.22.1 (`.nvmrc` 24): "Nov 23, 2026", "23 лист. 2026 р.", "72%" and "100%" in both; spec compares normalized whitespace _(ADR-020, measured)_
- **R11** Where do the functions live and what is promoted? — `features/i18n` (exported from `index.ts`); rule line in pattern 10 ("Not built yet") promoted at HUMAN_ACCEPTANCE; module map `goals` web feature planned → delivered _(ADR-020 Consequences, pattern 10, module map header)_
- **R12** Page title — Generic "Goal · Archipelago" via `generateMetadata`, as Project Details; the Goal name is not in the title; copy in Q4 _(`projects/[id]/page.tsx`)_
- **R13** Description — `null` → muted "No description"; text `whitespace-pre-line`, user content not translated _(Project Details, BR-032)_
- **R14** Long names at 320 px — Goal and Project names use `wrap-anywhere` in flex items and links _(pattern 09)_
- **R15** Page column, Not Found inside it — a `goals/layout.tsx` with `.page-column` wraps the page and `[id]/not-found.tsx` _(pattern 06, `projects/layout.tsx`)_

## Questions for the human

### Q1 [scope] — blocking

- **Question:** ADR-020 requires a spec that scans `src/` for `Intl.*` / `toLocale*String` outside
  `features/i18n`. `features/auth/utils/browser-time-zone.ts` already calls
  `Intl.DateTimeFormat().resolvedOptions()` (timezone detection at registration, BRD D2), and two
  specs mention `Intl.DateTimeFormat`. How does the scan treat them?
  - (a) **Recommended:** the scan targets the formatting calls (`new Intl.DateTimeFormat`,
    `Intl.NumberFormat`, `Intl.PluralRules`, `toLocaleString` / `toLocaleDateString` /
    `toLocaleTimeString`), skips `*.spec.*`, and lists `browser-time-zone.ts` as the one named
    exception with its reason (detection, not display).
  - (b) Move `browserTimeZone` into `features/i18n` and import it from `auth`; the scan has no
    exception.
- **Why it matters:** the scan's exact pattern and exception list are a test of this story; (b)
  changes `auth` code outside the story's feature.
- **Recommended:** (a) — ADR-020 "One place" is about display formatting; (a) keeps `auth` untouched.

### Q2 [design] — blocking

- **Question:** Mockup 09 draws the Progress value with a decorative bar whose fill is
  `style="width: N%"`; pattern 09 forbids `style={{}}`, and README → Details says "Progress (the
  value only …)". What does the Progress section show?
  - (a) **Recommended:** a native `<progress max="100" value={n}>` (`aria-hidden`, the percentage
    stays as text), styled once (a `components/ui` primitive or a `components.css` class), so the
    Goals List (`lg` bar) reuses it.
  - (b) The percentage text only, no bar.
  - (c) An allowed exception for an inline `width` style.
- **Why it matters:** markup, styles and the shared primitive US-03-04-web inherits.
- **Recommended:** (a): matches the mockup without breaking pattern 09.

### Q3 [design]

- **Question:** Goals needs what `features/projects` holds: the page header (back link, focusable
  `h1`), `DetailRow`, the Priority badge and its classes, the load-retry hook, and the priority
  hints in `projects.form.priorityOptions`. Move them to shared homes now?
  - (a) **Recommended:** move the generic ones to `components/ui` (header, detail row, priority
    badge), `src/hooks` (retry) and a shared message namespace for priority labels/hints, and
    point `projects` at them; no behaviour change.
  - (b) Import them through `@/features/projects` `index.ts`.
- **Why it matters:** apps/web/AGENTS.md "Shared code moves … only after a second feature needs
  it" and pattern 09 (no copied class strings); (a) touches `projects` files and their specs.
- **Recommended:** (a).

### Q4 [copy]

- **Question:** The mockup never draws a Goal without a Deadline, a Goal Not Found block or the
  metadata title. Accept these strings?
  - "Deadline" row when `null`: muted "No deadline" / "Без дедлайну".
  - Not Found: header "Goal" / "Ціль"; "Goal not found" / "Ціль не знайдено"; "Check the link, or
    open it from your Goals." / "Перевірте посилання або відкрийте її зі списку цілей.".
  - `<title>`: "Goal · Archipelago" / "Ціль · Archipelago".
- **Why it matters:** `en`/`uk` keys and the component tests.
- **Recommended:** as listed (they mirror the Project Details strings).

### Q5 [states]

- **Question:** The 100% hint says "It stays active until you mark it as completed." An Active
  Goal at 100% that is archived, or whose Project is archived, cannot be completed (BR-010,
  BR-011). Show the hint then?
  - (a) **Recommended:** show the 100% hint only when `status` is `active`, `archived` is false
    and `project.archived` is false; show the locked hint for every Completed Goal (mockup 09
    draws it on an archived Completed Goal).
  - (b) Show the 100% hint whenever `status` is `active` at 100.
- **Why it matters:** a misleading hint on a read-only Goal; one display condition and its test.
- **Recommended:** (a).

### Q6 [navigation]

- **Question:** The back link and the sidebar point to `/<locale>/goals`, which has no page until
  US-03-04-web (it renders Not Found). Keep the link?
- **Why it matters:** a dead link between this story and US-03-04-web.
- **Recommended:** keep it: the route is fixed by epic §3 and the sidebar already links there.

## Needs an ADR

None.

## Drift

- Mockup 09 "Error" note ("another Workspace's Goal is the Not Found page") vs D-02-18 (pattern
  06): `403` is Access Denied; story AC-4 follows D-02-18.
- README → Details lists the page actions; story.md moves them to US-03-06/07/08-web (actions arrive
  with their stories). The `id` a disabled Restore Goal will reference (`aria-describedby`) is
  for US-03-07-web.
- GOAL-AC-42 names Empty and Validation Error states; this page has neither (no list, no form).
  GOAL-AC-22, 25, 29 bind only what the page shows here; the blocking itself is EPIC-04/05
  (D-03-05).
- `brd_refs` FR-016 is Create Goal and has no Details criterion; nothing is quoted from it.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/09-goal-details.html` — states for this story: Active, Active
  at 100%, Completed, Archived, Project archived, Goal and Project archived, Loading, Error (ignore
  Overdue, the dialogs, Reopen/Restore and all action buttons). Strings in both languages are in
  its `render` and in `goals.js` (`statusBadge`, `archivedBadge`, `projectArchivedBadge`,
  `formatDate`, `formatPercent`).
- `docs/design/mockups/system-pages/02-access-denied.html` — the `403` page (already built).
- Check at 320, 360, 640, 1024 and 1440 px.
