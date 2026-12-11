---
artifact_type: context
story: US-04-25-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-11T16:30:20Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 700953901e46 }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 3eb6d211a450 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 700953901e46 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 67143bdcdfef }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-04-25-web — Context

## Story in one line

A link change in `features/contributions`: "View all in Contributions" on Goal Details opens the
Contributions List with the Project filter already on the Goal's Project (D-04-34), so the
delivered filter bar shows Project + Goal with the Goal choices narrowed; rows, range line and
total stay those of the Goal alone (D-04-06). No api change, no new string, no new component.

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-34 — From Goal Details, the list opens with that Goal's Project chosen

> - **Decision:** When the user goes from Goal Details to the Contributions List
>   (`/contributions?goalId=…`, D-04-04), the Project filter is already set to that Goal's Project,
>   with the Goal filter on the Goal and the Goal choices narrowed to that Project. The rows and the
>   total do not change (a Goal is in its Project, D-04-06). Amends the link of D-04-04
>   (`?goalId=…&to=<today>`, no `from`, stays); how the Project gets into the filter (a `projectId`
>   in the link, or the list deriving it from `goalId`) is settled at the clarification of
>   US-04-25-web, as the two differ under CON-AC-36 (the URL is the source of filter state).

#### D-04-04 — The link from Goal Details opens the list up to today

> - **Decision:** The Contributions section of Goal Details links to
>   `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day,
>   so the list shows every Contribution of the Goal and the line under the filters says "Up to
>   <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.

#### D-04-06 — A `goalId` that is not of the selected `projectId`

> - **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId`
>   whose Goal is in another Project than `projectId` answers `200` with an empty page
>   (`items: []`, `nextCursor: null`), the same as a foreign or unknown `goalId`; it is not a
>   validation error and the Goal filter is not cleared by the api.

#### D-04-25 — Malformed list query values are refused by the api

> "Handle invalid or
> inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never
> sends an invalid value.

#### D-04-26 — Goal Details totals a Goal up to today

> - **Decision:** The Contributions section of Goal Details asks for its total time and number of
>   entries with `goalId` and `to=<today>` and no `from`, the same range as its link to the list
>   (D-04-04), so the section and the list it links to agree.

#### D-04-15 — Focus after Clear filters

> - **Decision:** Every Clear filters of a list moves the focus to the first filter control of the
>   bar (D-03-48)

#### D-04-29 — Goal Details takes the Contributions section as a slot

> - **Decision:** `features/goals` never imports `features/contributions` (which already imports
>   `@/features/goals`).

#### D-04-36 item 3 — keyboard re-run

> 3. As D-04-11, the keyboard pass is re-run for the rows the new Project fields change (Add,
>    Edit, Add from Goal Details, the filters from Goal Details) by one ops story,
>    US-04-26-ops, after the last web story.

#### D-04-42 — The Goal Details link carries the Project

> - **Decision:** The Project gets into the filter of D-04-34 through the link: Goal Details links to
>   `/contributions?to=<today>&projectId=<the Goal's Project>&goalId=<the Goal>` (the filter bar's
>   parameter order, no `from`). The list never derives a Project from `goalId` and never rewrites
>   the URL: a URL with `goalId` alone keeps the Project filter on "All" (CON-AC-36).

### docs/epics/EPIC-04_Contributions_Management.md

#### §2 Project derived through the Goal

> Project is derived through the Goal; the UI displays it but a Contribution does not change Project independently.

#### §5 URL query parameters

> | `projectId` | Project filter | `123` |
> | `goalId` | Goal filter | `456` |

#### §5 Filtering contract

> - Date Range, Project, and Goal filters are combinable.
> - URL query parameters are the source of truth for filter state.
> - Update filters client-side without a full reload; Refresh and Back/Forward restore them.
> - **Clear Filters** removes filter parameters.
> - Handle invalid or inconsistent parameters gracefully.
> - TanStack Query keys include normalized filters.

#### CF-03 — Browse and Filter

> 2. Apply Date Range, Project, and/or Goal.
> 3. Update URL and list without full reload.
> 4. Support browser history, refresh, and Clear Filters.

#### CON-AC-35…39

> - **CON-AC-35:** Date Range, Project, and Goal filters are combinable.
> - **CON-AC-36:** Filters are represented by URL query parameters.
> - **CON-AC-37:** Refresh and Back/Forward restore filters.
> - **CON-AC-38:** Clear Filters removes filtering parameters.
> - **CON-AC-39:** TanStack Query cache keys include normalized filters.

#### §10 EPIC-03 integration

> - Goal ID is fixed for each Contribution; Project is derived from Goal.

### docs/product/archipelago-business-requirements.md

#### FR-023 — Browse and filter Contributions

> - **Acceptance criteria:** Columns Date/Goal/Project/Duration/Note/Actions; URL filters `from`,`to`,`projectId`,`goalId`; newest first; finalized rows marked read-only; default range = current week; 25 rows per page.

#### BR-008 — Goal's Project is immutable

> Project required and immutable

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006 — Devices

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007 — Visual direction

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/design/README.md

#### EPIC-04 → Filters

> Project and Goal are Selects; the
> Goal filter lists the Goals of the selected Project, or every Goal; archived ones are marked
> "(archived)". Clear filters appears when the URL has a filter parameter.

#### EPIC-04 → From Goal Details

> a link to
> the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`): only
> To means everything up to that day, so the list shows every Contribution of the Goal and the
> line under the filters says "Up to Nov 28, 2026".

### docs/adr/ADR-019-list-reads.md

#### Decision — TanStack Query list

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — lists

> - **Lists and searches** always filter by `workspace_id`. They never return a row of another
>   Workspace and never answer `403`.

### docs/adr/ADR-005-id-strategy.md

#### Decision — wire form

> - On the wire and in logs an ID is the canonical lowercase hyphenated string.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> - pure functions and Zod schemas (valid and invalid cases, boundaries);
> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

## Existing code

Paths under `apps/web/src/features/contributions/` unless absolute from `src/`. The layout is
the one US-04-22-web delivered (its spec → Move table): read that spec for folder names.

| What                                                                                                                                                                                                  | Where                                                                                                                                                                                                                                        | Use                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `goalContributionsHref(locale, goalId, today)` → `/${locale}/contributions?goalId=…&to=…` (own `URLSearchParams`, order goalId, to)                                                                   | `utils/goal-contributions-href.ts` (+ spec)                                                                                                                                                                                                  | the one function the link changes in (option A)                                                         |
| `contributionListHref(locale, filters)` / `contributionFilterParams`: fixed order `from, to, projectId, goalId`, absent keys dropped                                                                  | `utils/contribution-filters.ts`                                                                                                                                                                                                              | reuse for the link so it equals the href the filter bar builds (R4)                                     |
| `useGoalContributions(goalId, today)`: total + latest reads with `{ goalId, to: today }`; `href` in the `populated` state                                                                             | `hooks/use-goal-contributions.ts`                                                                                                                                                                                                            | gains the Project id for the href; its reads stay `{ goalId, to }` (D-04-26)                            |
| `GoalContributionsView({ goalId, today, action, notice })` renders `GuardedLink href={state.href}` ("View all")                                                                                       | `components/goal-contributions/goal-contributions-view.tsx`                                                                                                                                                                                  | prop path for the Project id                                                                            |
| `GoalContributionsGate`: server reads `requireGoal(locale, id)` (→ `GoalRead \| null`, `goal.project.id/name/archived`) and `requireToday`                                                            | `components/goal-contributions/goal-contributions-gate.tsx`; `src/features/goals/utils/require-goal.ts`                                                                                                                                      | Project id already on the server, no new read; `null` only for an unexpected error (404/403 throw) — Q2 |
| `contributionFiltersSchema`: `projectId`/`goalId` = `z.uuid()` lowercased, malformed → absent (`.catch`)                                                                                              | `schemas/contribution-filters-schema.ts`                                                                                                                                                                                                     | a `projectId` in the link parses like any URL filter; no schema change                                  |
| `useContributionFilters`: filters from `useSearchParams` only; `clearHref = contributionListHref(locale, {})`; `handleSelect('projectId', '')` keeps the Goal, another Project drops a Goal not in it | `hooks/use-contribution-filters.ts`, `utils/contribution-filters.ts` (`filtersAfterProjectChoice`)                                                                                                                                           | AC-3 Clear and Back/Forward already URL-driven; no change                                               |
| `toProjectOptions` (archived → `"<name> (archived)"`, key `contributions.list.filters.projectArchived`); `toGoalOptions` narrows to `projectId`'s Goals (keeps the URL Goal)                          | `utils/to-filter-options.ts`                                                                                                                                                                                                                 | AC-1 narrowing and AC-4 marking already delivered                                                       |
| `ContributionFilterGate`: `requireAllProjects` (status `all`, archived flagged) + `requireGoals({ view: 'all' })`                                                                                     | `components/contribution-filter-gate/index.tsx`                                                                                                                                                                                              | archived Project is an option, so AC-4 shows it                                                         |
| List rows and range/total read the parsed filters (query keys include them, CON-AC-39)                                                                                                                | `hooks/use-contribution-list.ts`, `hooks/use-contribution-range-total.ts`                                                                                                                                                                    | AC-2: the api's AND gives the same rows/total (D-04-06)                                                 |
| Specs asserting today's link `?goalId=…&to=…`                                                                                                                                                         | `utils/goal-contributions-href.spec.ts` (both cases; "carries only goalId and to"), `hooks/use-goal-contributions.spec.tsx` l. 98, 136; `components/goal-contributions/goal-contributions-view.spec.tsx` l. 25, 76, 115–120 (href passed in) | expectations the story changes: list them in tests.md as changed, never silently                        |

Dependency US-04-22-web: consumes no endpoint; it fixes the folder layout (D-04-35, D-04-39,
D-04-40) and the guard `src/components/component-folders.spec.ts`.

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                    | Source                                                                       |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| R1  | Does the api change?                                           | No: `projectId` and `goalId` are a plain AND; no BFF route, schema or vector change                                                       | story Notes, D-04-06, D-04-25                                                |
| R2  | Can the Project in the link be wrong or go stale?              | No: a Goal's Project is immutable, and it comes from the same server read of the Goal                                                     | BR-008, epic §2, §10, `goal-contributions-gate.tsx`                          |
| R3  | What do the Goal Details section's own reads use?              | Unchanged `{ goalId, to: today }`; only the link gains the Project                                                                        | D-04-26, `use-goal-contributions.ts`                                         |
| R4  | Parameter order of the link?                                   | The filter bar's fixed order via `contributionListHref` (`to, projectId, goalId`), so the link equals the href a filter change would push | `utils/contribution-filters.ts`, pattern 04                                  |
| R5  | Narrowing, "(archived)" marking, Clear, Back/Forward, refresh? | Delivered by the filter bar from the URL; no change needed once the URL carries `projectId`                                               | `use-contribution-filters.ts`, `to-filter-options.ts`, CON-AC-36…38, D-04-15 |
| R6  | New strings?                                                   | None (story "Strings: none new"); `en`/`uk` keys exist                                                                                    | `messages/en.json` `contributions.list.filters.*`                            |
| R7  | Where does new code go?                                        | `features/contributions` only (D-04-29: goals never imports contributions); utils in `utils/`, no new component folder                    | D-04-39, D-04-40, pattern 08                                                 |
| R8  | Browser checks?                                                | ADR-021 is **Proposed**, not binding; the keyboard re-run of "the filters from Goal Details" is US-04-26-ops                              | ADR-021 status, D-04-36 item 3                                               |

## Questions for the human

### Q1 [navigation] — blocking

- **Question:** How does the Project get into the filter (D-04-34)? (A) the Goal Details link
  carries `projectId` (`?to=<today>&projectId=<P>&goalId=<G>`); (B) the list derives the Project
  from `goalId` whenever the URL has `goalId` without `projectId`; (C) the list rewrites such a
  URL with `router.replace` to add `projectId`.
- **Why it matters:** CON-AC-36 / epic §5 make the URL the only source of filter state. Under B
  the Project shown is not in the URL, and choosing "All projects" (`projectId: ''`) cannot
  clear it — the next render derives it again; every delivered `?goalId=…`-only URL changes
  meaning, and the derivation needs the Goal options read. C adds a second navigation and a
  history quirk on Back. A only changes the link builder and its specs.
- **Recommended:** A — the gate already holds `goal.project.id` (R2), the Project is immutable,
  and the delivered filter bar does the rest (R5). A hand-typed `?goalId=…` URL keeps today's
  behaviour (Project "All").

### Q2 [states] — non-blocking

- **Question:** When the gate's Goal read yields `null` (an unexpected error; 404/403 throw before
  it) the section still renders from its browser reads. Does "View all" then fall back to
  today's link without `projectId`, or is it hidden?
- **Why it matters:** the view needs a Project id the gate does not have in that case.
- **Recommended:** fall back to `?to=<today>&goalId=<G>`: the list still shows the Goal's rows
  (AC-2 holds), only the preset Project is missing.

## Needs an ADR

None.

## Drift

- `design README → EPIC-04 → From Goal Details` and mockup `01-contributions-list.html` state
  "Only To · from Goal Details" (`?goalId=[id]&to=…`, Project "All") still draw the link of
  D-04-04 without the Project; D-04-34 (owner, 2026-12-11) amends it and wins. `docs/design/` is
  not written by stories.
- The story names a state "Filtered (Project and Goal)" in `01-contributions-list.html`; no such
  state exists. Nearest: "Only To · from Goal Details" (range line "Up to …") and
  "03 Empty · filtered" (`?projectId=[id]&goalId=[id]`, both Selects set).

## Mockups (web)

- `docs/design/mockups/epic-04-contributions/07-goal-details.html` — state "Active with
  contributions": the "View all in Contributions" link under the latest entries.
- `docs/design/mockups/epic-04-contributions/01-contributions-list.html` — state "Only To · from
  Goal Details" (From empty, To = today, "Up to" line; Project shown "All" is superseded by
  D-04-34); state "03 Empty · filtered" for how Project and Goal Selects look when both are set.
