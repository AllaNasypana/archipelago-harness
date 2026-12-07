---
artifact_type: specification_review
story: US-03-17-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-07T14:45:31Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-17-web/story.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-17-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-17-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-17-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-16-web/spec.md, version: 4 }
verdict: PASS
---

# US-03-17-web — Specification review

## Verdict

PASS. Spec v3 meets both points of the HUMAN_SPEC_APPROVAL comment. Point 1: header Create is
hidden only on the very first load, after `session_*`, and on the URL status's own empty first
page of Active/All. It stays shown during a status change. Point 2: `ProjectListError` now takes
a required `retry` and has no `useRetryLoad`. The spec is 17942 bytes, under the 18000 the
comment set. No finding blocks.

## Findings

| #   | Severity     | Area         | Spec location                 | Finding                                                                                                                                                                                                                                           | Fix                                                                                                                                  |
| --- | ------------ | ------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| F6  | non-blocking | Faithfulness | AC-2, Accessibility           | Open from v2. The focus rule omits 9a's "did not leave it during the load" (`movedAway` in `useGoalList`).                                                                                                                                        | PLANNING keeps the full 9a rule, with a moved-away test.                                                                             |
| F7  | non-blocking | Testability  | AC-6                          | Open from v2. AC-6 joins invalidation and a failed refetch over rows.                                                                                                                                                                             | One test row per half.                                                                                                               |
| F8  | non-blocking | Design       | Components → shared Load More | Open from v2. Home of the shared state type unnamed.                                                                                                                                                                                              | Export it next to the `components/ui` control (pattern 08).                                                                          |
| F9  | non-blocking | Faithfulness | AC-5, create action           | Per the owner's gate comment, Create stays shown during a status change. D-03-45 (decisions.md line 717) and story AC-5 still say "hidden while the first page/rows load". The owner's later word wins; the spec-writer cannot change the record. | **For the human:** align D-03-45 and story AC-5 at HUMAN_ACCEPTANCE.                                                                 |
| F10 | non-blocking | Design       | `projectListQueryOptions`     | Both observers `setOptions` on one query. An invalidation refetch (`query.fetch(undefined)`) runs the last-set `queryFn`. A different redirect in the header observer could miss the `session_*` redirect (AC-4).                                 | Same options and the same `useSessionClearRedirect` in the observer. Test: `session_*` on an invalidation refetch with both mounted. |

## Checked

- **Coverage:** story AC-1…5 map to spec AC-1…5. D-03-45 (Q1, Q2) maps to AC-5, AC-6, AC-7 and BFF
  and data, and C1 to risk. Every Spec-checklist item is covered. Gate comment points 1 and 2 are
  in AC-5, Route, Components, UI states and tests. OK.
- **Testability:** every AC is observable. The status-change, placeholder, `session_*` and
  create-visibility cases each have a named test (Open points). F7.
- **Context:** opened at the source:
  - PRJ-BR-026, PRJ-AC-015, PRJ-AC-046: EPIC-02 lines 60, 169–170.
  - D-03-45: decisions.md lines 707–721.
  - ADR-013 → Web: line 56.
  - ADR-019 → Amendment: line 60.

  The quotes match, and nothing next to them binds the story beyond the packet. OK.

- **Faithfulness:** nothing goes beyond D-03-39/41/42/44/45 and US-03-16. Order is the API's
  (ADR-018), and only Create Goal changes a count (PRJ-BR-012). F6, F9.
- **Boundaries:**
  - Route group and layout follow pattern 04. The header moves into `(list)/layout.tsx` so it
    survives a pill navigation. `useSearchParams` is inside `<Suspense>` (pattern 06).
  - The BFF `GET` uses `bffErrorResponse`, with no `endSession` and no `withSameOrigin`
    (patterns 07, 11). `parse-project-list-query` goes through `server.ts`.
  - The second-feature moves to `src/hooks` and `lib/utils` follow pattern 08.
  - The removed gate, `require-projects` and `require-goal-counts` have no other reader: grep
    finds only the projects page and their own specs.

  OK.

- **Security:** the browser receives only row fields plus `goalCount`, with `no-store`. `limit` is
  fixed, the query is rebuilt from parsed values, and no NestJS body or token reaches the browser
  (NFR-001). OK.
- **Contract:** the generated `ListProjectsData` (`status`, `limit`, `cursor`) and
  `CountGoalsData` exist, and the api does not change. Error codes match US-03-16 → BFF and data.
  OK.
- **Design (web):** the spec names mockups 17 and 01, README → Load More (D-03-44 over the
  mockup's label swap), D-02-01 and EPIC-02 → List. Every key has `en` and `uk`, and 320 px is
  covered. `common.loadMore.retry` is right for a `components/ui` control, which may not read a
  `goals.*` key. F8, F10.
- **TanStack check:** query-core 5.107.1, `queryObserver.js`:
  - `placeholderData` applies whenever there is no data and the status is `pending`, whether or
    not the observer is enabled (line 344).
  - `#lastQueryWithDefinedData` is set for every observer (line 418).

  So the disabled header observer does see the previous status's rows as placeholder, and
  `isPlaceholderData` gates emptiness as AC-5 needs.

- **Ops:** n/a.
- **Conventions:** no new project-wide convention. OK.
- **Size and quality:** the story is still small and copies no rule text. OK.
- **Risk:** `normal`. Story, C1 and spec agree. OK.
- **Next.js docs:** `route-groups.md`, `layout.md` → Query params, `route.md` and
  `02-guides/preserving-ui-state.md` exist and support the layout claims. OK.
