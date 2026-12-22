---
artifact_type: specification_review
story: US-06-17-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T09:59:19Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-17-api — Spec review

## Verdict

PASS. The one blocking finding of v1 (F1) is fixed, the fix breaks nothing around it, and no
other part of the spec changed.

## Previous findings

| # | Was | Status | Evidence |
| --- | --- | --- | --- |
| F1 | blocking | resolved | AC-3 and the Tests row for AC-3 now name `confirm-first-plan.int-spec.ts`, `confirm-first-plan.race.int-spec.ts`, `save-plan-changes.int-spec.ts` and `save-plan-changes.race.int-spec.ts`, run unchanged with `test:int`. All four exist in `apps/api/src/modules/focus/application/`. Story AC-3 (DTO, integration and e2e) is now covered in full. |
| F2 | non-blocking | addressed | The mechanism text stays. Open points now ask the plan for a one-line comment on the `@Transform`. |
| F3 | non-blocking | unchanged | Informational. Exact values are proven in the DTO unit cases through the production pipe. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Size and quality | Design → The rule, probe paragraph | The probe narrative still leaves out `[[g, g]]`, although AC-1 lists it. The v1 review reproduced `[[g, g]]` → only `goals.0`, and the AC-1 unit table will assert it, so nothing is untested. | None needed. Optionally add it to the probe list. |

## Checked

- Coverage: OK. F1 is resolved. AC-1 covers all clarification cases from C1 plus `[[g], [g]]`.
  C2 (exact key and code) and C3 (one e2e row per endpoint with the stored rows asserted) are
  met. Every Spec-checklist item is present.
- Testability: OK. Each AC is observable per endpoint, and the edge cases have their expected
  keys.
- Context: OK, as in v1. BR-019, WF-AC-04/06, D-06-10, D-06-18, D-06-22 and ADR-008 Validation
  were checked against their sources in v1. `context.md` is unchanged (v1).
- Faithfulness: OK. The mechanism was reproduced in v1, and the v2 change adds no requirement.
- Boundaries: OK. The change stays in `focus/presentation/`, with no controller, application,
  domain, Prisma or contract change.
- Security: OK. Authorization is unchanged and the pipe refuses before any lookup. Nothing new
  is logged.
- Contract: OK. OpenAPI and `packages/api-client` do not change (`openapi.e2e-spec.ts`). No
  mirrored rule is added, so there are no Shared vectors (R5).
- Conventions: OK. It uses the ADR-008 format and the existing `nested_validation` code.
- Size and quality: F4 (non-blocking). The story is small and covers one module.
- Risk: OK. `normal` matches the story.
