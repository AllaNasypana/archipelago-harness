---
artifact_type: specification_review
story: US-08-06-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T10:08:40Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-06-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-06-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-06-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-06-api — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in `spec.md` v2, and the changes broke
nothing next to them. Two non-blocking findings stay for the owner.

## Findings

Blocking findings of version 1:

| # | Status | Evidence in `spec.md` v2 |
| --- | --- | --- |
| F1 | resolved | Row "AC-7: `500` at the write": the real answers adapter rejects at the write with an error whose message holds the marker. It asserts the logged line `request failed` and no marker, so logging the raw message would fail it. `ApiExceptionFilter` writes exactly that line, with `describeError` |
| F2 | resolved | Row E11: each request without a valid session also breaks a DTO rule, on both endpoints, and still answers `401` |
| F3 | resolved | Row "AC-3: two first saves at once, no week row yet": the second save waits, then is the stale-write error; one week row, one answers row. This agrees with `PrismaWeekRepository.lockShared` (insert `ON CONFLICT DO NOTHING`, then `FOR SHARE`): the second insert waits for the uncommitted week row |

Open, for the owner:

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Faithfulness | AC-1 "well-formed Unicode text"; Open points, first item | An unpaired surrogate is stored as U+FFFD, so C1 "exactly as sent" does not hold for it. The spec says so and adds no rule | Options: (a) accept it as written, the `200` shows what was stored; (b) refuse it with `400`, which needs a code and a reject vector the web mirrors. Recommended: (a), normal typing does not produce such text |
| F5 | non-blocking | Boundaries | Domain rules, first row | The 2,000 limit is also checked in `reflections/domain`; the control-character rule (C1) is only in the DTO. The reason stands under Feedback addressed: the Project, Goal and Contribution texts do the same. Against it: `apps/api/AGENTS.md` → Data access and concurrency, "An invariant has one home in `domain/`"; no caller of this story bypasses the DTO | Options: (a) keep it as those texts have it; (b) the same domain check for both rules. Recommended: (a) |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 map to AC-1…AC-7; C1–C4, D-08-14, D-08-15 and every item of the
  Spec checklist are present.
- **Testability:** OK. Each AC is observable; errors and precedence are listed.
- **Tests:** OK. Every AC, Errors row and stated precedence has a row that can observe it. The
  existing tests named by title exist under those titles.
- **Context:** OK. The packet is unchanged since version 1 of this review. Opened again at the
  source: BR-029, BR-031, NFR-004, ADR-007 and its amendment (BFF only), WR-AC-34, WR-AC-43, D31,
  D-08-14, D-08-15. The quotes match; no binding rule is missing.
- **Faithfulness:** F4. Nothing else is added or contradicted. The departure from pattern 01 (one
  endpoint, `version` ≥ 0) is C3 and is named for promotion.
- **Boundaries:** F5. Only contracts are used across modules; one transaction, the week row before
  the module's row (ADR-014).
- **Security:** OK. Guard and Workspace on both endpoints, no `403` or `404` by design (ADR-011), no
  log call.
- **Contract:** OK. `reflectionAnswerVectors` covers the bound, line breaks, Unicode and control
  characters.
- **Conventions:** OK. No new project-wide convention.
- **Persistence:** OK. Key, CHECKs, trigger and raw SQL for `week_start` follow pattern 06; the local
  command is covered (D-08-09).
- **Size and quality:** OK. One table, two endpoints, no speculative layer.
- **Risk:** OK. `high`: one transaction over the new table and the week lock of `weeks`.
