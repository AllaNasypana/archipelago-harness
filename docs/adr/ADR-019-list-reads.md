# ADR-019 — Where a List Is Read: Server Gate or TanStack Query

- **Status:** Accepted (2026-11-27, project owner) — the rule was chosen by the owner; the
  details marked _(detail)_ were added while writing and can be vetoed. Amended 2026-12-05 (owner,
  D-03-39): the Projects List and the Goals List became paged lists, see Amendment. Note
  (2026-12-25): where this ADR says the `<Suspense>` fallback replaces a gate list on a filter
  change, `apps/web/docs/patterns/06-suspense.md` → Transitions is the current wording: content
  already on screen stays unless the `<Suspense>` is keyed by the filter (US-07-01-web). The rule
  of this ADR, where a list is read, is unchanged
- **Deciders:** project owner
- **Related:** AGENTS.md §2, §3.3, §3.5; `apps/web/docs/patterns/04-url-filters.md`,
  `06-suspense.md`, `11-bff-session.md`; ADR-013, ADR-016; D-02-05; US-02-02-web clarification
  Q1 and Q5; EPIC-03 §3.1; EPIC-04 §5, CON-AC-39; EPIC-05 PRG-AC-20. First needed by the Goals
  List web story of EPIC-03

## Context

The web can read a list in two places, and each list story asked the question again:

- **Server gate.** An async Server Component inside `<Suspense>` calls the `lib/api` adapter. The
  Projects List was built this way (US-02-02-web Q1): it follows D-02-05, needs no BFF route,
  and the browser gets no extra data.
- **Browser.** A TanStack Query hook calls a same-origin BFF `GET` route. ADR-013 already
  requires it for a paged list (`useInfiniteQuery`, the cursor is query state).

EPIC-03 and EPIC-04 both mention TanStack Query keys for their lists, which reads as if every
list were a browser read, while ADR-013 calls Projects and Goals unpaged lists that show every
row. Without a rule the Goals List would reopen the Projects decision.

## Options

|       | Rule                                                  | For                                                     | Against                                                           |
| ----- | ----------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------- |
| **A** | By the kind of list: unpaged → gate, paged → TanStack | Follows ADR-013 and the built Projects List; no rework  | Two mechanics; a filter change of a gate list shows skeleton rows |
| **B** | Every list in TanStack Query                          | One mechanic; the current list stays visible and dimmed | Projects is rebuilt; every list needs a BFF `GET` route           |
| **C** | Every list in a gate                                  | One mechanic, no BFF read routes                        | Contradicts ADR-013: Load More needs client state                 |

## Decision

**Option A.**

- **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
  Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
  (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
  (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
  After a mutation the list is fresh because the user navigates to it or the page is refreshed;
  no client cache holds it.
- **TanStack Query** — a list that is paged (Load More), or that must change in place after a
  mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
  row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
  query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
- **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
  TanStack part when they are different data.
- **Epic wording.** "TanStack Query keys include the filters" in an epic binds a list only when
  this ADR makes it a TanStack list. For a gate list the same intent — no stale or wrongly
  shared result — is met by reading on every request with the filters of the URL.
- _(detail)_ **Settled with the first TanStack list** (US-03-16-web; noted 2026-12-21, these two
  details were open when the ADR was accepted): how a BFF `GET` read reports an ended session
  without changing session state in a `GET` handler — web-patterns §7 (D-03-41); the retry
  setting of read queries — web-patterns §5 (D-03-42).
- _(detail)_ **Outgrowing a gate.** If an unpaged list gets a page size in its epic (ADR-013), it
  moves to TanStack Query in that story.

## Amendment (2026-12-05, owner, D-03-39)

The rule (Option A) stands; two lists change sides. The Projects List and the Goals List got a
page size of 50 with Load More (ADR-013 → Unpaged lists), so by "Outgrowing a gate" they are
**TanStack Query** lists: the Goals List from US-03-16-web, the Projects List from US-03-17-web.
Until each story is accepted its list stays a gate list, as built.

- **Still a server gate:** the Goals section of Project Details, the Project select of Create
  Goal and the Project filter options of the Goals List (every row, changed only by navigation).
- **The two details** above (an ended session in a BFF `GET` read, the retry setting of read
  queries) blocked US-03-16-web, the first TanStack list, instead of the Contributions List
  story. They were settled there (D-03-41, D-03-42; web-patterns §7 and §5; noted 2026-12-21);
  US-03-17-web, EPIC-04 and EPIC-05 reuse the result.
- Where the Decision and the Consequences name Projects and Goals as gate lists, read them with
  this amendment.

## Consequences

- The Goals List follows the Projects List: no BFF route, no query hook, skeleton rows on a
  filter change. With four combinable filters that fallback shows more often than on Projects;
  accepted with this decision.
- EPIC-03 §3.1 and its dependency note are reworded to this ADR; EPIC-04 CON-AC-39 stands as
  written.
- The two details blocked only the first TanStack list, not the Goals List; both are settled
  (D-03-41, D-03-42).
