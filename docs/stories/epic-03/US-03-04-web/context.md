---
artifact_type: context
story: US-03-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T15:47:24Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 69b342d1171d }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: b3add7d8ade7 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-04-web — Context

## Story in one line

The `/goals` page: a server-read (ADR-019 gate) semantic table of every Goal of the default
(Active) view in API order, with Name, Project, Priority, Status, Progress and View, responsive
down to 320 px, plus its Empty "No goals yet", Loading and Error states. Filters (US-03-05-web)
and the Edit row action (US-03-06-web) are not part of it.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-017

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### D14

> - **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049 — load errors are not toasts

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

### docs/epics/EPIC-03_Goals_Management.md

#### §3 Route

> | Goals List | `/goals` | Filters represented by query parameters. |

> Routes are written without the locale prefix; every UI route lives under `/<locale>/` (`apps/web/docs/web-patterns.md` §10, D-01-10).

#### §3.1 Approved behavior (read and order)

> - The list is read on the server with the normalized filter state of the URL on every request, so no stale or incorrectly shared result is shown (ADR-019: the Goals List shows every row and is not a TanStack Query list).
> - Default Goals List sorting is **Priority P1 → P2 → P3**, then **Name A–Z** within each priority.

> **Approved default (D14):** when `view` is absent the list behaves as `view=active`.

#### GF-03

> 1. Open `/goals`.
> 2. Show table: Name, Project, Priority, Status, Progress, Actions.
> 3. Default sort Priority P1→P3, then Name A–Z.

> 6. Open a Goal to view details.

#### GOAL-AC-12

> - **GOAL-AC-12:** Goals List includes Name, Project, Priority, Status, Progress and Actions columns.

#### GOAL-AC-13

> - **GOAL-AC-13:** Default sort is Priority P1→P3 and then Name A–Z.

#### GOAL-AC-19

> - **GOAL-AC-19:** Query/cache identity incorporates normalized filters.

#### GOAL-AC-39

> - **GOAL-AC-39:** Every read and mutation is authorized for the correct Workspace; cross-Workspace access is rejected.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §6 inventory rows 1, 4, 5

> | 1 | Goals List | `/goals` | Default table; priority/name sorting. |

> | 4 | Goals List | `/goals` | Loading skeleton. |
> | 5 | Goals List | `/goals` | Server Error, retry action. |

#### §6.1 correction 1

> 1. Use white/gray/orange Archipelago palette; **not blue**.

#### §7 Fresh data after mutations

> - **Fresh data after mutations:** the Goals List and Goal Details are read on the server (ADR-019) and show the saved state after every mutation; views read with TanStack Query invalidate their affected queries.

#### Carried over: semantic table

> - **Semantic table** (NFR-005): the delivered Projects table gets a name and row headers; the Goals table follows the same rule (`docs/design/README.md` → Tables).

#### §8 QA

> - Verify default sort within equal priorities is Name A–Z.

#### Mobile gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization gate

> UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

#### Decision — one list, one place; epic wording

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.
> - **Epic wording.** "TanStack Query keys include the filters" in an epic binds a list only when
>   this ADR makes it a TanStack list. For a gate list the same intent — no stale or wrongly
>   shared result — is met by reading on every request with the filters of the URL.

### docs/adr/ADR-013-pagination.md

#### Decision — unpaged lists

> - **Unpaged lists.** Projects and Goals lists use the same envelope with the default limit of
>   100, and the web follows `nextCursor` until it is `null`, so the table shows every row. If a
>   Workspace outgrows this, the list gets a page size in its epic; the API does not change.

### docs/adr/ADR-018-name-ordering.md

#### Decision — web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — one place, locale tags, numbers

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves.

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag.

> - **Server and client.** A value is formatted where it is rendered.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-008-api-error-format.md

#### Decision — 401 split

> `apps/web` maps `ApiError` to `BffError` in `lib/api` and keys on
> `code`: only `session_invalid` means "session ended" (web-patterns §7: clear client state,
> redirect to login);

> _2026-11-15, D-01-24 (US-01-04-api):
> `session_expired` (lifetime limit reached) also means "session ended"._

### docs/adr/ADR-001-web-testing.md

#### Decision — what must be tested

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

> - Server Components that only compose data are covered by e2e, not by unit tests.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 4

> **Semantic table** (NFR-005, D39): the Projects table gets a name and row headers; the Goals
> table follows the same rule → US-00-15-web.

#### D-03-04

> - **Decision:** `goals` depends on `projects`, never the reverse (module map), so the Projects
>   pages get their Goal data from the `goals` module: the Projects List shows a per-Project count
>   from a `goals` read (US-03-09-api), Project Details lists the Project's Goals through the Goals
>   list read with that Project and every archive view (US-03-04-api).

#### D-03-08

> - **Decision:** (1) A data table is named with `aria-labelledby` pointing at the heading of the
>   page or section that shows it, not a hidden caption; no new strings.

#### D-03-11

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);

#### D-03-15

> - **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description:
string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`.

#### D-03-17

> - **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
>   `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.

#### D-03-18

> - **Decision:** Goal progress is shown as the formatted percentage text (ADR-020) plus a
>   decorative native `<progress max="100" value={n}>` marked `aria-hidden`, styled once as a shared
>   primitive (no inline `style`, pattern 09). The text carries the value for assistive
>   technology; every Goal view that draws progress (Details, Goals List) reuses the primitive.

#### D-03-20

> - **Decision:** The Goals list read answers an invalid filter value (unknown archive view or
>   `status`, a `priority` outside the allowed set, a non-UUID `projectId`) with
>   `400 validation_failed` and `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 does for
>   Projects. The web normalizes the page URL, always sends a known value and shows the default for
>   an unknown one (epic §3.1, GOAL-AC-18 "handled gracefully" stays on the page).

#### D-03-21

> - **Decision:** The archive view of the Goals list read (`active` default, `archived`, `all`)
>   filters only the Goal's own archive flag. A non-archived Goal of an archived Project is listed
>   in `active` (and `all`), not in `archived`; its item carries `project.archived: true` so the UI
>   can mark it.

#### D-03-22

> - **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus
>   `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.

### docs/design/README.md

#### Foundations — page header, templates, actions

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below.

> - **Templates.** List: header, filter row, a table in `.card` (`p-0`).

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

> - **Badges, Goal statuses** (EPIC-03): Completed `badge-info` with a check icon, Overdue
>   `badge-warning` with a clock icon.

#### Foundations — Messages

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-03 — formatting

> Dates, percentages and plural forms follow
> [ADR-020](../adr/ADR-020-locale-aware-formatting.md): `en-US` "Nov 23, 2026", `uk-UA` "23 лист. 2026 р.".

#### EPIC-03 — List

> - **List.** Columns Name, Project, Priority, Status, Progress, Actions (GOAL-AC-12). Below `sm`
>   the table has Name, Priority and Actions, and a muted line under the Name carries "Project ·
>   Status · Progress"; the Progress value appears from `sm`, the Status column and the progress
>   bar from `lg`, the Project column from `xl`. Row actions as in EPIC-02: View (hidden below
>   `sm`) and Edit (only for a Goal that can be edited); Mark as Completed, Reopen, Archive and
>   Restore stay on Goal Details. No sort control, no filter counts, no "N goals" line. In the All
>   view an archived row has the Archived badge and keeps its own Status.

#### EPIC-03 — A Goal of an archived Project

> - **A Goal of an archived Project** stays in the Active view with "Archived" next to its Project
>   and has no Edit.

#### EPIC-03 — Empty states

> - **Empty states.** Archived view: "No archived goals" with Clear filters (inventory row 3); any
>   other filter with no result: "No goals match these filters" with Clear filters; no Goal in the
>   Workspace: "No goals yet" with Create Goal and no filters.

## Existing code

Format: what — where — use.

- Dependency `GET /api/v1/goals` (`listGoals`): `200 GoalPageResponseDto` `{ items: GoalDetailsResponseDto[], nextCursor }`, `400 validation_failed`, `401 session_invalid`/`session_expired`; no ADR-004 vector set — `US-03-04-api/spec.md`; generated `ListGoalsData` in `packages/api-client` — call with no query (absent `view` = `active`, D14) or known values only (D-03-20); priority on the wire is `P1`–`P3`.
- `listProjects` (follows `nextCursor`, guards a repeated cursor, `cache: 'no-store'`, never throws) — `src/lib/api/list-projects.ts` — model for a new server-only `listGoals` in `lib/api`.
- `isGoalBody`, type `Goal` (details shape minus `version`, `createdAt`, `projectId`) — `src/lib/api/get-goal.ts` — validates a list item too (D-03-22: same DTO).
- `requireProjects` (React `cache()` over the never-throwing read, `redirectIfSessionEnded`) — `src/features/projects/utils/require-projects.ts` — model: header action and gate share one read per request.
- Projects List page, gate, table, frame, fallback, empty, error, header Create action — `app/[locale]/(protected)/projects/page.tsx`, `features/projects/components/project-list-gate.tsx`, `project-table.tsx`, `project-table-frame.tsx`, `project-table-fallback.tsx`, `project-list-empty.tsx`, `project-list-error.tsx`, `project-list-create-action.tsx` — the shape to mirror (one `<Suspense>` per read, `th scope="row"`, muted line, skeleton rows, `role="status"` loading text).
- `PageHeader`, `PAGE_TITLE_ID` — `src/components/ui/page-header.tsx` — title; table `aria-labelledby` (D-03-08).
- `StateBlock`, `ButtonLink`, `Button` (`isLoading`) — `src/components/ui/` — Empty and Error blocks, links.
- `useRetryLoad` (`router.refresh()` in a transition) — `src/hooks/use-retry-load.ts` — Try again.
- `PriorityBadge` — `src/components/ui/priority-badge.tsx` — Priority column.
- `GoalStatusBadge` (client component, `useI18n`) — `src/features/goals/components/goal-status-badge.tsx` — Status column.
- `ProgressBar` (D-03-18 primitive); `.progress-bar` is `h-2 w-full max-w-md`, no size variant — `src/components/ui/progress-bar.tsx`, `src/styles/components.css` — the list needs a small bar from `lg` only (mockup `w-16`): add the size in one home (pattern 09).
- `formatPercent(locale, value)` — `features/i18n` — Progress text (ADR-020).
- Goals `layout.tsx` (page column); Goal Details back link to `/${locale}/goals` — `app/[locale]/(protected)/goals/layout.tsx`, `features/goals/components/goal-details.tsx` — `goals/page.tsx` is new.
- Sidebar item `goals` → `/goals` — `src/components/layout/nav-items.ts` — no change.
- Messages `goals.details.statusActive`/`statusCompleted` ("Активна"/"Виконана"), `goals.details.projectArchived` ("Archived"/"Архівний"), `common.loading`; no `goals.list` yet — `src/features/i18n/messages/en.json`, `uk.json` — reuse; new `goals.list.*` keys.

## Answered by the repository

- **R1** BFF route or client query? — Neither: a server gate reads through `lib/api`, follows `nextCursor`, `cache: 'no-store'`; GOAL-AC-19 is met by reading on every request. (ADR-019, ADR-013, epic §3.1, story Notes)
- **R2** Does this story parse URL filters? — No, it reads the default view; filters, their schema and their empty states are US-03-05-web. (story Notes, D-03-20)
- **R3** The mockup draws the Name cell as `td`. — `th scope="row"`, table named by `aria-labelledby` the page title; the written README wins over the mockup. (README → Tables, D-03-08)
- **R4** Sort on the web? — No; the API order is shown as returned. (ADR-018 Web)
- **R5** Header Create Goal on the empty state? — Hidden when "No goals yet" is shown (its block carries Create Goal), shown otherwise. (mockup 01 `actions: ''` on `empty`; `ProjectListCreateAction`)
- **R6** Edit row action? — Not here; US-03-06-web. (story Notes)
- **R7** "Archived" next to an archived Project — Project column (from `xl`): `badge badge-neutral` with `goals.details.projectArchived`; muted line: the Project name + " (archived)" / " (архівний)", a new key. (README "A Goal of an archived Project", `goals.js` `table()`, D-03-21)
- **R8** Copy `en`/`uk` — from mockup 01: "Goals"/"Цілі"; subtitle "Concrete outcomes within your projects."/"Конкретні результати у ваших проєктах."; columns Name/Project/Priority/Status/Progress/Actions — Назва/Проєкт/Пріоритет/Статус/Прогрес/Дії; "View {name}"; "No goals yet"/"Цілей ще немає" with its text; "Couldn't load goals"/"Не вдалося завантажити цілі", "Check your connection and try again.", "Try again"/"Спробувати ще раз"; page title "Goals · Archipelago" like `projects.list.pageTitle`. (`01-goals-list.html`, `goals.js`)
- **R9** Progress text — `formatPercent` ("72%"), never `Intl` in a component. (ADR-020, D-03-18)
- **R10** Load failure — the Error state block with Try again, no toast, no automatic retry. (README Messages, FR-049, mockup 01 Error note)
- **R11** Session ended during the read — redirect on `session_invalid`/`session_expired` via `redirectIfSessionEnded`. (ADR-008, `requireProjects`)
- **R12** Goals of another Workspace — never listed; the api filters, no `403` on lists. (ADR-011, GOAL-AC-39)
- **R13** Keyboard pass of the table — US-03-13-ops; jsdom specs prove roles, names and Tab order. (D-03-02, D-03-09)

## Questions for the human

### Q1 [states] — blocking

- **Question:** With no URL filter the gate reads `view=active`. If the Workspace has Goals but all
  are archived, that read is empty. README → Empty states keeps "No goals yet" (Create Goal, no
  filters) for "no Goal in the Workspace", and AC-4 says the same. Which block does this story
  show for an empty Active read?
  - (a) **Recommended:** "No goals yet" for any empty default read, as the Projects List does
    (`ProjectListEmpty` shows "No projects yet" for an empty non-archived view). US-03-05-web, which
    brings the filters and the other empty states, decides whether an empty Active view of a
    Workspace with only archived Goals gets the filtered-empty block instead (it may then add a
    second read).
  - (b) This story makes a second read (`view=all`, one item) when the Active read is empty, and
    shows "No goals yet" only when that is empty too; otherwise an empty table or a placeholder
    until US-03-05-web.
- **Why it matters:** AC-4 wording and its test; (b) adds a second api call and a state that has
  no copy yet.

### Q2 [design] — non-blocking

- **Question:** Below `sm` View is hidden (the Name is the link) and Edit arrives only with
  US-03-06-web, so until then every Actions cell is empty below 640 px. Keep the column there?
  - (a) **Recommended:** yes, as AC-3 and README → List state; US-03-06-web fills it with Edit.
    Its header stays named "Actions".
  - (b) Hide the Actions column below `sm` until US-03-06-web.
- **Why it matters:** AC-3 test of the visible columns at 320 px.

## Needs an ADR

None.

## Drift

None. Epic GOAL-AC-19 ("Query/cache identity") is reconciled by epic §3.1 and ADR-019 "Epic
wording" (quoted above).

## Mockups (web)

- `docs/design/mockups/epic-03-goals/01-goals-list.html` — states **01 Default** (table, header
  Create Goal), **Empty · no goals** (state block with Create Goal, no header action, no filters),
  **04 Loading** (skeleton rows, `role="status"` text), **05 Error** (state block, Try again).
  Ignore the filter row, Filtered, All, Archived and the other Empty states (US-03-05-web) and the
  Edit icon (US-03-06-web).
- `docs/design/mockups/epic-03-goals/goals.js` — `table()`: column classes and breakpoints
  (`xl` Project, `lg` Status and bar, `sm` Progress value), the muted line spans, skeleton rows;
  `progress()` bar size. The `inProject` variant is US-03-10-web.
