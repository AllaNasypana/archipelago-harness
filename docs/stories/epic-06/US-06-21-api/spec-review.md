---
artifact_type: specification_review
story: US-06-21-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-19T08:47:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-21-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
verdict: PASS
---

# US-06-21-api — Spec review

## Verdict

PASS — spec v2 fixes both blocking findings of v1 (F1, F2) and the four non-blocking ones; the
fixes break nothing next to them.

## Previous findings

| #   | Was          | Status   | Evidence in spec v2                                                                                                                                                                                                                                              |
| --- | ------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | AC-3 names the current week for an already Completed Goal whose completion is before the week or missing, not when it lies in the week; matches `inactiveGoalIdsOf` (`completedInWeek` needs a non-null date) and the Domain rules table; unit + int cases added |
| F2  | blocking     | resolved | Persistence lists `WeeklyPlanRepository` and `GoalRepository` as gaining a method, `ProjectRepository` none; the 6 `FakePlans` and 10 `GoalRepository` fakes match `rg "extends …Repository"` in `apps/api`                                                      |
| F3  | non-blocking | resolved | AC-4 cites EPIC-06 §2.1 decision 2 for D40                                                                                                                                                                                                                       |
| F4  | non-blocking | resolved | e2e asserts the Goal's `causesNeedsReview` per week; the field exists in `weekly-plan.response.dto.ts`                                                                                                                                                           |
| F5  | non-blocking | resolved | AC-1 reads "judged as of an archived Project, AC-2 exemption included"                                                                                                                                                                                           |
| F6  | non-blocking | resolved | Errors: each `FocusController` route maps `WorkspaceResourceNotFoundError` to its own 404 code                                                                                                                                                                   |

## Findings

None new.

## Checked

- Coverage: OK. Story AC-1..AC-4, C1–C4, A1, D-06-30, D-06-31, Spec-checklist items.
- Testability: OK. AC-3 now states all three cases of A1 (in week, before, missing) and the "now"
  case; an Active archived Goal completed "now" is exempt in the current week by the same rule.
- Context: OK. Quotes verified at the source in v1 (BR-009/BR-010 cont. D45, BR-019 cont. D44,
  FR-015, FR-019, FR-020, D45, D-06-31); unchanged in context v2.
- Faithfulness: OK. One call of the shared rule over after-action facts (D-06-29).
- Boundaries: OK. `focus` → `goals` → `projects` contracts only; no Prisma types; read-only.
- Security: OK. Session guard, Workspace-scoped reads, 404/403 per ADR-011, nothing logged.
- Contract: OK. No mirrored input, no Shared vectors (ADR-004); OpenAPI regenerated.
- Design / Ops: n/a.
- Conventions: OK. ADR-006/-013/-014/-017, pattern 10 aggregate.
- Size and quality: OK. Small; no speculative options.
- Risk: OK. `normal`, as the story.
