---
artifact_type: specification_review
story: US-01-13-api
layer: api
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-14T19:08:21Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-13-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-13-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 11 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d62ca60c074a }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: 3c82d73c5bdb }
---

# US-01-13-api — Spec review

## Verdict

PASS — every story AC, clarification decision (C1–C4, A1–A2) and Spec-checklist item is covered
by a testable AC or design item; the three findings below are non-blocking notes for planning.

## Findings

| #   | Severity     | Area        | Spec location                              | Finding                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                         |
| --- | ------------ | ----------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Boundaries  | Design — api → Endpoints, 1st bullet       | api-patterns §8 says `SessionGuard` / `CurrentPrincipal` "come only from `modules/identity/contracts/`". The spec has `AccountController` (inside `identity`) import them from `presentation/` directly. Its reading (§8 governs other modules) is sound, but it is a reading of a settled rule. | Planner states the chosen import in plan.md; if kept, promote a one-line clarification to api-patterns §8 at HUMAN_ACCEPTANCE ("inside `identity`, import from `presentation/`").           |
| F2  | non-blocking | Testability | Design — api → Domain rules (Port)         | `findAccount` is a new abstract method on the existing `AccountRepository` port. `FakeAccountRepository` (`test/support/identity-fakes.ts`) extends that port and is used by `sign-in.spec.ts`; the spec's fixture paragraph names only `identity-fixtures.ts`.                                | Plan lists `identity-fakes.ts` among changed files (fake gains `findAccount`), so typecheck and existing unit tests stay green.                                                             |
| F3  | non-blocking | Testability | Open points → How AC-5 is proven           | The AC-5 proof mechanism is left to the planner. That is acceptable (the AC itself is observable), but `app_user` owns schema `app` and has `CREATEDB`/`TEMPORARY`, so the options are wider than the note implies.                                                                         | Planner picks one mechanism and shows it proves both the backfill value (`split_part(email,'@',1)`) and the final `NOT NULL`, no-default column; the migration SQL must stay the single source. |

## Checked

- Coverage: OK — story AC-1…AC-5 → spec AC-1…AC-5; C1 (migration, backfill), C2 (route, shape, no id), C3 (`no-store` on 200), C4 (guard, principal-only read, short UoW, no verification check, display `email`, no success log) → AC-1/2/3/4/7 and design; A1 → AC-6; A2 → Persistence and Open points; every Spec-checklist line present.
- Testability: OK — each AC is observable alone; error cases (AC-2 per credential case, AC-6 missing row, 404 extra segment) have their own AC; AC-6 unit-only is justified by `ON DELETE RESTRICT` (verified in migration `20261113170141`). F2, F3.
- Faithfulness: OK — FR-045, EV-05/EV-AC-09, EV-AC-02/LOGIN-03, SES-AC-08, NFR-002, D-01-15, D-01-17 cited; added items (404 on `/account/<id>`, `no-store` only on 200) follow from §7 and C3 without new product rules; nothing contradicts BRD → epic → PRD.
- Boundaries: OK with F1 — single module (`identity`), no cross-module import, `AccountProfile` is a plain read model (no Prisma type in DTO/port), adapter opens `tx`, `app` schema only, no side effects.
- Security: OK — `SessionGuard` on the only endpoint; caller only from `principal.userId`; no request input read; no email/name in logs (AC-7); `Cache-Control: no-store` on personal data.
- Contract: OK — no request input, so no Shared vectors; BR-006 vectors correctly left to US-01-03-api (ADR-004); OpenAPI `operationId`, bearer scheme (`src/openapi.ts` `addBearerAuth()` exists), response DTO, regeneration and drift test named.
- Conventions: OK — error format ADR-008, logging ADR-007, ID ADR-005; no new project-wide convention.
- Size and quality: OK — one endpoint, one use case, one port method, one additive migration.
- Risk: OK — `high` matches `story_rules.risk` (session-protected endpoint; Prisma migration on `app`).
