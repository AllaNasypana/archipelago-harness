---
artifact_type: specification_review
story: US-04-11-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-10T15:04:55Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-11-web/spec.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-11-web — Spec review

## Verdict

PASS — v4 removes the inherited `nowrap` from the narrow-screen Note line and places
`.section-card` after `.card`. No blocking finding remains.

Previous review (v3):

- **F1** (blocking, Note inside a `whitespace-nowrap` Date `th`): **resolved**. Design → Cells puts
  `nowrap` only on a span around the date text. The `th` keeps `numeric text-left font-normal`, and
  `.numeric` is `tabular-nums` only (`components.css`), so nothing inherits `nowrap`. Tests →
  Components asserts that no ancestor of the Note line, up to its row, has `whitespace-nowrap`.
- **F2** (non-blocking, `.section-card` order): **resolved**. Components → Changed declares it after
  `.card`, next to `.form-card`, with a comment.

## Findings

| #   | Severity     | Area             | Spec location                    | Finding                                                                                                                                                                                                                                                                                                                                                         | Fix                                                                                                                                                                                                    |
| --- | ------------ | ---------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F3  | non-blocking | Design           | Design → Cells (Note `td`)       | "The Note `td` holds `line-clamp-2 wrap-anywhere`" can be read as classes on the `td` itself. `line-clamp` sets `display: -webkit-box`, and Foundations → Tables says a `td` keeps its table `display` so that Safari does not drop the table semantics. The list's `contribution-table.tsx` puts these classes on an inner `span`.                              | In the plan, put the classes on an element inside the `td`, as the list does.                                                                                                                         |
| F4  | non-blocking | Size and quality | Design → Cells (narrow Note line) | `.data-table-meta` already applies `wrap-anywhere` (`components.css`), so `.data-table-meta line-clamp-2 wrap-anywhere` repeats it. The list uses `data-table-meta line-clamp-2`.                                                                                                                                                                              | Drop the repeated `wrap-anywhere` from the meta line (§9: no copied class strings).                                                                                                                    |

## Checked

- **Coverage:** OK. Story AC-1..4 map to spec AC-1..7. C1–C4, A1, D-04-29, Q5 (Out of scope) and every Spec-checklist item are present.
- **Testability:** OK. Each state has its own AC. The precedence `error` → `empty` → `populated` → `loading` is deterministic, and the edge cases (`count 0` + failed entries, `items: []`, today `null`, ended session) are named in the hook tests.
- **Context:** OK. Every Sources quote is either met or named Out of scope. I checked these against their sources this round: D-04-26 (`decisions.md`), ADR-020 Decision → Plurals, and design README Foundations → Tables and → Mobile. Each matches its quote, and nothing next to them binds the story further. ADR-019 and ADR-020 are Accepted.
- **Faithfulness:** OK. The Note under the Date follows Foundations → Mobile. Dropping the URL hint adds no rule.
- **Boundaries:** OK.
  - `features/goals` takes the section as a slot (D-04-29).
  - The route parses `contributionFiltersSchema` (`to` and `goalId` with `.catch`) through `searchParamsRecord`.
  - `listContributionPage` takes a `limit`, and the list route keeps 25.
  - Errors go through `bffErrorResponse` (§7).
  - The new route is a GET: no `withSameOrigin`, no session write (§11).
  - Every key is under `['contributions']` (ADR-019).
  - `preloadToday` follows §6.
  - `useRetryLoad`, `useSessionClearRedirect`, `GuardedLink` and `contributionTotalQueryOptions` exist as the spec names them.
- **Security:** OK. No token reaches the client. A `session_*` answer goes to `useSessionClearRedirect`, the route answers with `no-store`, and nothing is logged.
- **Contract:** OK. The total read sends `{ goalId, to }` and uses `totalMinutes` and `count` (US-04-06-api AC-1, AC-4). The entries read uses `limit=5`, `goalId` and `to` (US-04-05-api). No field is mirrored, so no vector set is needed.
- **Design (web):** F3. Otherwise OK.
  - The spec covers the mockup 07 states, design README → From Goal Details, EPIC-03 §6.1 correction 8, Foundations Tables, Messages and Mobile, and NFR-007.
  - The new keys have `en` and `uk` with every CLDR category.
  - The cited Next.js docs exist.
- **Ops:** n/a.
- **Conventions:** OK. No convention is invented. The spec follows ADR-013, ADR-019 and ADR-020.
- **Size and quality:** F4. Otherwise OK: one section and one GET route, with nothing speculative.
- **Risk:** OK. `normal`, as in the story.
