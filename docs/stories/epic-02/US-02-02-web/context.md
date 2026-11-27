---
artifact_type: context
story: US-02-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-27T09:06:56Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 71854e74160a }
  - { path: apps/web/docs/web-patterns.md, commit: 4d99e96722d2 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: b067f32d275c }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 28af2feaf162 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d726fa601f57 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 044025da0df3 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 59e668675e37 }
---

# US-02-02-web — Context

## Story in one line

The protected page `/<locale>/projects`: a table of the caller's Projects (Name, Priority, Goals
`0`, Actions) in the order `GET /api/v1/projects` returns (US-02-02-api), every page of the
ADR-013 envelope read until `nextCursor` is `null`, an Active / Archived / All filter kept in the
URL (`status`, Active by default and for unknown values), Archived rows marked by a text badge,
Create Project, and Empty / Loading / recoverable Error states — no Edit (US-02-04-web), Archive,
Restore or Delete in the rows.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-013

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.
> - **Source (default):** Q15/D14

#### Glossary — Priority

> | Priority | P1 (highest, "high focus"), P2 (medium), P3 (lower); required, no default | Weekly allocation | S2 PRJ-BR-011; S14 |

#### Glossary — Archived

> | Archived | Independent flag on Project or Goal; hides from active views, makes the entity read-only | Completed; Deleted | S2; S3 |

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### FR-044

> - **Acceptance criteria:** Before first launch, navigation, forms, validation, errors, analytics, Weekly Focus and Reflection are complete in en and uk; en default; layouts don't clip in either language.

#### D14 (Q15)

> - **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

### docs/epics/EPIC-02_Projects_Management.md

#### §1 In scope — list and states

> - List Projects in a compact table; filter Active / Archived / All; sort by Priority then Name.

#### §1 In scope — UI states

> - Support empty, loading, validation, conflict and server-error UI states.

#### PRJ-BR-002

> | PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. |

#### PRJ-BR-003

> | PRJ-BR-003 | Default ordering is Priority P1 → P2 → P3, then Name A–Z within each Priority. |

#### PRJ-BR-004

> | PRJ-BR-004 | Projects List provides Active, Archived and All filters; Active is the default when no filter is specified (D14). |

#### PRJ-BR-006

> | PRJ-BR-006 | The MVP allows Archive and Restore, but not Delete. |

#### PRJ-BR-012

> | PRJ-BR-012 | Goals Count includes every associated Goal, including archived Goals. |

#### PRJ-BR-015

> | PRJ-BR-015 | Archived Projects are read-only; restore before editing. |

#### §4 — Projects List route

> | Projects List (Active / Archived / All; Empty / Loading / Error) | `/projects` | Open a Project or Create Project. |

#### §4 — locale prefix and UUID

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10). The Next.js `(protected)` route group is not part of the public URL. `[id]` is a UUID (ADR-005); example IDs/domains in mockups are illustrative, not production commitments. **Every future Archipelago mockup must display URL, screen name and UI state.**

#### UF-02 — Browse, filter and open Projects

> 1. Open `/projects`; display the table with Name, Priority, Goals Count and Actions.
> 2. Apply Active / Archived / All filter.
> 3. Default order is Priority P1→P3, then Name A–Z.
> 4. Open a Project at `/projects/[id]`; show its details and all associated Goals with their own statuses.

#### UF-05 step 1

> 1. Open Archived filter or direct authorized `/projects/[id]` URL.

#### PRJ-AC-009

> - **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions.

#### PRJ-AC-010

> - **PRJ-AC-010:** Default ordering is Priority P1→P2→P3 and then Name A–Z.

#### PRJ-AC-011

> - **PRJ-AC-011:** Active / Archived / All filters work and Archived Projects remain discoverable.

#### PRJ-AC-012

> - **PRJ-AC-012:** Goals Count includes archived Goals.

#### PRJ-AC-015

> - **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.

#### PRJ-AC-035

> - **PRJ-AC-035:** All Project operations require a valid authenticated session.

#### PRJ-AC-036

> - **PRJ-AC-036:** NestJS verifies Workspace authorization and ownership/membership on every relevant operation; guessing an ID does not grant access.

#### PRJ-AC-039

> - **PRJ-AC-039:** Delete Project is unavailable in MVP UI and public API.

#### §8 — BFF constraint

> - **Next.js App Router BFF:** handles same-origin browser requests, page routing and server-side API access; does not become the source of business rules.

#### §8 — query invalidation

> - Invalidate relevant client queries after Create, Edit, Archive and Restore.

#### §10 — row 01

> | 01 | Projects List | `/projects` | Active / Archived / All, sorting, Empty, Loading, Error |

#### §10 — approved design corrections

> **Approved design corrections:** No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses; Restore requires no confirmation; include Empty/Error/Loading states. All mockups use the light Grafana-inspired Archipelago system (white/gray surfaces, orange accents, shared authenticated header and sidebar). URL, screen name and state are mandatory annotations for subsequent mockups.

#### §13.6

> 6. ~~Default filter on `/projects`~~ — resolved: Active (PRJ-BR-004, D14).

#### Mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### Localization release gate

> The **first MVP release** must support both **English (`en`) and Ukrainian (`uk`)** user-interface localization. English is the default language. Core feature development may precede the Ukrainian translation pass, but the initial MVP cannot launch until both languages cover navigation, forms, validation, status and error messages, analytics, Weekly Focus, and Weekly Reflection. UI text must be externalized/localization-ready from initial implementation. User-authored Project/Goal names and Contribution descriptions are not translated automatically. This is a cross-epic release criterion, not a requirement to finish Ukrainian translation within each feature epic's initial development sprint.

### docs/stories/epic-02/decisions.md

#### D-02-01 — Goals Count before Goals exist (DECIDED)

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

#### D-02-05 — Session read on protected pages (DECIDED)

> - **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
>   `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`
>   (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits
>   the session before its frame; no page under those groups exports `instant = false`. On a first
>   document load an ended session may briefly paint the shell and the page's static frame before
>   the streamed redirect, as long as no account or page data reaches the browser. The session read
>   stays in React `cache`, never `'use cache'` / `'use cache: private'`. Written into web-patterns
>   §6 and §11 by US-00-07-web.

#### D-02-06 — Priority representation (DECIDED)

> - **Decision:** Priority is the string enum `"P1" | "P2" | "P3"` on the API (request and response,
>   OpenAPI enum; validation code `is_in`). It is stored as `smallint NOT NULL CHECK (priority
BETWEEN 1 AND 3)` (P1 = 1, highest) and mapped in the infrastructure adapter. Ascending order
>   by the stored value is P1 → P3. The web uses the API values as-is and maps them only to labels.

#### D-02-10 — Project response shape (DECIDED)

> - **Decision:** A Project in an API response is `{ id, name (stored form), description: string |
null, priority: "P1"|"P2"|"P3", status: "active"|"archived" (derived from archived_at), version,
createdAt }`; `name_key` is never returned. Create answers `201` with it (no `Location` header);
>   a duplicate is `409 project_name_taken` with `fieldErrors.name`. The read, edit, archive and
>   restore endpoints return the same shape.

#### D-02-13 — Projects query keys (DECIDED)

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
>   a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8). Create
>   navigates to `/<locale>/projects/<id>` (PRJ-BR-021) even before US-02-03-web delivers the page;
>   US-02-01-web tests assert the target URL, and the end-to-end landing and list inclusion are
>   checked at the acceptance of US-02-03-web and US-02-02-web.

#### D-02-15 — Projects list filter parameter (DECIDED)

> - **Decision:** `GET /api/v1/projects` takes the query parameter `status` with the values
>   `active`, `archived`, `all`; an absent `status` means `active` (PRJ-BR-004). An unknown value
>   is `400 validation_failed` with `fieldErrors.status: ["is_in"]`. The web keeps its own rule
>   that an unknown filter in the page URL shows Active (US-02-02-web AC-2) and always sends a known
>   value.

### docs/adr/ADR-013-pagination.md

#### Decision — request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.

#### Decision — unpaged lists

> - **Unpaged lists.** Projects and Goals lists use the same envelope with the default limit of
>   100, and the web follows `nextCursor` until it is `null`, so the table shows every row. If a
>   Workspace outgrows this, the list gets a page size in its epic; the API does not change.

#### Decision — web

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers.

#### Consequences — web-patterns §4

> at that story's acceptance; web-patterns §4 changes "pagination lives in URL search params" in
> the first web list story.

### docs/adr/ADR-018-name-ordering.md

#### Decision — web

> - **Web.** The web shows the API order and never sorts again.

#### Consequences — Latin after Cyrillic

> - Latin names come after Cyrillic ones for every user, also in the `en` UI. Accepted by the
>   owner.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-005-id-strategy.md

#### Decision — IDs on the wire

> - On the wire and in logs an ID is the canonical lowercase hyphenated string. Clients treat it as
>   opaque; no ordering or time semantics are promised.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>
> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;
> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-016-idempotent-mutations.md

#### §6 — no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.

#### Foundations — page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — List template

> - **Templates.** List: header, filter row, a table in `.card` (`p-0`). Details: header, optional

#### Foundations — actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — filters

> - **Filters in the URL** are a row of pill links with `aria-current`; no counts.

#### Foundations — messages

> - **Messages.** A toast (top right, at header level, on every page) reports the result of an action; a banner reports a lasting
>   state of the page; a state block (icon, title, text, optional action) replaces the content for
>   Empty, load Error, and skeleton rows for Loading.

#### Foundations — mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### EPIC-02 — mockup 01 row

> | 01 | [01-projects-list.html](mockups/epic-02-projects/01-projects-list.html) | `/projects` | Active, Archived, All, Empty, Empty · Archived, Loading, Error |

#### EPIC-02 — List

> - **List.** Columns: Name, Priority, Goals, Actions (PRJ-BR-002). The Name is the link to
>   Details. Actions are View (always; hidden below `sm`, where the Name link is the way in) and
>   Edit (Active rows only); Archive and Restore stay on Details (UF-04, UF-06). In the All filter
>   an Archived row has the Archived badge. No filter counts, no sort control, no "N projects"
>   footer.

#### EPIC-02 — Goals

> - **Goals (D-02-01, option b).** The Goals column shows `0` and Details has a Goals section with
>   "No goals yet" until EPIC-03 delivers Goals, the real count (PRJ-BR-012) and Create Goal.
>   Details has no Activity tab, no aggregate progress and no "Last updated" (PRJ-BR-005).

## Existing code

- **Dependency: `GET /api/v1/projects`, operationId `listProjects`; query `status?: 'active'|'archived'|'all'` (absent = active), `limit?` 1–100 (default 100), `cursor?`; `200 ProjectPageResponseDto { items: ProjectResponseDto[]; nextCursor: string | null }`; `400 validation_failed` (`fieldErrors.status | limit | cursor | <unknown key>`); `401 session_expired | session_invalid`; no `403`/`404`; order P1→P3, name `uk-x-icu`, `id`; no Goal data** — `docs/stories/epic-02/US-02-02-api/spec.md` (AC-1…AC-7); types `ListProjectsData`, `ListProjectsResponse`, `ProjectPageResponseDto`, `ProjectResponseDto` in `@archipelago/api-client`. Use: type-only imports in the new server adapter.
- **Server adapter pattern: live token, `cache: 'no-store'`, `AbortSignal.timeout(API_TIMEOUT_MS)`, `apiFailure(response, { expected, fields })`, body shape check, never throws; `Project` = `id, name, description, priority, status`** — `src/lib/api/get-project.ts`, `errors.ts`, `types.ts`. Use: model for `lib/api/list-projects.ts`; reuse the `Project` pick or its fields.
- **Server gate: `cache(getProject)`, `redirectIfSessionEnded(locale, code)`, `null` → load error** — `features/projects/utils/require-project.ts`, `components/project-details-gate.tsx`, `app/[locale]/(protected)/projects/[id]/page.tsx`. Use: precedent for a gate in `<Suspense>` (Q1 option A).
- **Load error with retry (`router.refresh()` in a transition)** — `components/project-load-error.tsx`, `hooks/use-retry-project-load.ts`. Use: reuse the hook; the list needs its own copy.
- **Skeleton fallback with `role="status"` sr-only `common.loading`** — `components/project-details-fallback.tsx`. Use: precedent for the Loading state.
- **`StateBlock` (icon, tone, title, text, optional action, `inline`)** — `features/projects/components/state-block.tsx`. Use: Empty and Error blocks.
- **`PriorityBadge`, `priorityBadgeClass` (P1 accent, P2 warning, P3 neutral)** — `features/projects/components/priority-badge.tsx`, `utils/priority-badge-class.ts`. Use: Priority cell.
- **`ProjectPageHeader` (back link required, title, subtitle, children in the `h1`)** — `features/projects/components/project-page-header.tsx`. Use: the list has no back link and has a header action (Foundations); adapt or add a list header.
- **Page column `mx-auto flex w-full max-w-6xl flex-col gap-6`** — `app/[locale]/(protected)/projects/layout.tsx`. Use: already wraps the new `projects/page.tsx`.
- **`ButtonLink`, `buttonVariants` (`ghost`, `icon`, `outline`, `default`)** — `src/components/ui/button-link.tsx`, `button-variants.ts`. Use: Create Project, View row action, filter pills if styled as buttons.
- **`.card`, `.badge`, `.badge-neutral`, `.skeleton`, `.numeric`, `.status-icon`, `.page-title`, `.page-subtitle`; `link`, `focus-ring`** — `src/styles/components.css`, `utilities.css`. Use: no table or pill class exists yet; a class set used twice moves there (§9).
- **`PROJECTS_QUERY_KEY = ['projects']`, invalidated by Create** — `features/projects/constants.ts`, `hooks/use-create-project-form.ts`. Use: key prefix if Q1 option B.
- **`QueryProvider` with a default `new QueryClient()` (TanStack default: a failed query is retried 3 times)** — `src/providers/query-provider.tsx`. Use: relevant to Q1 option B.
- **BFF `POST /api/projects` only (`withSameOrigin`); `sessionFailureResponse` runs `endSession()` for `session_*`** — `src/app/api/projects/route.ts`, `src/lib/api/session-failure-response.ts`. Use: a `GET` would be added here under Q1 option B.
- **Links already pointing to `/<locale>/projects`** — sidebar `components/layout/nav-items.ts`; Create back link and Cancel; Details and not-found back links. Use: they land on the new page.
- **Messages: `appShell.nav.projects` (Projects / Проєкти), `projects.form.submit` (Create Project / Створити проєкт), `projects.details.statusArchived` (Archived / Архівний), `projects.details.loadError.retry`, `common.loading`; no `projects.list` namespace yet** — `src/features/i18n/messages/en.json`, `uk.json`. Use: reuse; add the list keys to both files.
- **Next.js guides** — `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` (`searchParams`), `…/04-functions/use-search-params.md`, `use-router.md`, `use-link-status.md`. Use: read before choosing the API (stage contract §5).

## Answered by the repository

- **R1** Is there a Goals column although AC-1 omits it? — Yes: header "Goals" / "Цілі", every row `0` (`.numeric`); no Goal data from the API _(D-02-01 (b), design README "Goals", PRJ-BR-002)_
- **R2** URL of each filter — Active `/<locale>/projects` (no param), Archived `?status=archived`, All `?status=all` _(mockup 01 state URLs, D-02-15 values)_
- **R3** Unknown, empty or repeated `status` in the page URL — Parsed by a Zod schema with `.catch` → Active; the URL is not rewritten; the BFF/NestJS call always carries a known value _(AC-2, D-02-15, pattern §4)_
- **R4** Order and paging — The API order as returned, never re-sorted; `limit` not sent (100 default); `nextCursor` followed until `null`; the cursor never in the URL _(ADR-018 Web, ADR-013 unpaged lists)_
- **R5** Row content and actions — Name is a link to `/<locale>/projects/<id>` (`link`, `break-words`); View = `ghost` `icon` link named "View <name>" / "Переглянути <name>", hidden below `sm`; Edit arrives with US-02-04-web; no Archive / Restore / Delete in rows _(design README "List", story Notes, PRJ-BR-006, PRJ-AC-039)_
- **R6** Create Project — `ButtonLink` (`default`, `Plus` icon) in the page header → `/<locale>/projects/create`; the one primary action _(mockup 01, Foundations actions)_
- **R7** Filter row — `<nav aria-label="Project status" / "Статус проєктів">` of pill links Active / Archived / All (Активні / Архівні / Усі), selected one `aria-current="page"`, no counts, no sort control, no footer _(Foundations filters, design README "List", mockup 01)_
- **R8** Back/Forward — Each filter change is a new history entry (links / `push`), so Back returns to the previous filter _(AC-2, pattern §4)_
- **R9** Loading — The table frame with 3 skeleton rows, `aria-busy`, sr-only `common.loading`; a filter change keeps the current list visible and dimmed while the next one loads _(mockup 01 Loading, pattern §6)_
- **R10** Error — Header and filter row stay; `StateBlock` `CircleAlert` "Couldn't load projects" / "Не вдалося завантажити проєкти", "Check your connection and try again." / "Перевірте зʼєднання та спробуйте ще раз.", outline "Try again" / "Спробувати ще раз"; a `session_*` failure redirects to Session Expired instead _(mockup 01 Error, D-02-05, pattern §7)_
- **R11** Archived marker — `badge badge-neutral` with `projects.details.statusArchived`, next to the Name link _(Foundations badges, mockup `archivedBadge`)_
- **R12** Other copy (en / uk) — Title "Projects" / "Проєкти"; subtitle "Manage your main areas of focus." / "Керуйте своїми головними сферами фокусу."; columns Name, Priority, Goals, Actions / Назва, Пріоритет, Цілі, Дії; Empty "No projects yet" / "Проєктів ще немає" + "Projects are your main areas of focus. Create the first one to start adding goals." / "Проєкти — це ваші головні сфери фокусу. Створіть перший, щоб почати додавати цілі."; Empty · Archived "No archived projects" / "Архівних проєктів немає" + "Projects you archive appear here." / "Тут зʼявляються проєкти, які ви архівуєте."; metadata title "Projects · Archipelago" (existing `pageTitle` form) _(mockup 01, pattern §10)_
- **R13** 360 px — Column widths of the mockup (`w-20 sm:w-24`, `w-12 sm:w-24`, `w-14 sm:w-24`), Name wraps, View hidden below `sm`; no horizontal page scroll _(NFR-006, mockup 01)_
- **R14** web-patterns §4 change — `patterns/04-url-filters.md` and its index row: pagination cursor is query state, not a URL param (ADR-013); filters stay in the URL _(ADR-013 Consequences, story Notes)_
- **R15** Who refuses foreign rows — NestJS filters by Workspace; the web shows only what the API returns _(ADR-011 lists, PRJ-AC-036)_

## Questions for the human

### Q1 [bff] — blocking

- **Question:** Where is the list read?
  - **A (recommended):** On the server, like Details: `projects/page.tsx` passes the unawaited
    `searchParams` to a gate in `<Suspense>` (pattern §6), which parses `status` and calls a
    server adapter `lib/api/list-projects.ts` that follows `nextCursor`; filter pills are
    `Link`s; Error retries with `router.refresh()` (`useRetryProjectLoad`). No BFF route, no
    TanStack query.
  - **B:** In the browser: `useQuery(['projects', { status }])` → a new `GET /api/projects?status=`
    BFF handler → the same adapter.
- **Why it matters:** decides files, tests (gate vs. hook + route handler) and the session path.
  B conflicts with two rules: pattern §11 says GET route handlers change no session state
  (two listed exceptions), while pattern §7 says a protected handler answers with
  `sessionFailureResponse`, which runs `endSession()`. Under B the default `QueryClient` also
  retries a failed read 3 times before Error shows (ADR-016 §6 permits query retries; the mockup
  note says nothing is retried). A matches D-02-05, the Details precedent and keeps tokens and
  data server-side. Under A, D-02-13's key rule has no list query to apply to; Create's
  invalidation stays harmless. Open for the spec under A: how the list shows a just-created
  Project after a client navigation (D-02-13 checks list inclusion at this story's acceptance).
  The `staleTimes.dynamic` default is 0 s
  (`01-app/03-api-reference/05-config/01-next-config-js/staleTimes.md`), but `cacheComponents` is
  on (`apps/web/next.config.ts`) and the prefetched static part has a 5-minute default; the spec
  confirms the behavior or adds a refresh, citing the guide.
- **Recommended:** A.

### Q2 [states] — blocking

- **Question:** Which empty state does each view show, and does the filter row stay?
  Mockup "Empty" (Active; "No Project in the Workspace yet") hides the filter row and the
  header Create; "Empty · Archived" has no action; All-empty is not drawn; story AC-4 puts Create
  Project in every empty view. The page cannot tell "no Projects at all" from "no Active
  Projects" with one read, and hiding the filter row when only Archived Projects exist breaks
  PRJ-AC-011 ("Archived Projects remain discoverable").
  - **(a) Recommended:** One read per view; the filter row is always shown. Active and All empty →
    the drawn "No projects yet" block with Create Project (the header Create is hidden then, as
    drawn); Archived empty → the drawn block without an action (header Create stays). AC-4 is
    reworded accordingly.
  - **(b)** As drawn: when Active is empty, a second read (`status=all`) decides between "no
    Projects" (filters hidden) and "no Active Projects" (filters shown, new en/uk copy needed).
- **Why it matters:** AC-4 wording, the number of NestJS calls, new copy and tests.
- **Recommended:** (a); the owner may give other Active-empty copy, since "Create the first one"
  reads oddly when Archived Projects exist.

### Q3 [design] — non-blocking

- **Question:** Does a row carry the Archived badge in the Archived view too? AC-3 says
  "Archived or All"; the design README "List" bullet and mockup 01 put it in All only.
- **Why it matters:** AC-3 and its test.
- **Recommended:** All only, as drawn: in the Archived view the selected pill "Archived" (text +
  `aria-current`) states it for every row, which meets NFR-005; reword AC-3.

### Q4 [states] — non-blocking

- **Question:** With more than 100 Projects, a later page can fail after the first succeeded.
- **Why it matters:** the adapter's result and a test.
- **Recommended:** The whole read fails → the Error state; no partial table. A malformed item
  makes the read `unexpected`, as `get-project.ts` does.

## Needs an ADR

None. The list shows no locale-formatted number or date (Goals is the literal `0`).

## Drift

- Story AC-1 lists "Name, Priority and Actions"; PRJ-BR-002, PRJ-AC-009, FR-013 and D-02-01 (b)
  require the Goals column, shown as `0` (R1). The story Note "Blocked at CLARIFICATION by
  D-02-01 until it is decided" is stale: D-02-01 is DECIDED.
- Story AC-3 vs design README "List" / mockup 01 (badge in All only) — Q3.
- Story AC-4 vs mockup "Empty · Archived" (no action) — Q2.
- Mockup 01 Error note cites ADR-016 §6 for "nothing is retried automatically"; ADR-016 §6 exempts
  queries. Matters only under Q1 B.
- FR-013 / PRJ-AC-012 (Goals Count incl. archived Goals) is handed to EPIC-03 by D-02-01; not
  this story.

## Mockups (web)

- `docs/design/mockups/epic-02-projects/01-projects-list.html` — content area only (app shell per
  D17): states Active, Archived, All, Empty, Empty · Archived, Loading, Error; EN / УКР toggle for
  the copy; check 360–1440 px.
- `docs/design/mockups/epic-02-projects/projects.js` — `priorityBadge`, `archivedBadge`; sample
  data is illustrative.
- `docs/design/mockups/_shared/mockup.js` — `pageHeader`, `stateBlock`, `skeleton`, button class
  copies.
