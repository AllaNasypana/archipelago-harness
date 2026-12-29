---
artifact_type: specification_review
story: US-08-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T06:49:28Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-03-api — Spec review

## Verdict

PASS — the one blocking finding of version 1 is resolved, and the fix broke nothing next to it.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Tests | Contracts and modules, `startAndEndProgressOf`; Steps, step 4; Tests, "Persistence: fixed number of reads" | The empty Goal set was described in two ways. In v2 step 4 runs only when the set has a Goal, the contract no longer has an empty-list clause, and Persistence and the Tests row say the same. | None |
| F2 | non-blocking, kept by the spec | Contract | Contracts and modules, `startAndEndProgressOf`; Tests, "no Event before the week; several Goals" | A missing or foreign Goal ID answers `0` / `0`, while `summariesOf`, `prioritiesOf` and `priorityAndProgressOf` throw. No data leaks and this story never passes such an ID; a later caller's mistake would look like real progress of 0%. | Options: keep it (no extra Goal read, isolation is tested), or throw as the siblings do, at the cost of reading the Goals too. Keeping it is reasonable. |

## Checked

- **Coverage:** OK. AC-1 to AC-5, C1, C2 and every Spec-checklist item are in the spec.
- **Testability:** OK.
- **Tests:** OK. Every stated case has a row that can observe it, the empty set included. The
  `week.spec.ts` case the spec names exists and asserts the 01:00 start. The AC-5 e2e instants tell the
  right boundary from `dayBounds` in both directions.
- **Context:** OK. BR-030, epic §5.2, WR-AC-11…16, 18, 41, 42, 52, D-03-33 and D-08-11 were compared with
  their sources again; the other sources were compared for version 1 and the packet has not changed.
- **Faithfulness:** OK. The boundary rule (the earlier of the two local Mondays) was checked by reasoning
  against `ownerOf` and `weekOfInstant`: it meets R4 east, west and for the first week.
- **Boundaries:** OK. Only `contracts/` across modules, no cycle, no Prisma or `Temporal` type crosses.
- **Security:** OK. Authorization unchanged, reads Workspace-scoped, no log call.
- **Contract:** OK. No form mirrors a rule, so no shared vectors.
- **Conventions:** OK. `pastWeek` carries the boundary operation ADR-014 already names.
- **Size and quality:** OK. The number of reads does not grow with Goals or Events; the index is left to
  the plan, as R16 says.
- **Risk:** OK. `high`: more than one backend module.
- **Design (web), Ops:** not applicable.
