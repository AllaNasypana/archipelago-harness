---
artifact_type: specification_review
story: US-03-01-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-02T21:35:29Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
verdict: PASS
---

# US-03-01-api — Spec review

## Verdict

PASS: F6 and F7 are resolved, and spec v3 has no new blocking finding.

## Previous findings

| #   | Status   | Where                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F6  | resolved | Persistence → Deadline, last bullet. A raw-SQL duplicate is `P2010`. It is `GoalNameTakenError` only when `cause.kind === 'UniqueConstraintViolation'` and `cause.constraint.index === 'goals_project_id_name_key_key'`. Any other `P2010` → `500`. The Promote candidate covers this variant. I checked it against `@prisma/adapter-pg` (`23505` → `{ kind, constraint: { index } }`) and the `P2010` raw mapper in `@prisma/client` 7.10.1. |
| F7  | resolved | Errors: `401` comes first (guard before pipe), and C1 orders items 2–7.                                                                                                                                                                                                                                                                                                                                                                       |

## Findings

| #   | Severity     | Area        | Spec location                       | Finding                                                                                                                                                                                                                                         | Fix                                                                                                                                                           |
| --- | ------------ | ----------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Testability | Persistence → Deadline, `RETURNING` | The raw `INSERT … RETURNING` must produce `created_at` as a `Date` (`GoalView.createdAt: Date`) and `updated_at` from its column default. Neither is stated. The Projects model has `@default(now())` on `updated_at`, so copying it is enough. | Plan: name the `updated_at` default on the model. The AC-1 int/e2e test asserts that `createdAt` is ISO 8601 UTC with milliseconds (ADR-006). No spec change. |

## Checked

- **Coverage:** OK. Story AC-1…5 map to spec AC-1…7. The spec contains every clarification decision (D-03-06, D-03-14, D-03-15, D-03-16, C1, C2, C3) and every Spec-checklist item.
- **Testability:** OK, plus F8. Each AC is observable on its own. Error and edge cases have their own ACs: AC-2 validation, AC-3/AC-4 duplicate and race, AC-5 refusal order, AC-6 archive race, AC-7 session.
- **Context:** OK. I re-verified these quotes against their sources: BR-008 and BR-009 (BRD), epic §2.4 and GOAL-AC-40/44, ADR-015 Database, and D-03-06, D-03-14, D-03-15, D-03-16 (epic decisions.md). The surrounding text adds no binding rule. The BR-009 "restore … does not restore archived Goals" clause belongs to later stories.
- **Faithfulness:** OK. Nothing in the spec goes beyond the ACs, rule IDs and decisions. The name length is counted on the stored form (context Drift: BRD over epic).
- **Boundaries:** OK. `goals` → `projects` goes only through `projects/contracts` (`ProjectReferences`, an application service; no repository exposed). No Prisma type is in a DTO or view. The cross-module FK follows pattern 6. Only the `app` schema is used, with one new table. The moves to `common/` each have two concrete uses.
- **Security:** OK. `SessionGuard` is on the endpoint. The Workspace comes from `CallerWorkspace`. `404`/`403` come before any write. Unknown fields are refused. The only log is the helper's `warn`, and no names, descriptions or body are logged (ADR-007).
- **Contract:** OK. `storedNameVectors` and `descriptionVectors` are reused. The new `deadlineVectors` has a concrete accept/reject list. The OpenAPI client is regenerated and the drift test is named.
- **Conventions:** OK. ADR-005/006/008/011/012/015/016 are met. The lock argument holds: `ArchiveProject`'s `updateMany` takes `FOR NO KEY UPDATE`, which conflicts with `FOR SHARE`, and two `FOR SHARE` readers do not block each other.
- **Size and quality:** OK. One endpoint plus one contract method. The size exception is justified in the story. There is no code beyond signatures and one SQL fragment.
- **Risk:** OK. `risk: high` in both the spec and the story.
