---
artifact_type: clarification
story: US-03-17-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-07T13:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
---

# US-03-17-web — Clarification

## Questions

### Q1 [bff] — Where each loaded page gets its Goals counts

- **Status:** answered
- **Question:** Where does each loaded page get its Goals counts? (a) The BFF `GET /api/projects`
  reads the page and `GET /goals/counts` and returns each item with `goalCount`; (b) a server gate
  reads the counts once and passes the map to the client list; (c) a separate `useQuery` over a new
  BFF counts route.
- **Why it matters:** BFF route, item shape, which failures empty the table, the invalidation from
  Create Goal (context R7), tests.
- **Recommended:** (a). Counts and rows share one freshness; no api change (the counts read stays
  unpaged, D-03-39); Create Goal also invalidates the Projects list prefix, so `PROJECTS_QUERY_KEY`
  moves to `lib/utils` like `GOAL_LIST_QUERY_KEY`. A failed counts read fails the page like a
  failed Projects read.
- **Answer:** "BFF merges counts (Recommended)"
- **Decision:** The BFF `GET /api/projects` returns each item of the page with its Goals count
  from `GET /goals/counts`; a failed counts read fails the page; Create Goal invalidates the
  Projects list query (D-03-45).

### Q2 [states] — How the header Create Project is decided

- **Status:** answered
- **Question:** Once the list is a browser read, how is the header Create Project decided? (a) A
  client header action observes the list query of the URL's `status` (no second request) and shows
  Create unless the first page is empty in Active/All; hidden while the first page loads; (b) the
  D-03-43 shape: a cached server read `status=<s>&limit=1` per render; (c) always show Create.
- **Why it matters:** D-03-43 names this story; the header depends on the very list shown, so a
  server read is the same list read in two places (ADR-019 "One list, one place").
- **Recommended:** (a): the empty kinds need no extra read (context R9), so no server read remains.
- **Answer:** "Client, watches list (Recommended)"
- **Decision:** The header Create Project is a client action observing the list query of the
  URL's `status`: hidden while the first page loads, hidden when the first page of Active/All is
  empty, shown otherwise; `ProjectListCreateAction` stops reading on the server (D-03-45).

### Q3 [scope] — Risk level

- **Status:** answered
- **Question:** Confirm risk `normal`.
- **Why it matters:** Review depth and the HUMAN_ACCEPTANCE checks.
- **Recommended:** Yes, `normal`: the BFF `GET` and ended-session handling are settled and built by
  US-03-16-web.
- **Answer:** "normal (Recommended)"
- **Decision:** Risk stays `normal`; no HUMAN_PLAN_APPROVAL.

## Decisions

- D-03-45 (Q1, Q2): counts merged by the BFF `GET /api/projects`; header Create Project observes
  the list query — recorded in the epic's decisions.md (amends D-03-04 for the Projects List).
- C1 (Q3): risk `normal`.

## Assumptions

- None.

## Out of scope

- As in story.md Notes: the Goals List, `hasAnyGoal` and the other unpaged readers of
  `GET /projects`.

## Needs an ADR

- None.

## Spec checklist

- Route shape: Projects List moves to the `(list)` route-group layout of `goals/(list)/` so pill
  navigation does not remount the list (pattern 04); page keeps only the frame and the pills.
- BFF `GET /api/projects`: `projectListFilterSchema` on `status`, `limit=50` fixed, `cursor`
  (bad → `400`), one Projects page plus `GET /goals/counts`, item = row + Goals count, `no-store`,
  ended session `401 { code }` (D-03-41, patterns 07, 11); either read failing fails the response.
- Client list: query key under `PROJECTS_QUERY_KEY` (moved to `lib/utils` so Goal hooks can import
  it), infinite query, `keepPreviousData` dimming via `ProjectTableFrame` `aria-busy`; no retry,
  no focus refetch (D-03-42).
- Invalidation: Create Goal also invalidates the Projects list prefix; Project mutations unchanged.
- Header Create Project client action from the same query (D-03-45): loading → hidden, empty
  Active/All first page → hidden, otherwise shown.
- Load More: shared control with Goals (D-03-44), Projects failure copy en/uk, focus rules, 320 px.
- States: Empty (by `status`), Loading, Error with retry of the first rows; Load More error keeps
  rows; ended session → `/api/session/clear` redirect (shared hook moved to `src/hooks`).
- New/moved i18n keys `en` + `uk`; tests per AC (BFF route handler, hook, components).

## Story changes

- `epic_refs`: add D-03-45; `version` → 3.
- AC-5 changed to: Given the move to TanStack Query, then the delivered Empty, Loading and Error
  states of the first rows stay, and the header Create Project is hidden while the first rows load
  and when the first page of Active or All is empty, shown otherwise, with no second read; nothing
  scrolls sideways at 320 px; every new text exists in `en` and `uk`. _(PRJ-AC-015, NFR-006,
  BR-032, D-03-45)_
- Notes → **Goals counts** replaced by: each loaded Project shows its count, read by the BFF
  `GET /api/projects` together with the page from `GET /goals/counts` (D-03-45); a failed counts
  read fails the page; Create Goal invalidates the Projects list; the api does not change.
- Notes → **Risk** reads: `normal`, confirmed by the owner at CLARIFICATION.
