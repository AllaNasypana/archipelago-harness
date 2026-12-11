---
artifact_type: specification_review
story: US-04-25-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-11T16:38:30Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-25-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-25-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-22-web/spec.md, version: 1 }
verdict: PASS
---

# US-04-25-web — Specification review

## Verdict

PASS — v2's blocking F1 is fixed, and no new blocking finding was found. Every AC has a named
proof at the right level.

## Previous findings (v2)

| #   | Status                      | Note                                                                                                                      |
| --- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved                    | AC-4 row: the new filters-hook case runs `it.each(['en', 'uk'])` with labels from the fixture's `OPTIONS_TEXT` (l. 32–35) |
| F2  | resolved                    | AC-1 and AC-5 rows now prove `filters.projectId`, and the bar's existing mapping to `''` is named                         |
| F3  | non-blocking, carried as F1 | —                                                                                                                         |

## Findings

| #   | Severity     | Area | Spec location  | Finding                                                                                                                                                                                 | Fix                                                         |
| --- | ------------ | ---- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| F1  | non-blocking | Size | Hook signature | `useGoalContributions(goalId, projectId, today)` puts two string positionals side by side. A swap type-checks, but the view spec's exact `(GOAL, PROJECT, TODAY)` assertion catches it. | Planner's choice: keep the order, or pass `projectId` last. |

## Checked

- **Coverage:** OK. The spec covers:
  - story AC-1…AC-5;
  - D-04-42 (Q1) and C1 (Q2);
  - every Spec-checklist item.

  Its AC-6 comes from D-04-26 (context R3).

- **Testability:** OK. Each AC is tested on its own, and AC-5 (fallback) has its own AC.
  - AC-3 refresh and Back/Forward rest on a stated reason (§8.7): the filter state comes from the
    URL only.
  - AC-2 "same rows and total" is the api's AND (D-04-06). The web proves that the parsed filters
    reach the request and the key.
- **Context:** OK. I checked D-04-04, D-04-06, D-04-34 and D-04-42 against
  `docs/stories/epic-04/decisions.md`, and CON-AC-35…38 against the epic (l. 248–251). The quotes
  are faithful, and no neighbouring text binds the story beyond them; D-04-34 and D-04-42 also
  affect US-04-26-ops, which is out of scope here. Every Sources quote is either met or listed
  Out of scope.
- **Faithfulness:** OK.
  - `contributionListHref` (`KEYS` `from, to, projectId, goalId`; empty values dropped) gives the
    order `to, projectId, goalId` that D-04-42 requires.
  - `projectId: undefined` gives the C1 fallback `?to&goalId`.
  - The list does not derive a Project or rewrite the URL.
- **Boundaries:** OK. Every change stays in `features/contributions`. The gate already imports
  `requireGoal` from `@/features/goals`, so D-04-29 holds. File roles follow pattern 08
  (util / hook / view / gate). There is no BFF, schema or token change.
- **Security:** OK. No new endpoint, cookie or log is added. The ids come from the server Goal
  read.
- **Contract:** OK. The api is unchanged, and no field is mirrored.
- **Design (web):** OK. The spec names the mockup states and the D-04-34/42 corrections, and the
  existing `projectArchived` key has both `en` and `uk`.
- **Conventions:** OK. No new convention.
- **Size and quality:** OK. Four files plus their specs; F1 is non-blocking.
- **Risk:** OK. `normal` matches the story.
- **Code claims checked against the repository:**
  - `goal-contributions-href.ts` and its spec (an `it.each` case plus "carries only goalId and
    to").
  - `use-goal-contributions.spec.tsx`: l. 60, 98, 136.
  - `goal-contributions-view.spec.tsx`: l. 25, 53, 66, 76, 115–120, 220.
  - Gate: passes `goal`; the archived-Project case is at l. 113 and the `null` Goal case at
    l. 136.
  - Filters fixture: P1 holds G1 and G3, and P2 "Old Plan" is archived.
  - `contribution-range.ts` returns `upTo` when only `to` is set.
  - The five cited list and total spec names exist.
  - `searchParamsRecord` exists.
