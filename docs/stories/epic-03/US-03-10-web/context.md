---
artifact_type: context
story: US-03-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T09:04:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-03/US-03-10-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: e33fd3c4c75d }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 692015888890 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: df58c4f11dba }
  - { path: apps/web/docs/patterns/10-localization.md, commit: e507ecb59c1f }
  - { path: apps/web/docs/patterns/12-tests.md, commit: a520ad4a945a }
---

# US-03-10-web — Context

## Story in one line

The Goals section of Project Details (built by EPIC-02 as an empty "No goals yet" placeholder,
D-02-01) gets real data: on the server it reads the Goals list of US-03-04-api with
`projectId=<id>` and `view=all` (D-03-04, D-03-21), and shows every Goal of the Project with
its own status (archived ones too, with the Archived badge) as a semantic table without row
actions or filters, in API order. Active Projects get Create Goal (`outline` in the section
header, primary in the empty block) to `/goals/create?projectId=<id>`; archived Projects do not.
The section has skeleton rows while loading, an Error with Try again, no horizontal scroll at
320 px, and `en` + `uk` strings.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-009 — Project lifecycle

> - **Rule:** Active ⇄ Archived; no Delete. Archived Project is read-only; blocks new Goals, new/edited/deleted Contributions and Progress updates for its Goals; does not change Goal status/flags or Weekly Focus; restore is immediate and does not restore archived Goals.

#### FR-013 — List and filter Projects (Goals include archived)

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### FR-016 — Create Goal

> - **Acceptance criteria:** From `/goals/create` the Project is chosen manually; from Project Details `/goals/create?projectId=` preselects it; archived/foreign `projectId` never bypasses eligibility.

#### NFR-005 — Accessibility (tables)

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-005

> | PRJ-BR-005 | Project Details shows Project information and associated Goals, without an additional Activity tab. |

#### PRJ-AC-013

> - **PRJ-AC-013:** Project Details displays Project information and associated Goals, without an Activity tab or fabricated aggregate progress.

#### PRJ-AC-014

> - **PRJ-AC-014:** An authorized user can view Archived Project Details read-only.

#### PRJ-AC-029

> - **PRJ-AC-029:** Archived Project Details is read-only and offers Restore.

#### §3 Operation matrix — rows

> | View Project and Goals | Allowed | Allowed (read-only) |

> | Create Goal | Allowed | Blocked |

#### §4 Routes — Project Details rows

> | Project Details (Active) | `/projects/[id]` | View information and Goals; Edit and Archive actions. |

> | Project Details (Archived / read-only) | `/projects/[id]` | View Goals and Restore action; no Edit/Create Goal. |

#### §7 Cross-epic contract with EPIC-03

> - Details and Goals Count include archived Goals, preserving their individual statuses.

#### §10 Approved design corrections

> No Project Details Activity tab; do not fabricate aggregate progress; use full inline validation; retain archived Goals' own statuses;

### docs/stories/epic-02/decisions.md

#### D-02-01 — Decision

> - **Decision:** (b). The Projects List has the Goals column and Project Details has a Goals section
>   now; with no Goals in EPIC-02 the column shows `0` and the section shows "No goals yet" (HTML
>   mockups 01 and 03, `docs/design/README.md` → EPIC-02). The api stories return no Goal data.
>   EPIC-03 replaces both with real data.

### docs/epics/EPIC-03_Goals_Management.md

#### §2.4 Project inheritance

> - A Goal cannot be created under an archived Project.

#### §3 Route — Create Goal from Project Details

> | Create Goal from Project Details | `/goals/create?projectId=123` | Same Create route; preselect eligible parent Project. |

#### §3.1 Default order

> - Default Goals List sorting is **Priority P1 → P2 → P3**, then **Name A–Z** within each priority.

#### §3.2 Navigation outcome

> - A Project Details Create Goal action navigates to `/goals/create?projectId=<project-id>`.

#### GF-02 — Create Goal from Project Details

> 1. From `/projects/[id]`, select Create Goal.
> 2. Navigate to `/goals/create?projectId=<id>`.

> 5. If the Project is archived, inaccessible or invalid, do not permit creation.

#### GOAL-AC-10

> - **GOAL-AC-10:** Create from Project Details uses `/goals/create?projectId=<id>` and preselects that eligible Project; Create from Goals List requires manual Project selection.

#### GOAL-AC-42

> - **GOAL-AC-42:** Empty, Loading, Validation Error and Server Error states provide clear feedback and recovery paths.

#### §6.1 Design correction 5

> 5. Create from Project Details uses `/goals/create?projectId=<id>`, not `/projects/[id]/goals/create`.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/stories/epic-03/decisions.md

#### D-03-01 item 4 — Semantic table

> 4. **Semantic table** (NFR-005, D39): the Projects table gets a name and row headers; the Goals
>    table follows the same rule → US-00-15-web.

#### D-03-04 — Where the Projects pages read their Goals

> - **Decision:** `goals` depends on `projects`, never the reverse (module map), so the Projects
>   pages get their Goal data from the `goals` module: the Projects List shows a per-Project count
>   from a `goals` read (US-03-09-api), Project Details lists the Project's Goals through the Goals
>   list read with that Project and every archive view (US-03-04-api). The web composes both on the
>   server (ADR-019 gate); the `projects` endpoints stay as they are. Endpoint and read-model shape
>   are settled at the stories' SPECIFICATION.

#### D-03-08 — Table name

> - **Decision:** (1) A data table is named with `aria-labelledby` pointing at the heading of the
>   page or section that shows it, not a hidden caption; no new strings.

#### D-03-11 — Focus ring (every Goal web story)

> - **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
>   offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);

#### D-03-18 — How Goal progress is drawn

> - **Decision:** Goal progress is shown as the formatted percentage text (ADR-020) plus a
>   decorative native `<progress max="100" value={n}>` marked `aria-hidden`, styled once as a shared
>   primitive (no inline `style`, pattern 09). The text carries the value for assistive
>   technology; every Goal view that draws progress (Details, Goals List) reuses the primitive.

#### D-03-20 — Invalid Goals list filter values

> - **Decision:** The Goals list read answers an invalid filter value (unknown archive view or
>   `status`, a `priority` outside the allowed set, a non-UUID `projectId`) with
>   `400 validation_failed` and `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 does for
>   Projects. The web normalizes the page URL, always sends a known value and shows the default for
>   an unknown one (epic §3.1, GOAL-AC-18 "handled gracefully" stays on the page).

#### D-03-21 — The archive view filters only the Goal's own flag

> - **Decision:** The archive view of the Goals list read (`active` default, `archived`, `all`)
>   filters only the Goal's own archive flag. A non-archived Goal of an archived Project is listed
>   in `active` (and `all`), not in `archived`; its item carries `project.archived: true` so the UI
>   can mark it. Project Details of an archived Project lists its Goals by their own flags.

#### D-03-22 — Goals list item shape

> - **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus
>   `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.

### docs/adr/ADR-019-list-reads.md

#### Decision — Server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists).

> After a mutation the list is fresh because the user navigates to it or the page is refreshed;
> no client cache holds it.

#### Decision — One list, one place

> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-013-pagination.md

#### Decision — Unpaged lists

> - **Unpaged lists.** Projects and Goals lists use the same envelope with the default limit of
>   100, and the web follows `nextCursor` until it is `null`, so the table shows every row.

### docs/adr/ADR-018-name-ordering.md

#### Decision — Web

> - **Web.** The web shows the API order and never sorts again.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag.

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

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Messages (state blocks)

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> A table that does not fit hides columns and shows their values as a muted line
> under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
> viewport).

#### EPIC-03 — mockup 18

> | 18 | [18-project-details.html](mockups/epic-03-goals/18-project-details.html) | `/projects/[id]` | Active with goals, Active without goals, Archived — the Goals section (D-02-01) |

#### EPIC-03 — Projects (D-02-01)

> Project Details lists every Goal of the Project
> with its own status, archived ones included, in the order of the Goals List, with no row
> actions or filters; Create Goal is an `outline` button in the section header, a primary button
> in the empty block, and absent on an archived Project.

## Existing code

| What                                                                                                                                                                                                                                                                                                                                                                  | Where                                                                                | Use                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Project Details page: not async, one `<Suspense>` with `ProjectDetailsFallback` around `ProjectDetailsGate`                                                                                                                                                                                                                                                           | `app/[locale]/(protected)/projects/[id]/page.tsx`                                    | composition stays per pattern 06                                                                                    |
| `ProjectDetailsGate` → `requireProject` → `ProjectDetails` / `ProjectLoadError`                                                                                                                                                                                                                                                                                       | `features/projects/components/project-details-gate.tsx`                              | where the Goals read joins                                                                                          |
| `ProjectDetails`: Goals section `<section aria-labelledby="goals-title" class="card p-6">` with an inline `StateBlock` (Target icon, `goalsEmptyTitle` / `goalsEmptyText`), no action                                                                                                                                                                                 | `features/projects/components/project-details.tsx`                                   | replaced by the real section                                                                                        |
| `ProjectDetailsFallback`: `DetailsSkeleton` with a second card for Goals                                                                                                                                                                                                                                                                                              | `features/projects/components/project-details-fallback.tsx`                          | page Loading state                                                                                                  |
| `requireProject`: cached; `notFound()` on `project_not_found` and `validation_failed`, `forbidden()` on `403`                                                                                                                                                                                                                                                         | `features/projects/utils/require-project.ts`                                         | a non-UUID or foreign `[id]` never shows the section; D-03-20 needs nothing more here                               |
| `listGoals({ view, status?, projectId?, priority? })`: follows `nextCursor` to the end, `Result<Goal[]>`, never throws                                                                                                                                                                                                                                                | `lib/api/list-goals.ts`                                                              | the read (ADR-013, ADR-019)                                                                                         |
| `requireGoals(locale, filters)`: `cache`d per filter primitives, `redirectIfSessionEnded`, `null` on failure                                                                                                                                                                                                                                                          | `features/goals/utils/require-goals.ts`                                              | fits `{ view: 'all', projectId }`                                                                                   |
| `requireGoalCounts` in `projects` calls `lib/api/count-goals` directly                                                                                                                                                                                                                                                                                                | `features/projects/utils/require-goal-counts.ts`                                     | US-03-09-web precedent for a `goals` read from `projects`                                                           |
| `GoalTable`: six columns, Project column and View/Edit row actions; `.data-table-meta xl:hidden` with Project · Status · Progress                                                                                                                                                                                                                                     | `features/goals/components/goal-table.tsx`                                           | Goals List only; the section has no Project and no Actions column                                                   |
| `GoalTableFrame`: renders its own `card data-table-card` and hard-codes `aria-labelledby={PAGE_TITLE_ID}`, six columns                                                                                                                                                                                                                                                | `features/goals/components/goal-table-frame.tsx`                                     | the section needs `goals-title` (D-03-08), four columns, no nested card                                             |
| `GoalTableFallback` (client): six-column skeleton rows                                                                                                                                                                                                                                                                                                                | `features/goals/components/goal-table-fallback.tsx`                                  | no four-column skeleton exists; mockup 18 draws none                                                                |
| `GoalStatusBadge`, `PriorityBadge`, `ProgressBar` (`size="sm"`), `formatPercent`                                                                                                                                                                                                                                                                                      | `features/goals/components/goal-status-badge.tsx`, `components/ui/`, `features/i18n` | reuse (D-03-18, ADR-020)                                                                                            |
| `GoalListError`: card `StateBlock`, "Couldn't load goals", Try again via `useRetryLoad` (`router.refresh()` in a transition)                                                                                                                                                                                                                                          | `features/goals/components/goal-list-error.tsx`, `hooks/use-retry-load.ts`           | strings and hook reusable; the section needs `StateBlock inline`                                                    |
| `StateBlock` `inline` (no surface, `p` title)                                                                                                                                                                                                                                                                                                                         | `components/ui/state-block.tsx`                                                      | empty / error inside the section card                                                                               |
| `ButtonLink` (variants `default`, `outline`)                                                                                                                                                                                                                                                                                                                          | `components/ui/button-link.tsx`                                                      | Create Goal                                                                                                         |
| Archive / Restore Project re-read the page (`router.refresh()`)                                                                                                                                                                                                                                                                                                       | `features/projects/hooks/use-project-state.ts`                                       | Create Goal appears/disappears with no new code                                                                     |
| Create Goal from a Project: `resolveCreateGoalOrigin` preselects, back link and Cancel return to `/projects/<id>`; an unusable `projectId` shows the warning banner                                                                                                                                                                                                   | `features/goals/utils/create-goal-origin.ts` (US-03-01-web)                          | the target of AC-2                                                                                                  |
| Strings: `projects.details.goalsTitle` "Goals"/"Цілі", `goalsEmptyTitle` "No goals yet"/"Цілей ще немає", `goalsEmptyText` "Goals of this project will appear here."/"Тут зʼявляться цілі цього проєкту."; `goals.list.create` "Create Goal"; `goals.list.columns.*`; `goals.list.loadError.title`; `goals.details.loadError.text`/`.retry`; `goals.details.archived` | `features/i18n/messages/en.json`, `uk.json`                                          | mockup 18 changes the empty text to "Create the first goal of this project." / "Створіть першу ціль цього проєкту." |
| `GET /api/v1/goals` (`listGoals`): `view` default `active`, `projectId` UUID; foreign or unknown `projectId` → `200` empty page; `400 validation_failed`; `401 session_*`; items = `GoalDetailsResponseDto` with `project`                                                                                                                                            | `docs/stories/epic-03/US-03-04-api/spec.md` (dependency)                             | no new endpoint, no BFF route, no shared vectors                                                                    |

## Answered by the repository

| #   | Question                                                                                       | Answer                                                                                                                                                                                                                                                                                                                 | Source                                                               |
| --- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| R1  | Which archive view does the section read?                                                      | `view=all` with `projectId=<id>`: archived Goals included, each by its own flag                                                                                                                                                                                                                                        | D-03-04, D-03-21, PRJ-AC-013, §7 EPIC-02                             |
| R2  | Table or list?                                                                                 | A table (mockup 18 reuses the Goals table with `inProject`), so AC-4 applies: named by `aria-labelledby="goals-title"`, `th scope="col"`, name cell `th scope="row"`                                                                                                                                                   | mockup 18, D-03-08, Foundations → Tables, 09a                        |
| R3  | Columns?                                                                                       | Name, Priority, Status (from `lg`), Progress (from `sm`, bar from `lg`); no Project, no Actions column; below `lg` a muted line under the Name with Status, and Progress below `sm`                                                                                                                                    | mockup 18 (`goals.js` `table({ inProject: true })`)                  |
| R4  | Archived badge on archived Goals?                                                              | Yes, always in this section (mockup passes `showArchivedBadge: true`); each Goal keeps its own Status                                                                                                                                                                                                                  | mockup 18, PRJ-BR-013 via §7, D-03-21                                |
| R5  | Order?                                                                                         | API order (priority, name `uk-x-icu`, id); the web never sorts                                                                                                                                                                                                                                                         | ADR-018, §3.1                                                        |
| R6  | Read in the browser?                                                                           | No: server gate through `lib/api`, every page followed; no BFF route, no TanStack Query                                                                                                                                                                                                                                | ADR-019, ADR-013, D-03-04                                            |
| R7  | Which feature entry does `projects` import `goals` through? The story Notes say "server entry" | `@/features/goals` (`index.ts`): pattern 08 keeps `server.ts` for `proxy.ts`, route handlers and files reached from a `server.ts`, and `server-entries.spec.ts` fails if it reaches client code (a Try again control is client). `goals` imports nothing from `projects` today, so `projects` → `goals` makes no cycle | 08-file-roles, D-03-04                                               |
| R8  | Create Goal placement and variant?                                                             | Active Project: `outline` in the section header when Goals exist; primary (`default`) in the "No goals yet" block; archived Project: absent in both                                                                                                                                                                    | mockup 18, design README → Projects (D-02-01), EPIC-02 §3/§4, BR-009 |
| R9  | Is the Name the only link?                                                                     | Yes, Name → `/<locale>/goals/<id>`; no View/Edit icons                                                                                                                                                                                                                                                                 | mockup 18, story AC-1                                                |
| R10 | Aggregate progress of the Project?                                                             | None                                                                                                                                                                                                                                                                                                                   | PRJ-AC-013, §10 EPIC-02                                              |
| R11 | Error copy for a failed Goals read?                                                            | Reuse `goals.list.loadError.title` "Couldn't load goals", `goals.details.loadError.text` and `.retry` "Try again"; no new string (the human may veto)                                                                                                                                                                  | `goal-list-error.tsx`                                                |
| R12 | Does the page refresh after Archive / Restore Project update the section?                      | Yes, `router.refresh()` re-runs the gate                                                                                                                                                                                                                                                                               | `use-project-state.ts`, ADR-019                                      |

## Questions for the human

### Q1 [states] — blocking

- **Question:** Mockup 18 draws no Loading or Error state for the Goals section. Where do they
  live? (a) **Section level**: the Project details render as soon as the Project is read; the
  Goals card shows its title (and Create Goal on an Active Project) with skeleton rows while the
  Goals load, and an inline Error block with Try again in the card if the Goals read fails, the
  rest of the page staying usable. Both reads start together (no waterfall). (b) **Page level**:
  the page waits for both reads (the page fallback gets skeleton rows in its Goals card) and a
  failed Goals read shows the whole page's Error, as the Projects List did for counts
  (US-03-09-web).
- **Why it matters:** decides the Suspense boundaries, the fallback components, the error
  component and the tests of AC-4.
- **Recommended:** (a). AC-4 scopes both states to "the section"; the Project details do not
  depend on the Goals (design README → Messages: a state block replaces "the content", here the
  section's). Create Goal stays visible on an Active Project during Loading and Error: it depends
  only on the Project's state.

### Q2 [copy] — non-blocking

- **Question:** Mockup 18 changes the empty text to an invitation, "Create the first goal of
  this project." / "Створіть першу ціль цього проєкту.", drawn only for an Active Project. An
  archived Project with no Goals has no Create Goal, so the invitation does not fit, and that
  state is not drawn. What does it say?
- **Why it matters:** one more `en`/`uk` string pair and a branch in the empty block.
- **Recommended:** Active: the mockup's invitation with the primary Create Goal. Archived: "No
  goals yet" with the text "This project has no goals." / "У цього проєкту немає цілей." and no
  action. The built "Goals of this project will appear here." is dropped (it promises Goals an
  archived Project cannot get).

## Needs an ADR

None.

## Drift

- `story.md` Notes ("through the `goals` feature's server entry") vs pattern 08: a component of
  another feature imports `goals` through `index.ts`; `server.ts` is only for `proxy.ts`, route
  handlers and files reached from a `server.ts`. The layer rule wins (R7).
- Mockup 18's `table()` sorts its sample rows (`sorted(goals)`); the web shows the API order
  (ADR-018). Mockup-only.

## Mockups (web)

- `docs/design/mockups/epic-03-goals/18-project-details.html` — states Active · with goals
  (section header with `outline` Create Goal, four-column table, Archived badge), Active · no
  goals (inline "No goals yet" with primary Create Goal), Archived (banner, Restore only, Goals
  read-only, no Create Goal).
- `docs/design/mockups/epic-03-goals/goals.js` — `table({ inProject: true })`: columns, the
  muted line `lg:hidden`, widths.
- `docs/design/mockups/epic-02-projects/03-project-details.html` — the rest of the page as built.
