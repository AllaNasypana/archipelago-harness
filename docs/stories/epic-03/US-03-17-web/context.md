---
artifact_type: context
story: US-03-17-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-07T13:18:19Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: ca319d638b02 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 58fa49787783 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-03-17-web — Context

## Story in one line

The Projects List moves from the server gate to the TanStack infinite-query list that
US-03-16-web built for the Goals List: first 50 Projects of the URL's `status` with their Goals
counts, Load More for the next 50, the same ended-session, retry and focus rules, and the
delivered Empty / Loading / Error states kept; the api does not change.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-013

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### D14

> - **Decision:** D14 — `/projects` and `/goals` default to the Active (non-archived) view when no filter parameter is present. Affects FR-013, FR-017.

#### FR-003

> - Given an idle (7 d), expired (30 d) or replaced session, when a protected page/API is used, then access is denied and "Session Expired" is shown without a Dashboard bypass.
> - Given re-authentication after expiry, then the user returns to the previous internal, still-authorized URL, else `/dashboard`.

#### FR-049 — inline status

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-001

> - **Requirement:** The browser only ever holds an opaque HttpOnly Secure session cookie (plus a short-lived HttpOnly cookie during the Google flow); access/refresh tokens, Google codes and ID tokens never reach client code, storage or responses.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Tables, Browsers

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-002

> | PRJ-BR-002 | Projects List is a table with Name, Priority, Goals Count and Actions. Below 640 px the Goals Count has no column of its own: it is shown under the Project name. |

#### PRJ-BR-003

> | PRJ-BR-003 | Default ordering is Priority P1 → P2 → P3, then Name A–Z within each Priority. |

#### PRJ-BR-004

> | PRJ-BR-004 | Projects List provides Active, Archived and All filters; Active is the default when no filter is specified (D14). |

#### PRJ-BR-012

> | PRJ-BR-012 | Goals Count includes every associated Goal, including archived Goals. |

#### PRJ-BR-024

> | PRJ-BR-024 | Notifications are shown only for errors and disappear after 10 seconds (BRD FR-049). |

#### PRJ-BR-026

> | PRJ-BR-026 | Projects List shows its first 50 Projects and a **Load More** control that adds the next 50 (ADR-013). Rows are never loaded on scroll and the list is not virtualized. A filter change, a refresh or a shared link starts from the first 50. |

#### §4 — Projects List route

> | Projects List (Active / Archived / All; Empty / Loading / Error) | `/projects` | Open a Project or Create Project. |

#### PRJ-AC-009 … PRJ-AC-012

> - **PRJ-AC-009:** Projects List displays Name, Priority, Goals Count and Actions. Below 640 px the Goals Count is shown under the Project name instead of in its own column, and the table fits the screen without horizontal scroll down to 320 px (NFR-006).
> - **PRJ-AC-010:** Default ordering is Priority P1→P2→P3 and then Name A–Z.
> - **PRJ-AC-011:** Active / Archived / All filters work and Archived Projects remain discoverable.
> - **PRJ-AC-012:** Goals Count includes archived Goals.

#### PRJ-AC-015, PRJ-AC-046

> - **PRJ-AC-015:** Empty, loading and server-error states are displayed appropriately.
> - **PRJ-AC-046:** With more than 50 Projects in the selected filter the list shows the first 50 in the default order and a Load More control; each use adds the next 50 with no duplicate and no gap, and the control disappears after the last Project. With 50 or fewer there is no control (PRJ-BR-026).

#### PRJ-AC-040

> - **PRJ-AC-040:** Failed requests preserve previously committed records and do not imply success.

#### §8 — Invalidate client queries

> - Invalidate relevant client queries after Create, Edit, Archive and Restore.

#### Revision log 2026-12-05

> | 2026-12-05: Projects List loads 50 rows, then Load More (PRJ-BR-026, PRJ-AC-046); delivered in EPIC-03 by US-03-17-web | Owner decision D-03-39; ADR-013, ADR-019 |

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §7 — Fresh data after mutations

> - **Fresh data after mutations:** Goal Details is read on the server (ADR-019) and shows the saved state after every mutation; views read with TanStack Query, the Goals List among them (§3.1), invalidate their affected queries.

### docs/adr/ADR-013-pagination.md

#### Decision — Request

> - **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
>   epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
>   parameters defined by the epic.

#### Decision — Cursor

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
>   clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
>   cursor is `400 validation_failed` with `fieldErrors.cursor`.

#### Decision — Unpaged lists (amended 2026-12-05)

> - **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
>   limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
>   row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
>   change.
>   _Amended 2026-12-05 (owner, D-03-39):_ the Projects List (EPIC-02 PRJ-BR-026) and the Goals
>   List (EPIC-03 §3.1) now have a page size of **50** with Load More and are paged lists. Still
>   unpaged: the Project select of Create Goal, the Project filter options of the Goals List and
>   the Goals section of Project Details.

#### Decision — Web

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers. Rows are
>   not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

#### Decision — One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

#### Decision — Outgrowing a gate

> - _(detail)_ **Outgrowing a gate.** If an unpaged list gets a page size in its epic (ADR-013), it
>   moves to TanStack Query in that story.

#### Amendment (2026-12-05)

> The rule (Option A) stands; two lists change sides. The Projects List and the Goals List got a
> page size of 50 with Load More (ADR-013 → Unpaged lists), so by "Outgrowing a gate" they are
> **TanStack Query** lists: the Goals List from US-03-16-web, the Projects List from US-03-17-web.
> Until each story is accepted its list stays a gate list, as built.
>
> - **Still a server gate:** the Goals section of Project Details, the Project select of Create
>   Goal and the Project filter options of the Goals List (every row, changed only by navigation).
> - **The two open details** above (an ended session in a BFF `GET` read, the retry setting of
>   read queries) now block US-03-16-web, the first TanStack list, instead of the Contributions
>   List story. They are asked at its clarification and written into the patterns at its
>   acceptance; US-03-17-web, EPIC-04 and EPIC-05 reuse the result.

### docs/adr/ADR-018-name-ordering.md

#### Decision — Web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — hooks

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

#### Decision 2 — route handlers

> - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-003-react-compiler.md

#### Decision 3 — no manual memoization

> - no manual memoization for render performance;

### docs/stories/epic-03/decisions.md

#### D-03-39 — Decision

> - **Decision:** The Projects List and the Goals List show their first 50 rows, then a Load More
>   control that adds the next 50; no virtualization and no infinite scroll. The API does not
>   change (ADR-013 → Unpaged lists: `limit` 50 within 1–100, `cursor`); both lists move from the
>   server gate to TanStack Query (ADR-019 → Outgrowing a gate). Other readers of the same
>   endpoints stay unpaged: the Create Goal Project select, the Goals List Project filter options,
>   the Goals section of Project Details, `hasAnyGoal` and the Projects List Goals counts.

#### D-03-39 — Split

> - **Split (owner, 2026-12-05, HUMAN_BACKLOG_APPROVAL):** US-03-16-web builds Load More and the
>   whole TanStack list mechanic on the Goals List (risk `high`, confirmed) and settles the two
>   ADR-019 details; US-03-17-web repeats it on the Projects List and depends on US-03-16-web.

#### D-03-41

> - **Decision:** Settles the first ADR-019 open detail. A BFF `GET` read route that meets
>   `session_invalid`, `session_expired` or `session_missing` answers `401 { code }` and changes no
>   session state (pattern 11 unchanged: no new `GET` exception). The client query replaces the page
>   with `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which probes the
>   session, ends it only when NestJS or the session row says so, and redirects (Login, Session
>   Expired or back). `useSessionEndedRedirect` stays for mutations, whose routes already ended the
>   session.

#### D-03-42

> - **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
>   `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
>   TanStack has them. A failed read shows its failure at once and the user repeats it with Try
>   again. Mutations are unchanged (ADR-016 §6).

#### D-03-43 — Decision

> - **Decision:** Amends D-03-24 for the TanStack Goals List (ADR-019 "One list, one place"). The
>   server no longer reads the default list for the header. When the URL has no filter, the page
>   reads `hasAnyGoal()` (`view=all&limit=1`) once on the server, even when the list has rows. That
>   one read decides both the header Create Goal (hidden when there is no Goal) and which empty
>   state the client list shows ("No goals yet" without a filter row vs "No goals match these
>   filters" without Clear filters). With a filter in the URL, nothing extra is read. The visible
>   outcomes of D-03-23 and D-03-24 do not change; only the reads do. D-03-24 "No second read when
>   the default read has rows" is replaced.

#### D-03-43 — Affects

> - **Affects:** US-03-16-web; US-03-17-web where the Projects List has the same kind of read

#### D-03-44

> - **Decision:** Settles the PROPOSAL of design README → EPIC-03 → Load More. Label "Load more" /
>   "Завантажити ще". While the next rows load, the button uses pattern 9a `Button isLoading` with
>   `keepFocus`: a spinner, the label stays, a hidden "Loading…" for screen readers, and the focus
>   is not lost; the mockup's swap of the label to "Loading…" is not used. On a failure, one line
>   "Couldn't load more goals." / "Не вдалося завантажити більше цілей." appears under the table and
>   the button becomes "Try again" / "Спробувати ще раз". After a page loads, the focus stays on the
>   button while it remains. When the button goes away after the last page, the focus moves to the
>   name link of the first new row. There is no "N more loaded" announcement. The Projects List
>   uses the same control with its own noun in the failure line.

#### D-03-45

> - **Decision:** For the TanStack Projects List (D-03-39), the BFF `GET /api/projects` reads one
>   Projects page and `GET /goals/counts` and returns each item with its Goals count; the counts
>   refresh with every page and every refetch, a failed counts read fails the page like a failed
>   Projects read, and Create Goal invalidates the Projects list query too. This replaces "the web
>   composes both on the server (ADR-019 gate)" of D-03-04 for the Projects List only; Project
>   Details is unchanged. The header Create Project is a client action that observes the list query
>   of the URL's `status` (no second read, no server read, unlike D-03-43): hidden while the first
>   page loads, hidden when the first page of Active or All is empty, shown otherwise. Visible
>   outcomes do not change; the api does not change.

### docs/design/README.md

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics.

#### Foundations — Filters in the URL

> - **Filters in the URL** are a row of pill links with `aria-current`; no counts.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-02 — List

> - **List.** Columns: Name, Priority, Goals, Actions (PRJ-BR-002). Below `sm` (640 px) the Goals
>   column is hidden and the count is a small muted line under the Name, so the table fits 320 px
>   (owner, 2026-11-28; drawn in mockup 01). The Name is the link to
>   Details. Actions are View (always; hidden below `sm`, where the Name link is the way in) and
>   Edit (Active rows only); Archive and Restore stay on Details (UF-04, UF-06). In the All filter
>   an Archived row has the Archived badge. No filter counts, no sort control, no "N projects"
>   footer. The list shows 50 rows, then Load More (PRJ-BR-026; EPIC-03 → Load More, mockup 17).

#### EPIC-03 — Load More

> - **Load More** (owner, 2026-12-05, D-03-39; ADR-013). The Goals List and the Projects List show
>   their first 50 rows; an `outline` button **Load more**, centered under the table (full width
>   below `sm`), adds the next 50 and is absent when no rows remain. No page numbers, no "N of M"
>   count, no loading on scroll, no virtualization. While loading, the rows stay usable and only
>   the button is pending; on a failure the rows stay, one error line appears under the table and
>   the button becomes Try again. Drawn as the states "Load More", "Load More · loading" and
>   "Load More · error" of mockups 01 and 17. Settled (D-03-44): label "Load more" / "Завантажити ще"; pending = spinner, label kept, focus kept (pattern 9a); failure "Couldn't load more goals." / "Не вдалося завантажити більше цілей." and Try again; focus after the last page → first new row's name link, only if it was on the control.

#### EPIC-03 — Projects (D-02-01)

> - **Projects (D-02-01).** The Projects List shows the real Goals count, archived Goals included;
>   below `sm` the line under the Name is a plural message ("1 goal", "3 goals"; "1 ціль", "3
>   цілі", "5 цілей") instead of "Goals: {count}". Project Details lists every Goal of the Project

## Existing code

Dependency `docs/stories/epic-03/US-03-16-web/spec.md` (APPROVED v4, delivered in 2c0112f) is read
whole by later stages; its mechanic is promoted to patterns 04, 05, 07, 9a (rules above).

| What                                                                                                                                                              | Where                                                                             | Use                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Projects List page: header action, status pills, gate in `<Suspense>`                                                                                             | `app/[locale]/(protected)/projects/page.tsx`, `projects/layout.tsx` (page column) | becomes the `(list)` route-group shape of `goals/(list)/` (pattern 04) |
| `ProjectListGate`: reads `requireProjects(status)` + `requireGoalCounts()`; empty → `ProjectListEmpty`, failure → `ProjectListError`                              | `features/projects/components/project-list-gate.tsx`                              | replaced by a client list (as `GoalListGate` was)                      |
| `ProjectListCreateAction`: reads the whole list on the server to hide Create on an empty Active/All view                                                          | `features/projects/components/project-list-create-action.tsx`                     | must stop reading the list (ADR-019 "One list, one place"); Q2         |
| `ProjectTable`, `ProjectTableFrame`, `ProjectTableFallback`                                                                                                       | `features/projects/components/`                                                   | reuse; frame gains the dimmed/`aria-busy` state of `GoalTableFrame`    |
| `ProjectListEmpty` (Archived kind / "No projects yet" with Create, by `status` only), `ProjectListError` (`useRetryLoad`)                                         | `features/projects/components/`                                                   | keep; Error gets an optional caller retry as `GoalListError` did       |
| `ProjectStatusFilter` + `useProjectStatusFilter` (pill `Link`s, `projectListFilterSchema`: unknown → `active`)                                                    | `features/projects/components`, `hooks`, `schemas`                                | unchanged; the same schema parses the BFF query and the query key      |
| `PROJECTS_QUERY_KEY = ['projects']` ("a create invalidates it (D-02-13)"); invalidated by `use-create-project-form`, `use-edit-project-form`, `use-project-state` | `features/projects/constants.ts`, `hooks/`                                        | prefix of the new list key; no Goal hook can import it today           |
| `listProjects(status)`: every page, `ProjectSummary`                                                                                                              | `lib/api/list-projects.ts`                                                        | keep (unpaged readers); add a one-page read like `listGoalPage`        |
| `countGoals()` → `GET /api/v1/goals/counts` (every Project with Goals, archived Goals included)                                                                   | `lib/api/count-goals.ts`, `features/projects/utils/require-goal-counts.ts`        | the counts source; Q1                                                  |
| `BFF /api/projects`: `POST` only (`withSameOrigin`)                                                                                                               | `app/api/projects/route.ts`                                                       | gains `GET` as `app/api/goals/route.ts` `GET`                          |
| Generated `ListProjectsData` query `status`, `limit`, `cursor`; `CountGoalsData` (no query)                                                                       | `packages/api-client`                                                             | no api change                                                          |
| Goals mechanic: `useGoalList`, `goalListQueryOptions`, `getGoalListPage`, `parseGoalListQuery`, `GoalListLoadMore`                                                | `features/goals/**`, `goals/(list)/layout.tsx`                                    | model; what is shared is PLANNING's                                    |
| Second-feature moves: `useSessionClearRedirect` ("moves to `src/hooks` with its second feature", pattern 07), `sessionClearPath`, `focusRowLink`                  | `features/goals/hooks`, `features/goals/utils`                                    | move to `src/hooks` / `src/lib/utils` (pattern 08)                     |
| `GOAL_LIST_QUERY_KEY`                                                                                                                                             | `lib/utils/goal-list-query-key.ts`                                                | precedent for a list key shared across features                        |
| `QueryProvider` defaults `retry: false`, `refetchOnWindowFocus: false`                                                                                            | `providers/query-provider.tsx`                                                    | already in place (D-03-42)                                             |
| `goals.list.loadMore.{label,failed}`, `goals.details.loadError.retry`, `common.loading`, `projects.list.*`                                                        | `features/i18n/messages/{en,uk}.json`                                             | label reused or moved to a shared key; one new failure string          |

## Answered by the repository

| #   | Question                                  | Answer                                                                                                                                                                                               | Source                                     |
| --- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| R1  | Label, pending state, focus after a load? | "Load more"; `Button isLoading keepFocus`, label kept; focus stays, after the last page to the first new row's name link                                                                             | D-03-44, pattern 9a                        |
| R2  | Failure copy?                             | "Couldn't load more projects." / "Не вдалося завантажити більше проєктів."                                                                                                                           | D-03-44, mockup 17 (`goals.js` `loadMore`) |
| R3  | Ended session in the browser read?        | `401 { code }` from the BFF `GET`, no session change; client replaces the page with `/api/session/clear?locale=&returnTo=`                                                                           | D-03-41, pattern 07                        |
| R4  | Retry / focus refetch?                    | None; Try again repeats; refetch on mount and invalidation kept                                                                                                                                      | D-03-42, pattern 05                        |
| R5  | Query key, cursor, filter change?         | `['projects', 'list', schemaParsedFilters]` under `PROJECTS_QUERY_KEY`; cursor is query state; `keepPreviousData` dims old rows; list in a route-group layout so pill navigation does not remount it | pattern 04, ADR-013 → Web                  |
| R6  | BFF `GET`?                                | `limit=50` fixed; `projectListFilterSchema`; bad `cursor` → `400`; row-only item; `no-store`                                                                                                         | patterns 04, 07, 11                        |
| R7  | Invalidation?                             | Project mutations already invalidate `['projects']`; of Goal mutations only Create changes a count (PRJ-BR-012)                                                                                      | pattern 04; Q1                             |
| R8  | Order?                                    | API order, the web never sorts                                                                                                                                                                       | ADR-018 → Web, PRJ-BR-003                  |
| R9  | Empty kinds?                              | By `status` only: Archived → "No archived projects"; Active/All → "No projects yet" with Create; no Workspace-wide read needed                                                                       | `ProjectListEmpty`                         |
| R10 | Edit return from a list row?              | unchanged (`?from=list[&status=all]`)                                                                                                                                                                | `ProjectTable`                             |
| R11 | Keyboard check of Load More?              | Manual check at this story's HUMAN_ACCEPTANCE; no runbook row                                                                                                                                        | story Notes, NFR-005 Browsers              |
| R12 | 320 px?                                   | Button full width below `sm`; table keeps its hidden Goals column and count line                                                                                                                     | README → Load More, Mobile                 |

## Questions for the human

### Q1 [bff] — blocking

- **Question:** Where does each loaded page get its Goals counts? (a) The BFF `GET /api/projects`
  reads the page and `GET /goals/counts` and returns each item with `goalCount`: one query, the
  counts refresh with every page and every refetch. (b) A server gate reads the counts once and
  passes the map to the client list (ADR-019 "different data"); the list lives in a route-group
  layout that is not re-rendered on navigation, so counts go stale on Back or after Create Goal
  while the rows refetch. (c) A separate `useQuery` over a new BFF counts route.
- **Why it matters:** BFF route, item shape, which failures empty the table, the invalidation
  from Create Goal (R7), tests.
- **Recommended:** (a). Counts and rows have one freshness; no api change (the counts read stays
  unpaged, D-03-39); Create Goal then invalidates the Projects list prefix too, so
  `PROJECTS_QUERY_KEY` moves to `lib/utils` like `GOAL_LIST_QUERY_KEY`. A failed counts read fails
  the page like a failed Projects read.

### Q2 [states] — blocking

- **Question:** How is the header Create Project decided once the list is a browser read? Today
  `ProjectListCreateAction` reads the same list on the server and hides Create on an empty Active
  or All view. (a) A client header action observes the list query of the URL's `status` (no
  second request) and shows Create unless the first page is empty in Active/All; hidden while the
  first page loads, as the `null` fallback does today. (b) The D-03-43 shape: a cached server read
  `status=<s>&limit=1` per render decides the header (and the empty block's gate), the empty block
  shows only when the client key matches (`GoalListEmptyWhen`). (c) Always show Create in the
  header (changes delivered behaviour).
- **Why it matters:** D-03-43 names this story "where the Projects List has the same kind of
  read". Unlike `hasAnyGoal`, the header here depends on the very list being shown (the status's
  first page), so a server read is the same list read in two places (ADR-019 "One list, one
  place").
- **Recommended:** (a): the empty kinds need no extra read (R9), so no server read remains; the
  page keeps only the frame and the pills.

### Q3 [scope] — non-blocking

- **Question:** Confirm risk `normal` (story Notes: the BFF `GET` and ended-session handling are
  settled and built by US-03-16-web, `high`).
- **Why it matters:** review depth and the HUMAN_ACCEPTANCE checks.
- **Recommended:** Yes, `normal`.

## Needs an ADR

None. ADR-013, ADR-019 (Amendment) and D-03-41/42/44 cover the mechanic.

## Drift

- `decisions.md D-03-04` ("The web composes both on the server (ADR-019 gate)") vs ADR-019 →
  Amendment and D-03-39: the Projects List is a TanStack list from this story; the later owner
  decisions win. Only the counts' source stays open (Q1).
- ADR-019 → Consequences ("no BFF route, no query hook") is read with the Amendment (ADR-019
  says so); not quoted.
- Mockup 17 Load More notes (label swap to "Loading…", `aria-disabled` pending, "PROPOSAL") lose
  to D-03-44 and the settled README line.
- PRD: nothing on list paging; no drift.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/17-projects-list.html`: Active, All (real Goals count),
  Load More, Load More · loading, Load More · error.
- `docs/design/mockups/epic-02-projects/01-projects-list.html`: Empty, Empty · Archived, Loading,
  Error (first rows), Active/Archived/All.
