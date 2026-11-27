---
artifact_type: clarification
story: US-02-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-27T10:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
---

# US-02-02-web — Clarification

## Questions

### Q1 [bff] — Where the list is read

- **Status:** answered
- **Question:** Is the list read on the server (a gate in `<Suspense>` calling a server adapter
  that follows `nextCursor`, as Project Details does) or in the browser (`useQuery` → a new BFF
  `GET /api/projects?status=`)?
- **Why it matters:** Files, tests (gate vs. hook + route handler) and the session path. The
  browser option conflicts with pattern §11 (GET handlers change no session state) vs. §7
  (`sessionFailureResponse` runs `endSession()`), and the default `QueryClient` retries a failed
  read 3 times. The server option matches D-02-05 and the Details precedent; the spec must then
  show how a just-created Project appears after client navigation (D-02-13, `cacheComponents`).
- **Recommended:** Server (A).
- **Answer:** "Server (Recommended)"
- **Decision:** `projects/page.tsx` passes the unawaited `searchParams` to a gate in `<Suspense>`
  that parses `status` and calls a server adapter `lib/api/list-projects.ts` following
  `nextCursor`; filter pills are `Link`s; Error retries with `router.refresh()`. No BFF route, no
  TanStack query. The spec shows how a just-created Project appears after client navigation.

### Q2 [states] — Empty states and the filter row

- **Status:** answered
- **Question:** Which empty state does each view show, and does the filter row stay?
- **Why it matters:** AC-4 wording, the number of NestJS calls, new copy and tests. Hiding the
  filter row when only Archived Projects exist breaks PRJ-AC-011.
- **Recommended:** (a) One read per view; the filter row is always shown. Active and All empty →
  "No projects yet" with Create Project (header Create hidden then); Archived empty → "No
  archived projects" without an action (header Create stays).
- **Answer:** "Always show filters (Recommended)"
- **Decision:** One read per view; the filter row is always shown. Active or All empty → "No
  projects yet" block with Create Project, header Create hidden; Archived empty → "No archived
  projects" block without an action, header Create shown.

### Q3 [design] — Archived badge in the Archived view

- **Status:** answered
- **Question:** Does a row carry the Archived badge in the Archived view too, or in All only?
- **Why it matters:** AC-3 and its test.
- **Recommended:** All only, as drawn; the selected "Archived" pill states it in text.
- **Answer:** "All view only (Recommended)"
- **Decision:** The Archived badge (text, `badge-neutral`) marks archived rows in the All view
  only; in the Archived view the selected pill (text + `aria-current`) states it (NFR-005).

### Q4 [states] — A later page fails

- **Status:** answered
- **Question:** With more than 100 Projects, what if a later page fails after the first succeeded?
- **Why it matters:** The adapter's result and a test.
- **Recommended:** The whole read fails → Error state; no partial table; a malformed item makes
  the read `unexpected`, as `get-project.ts` does.
- **Answer:** "Error state (Recommended)"
- **Decision:** Any failed page or malformed item fails the whole read → the Error state (or the
  Session Expired redirect for `session_*`); never a partial table.

### Q5 [states] — Filter change on a server-read list (SPECIFICATION block F1 / Q-A)

- **Status:** answered
- **Question:** web-patterns §6 keeps the current list visible and dimmed on a filter change; the
  installed Next.js guides give no supported way to do that for the server-read list of C1.
  (a) Header and filter row stay, the new pill shows at once, the table area shows skeleton rows
  until the read streams, and §6 gets a server-read-list exception at HUMAN_ACCEPTANCE; or (b)
  reopen C1 for a client read.
- **Why it matters:** Whether C1 stands and how §6 reads for later server-read lists.
- **Recommended:** (a).
- **Answer:** "a"
- **Decision:** Option (a); C1 stands. Promote the §6 server-read-list exception at
  HUMAN_ACCEPTANCE.

## Decisions

- C1 (Q1): Server-side read in a `<Suspense>` gate via `lib/api/list-projects.ts`; no BFF route,
  no TanStack query for the list.
- C2 (Q2): One read per view; filter row always shown; Active/All empty → "No projects yet" +
  Create Project (header Create hidden); Archived empty → "No archived projects", no action
  (header Create shown).
- C3 (Q3): Archived badge in the All view only.
- C4 (Q4): A failed later page or a malformed item fails the whole read → Error state.

## Assumptions

- A1 (Q2): The Active-empty copy stays as drawn ("No projects yet" / "Create the first one…")
  even when Archived Projects exist; the always-visible filter row keeps them reachable.

## Out of scope

- Edit row action (US-02-04-web); Archive / Restore (US-02-05-web, on Details only); Delete
  (PRJ-BR-006, PRJ-AC-039).
- Real Goals Count incl. archived Goals (PRJ-BR-012, PRJ-AC-012) — EPIC-03 per D-02-01.
- Sort control, filter counts, "N projects" footer, Load More (unpaged list, ADR-013).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(protected)/projects/page.tsx`: unawaited `searchParams`, gate in
  `<Suspense>` (pattern §6, D-02-05), metadata title.
- `status` parsing: Zod with `.catch` → Active for unknown/empty/repeated values; URL not
  rewritten; the API always receives a known value (D-02-15).
- Server adapter `lib/api/list-projects.ts`: live token, `no-store`, timeout, follows
  `nextCursor` until `null`, body shape check, never throws; any page failure fails the read (C4).
- Table: Name (link to Details), Priority badge, Goals `0`, Actions (View, hidden below `sm`);
  API order, no re-sort; Archived badge in All only (C3).
- Filter row: `<nav aria-label>` of pill `Link`s, `aria-current="page"`, always shown (C2), new
  history entry per change.
- States: Loading skeleton (`aria-busy`, sr-only `common.loading`), Empty per view (C2), Error
  with Try again via `router.refresh()`, `session_*` → Session Expired redirect.
- How a just-created Project appears after client navigation (D-02-13; `cacheComponents`,
  `staleTimes`), citing the Next.js guide.
- 360 px: no horizontal page scroll; column widths from mockup 01.
- en/uk keys under `projects.list` (R12 copy).
- web-patterns §4 change: the cursor is query state, not a URL parameter (ADR-013).
- Tests per ADR-001: status schema, adapter (paging, failures), components (states, badge, filter
  row, empty variants).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given my Projects, when I open `/<locale>/projects`, then a table shows Name,
  Priority, Goals (`0` per D-02-01) and Actions in the order the API returns (P1 → P3, then Name),
  read on the server until `nextCursor` is `null`; the Name opens the Project's Details, and
  Create Project opens the create page. _(PRJ-AC-009, PRJ-AC-010, PRJ-BR-002, UF-02, D-02-01)_
- AC-3 changed to: Given the All view, then Archived Projects carry a text Archived badge; in the
  Archived view the selected filter states it in text, not by color alone. _(PRJ-AC-011, NFR-005)_
- AC-4 changed to: Given no Project in the selected view, then the filter row stays and an empty
  state is shown — Active or All: "No projects yet" with Create Project; Archived: "No archived
  projects" without an action; while loading a loading state; on a server failure (any page) a
  recoverable error state with Try again, never a partial table. _(PRJ-AC-011, PRJ-AC-015)_
- Notes: replace "Blocked at CLARIFICATION by D-02-01 until it is decided" with "Goals column per
  D-02-01 (b)"; replace "any other row action is settled at CLARIFICATION" with "rows carry only
  View; Archive and Restore stay on Details".
