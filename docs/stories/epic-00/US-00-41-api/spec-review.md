---
artifact_type: specification_review
story: US-00-41-api
layer: api
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-12-25T18:44:46Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-41-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-41-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-41-api/spec.md, version: 3 }
---

# US-00-41-api — Spec review

## Verdict

PASS — version 3 makes the three changes the owner asked for at HUMAN_SPEC_APPROVAL, and they agree with
the rest of the spec, the decisions and the code. No finding is open.

## Findings

No new finding.

| # | State | Evidence in spec.md v3 |
| --- | --- | --- |
| F1, F2, F3 (blocking, version 1) | resolved in v2 | The test rows and the Transaction step 3 that resolved them are still there. |
| F4 (non-blocking, version 2) | resolved, owner chose (a) | Out of scope accepts the reverse of ADR-014's lock order for this command only and keeps it for product code. Transaction, steps 2 to 4, points to it. |

The owner's two other requests:

| Request | State | Evidence |
| --- | --- | --- |
| Name D-05-08 in Out of scope | done | The reason holds: D-05-08 protects recorded Events from changing week when a second timezone entry is written. The command adds no entry and moves the only one together with the Events. |
| Describe `memberships` as a table with a time that is not moved | done | Moved data names `created_at` and why it stays; the AC-1 row "all columns" asserts it. The model has that column, and `src` never reads it (`prisma-workspace-repository.ts` selects `workspaceId` only). The other two listed tables hold no time, as the spec says. |

## Checked

- **Coverage:** OK. AC-1 to AC-5, C1 to C7, D-08-08, D-08-09 and every Spec-checklist item are in the
  spec. AC-6 and AC-7 come from the story's Notes.
- **Testability:** OK.
- **Tests:** OK. The accepted lock order changes no expected result: "Contribution in flight", "Plan
  confirmed at the same moment" and "Write still in flight at the target" agree with steps 3 and 4.
- **Context:** OK. Opened for this version: D-05-08, D-05-20, D-08-08, D-08-09, ADR-014 (lock order). The
  packet's quotes and the spec's use agree with them. BR-020, BR-028, BR-029 and D-05-09 were compared
  for version 2 of this review. No binding rule is missing.
- **Faithfulness:** OK. The revision adds only what the owner asked for.
- **Design (transaction):** OK. A plan confirm, a plan save, a Contribution write and a progress update
  each call `assertOpen` before they lock the Project or Goal, so the exception covers the case the spec
  names: a week row that step 2 could not see.
- **Boundaries:** OK. Nothing under `src`, no contract, no migration; schema `app` only.
- **Security:** OK. The guard E1 to E4 runs before the connection; no output carries the email or the URL.
- **Contract:** not applicable: no endpoint, no mirrored rule.
- **Conventions:** OK. The exceptions to ADR-014, ADR-017 (C4) and D-05-09 (D-08-08) are the owner's, each
  for this command only.
- **Size and quality:** OK.
- **Risk:** OK, `high` (D-08-01 item 3).

Limits of this review: version 2 of the spec is not in Git, so its statement that no behaviour changed was
checked by reading version 3 as a whole, not by a diff. Not run: the deadlock and `lock_timeout` outcomes
and the `pnpm --silent` behaviour, which the spec reports as tried. The checks of the `pg` source, the
catalog and `AT TIME ZONE` are from version 1 of this review.
