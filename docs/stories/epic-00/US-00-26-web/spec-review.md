---
artifact_type: specification_review
story: US-00-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T19:18:52Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-26-web — Spec review

## Verdict

PASS. The spec covers story AC-1 to AC-4, D-04-19 and C1/C2, and matches the code it refactors.
The view rule, the Load More state and the retry match `use-goal-list.ts` / `use-project-list.ts`
line for line, apart from X1 and X2, which the clarification decided. I found no blocking issue.

## Findings

| #   | Severity     | Area        | Spec location            | Finding                                                                                                                                                                                                                                                                                                                                             | Fix                                                                                                                                           |
| --- | ------------ | ----------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | Tests → Goals case (a)   | The visible change is "skeleton, not nothing", but case (a) checks only the final `view`, `isDimmed` and `goals`. The Projects twin (`use-project-list.spec.tsx` "is loading, never none, while %s (empty) is replaced") also checks that `seen.views` never contains `none` or `error`.                                                            | Case (a) also checks that no `none` (or `error`) view is ever seen, and that `loadMore` is `null` during the load, as the Projects case does. |
| F2  | non-blocking | Testability | Tests → Goals case (b)   | The Projects spec pins the ended session that answers a filter change over an empty placeholder: it stays `loading`, never `none`. Goals has no such case, and D-04-19 now makes it apply to Goals.                                                                                                                                                 | Add the Goals equivalent of that Projects case, or add that path to (b).                                                                      |
| F3  | non-blocking | Testability | Tests → `use-paged-list` | `use-load-more-focus.spec.tsx` already proves that a `focusKey` change drops a plan kept under the old key. Repeating that here adds nothing.                                                                                                                                                                                                       | Keep only one assertion: the hook passes `focusKey` through. Do not re-test `useLoadMoreFocus`.                                               |
| F4  | non-blocking | Context     | AC-2 citation            | The placeholder rule ("a placeholder with no row is never Empty") is cited to D-03-45, and D-04-19 says the rule is D-03-45's. The source text of D-03-45 (epic-03 decisions.md:720) covers counts and Create only. The rule actually comes from US-03-17-web and pattern 04 ("placeholder data never decides emptiness"). The outcome is the same. | Treat D-04-19 as the authority for the rule. Cite D-03-45 only for Create from the list query.                                                |
| F5  | non-blocking | Design      | Route; Wrappers          | The spec names `useSearchParams` (`next/navigation`) without the doc path that stage-contract §What to read 5 requires. The usage itself is unchanged.                                                                                                                                                                                              | Cite `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`.                                        |

## Checked

- Coverage: OK. Story AC-1 to AC-4 → spec AC-1 to AC-4. AC-5 holds A2/C1. Each item of the clarification's Spec checklist is present: the hook and its file, parameters and return shape, the view rule incl. X1/X2, dimming, retry, focus, the ended session, both wrappers, tests, and the promotion line.
- Testability: OK. Each view-rule row and each Load More state can be observed through `renderHook`. F1 to F3 make tests stronger and do not block.
- Context: OK, with F4. Sources checked: D-04-19 and D-04-07 (epic-04 decisions.md:295, :96), D-03-44 (epic-03 decisions.md:702), D-03-45 (:720) and GOAL-AC-45 (EPIC-03:229). Each quote matches its source, and nothing next to them binds the story beyond the packet. FR-017, ADR-013, ADR-019 and ADR-003 are handled under Out of scope. PRJ-AC-046 is cited.
- Faithfulness: OK. The only behaviour change is D-04-19 (X1, X2). The spec adds no limit, field or string.
- Boundaries: OK. `src/hooks/use-paged-list.ts` and `src/types/paged-list.ts` follow the shared-code rule of pattern 08 and apps/web/AGENTS.md: two features use it now. The hook imports no feature. Queries, BFF routes and the api do not change.
- Security: OK. The session-ended path is still `useSessionClearRedirect` → `/api/session/clear` (D-03-41). No token, cookie or log change.
- Contract: OK. No api call, field or error changes, and no mirrored field.
- Design (web): OK, with F5. There are no new strings, so no `en`/`uk` keys. The Load More states are as settled in D-03-44. All four UI states are stated.
- Conventions: OK. No new convention. ADR-003 holds: no memoization. ADR-013 and ADR-019 are kept.
- Size and quality: OK. One shared hook, its types, two wrappers and specs, which is the story's justified size exception. The types block contains signatures only.
- Risk: OK. `normal` matches the story: a client-side refactor with no migration, auth or boundary change.
