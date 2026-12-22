---
id: US-06-29-api
epic: EPIC-06
layer: api
title: Make the exhaustive Expected Attention test fit its time limit
risk: normal
depends_on: US-06-05-api
brd_refs: [FR-031, BR-023]
epic_refs: [WF-AC-33, EPIC_REVIEW F7]
version: 2
---

# US-06-29-api — Make the exhaustive Expected Attention test fit its time limit

**As** the owner **I want** the exhaustive test of Expected Attention to finish within its time limit
in a full run **so that** CI on `dev` fails only for a real defect.

- **AC-1** Given no Turborepo cache is used, when `pnpm turbo run test --force --continue` runs at
  least 4 times in a row from the repository root (api and web together), then in every run the api test task
  passes and no case of `expected-attention.spec.ts` times out. The time of the case "every list of
  5 Goals" and its limit are recorded for each run, and in every run that time is at most half of the
  limit. _(epic review F7)_
- **AC-2** Given every list of 1 to 5 Goals over the nine (Project, Goal) priority pairs, then the
  tests still prove for each list: one whole percent per Goal, each at least 1 and within one of the
  exact share, summing to exactly 100. No list is sampled or left out. _(BR-023; WF-AC-33)_
- **AC-3** Given a calculation that breaks the rule for some list of 5 Goals (a local change, not
  committed), then the 5-Goal case fails on its assertion, not on time. _(AGENTS.md §5.2, Tests)_

Notes:

- **Area:** module `focus`, the test file
  `apps/api/src/modules/focus/domain/expected-attention.spec.ts`. The calculation
  (`expected-attention.ts`), the endpoint, OpenAPI and the client do not change.
- **A fix of an accepted story:** its commit carries `Story: US-06-05-api` and `Defect: escaped`
  (AGENTS.md §8). No `Missed-by`: the review names no stage.
- **What was measured.** Alone, the 5-Goal case takes about 3.5 s of the 5 s default limit; in the
  review's 4 uncached full runs it went over each time. A run of the file alone, or a run replayed
  from the cache, therefore proves nothing for AC-1. The assertions did not fail.
- **Options the review names:** a faster loop, or an explicit limit on this case. `PLANNING` chooses;
  the margin must hold under the load of the full run.
- The second exhaustive case (equal Goals, sizes 2 to 5) takes about 0.35 s for 5 Goals and stays.
- Out of scope: lists of more than 5 Goals (D-06-37), and the web test of epic review F10. A web
  failure in one of the runs is reported, not fixed here.
