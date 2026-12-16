---
artifact_type: review
story: US-06-17-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T10:11:21Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-17-api/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-17-api/implementation.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-17-api — Review

## Verdict

PASS: every check passes. Each AC has a passing test at the DTO level, through the production pipe, and at the HTTP level. The diff matches plan rows #1–#5, and there are no blocking findings.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | services up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api lint: 0 warnings, 0 errors. api unit: 154 files, 3544 passed. web unit: 608 files, 11059 passed |
| `pnpm --filter @archipelago/api test:int` | 0 | 95 files, 957 passed (includes the four confirm/save int specs of AC-3) |
| `pnpm --filter @archipelago/api test:e2e` | 0 | 53 files, 1260 passed (includes `openapi.e2e-spec.ts` and the two new rows) |
| `node scripts/pattern-check.mjs 80b2c86` | 0 | nothing found; 5 files checked for comment width |
| `git diff --quiet 80b2c86 -- packages` (plan → Checks, after build) | 0 | `packages/api-client` and the OpenAPI document are unchanged |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `confirm-weekly-plan.request.dto.spec.ts`: `it.each` of the 8 spec bodies, exact keys `goals.<i>`, each `['nested_validation']`; `test/focus-plans.e2e-spec.ts` row `an array item (US-06-17-api AC-1)`: 400, exact key, `NOTHING` stored | yes |
| AC-2 | `save-weekly-plan.request.dto.spec.ts`: the same 8 bodies; `test/focus-plan-save.e2e-spec.ts` row `an array item (US-06-17-api AC-2)`: 400, exact key, `planRowsOf` equals `before` | yes |
| AC-3 | Existing cases of both DTO specs (including the exact-key `null` item), the four confirm/save int specs, both e2e specs and `openapi.e2e-spec.ts` all pass with no existing line edited (the diff only adds lines); `packages` diff is empty | yes |

Test repairs: none. The SHA-256 of all four test files equals `tests.md` → Test file hashes, so the implementor did not touch them. `implementation.md` lists no repairs. Deferred manual checks: none.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `apps/api/src/modules/focus/presentation/confirm-weekly-plan.request.dto.ts:63` | The comment explains why the substitute is not `null`. It does not explain why array items are swapped at all: without the swap, `ValidateNested({ each: true })` recurses into the inner array instead of refusing it. A maintainer could read the `@Transform` as redundant. | Optional: reword to something like "An array item would be validated element by element; swap it for a distinct non-object so ValidateNested refuses it (not null: goalIdOf, total)". This is a judgement call, not required. |

Checked with no finding:
- **Boundaries.** The change sits in the `focus` presentation layer only. It changes no controller, application, domain, Prisma or contract code (D-06-10).
- **Security.** The pipe refuses the request before the controller, any Unit of Work or any Goal lookup (NFR-002; context R6, R8). `validationError: { value: false }` keeps the `Symbol` out of responses and logs. Nothing is logged.
- **Contract.** OpenAPI drift test passes, and `@ApiProperty` is untouched. There are no Shared vectors, by design (ADR-004; spec Out of scope).
- **Patterns.** 03-tests: unit cases go through `createValidationPipe()`, with one e2e row per endpoint in the existing tables. 07-http-errors: `400 validation_failed` keeps the existing `nested_validation` code. Plan → Patterns rows hold.
- **Scope.** The story changes 5 files in `apps/api`, all listed in the plan.

## Promote

None. `ValidateNested({ each: true })` appears only in this DTO in `apps/api/src`, so no other module yet needs a rule for array items in a nested-object list. No module-map change either: the story adds no endpoint, contract or ownership change, and the `focus` row already describes the confirm/save validation.

## For the human

- What to look at in the diff: the one `@Transform` on `WeeklyPlanGoalsRequestDto.goals` (`confirm-weekly-plan.request.dto.ts:63-72`). It applies to the confirm and the save alike. The 8 DTO cases prove the exact keys through the production pipe.
- Residual risk: a body with six array items would get `array_max_size` on `goals` as well as the per-item keys. No AC covers that combination, and it is consistent with the existing rules.
- Follow-up for later: any future DTO with `@ValidateNested({ each: true })` over objects has the same gap. If one appears, promote this substitution to `apps/api/docs/patterns/07-http-errors.md`.
