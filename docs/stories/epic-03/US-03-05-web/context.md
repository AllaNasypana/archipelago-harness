---
artifact_type: context
story: US-03-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T17:06:48Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 732ee192632a }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 89d0ba7218f8 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 732ee192632a }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 35dc2a9ee61f }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: e1f926e13c54 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-05-web — Context

## Story in one line

The delivered Goals List (US-03-04-web, default Active view only) gets its four URL filters —
archive view pills, Status / Project / Priority native selects, Clear filters — read on the server
per request with the normalized URL state (ADR-019), plus the Archived and filtered empty states
and the Archived badge in the All view.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-017

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### D14

> - **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — tables, browsers

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-03_Goals_Management.md

#### §3 Goals List route

> | Goals List | `/goals` | Filters represented by query parameters. |

#### §3.1 Query parameters

> | `view` | Archive view: `active`, `archived`, `all`. | `/goals?view=archived` |
> | `status` | Goal status: `active`, `completed`. | `/goals?status=completed` |
> | `projectId` | Filter by Project ID. | `/goals?projectId=123` |
> | `priority` | Priority number: `1`, `2`, `3`. | `/goals?priority=1` |

> Example combined filter: `/goals?view=active&status=active&projectId=123&priority=1`.

#### §3.1 Approved behavior

> - URL query parameters are the source of truth for filter state.
> - Filters are combinable and update the URL through client navigation without a full page reload.
> - Refresh and browser Back/Forward restore filter state from the URL.
> - Clear filters removes filter query parameters.
> - Invalid or unknown values are handled gracefully without crashing the page.
> - The list is read on the server with the normalized filter state of the URL on every request, so no stale or incorrectly shared result is shown (ADR-019: the Goals List shows every row and is not a TanStack Query list).
> - Default Goals List sorting is **Priority P1 → P2 → P3**, then **Name A–Z** within each priority.

#### §3.1 Default and invalid values

> **Approved default (D14):** when `view` is absent the list behaves as `view=active`. **Implementation detail to define:** whether an invalid value is ignored or removed from the URL. These choices must be consistent across UI, API and tests; they are not separate approved product rules.

#### §3 IDs

> `123` and `[id]` are illustrative: real IDs are UUIDs (ADR-005), so `projectId` is validated as a UUID.

#### GF-03

> 4. Change Status, Project, Priority and Active/Archived/All filters.
> 5. Reflect selected filters in URL query parameters; allow combinations, sharing and Back/Forward.

#### GOAL-AC-13 … GOAL-AC-19

> - **GOAL-AC-13:** Default sort is Priority P1→P3 and then Name A–Z.
> - **GOAL-AC-14:** Filters support Status, Project, Priority and archive view, independently and in combination.
> - **GOAL-AC-15:** Filters are encoded in `view`, `status`, `projectId`, `priority` query parameters.
> - **GOAL-AC-16:** Changing filters updates the URL without a full page reload.
> - **GOAL-AC-17:** Refresh and Back/Forward restore the selected filters from the URL.
> - **GOAL-AC-18:** Clear filters removes filter parameters; invalid values are handled gracefully.
> - **GOAL-AC-19:** Query/cache identity incorporates normalized filters.

#### GOAL-AC-30

> - **GOAL-AC-30:** Archive preserves the underlying Active/Completed status and progress.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §6 inventory rows 2–3

> | 2 | Goals List | `/goals?view=active&priority=1` | Filtered via query parameters. |
> | 3 | Goals List | `/goals?view=archived` | Empty state, clear filters action. |

#### §7 Next.js

> - **Next.js App Router:** page routing, URL-driven filter state and thin BFF behavior.

#### §8 QA

> - Verify all four filters combine, survive refresh and Back/Forward, and clear correctly.

#### Mobile gate

> No screen of this epic has horizontal page scroll at 320 px width.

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

#### Decision — one list, epic wording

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

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire form

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-001-web-testing.md

#### Decision — what is tested

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

### docs/stories/epic-03/decisions.md

#### D-03-11

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);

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
>   can mark it. Project Details of an archived Project lists its Goals by their own flags.

#### D-03-22

> - **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus
>   `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.

#### D-03-23

> - **Decision:** The Goals List page shows "No goals yet" with Create Goal for any empty default
>   (`view=active`, no filter) read, including a Workspace whose Goals are all archived; it makes no
>   second read. US-03-05-web, which brings the filters and their empty states, may refine that case
>   (e.g. the filtered-empty block with a second read).

### docs/design/README.md

#### Foundations — Templates

> - **Templates.** List: header, filter row, a table in `.card` (`p-0`).

#### Foundations — Filters

> - **Filters in the URL** are a row of pill links with `aria-current`; no counts.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen.

#### EPIC-03 — mockup row 01–05

> | 01–05 | [01-goals-list.html](mockups/epic-03-goals/01-goals-list.html) | `/goals` | Default, Filtered, All, Archived, Empty · Archived, Empty · filtered, Empty · no goals, Loading, Error |

#### EPIC-03 — List

> No sort control, no filter counts, no "N goals" line. In the All
> view an archived row has the Archived badge and keeps its own Status.

#### EPIC-03 — Filters

> - **Filters.** The archive view (`view`) is the row of pill links of the Projects List; Status,
>   Project and Priority are three native selects; Clear filters appears when the URL has a filter
>   parameter. The Project filter lists every Project, archived ones marked "(archived)". The
>   labels of the epic stay: "Active" is both a view and a status.

#### EPIC-03 — Goal of an archived Project

> - **A Goal of an archived Project** stays in the Active view with "Archived" next to its Project
>   and has no Edit.

#### EPIC-03 — Empty states

> - **Empty states.** Archived view: "No archived goals" with Clear filters (inventory row 3); any
>   other filter with no result: "No goals match these filters" with Clear filters; no Goal in the
>   Workspace: "No goals yet" with Create Goal and no filters.

## Existing code

- Goals page: header + `GoalListCreateAction` + `GoalListGate` in `<Suspense fallback={GoalTableFallback}>`; takes no `searchParams` yet — `app/[locale]/(protected)/goals/page.tsx` → add `searchParams` (unawaited, pattern 06) as `projects/page.tsx` does
- Projects List filter as the model: page, `ProjectStatusFilter` (+ `ProjectStatusFilterFallback`) in its own `<Suspense>`, `useProjectStatusFilter`, `projectListFilterSchema` (`.catch`), `projectListHref` (Active omits the param), gate parses `await searchParams` — `features/projects/…` → same shape; goals may not import projects internals (only `index.ts`)
- Pill class string inline in `project-status-filter.tsx` — `features/projects/components/project-status-filter.tsx` → second use → move to one home (pattern 09); the Projects filter then uses it
- `listGoals()` follows `nextCursor`, sends no filters; `ListGoalsData['query']` = `view`, `status`, `projectId`, `priority: 'P1'|'P2'|'P3'`, `limit`, `cursor` — `lib/api/list-goals.ts`, `@archipelago/api-client` → extend with the normalized filters (URL `1`–`3` → `P1`–`P3`)
- `requireGoals(locale)` = `cache(listGoals)` + `redirectIfSessionEnded`; used by the gate **and** `GoalListCreateAction` — `features/goals/utils/require-goals.ts` → React `cache` keys on argument identity: pass primitives (or one shared reference), or the read runs twice
- `GoalListCreateAction` hides Create on any empty list — `features/goals/components/goal-list-create-action.tsx` → mockup keeps Create in the header for Empty · Archived / Empty · filtered; follow `ProjectListCreateAction` (parses `searchParams`)
- `GoalListEmpty` ("No goals yet" + Create), `GoalListError` (Try again via `useRetryLoad`), `GoalTableFallback`, `StateBlock` — `features/goals/components/`, `components/ui/state-block.tsx` → add Archived / filtered empty blocks beside it
- `GoalTable`: no Archived badge on the Name yet; Project cell already marks `project.archived` (`projectArchivedSuffix` "(archived)" / "(архівний)", `details.projectArchived`) — `features/goals/components/goal-table.tsx` → add the badge for an archived Goal in the All view (`details.archived` "Archived" / "Архівна"); compare `ProjectTable.showArchivedBadge`
- `listProjects(status)` with `'all'`; `ProjectSummary.status` `active`/`archived`; `requireActiveProjects` is the goals-side `cache(listProjects)` pattern — `lib/api/list-projects.ts`, `features/goals/utils/require-active-projects.ts` → Project select options (every Project, archived marked)
- `Select` (native, `fieldSurface`, mutes text while the `""` option is checked) — `components/ui/select.tsx` → Status / Project / Priority selects — see Q6
- `searchParamsRecord` (repeated key → array, same shape as page `searchParams`) — `lib/utils/search-params-record.ts` → client hook parses with the same schema as the gate (pattern 04)
- `PRIORITIES` — `lib/utils/form-fields.ts` → priority values
- Messages `goals.list.*` (en/uk): heading, columns, `empty`, `loadError`, `projectArchivedSuffix`; no filter keys yet — `features/i18n/messages/{en,uk}.json` → new keys from the mockup (R5)
- Dependency US-03-04-api: `GET /api/v1/goals` (`listGoals`), query keys above, `200` `{ items: GoalDetails[], nextCursor }`, `400 validation_failed` with `fieldErrors.<param>` for any invalid value, `401 session_invalid` / `session_expired`; foreign or unknown valid-UUID `projectId` → empty `200`; no shared vector sets — `docs/stories/epic-03/US-03-04-api/spec.md` → consumed as is

Next.js docs for the select navigation: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` (`router.push` adds a history entry; `scroll` option; never pass an unsanitized URL), `…/04-functions/use-search-params.md`, `01-app/01-getting-started/04-linking-and-navigating.md`.

## Answered by the repository

- **R1** Read on the server or TanStack Query? — Server gate, no BFF route, no query hook; every request reads with the parsed URL; that is GOAL-AC-19 for a gate list (ADR-019, epic §3.1)
- **R2** Default `view`? — `active` when absent (D14, FR-017)
- **R3** Does the web sort? — No; API order (Priority, Name `uk-x-icu`, id) (ADR-018, GOAL-AC-13)
- **R4** URL vs wire Priority — URL `priority=1`–`3` (epic wins over the mockup's `P1` option values); the gate maps to `P1`–`P3` (epic §3.1, US-03-04-api spec Open points)
- **R5** Copy (en / uk) — From the mockup: "Archive view"/"Архівний вигляд"; pills Active/Активні, Archived/Архівні, All/Усі; "Status"/"Статус", "All statuses"/"Усі статуси", Active/Активні, Completed/Виконані; "Project"/"Проєкт", "All projects"/"Усі проєкти", "(archived)"/"(архівний)"; "Priority"/"Пріоритет", "All priorities"/"Усі пріоритети", P1–P3; "Clear filters"/"Скинути фільтри"; "No archived goals"/"Архівних цілей немає" + "Goals you archive appear here."/"Тут зʼявляються цілі, які ви архівуєте."; "No goals match these filters"/"Немає цілей за цими фільтрами" + "Change or clear the filters to see more goals."/"Змініть або скиньте фільтри, щоб побачити більше цілей." (`01-goals-list.html`)
- **R6** Labels of the selects — Visually hidden `<label for>` per select ("Status", "Project", "Priority"); pills in `<nav aria-label="Archive view">` with `aria-current` (mockup, README Foundations)
- **R7** Clear filters look and target — Ghost button with an X icon at the end of the select row; outline in the empty blocks; leads to `/<locale>/goals` (mockup states Filtered, Empty · *)
- **R8** Do pills and selects combine? — Yes: each link/selection keeps the other filters (GOAL-AC-14); the Active pill omits `view` as `projectListHref` does (GOAL-AC-14, `projectListHref`)
- **R9** Layout at 320 px — Pills wrap; selects stacked full-width below `sm`, a row from `sm` (`sm:w-44`, Project `sm:w-56`) (mockup, NFR-006)
- **R10** Loading — Filters stay usable; the list shows skeleton rows (`GoalTableFallback`) (mockup Loading, pattern 06)
- **R11** Archived row in the All view — Archived badge next to the Name, own Status and Progress kept; row of a Goal of an archived Project keeps the "(archived)" Project mark (README EPIC-03 List, GOAL-AC-30, D-03-21)
- **R12** Invalid value in the URL — Drops only that filter (`.catch`), never `as`; the api never gets an invalid value (pattern 04, D-03-20)
- **R13** Header Create Goal — Shown in every state except "No goals yet" (mockup (`actions: state === 'empty' ? ''`))

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** A native select cannot be a `Link`, while ADR-019, pattern 04/06 and the story Notes say a gate list "changes its filter with `Link`s". How does a Status / Project / Priority change navigate?
- **Why it matters:** history behaviour (GOAL-AC-17), the hook's shape, tests, and whether ADR-019's "Filters are `Link`s" is read as "changes only by navigation".
- **Recommended:** (a) the pills stay `Link`s; a select's `onChange` calls `router.push(href, { scroll: false })` with the href built by the same pure function the pills and Clear use, so every change is one history entry ("Back and Forward step through it", mockup note) and no scroll jump; the list then behaves as on a pill click (fallback rows). Alternatives: (b) `router.replace` — Back leaves the page instead of undoing a filter; (c) a GET form with an Apply button — no JS needed but not the approved design.

### Q2 [states] — blocking

- **Question:** D-03-23 lets this story refine the empty default view. With no filter parameter and an empty Active read, which state is shown? Today: "No goals yet" with no filters, so a Workspace whose Goals are all archived cannot reach the Archived pill.
- **Why it matters:** a second read, which empty block, whether the filter row and the header Create are shown.
- **Recommended:** (b) only when the default read is empty, read `view=all` once (limit 1 is enough); no Goal at all → "No goals yet" with Create, no filters (README); some Goal → filter row shown and "No goals match these filters" without Clear filters (no parameter to clear), Create in the header. Alternatives: (a) keep D-03-23 as is; (c) always show the filter row, also with "No goals yet".

### Q3 [states]

- **Question:** Which empty block for `view=archived` combined with another filter, and for `view=all` with no other filter (which can only be empty when the Workspace has no Goal)?
- **Why it matters:** AC-5 names "the Archived view"; the README separates "Archived view" from "any other filter".
- **Recommended:** "No archived goals" only for `view=archived` with no other filter; every other filtered empty result, `view=all` included, is "No goals match these filters"; both carry Clear filters.

### Q4 [navigation]

- **Question:** "Normalizes the page URL" (D-03-20) — is an invalid value only ignored, or removed from the address bar (epic §3.1 leaves it open)? And does Clear filters show for `?view=active` alone or for a parameter that only holds an invalid value?
- **Why it matters:** a redirect or `replaceState` vs parse-only; the condition of Clear filters.
- **Recommended:** parse-only, no rewrite (pattern 04 `.catch`; pattern 13 keeps `replaceState` for one-time values); the next link the user follows is built from the normalized state, so the invalid value disappears then. Clear filters shows when the **normalized** state differs from the default (any of `status`, `projectId`, `priority`, or `view` ≠ `active`); `?view=active` alone or junk alone shows no Clear filters.

### Q5 [states]

- **Question:** A `projectId` that is a valid UUID but not among the Workspace's Projects (foreign, unknown, or upper-case — ADR-005 wire form is lower-case) makes the api answer an empty page while the select can show only "All projects". Which wins?
- **Why it matters:** the select and the list must not disagree; NFR-002 (a foreign ID reveals nothing either way).
- **Recommended:** the gate reads the Projects (`all`) and treats a `projectId` that matches no option (compared lower-cased) as no filter, like any invalid value (R12); the filter is not sent.

### Q6 [design]

- **Question:** `Select` mutes its text while the `""` option is checked (made for a form placeholder). In the filters "All statuses / projects / priorities" is a real choice with value `""`, drawn in the normal text colour.
- **Why it matters:** a change to the shared primitive (pattern 09/10a) or a different empty value.
- **Recommended:** keep `Select` unchanged for forms and give the filters normal text (e.g. a prop or a class on the filter use, decided in the plan); no `disabled hidden` placeholder in a filter.

### Q7 [states]

- **Question:** The Projects read (for the Project select) fails while the Goals read succeeds, or the other way round. What does the page show?
- **Why it matters:** the filter row lives outside the list gate (mockup Loading: "The filters stay usable").
- **Recommended:** either read failing shows the list's Error block with Try again (one retry re-runs both); the filter row then shows the pills and the Status / Priority selects, and the Project select only "All projects". A `session_*` failure of either redirects (pattern 06).

### Q8 [a11y]

- **Question:** After a filter change, where is the focus? And in Chrome / Firefox on Windows an arrow key on a closed select fires `change` per step, so each press would navigate.
- **Why it matters:** NFR-005 keyboard operation; the filter row must not remount on navigation, or the focused control is lost (as D-03-10 keeps the focus on the language control).
- **Recommended:** the filter row is a Client Component outside the list's `<Suspense>`, and the focus stays on the pill or select used (the plan verifies that the control survives a search-param navigation); accept one navigation per arrow step (each is one history entry, reversible with Back); US-03-13-ops checks it in the keyboard pass.

## Needs an ADR

None.

## Drift

- `01-goals-list.html` Priority option values `P1`–`P3` vs epic §3.1 `priority=1`–`3`: the epic wins; the URL carries `1`–`3`.
- ADR-019 "Filters are `Link`s" vs the approved native selects (README EPIC-03 Filters): not a product conflict; Q1.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/01-goals-list.html` — states Filtered (`?view=active&priority=1`, Clear filters ghost in the row), All (Archived badge on the Name), Archived, Empty · Archived (Clear outline, Create in header), Empty · filtered, Empty · no goals (no filters, no header Create), Loading (filters usable, skeleton rows); `goals.js` → `table({ showArchivedBadge })`, `select()`.
- `docs/design/mockups/epic-02-projects/01-projects-list.html` — the pill row this view copies.
