---
artifact_type: specification_review
story: US-08-12-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T21:51:07Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-12-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
verdict: PASS
---

## Verdict

PASS — F1 is resolved in spec v2 and no blocking finding is left; F2 needs a look from the human.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking in v1, **resolved** | Tests | Tests, row "Domain rules: one read of each, past week"; the paragraph after the table | v1 had no test that could observe one history read and one `Clock` read for a past week. The new row goes through `GetWeekPlanningState` with a past week and counts both reads in the whole call, so a `pastWeek` or `relativeWeek` call beside `positionOf` fails it. The paragraph now says correctly what the two existing tests count: the history read of the current week, and no `Clock` read | None |
| F2 | non-blocking | Risk | Open points, item 1 | `story_rules.risk` makes a story that spans more than one backend module `high`, and the design changes `weeks` and `focus`. D-08-01 item 3 names this story `normal` on the premise "one fact in `focus`", which no longer holds exactly; the spec does not say so | The human decides: keep `normal` (the owner named the story; one additive field, no write, lock or authorization change), or raise to `high`, which makes `HUMAN_PLAN_APPROVAL` mandatory. The reviewer sees no reason to raise it |
| F3 | non-blocking | Boundaries | Domain rules row 1 | `positionOf` (application) is said to compute the BR-028 comparison, while `kind` beside it comes from the domain function `weekKindOf` | The plan puts the comparison in `modules/weeks/domain/week.ts` and `positionOf` calls it; behaviour is the same |

## Checked

- Coverage: OK. Story AC-1 and AC-2, C1 and every Spec-checklist item are in the spec.
- Testability: OK. Each AC is observable; the first week of use is stated both as current and as past.
- Tests: OK (F1 resolved). Every row can observe its case; the fakes of `weekReadSetup` expose the history
  reads and the clock the new row counts. The two "no timezone entry" tests exist and assert
  what the spec says.
- Context: OK. Opened and equal to the packet: BR-020 D40, BR-028 with D61, FR-032, FR-040, A2, D69,
  WR-AC-02, WR-AC-48, EPIC-08 §11 EPIC-06, D-08-01 item 3, D-08-06 item 6, D-08-12. Nothing next to them
  binds the story and is missing.
- Faithfulness: OK. AC-3 comes from C1, R5 and R7; nothing is added without a source.
- Boundaries: F3. `focus` uses only the `weeks` contract and does not import `reflections`; no Prisma type
  in the DTO. The other callers of `positionOf` read named fields, as the spec says.
- Security: OK. Guard, Workspace resolution and `no-store` are unchanged; no log line.
- Contract: OK. One required boolean, client regenerated; no input rule, so no shared vectors. `toState` in
  the web ignores unknown fields. The rule equals `pastWeek` for every Monday the query accepts.
- Design (web), Ops: not applicable.
- Conventions: OK. None invented.
- Size and quality: OK. Three ACs, one field, no speculative option.
- Risk: F2.
