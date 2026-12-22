# ADR-013 — Pagination of list endpoints

- **Status:** Accepted (2026-11-25, project owner). Amended 2026-12-05 (owner, D-03-39): the Projects and Goals lists are paged, 50 rows
- **Deciders:** project owner
- **Related:** AGENTS.md §5; `apps/api/docs/api-patterns.md` §4; `apps/web/docs/web-patterns.md`
  §4; EPIC-04 §5 (25 rows, D15); EPIC-05 §2.2, §8 (latest 10, Load More); EPIC-02 §13.3;
  ADR-005, ADR-008. First needed by the list story of EPIC-02 (envelope) and of EPIC-04 (paging)

## Context

Two lists are paged by their epics: Contributions (25 rows per page, newest first) and Progress
History (latest 10, Load More). Projects and Goals lists have no page size in their epics (they
got one on 2026-12-05, see Unpaged lists below). The
mechanism was left open, and it shapes every list endpoint, the generated client and the web
hooks, so it is decided once.

## Options

|       | Option                         | For                                                              | Against                                                              |
| ----- | ------------------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| **A** | Cursor (keyset) for every list | Stable while rows are added or deleted; one mechanism; fast      | No page numbers, no jump to page N                                   |
| **B** | Offset pages for every list    | Page numbers and totals                                          | Rows repeat or vanish when the list changes between requests         |
| **C** | Offset for tables, cursor for Load More | Closest to the mockups                                  | Two mechanisms in the API, the client and the hooks                  |

## Decision

**Option A.**

- **Request.** `limit` (integer, 1–100; the default is the epic's page size, or 100 where the
  epic sets none) and `cursor` (optional opaque string). Filters and sorting are separate
  parameters defined by the epic.
- **Response.** One envelope for every list endpoint:

  ```ts
  type Page<T> = {
    items: T[];
    nextCursor: string | null; // null: no further rows
  };
  ```

  An endpoint adds `totalCount` only when its epic shows a count (EPIC-05 "Showing X of Y").
- **Order.** Every list has a total, deterministic order: the epic's sort keys followed by `id`
  as the last key (Contributions: `date` descending, then `id` descending). The query is a keyset
  condition on that tuple, never `OFFSET`.
- **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
  clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
  cursor is `400 validation_failed` with `fieldErrors.cursor`.
- **Unpaged lists.** A list whose epic sets no page size uses the same envelope with the default
  limit of 100, and the web follows `nextCursor` until it is `null`, so the reader gets every
  row. If a Workspace outgrows this, the list gets a page size in its epic; the API does not
  change.
  _Amended 2026-12-05 (owner, D-03-39):_ the Projects List (EPIC-02 PRJ-BR-026) and the Goals
  List (EPIC-03 §3.1) now have a page size of **50** with Load More and are paged lists. Still
  unpaged: the Project select of Create Goal, the Project filter options of the Goals List and
  the Goals section of Project Details.
- **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
  parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
  from the first page. The control is **Load More** (or Next), without page numbers. Rows are
  not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

## Consequences

- Mockups that draw numbered pages for the Contributions List are read as "25 rows, then Load
  More"; EPIC-04 §5 and the design README record the correction.
- A shared link reproduces the filters and the first page, not a scroll position.
- The first list story adds the `Page<T>` schema to OpenAPI and a small cursor codec in
  `src/common/`; later lists reuse them. api-patterns §4 drops "pagination" and gains a section
  at that story's acceptance; web-patterns §4 changes "pagination lives in URL search params" in
  the first web list story.
- A list that later needs a total or a jump to a date gets a filter (a date range), not offset
  paging.
