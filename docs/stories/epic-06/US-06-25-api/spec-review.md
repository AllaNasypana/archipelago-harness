---
artifact_type: specification_review
story: US-06-25-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-20T16:43:21Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-25-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-25-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-25-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
---

# US-06-25-api — Spec review

## Verdict

PASS — spec v2 moves the check before `unitOfWork.run` in an `async execute`, so AC-2/AC-3
and their Tests rows hold; no blocking finding is left.

## Previous findings

| # | Status | Check |
| --- | --- | --- |
| F1 (blocking) | resolved | Design → Use cases: check is the first statement of `execute`, before `return this.unitOfWork.run(...)`; `execute` becomes `async`, so the throw is a rejected promise and `await expect(run()).rejects` holds through the existing `run: () => useCase.execute(...)` helper (both specs, checked). `PassThroughUnitOfWork` (`apps/api/test/support/identity-fakes.ts`) logs `uow.begin` only when `run` is called, so "the shared call log stays empty" can hold. Nothing that needs `tx` moved; everything inside `run` is unchanged, so the D-06-14 / D-06-17 order holds. `async` with no `await` raises no lint finding: `apps/api/.oxlintrc.json` does not enable `require-await`. |
| F2 (non-blocking) | kept, option (a) | Errors row unchanged: no `code`, no `toApiError` mapping, a leak is `500 internal_error`. Remains a choice for the owner at HUMAN_SPEC_APPROVAL; (b) is still open to them. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Contract / Conventions | Design → Errors, Domain error | As in v1: ADR-008 Mapping says domain errors carry a `code`; `PlanLimitsBrokenError` carries `reason` and is unmapped, so a leak is `500` while D-06-10 calls count/total `400 validation_failed`. Unreachable over HTTP (DTO first, same bounds). | Owner's choice: (a) keep (recommended, §5.2 Simplicity); (b) map to `400 validation_failed` with `fieldErrors.goals`. |
| F3 | non-blocking | Size and quality | Design → Use cases | "same as the `async execute` of `identity/application/sign-in.ts`" — that method awaits ports; the analogy holds only for "async turns a throw into a rejection". | Optional: drop the reference. |

## Checked

- Coverage: OK — story AC-1…AC-4, C1 and every Spec-checklist item present; placement now before the Unit of Work (F1 resolved).
- Testability: OK — boundaries 0/1/5/6 Goals, totals 100/101, `goal_count` precedence, "rejects" and "no port called" each observable.
- Tests: OK — AC-2/AC-3 rows can observe an empty shared log; AC-1 at domain unit; AC-4 names existing suites (exist) and the empty client diff.
- Context: OK — BR-019, WF-AC-04/07/08, D-06-10, D-06-34 and ADR-008 Mapping quotes verified against their sources in v1, unchanged in v2.
- Faithfulness: OK — count and total only (C1); nothing added.
- Boundaries: OK — pure check outside the transaction (`apps/api/AGENTS.md` → Transactions); `domain/` takes `number[]`, no `application/` import.
- Security: OK — no new read, write, log or authorization path.
- Contract: OK — no web rule, no Shared vectors; OpenAPI and client unchanged. F2.
- Conventions: OK — no new project-wide convention.
- Size and quality: OK — one function, one error, two call sites. F3.
- Risk: OK — `normal` matches the story.
