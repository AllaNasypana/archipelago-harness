---
artifact_type: context
story: US-00-26-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T19:36:00Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: docs/architecture/module-map.md, commit: b9bd3cfd90e2 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: db63cead6439 }
  - { path: apps/web/docs/patterns/05-context.md, commit: 2c0112f21d41 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 49ffe2672608 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 03e7e57b7fca }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 949331ff96fb }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 8857df1c5fcb }
---

# US-00-26-web — Context

## Story in one line

A refactor with no visible change. The Load More mechanic that `useGoalList` and `useProjectList`
duplicate moves into one hook under `src/hooks/`, and both lists then run on it. That mechanic
covers the first rows, dimmed rows during a filter change, the first-rows retry, the ended
session, Load More and the focus after the last page. The Contributions List (US-04-05-web) is
the third paged list and will reuse the hook (D-04-07, D-03-39).

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-07 — Decision

> `useGoalList` and `useProjectList` are near copies (first rows, Load More,
> first-rows retry, ended session, focus after the last page); the Contributions List is the third
> paged list (D-03-39). A foundation story (US-00-26-web) moves the shared mechanic into one hook
> under `src/hooks/` with both lists on it and no visible change, before US-04-05-web, which then
> uses it.

#### D-04-01 — item 4

> **Shared paged-list hook** (D-03-39): considered here; placement in D-04-07.

#### D-04-19 — Decision

> The shared paged-list hook (D-04-07) has one rule for every paged list, the one
> the Projects List has today (D-03-45): a first page with no row shown only as placeholder data
> during a filter change is `loading` (skeleton rows), never Empty or nothing; after an ended
> session, a list with no row is `loading` until `/api/session/clear` replaces the page. The Goals
> List takes this rule: on a filter change away from a filter with no Goals it shows skeleton
> rows where it showed nothing, the one visible change of US-00-26-web. No per-list option.

### docs/stories/epic-03/decisions.md

#### D-03-39 — Decision

> The Projects List and the Goals List show their first 50 rows, then a Load More
> control that adds the next 50; no virtualization and no infinite scroll. The API does not
> change (ADR-013 → Unpaged lists: `limit` 50 within 1–100, `cursor`); both lists move from the
> server gate to TanStack Query (ADR-019 → Outgrowing a gate).

#### D-03-39 — Affects

> later lists (EPIC-04 Contributions, EPIC-05 Progress
> History) reuse the TanStack read of US-03-16-web

#### D-03-41 — Decision

> A BFF `GET` read route that meets
> `session_invalid`, `session_expired` or `session_missing` answers `401 { code }` and changes no
> session state (pattern 11 unchanged: no new `GET` exception). The client query replaces the page
> with `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which probes the
> session, ends it only when NestJS or the session row says so, and redirects (Login, Session
> Expired or back).

#### D-03-42 — Decision

> The web `QueryClient` defaults queries to
> `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
> TanStack has them. A failed read shows its failure at once and the user repeats it with Try
> again.

#### D-03-44 — pending state and focus

> While the next rows load, the button uses pattern 9a `Button isLoading` with
> `keepFocus`: a spinner, the label stays, a hidden "Loading…" for screen readers, and the focus
> is not lost; the mockup's swap of the label to "Loading…" is not used.

> After a page loads, the focus stays on the
> button while it remains. When the button goes away after the last page, the focus moves to the
> name link of the first new row. There is no "N more loaded" announcement. The Projects List
> uses the same control with its own noun in the failure line.

#### D-03-45 — Decision (Create from the list query)

> The header Create Project is a client action that observes the list query
> of the URL's `status` (no second read, no server read, unlike D-03-43): hidden while the first
> page loads, hidden when the first page of Active or All is empty, shown otherwise. Visible
> outcomes do not change; the api does not change.

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-45

> - **GOAL-AC-45:** With more than 50 Goals in the selected view and filters the list shows the first 50 in the default order and a Load More control; each use adds the next 50 with no duplicate and no gap, and the control disappears after the last Goal. With 50 or fewer there is no control (§3.1).

#### §3.1 — Load More and TanStack read

> - The list shows its first **50** Goals and a **Load More** control that adds the next 50 (ADR-013; owner decision D-03-39). Rows are never loaded on scroll and the list is not virtualized. A filter change, a refresh or a shared link starts from the first 50; the URL carries the filters, never a cursor.
> - The list is read with TanStack Query (ADR-019: a paged list); the normalized filter state of the URL is part of the query key, so no stale or incorrectly shared result is shown.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-026

> | PRJ-BR-026 | Projects List shows its first 50 Projects and a **Load More** control that adds the next 50 (ADR-013). Rows are never loaded on scroll and the list is not virtualized. A filter change, a refresh or a shared link starts from the first 50. |

#### PRJ-AC-046

> - **PRJ-AC-046:** With more than 50 Projects in the selected filter the list shows the first 50 in the default order and a Load More control; each use adds the next 50 with no duplicate and no gap, and the control disappears after the last Project. With 50 or fewer there is no control (PRJ-BR-026).

### docs/product/archipelago-business-requirements.md

#### FR-013

> - **Acceptance criteria:** Table Name/Priority/Goals Count/Actions; filters Active/Archived/All; order P1→P3 then Name A–Z; Goals Count includes archived Goals; default view Active.

#### FR-017

> - **Acceptance criteria:** Filters `view`, `status`, `projectId`, `priority` combinable, in URL, survive refresh/Back/Forward, Clear removes them, invalid values handled gracefully; absent `view` = active.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

### docs/adr/ADR-013-pagination.md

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

#### Amendment — reuse

> US-03-17-web, EPIC-04 and EPIC-05 reuse the result.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — hooks

> - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

### docs/adr/ADR-003-react-compiler.md

#### Decision 3

> - no manual memoization for render performance;

### docs/design/README.md

#### EPIC-03 → Load More — settled

> Settled (D-03-44): label "Load more" / "Завантажити ще"; pending = spinner, label kept, focus kept (pattern 9a); failure "Couldn't load more goals." / "Не вдалося завантажити більше цілей." and Try again; focus after the last page → first new row's name link, only if it was on the control.

## Existing code

| What                                                                       | Where                                                                                                                      | Use                                                                                                                                                                  |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useGoalList(): UseGoalList`                                               | `features/goals/hooks/use-goal-list.ts`                                                                                    | becomes a thin wrapper over the shared hook. Keyed by `goalListKeyFilters(useSearchParams())`; focus key `JSON.stringify(filters)`                                   |
| `useProjectList(): UseProjectList`                                         | `features/projects/hooks/use-project-list.ts`                                                                              | becomes a thin wrapper. Keyed by `projectListFilterSchema` `status`; focus key `status`                                                                              |
| `UseGoalList` / `UseProjectList`                                           | `features/goals/types.ts:98`, `features/projects/types.ts:55`                                                              | identical shape: `view: 'loading'\|'error'\|'rows'\|'none'`, items (`goals` / `projects`), filter (`filters` / `status`), `isDimmed`, `loadMore`, `retry`, `rootRef` |
| `goalListQueryOptions(filters, redirectIfEnded)`, `GoalListReadError`      | `features/goals/utils/goal-list-query.ts`                                                                                  | `infiniteQueryOptions`. Its error carries `kind: 'session_ended'\|'failed'`                                                                                          |
| `projectListQueryOptions(status, redirectIfEnded)`, `ProjectListReadError` | `features/projects/utils/project-list-query.ts`                                                                            | same shape as the Goals one, with its own error class                                                                                                                |
| `useLoadMoreFocus({ key, isFetching, hasMore, count })`                    | `src/hooks/use-load-more-focus.ts`                                                                                         | already shared (pattern 9a). It is the AC-4 focus rule, so reuse it and do not copy it                                                                               |
| `useSessionClearRedirect()`                                                | `src/hooks/use-session-clear-redirect.ts`                                                                                  | already shared. It is the AC-3 page replacement through `/api/session/clear` (D-03-41)                                                                               |
| `LoadMore` component, `LoadMoreState`, `LoadMoreFocusPlan`                 | `components/ui/load-more.tsx`, `src/types/load-more.ts`                                                                    | already shared. Unchanged                                                                                                                                            |
| `QUERY_DEFAULTS` (`retry: false`, `refetchOnWindowFocus: false`)           | `src/providers/query-provider.tsx`                                                                                         | AC-3 (D-03-42) already holds globally. The hook sets neither                                                                                                         |
| `useGoalListEmptyWhen`, `GoalListEmptyWhen`                                | `features/goals/hooks/…`, `features/goals/components/…`                                                                    | the Goals empty block comes from the server slot (D-03-43). The list's `none` renders `null` (`goal-list.tsx`)                                                       |
| `useProjectListCreateVisibility`                                           | `features/projects/hooks/use-project-list-create-visibility.ts`                                                            | observes the list query (`enabled: false`) and checks `ProjectListReadError`                                                                                         |
| Hook specs                                                                 | `features/goals/hooks/use-goal-list.spec.tsx` (≈24 cases), `features/projects/hooks/use-project-list.spec.tsx` (≈27 cases) | these must keep their expectations (story Notes). They render `useGoalList` / `useProjectList` with `renderHook`                                                     |
| Component specs                                                            | `goal-list.spec.tsx`, `project-list.spec.tsx`, `project-list-create-action.spec.tsx`                                       | must stay green                                                                                                                                                      |

### Where the two hooks differ today

These are the only differences. Everything else is line-for-line the same.

| #   | Point                                                                                      | Goals (`use-goal-list.ts`)                                   | Projects (`use-project-list.ts`)                                                                |
| --- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| X1  | Loaded first page empty while `isPlaceholderData` (filter change from a list with no rows) | `'none'`, rendered as `null`                                 | `'loading'`, rendered as skeleton rows ("a placeholder with no row is never Empty", story AC-2) |
| X2  | Session ended, data present with zero rows                                                 | `data ? 'rows' : 'loading'`, so `'rows'` with an empty array | `projects.length > 0 ? 'rows' : 'loading'`, so `'loading'`                                      |
| X3  | Focus key                                                                                  | `JSON.stringify(filters)`                                    | `status`                                                                                        |
| X4  | "Session ended" test                                                                       | `instanceof GoalListReadError`                               | `instanceof ProjectListReadError`                                                               |

## Answered by the repository

| #   | Question                                                             | Answer                                                                                                                                                            | Source                                                                          |
| --- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| R1  | Where does the hook live?                                            | `src/hooks/use-<name>.ts`. Two features use it now, a third later. Any helper it needs goes in `src/lib/utils/`, and any type in `src/types/`                     | `apps/web/AGENTS.md` (Structure, Web code principles); pattern 08 → Shared code |
| R2  | Do `useGoalList` / `useProjectList` stay?                            | Yes, as thin feature wrappers that pass their query options, key and item mapping. That way the existing specs and components keep their imports and expectations | story Notes; pattern 08 (hooks per feature)                                     |
| R3  | Does the hook import a feature?                                      | No. `src/hooks` imports no feature except `@/features/i18n`. The query options, the key and the session-ended test are passed in                                  | pattern 08                                                                      |
| R4  | Retry and focus-refetch settings?                                    | Already global in `QueryProvider`. The hook adds none                                                                                                             | D-03-42; pattern 05                                                             |
| R5  | Dimming?                                                             | `placeholderData: keepPreviousData` and `isDimmed = isPlaceholderData`, as today                                                                                  | pattern 04 (paged list); story AC-1                                             |
| R6  | Do `useGoalListEmptyWhen` and `useProjectListCreateVisibility` move? | No. They observe the list's `infiniteQueryOptions` without fetching, which is a separate pattern-04 rule, and the story names only the two list hooks             | pattern 04 (US-03-17-web line); story Notes                                     |
| R7  | New strings, BFF routes or api changes?                              | None                                                                                                                                                              | story ("UI: no visible change. Strings: none")                                  |
| R8  | Memoization in the hook?                                             | None. The React Compiler handles it                                                                                                                               | ADR-003; pattern 01                                                             |
| R9  | Test level                                                           | Vitest + `renderHook` with a test `QueryClient`. The two existing specs prove AC-1–AC-4 unchanged. A spec of the shared hook covers only what its parameters add  | ADR-001; pattern 12                                                             |

## Questions for the human

### Q1 [states] — blocking

- **Question:** One hook has to decide X1 and X2 (Existing code → Where the two hooks differ).
  Should both lists follow the Projects rule, or should the hook take the rule as a parameter so
  each list keeps its current behaviour?
- **Why it matters:** The story requires "no visible change" and that both hooks' tests keep
  their expectations. The Projects rule (D-03-45, AC-2) applied to Goals changes one edge case
  that users can see. On a filter change away from a filter with no Goals, the Goals List would
  show skeleton rows where it now shows nothing. The Goals empty block is shown separately
  (`GoalListEmptyWhen`, D-03-43). X2 changes only the momentary view before the page is replaced.
  The answer sets the hook's signature and which spec cases change.
- **Recommended:** Make the Projects rule the hook's only rule (placeholder without rows →
  `loading`; ended session without rows → `loading`), and accept the Goals skeleton in the
  empty-to-other-filter case. The reasons:
  - It is the stricter rule.
  - Contributions (US-04-05-web) will need the same rule.
  - No existing Goals spec pins the old outcome.
  - A parameter would be an option for a single caller (AGENTS.md "no speculative options").

  If you prefer zero visible change, the alternative is a boolean option on the hook,
  `placeholderEmptyIsLoading`, which Goals sets to `false`.

### Q2 [scope] — non-blocking

- **Question:** For the session-ended test (X4), should one shared read-error class replace
  `GoalListReadError` and `ProjectListReadError`, or should each wrapper pass an
  `isSessionEnded(error)` predicate?
- **Why it matters:** A shared class also touches `goal-list-query.ts`, `project-list-query.ts`,
  `useProjectListCreateVisibility` and their specs. A predicate touches only the two wrappers.
- **Recommended:** A predicate passed by each wrapper. It keeps the change inside the two hooks
  that the story names and leaves the query utilities and their specs as they are.

### Q3 [scope] — non-blocking

- **Question:** At HUMAN_ACCEPTANCE, should the hook's promotion line go into pattern 04 or 06?
- **Recommended:** Pattern 04, on the "paged list" line. That is where `useInfiniteQuery`,
  `keepPreviousData` and the query key are already ruled, so the line names the shared hook as the
  way every paged list is read.

## Needs an ADR

None. The mechanic is set by ADR-013, ADR-019 and D-03-39 to D-03-45. The location rule comes
from `apps/web/AGENTS.md` and pattern 08.

## Drift

- D-04-07 → Source cites `apps/api/AGENTS.md` for the "two concrete use cases" rule. For a web
  story the binding rule is `apps/web/AGENTS.md` (Web code principles, "Shared code moves … only
  after a second feature needs it") together with pattern 08 → Shared code. Both say the same
  thing, so the outcome does not change.
- The story's `epic_refs` omit D-03-45, which AC-2 cites. It is quoted above.

## Mockups (web)

None to open: nothing visible changes. For reference, the Load More states of the existing lists
are in `docs/design/mockups/epic-03-goals/01-goals-list.html` ("Load More", "· loading",
"· error") and `17-projects-list.html` (the same states).
