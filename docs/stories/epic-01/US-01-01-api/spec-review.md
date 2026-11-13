---
artifact_type: specification_review
story: US-01-01-api
layer: api
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T16:26:14Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 9 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 0fd0c70ac820 }
---

# US-01-01-api — Spec review (v2, reviews spec v2)

## Verdict

PASS. Spec v2 answers the HUMAN_SPEC_APPROVAL comment with a proposed solution that matches its
own design sections. It resolves F1–F10 of review v1 and has no blocking defect. F11–F15 are
non-blocking. F11 (a rehash/reset race) should be closed in PLANNING or confirmed by the human at
the gate.

## Human comment (HUMAN_SPEC_APPROVAL)

The comment was "Analyze the architecture and user story (US) requirements, and propose a solution".
It is **addressed**. The new **Proposed solution** section contains:

- requirement → design consequence, tracing FR-002, BR-005, SES-01, PWD-02, LOGIN-03 and NFR-004;
- a component map per layer of `identity`, plus `src/common/` and `configureApp`, with the
  dependency direction (no cycles, AGENTS.md §3.6–3.8);
- the sign-in and guard flows;
- a mandated-vs-chosen split;
- decisions D1–D3, each with options and a recommendation.

Cross-check against the design sections:

- The flows match Errors, Authorization, Domain rules and the sign-in transaction.
- The component map matches the module structure in apps/api/AGENTS.md.
- The only gap found is F11: the flow's steps 2/4 vs 5 leave a race the proposal does not discuss.

## Review v1 findings

| #   | Status   | Where v2 resolves it                                                                                                                                                                                                                                                                     |
| --- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | Decision D1 asks the human to confirm the 1024 bound. The "401 without verify" alternative is dropped as incompatible with C1 / AC-2.                                                                                                                                                       |
| F2  | resolved | The `ValidationPipe` options table states `enableImplicitConversion: false`, `forbidUnknownValues: true` and `validationError: { target: false, value: false }`.                                                                                                                              |
| F3  | resolved | `ApiErrorException` lives in `src/common/`. `identity/presentation` maps domain errors to it, so the filter needs no `identity` import.                                                                                                                                                     |
| F4  | resolved | The filter rule covers `HttpException` and HTTP-stack errors with a 4xx status, keeping the status. The Errors table gains `413`, `415` and `request_rejected`. Only `500` is logged. See also F12.                                                                                                       |
| F5  | resolved | v1's premise was partly wrong: `apps/api/package.json` and `apps/web/package.json` already depend on `@archipelago/shared` (`workspace:*`). The real gaps were the `./validation-vectors` subpath (missing from `packages/shared/package.json`) and `{ value, note }` per vector. v2 states both. |
| F6  | resolved | The vectors now cover trim-before-max (`' ' + 1024/1025 × 'a' + ' '`) and UTF-16 units (512 / 513 × `🔑`). Non-ASCII whitespace is still missing, see F14.                                                                                                                              |
| F7  | resolved | Guard failures are a separate AC-8; AC-3 covers session replacement only.                                                                                                                                                                                                                |
| F8  | resolved | AC-5 forbids the session id in logs and covers AC-8 requests.                                                                                                                                                                                                                            |
| F9  | resolved | Decision D2, with ADR-010's wording aligned as a Promote item (Open point 4).                                                                                                                                                                                                                |
| F10 | resolved | Decision D3 and a new **OpenAPI and client** section scope the work to sign-in + `ApiError`, with no Swagger UI. See F15 for the missing test.                                                                                                                                                            |

## Findings

| #   | Severity     | Area                    | Spec location                                                         | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ------------ | ----------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F11 | non-blocking | Security / Faithfulness | Proposed solution → Sign-in flow steps 2–5; Domain rules → sign-in transaction | The hash is read and verified outside the transaction (steps 2–4). Step 5 then bumps the generation and writes the rehash unconditionally. Suppose a password change commits between step 3 and step 5. That change can be a reset (US-01-10-api, which ADR-010 says reuses this pattern) or Change Password. Two things then go wrong. (a) A sign-in made with the **old** password still creates a session that is valid **after** the reset, which breaks BR-003 "reset revokes all" and SES-01's intent. (b) If `needsRehash`, the new password hash is overwritten with a rehash of the old password. No path changes a password in this story, so nothing is exploitable yet, but the transaction design is owned here. | Make step 5 conditional on the verified hash being unchanged. For example, the generation `UPDATE … WHERE id = ? AND password_hash = <verified hash>`. On 0 rows, return `401 invalid_credentials` with no session. Do this either in the spec or plan (cheap, plus one integration test), or as an explicit carry-over recorded for US-01-10-api. The human picks the option at the gate if the spec does not settle it. |
| F12 | non-blocking | Conventions             | Mandated vs chosen; Errors table; Open point 1                        | `route_not_found`, `payload_too_large`, `unsupported_media_type` and `request_rejected` are project-wide codes that every later endpoint returns. They are listed only under "chosen by this spec" and Open point 1. The gate approval "confirms the recommendations" of D1–D3 only, so these codes are not explicitly put to the human, and ADR-008 lists `<resource>_not_found` only.                                                                                                                                                                                                                                                                                                                                         | Add them as a decision D4 (codes + "4xx kept, not logged"), so approval covers them. Alternatively, the human confirms them at the gate. Promote them with ADR-008's api-patterns §4 item.                                                                                                                                                                                                                             |
| F13 | non-blocking | Testability             | AC-6; Request DTO → `forbidUnknownValues`, `exceptionFactory`         | A body that is valid JSON but not an object (`[]`, `"x"`, `null`, `1`) passes the body parser. Depending on the parser's strict mode, `forbidUnknownValues` or the DTO then rejects it with a `class-validator` error that has **no property name**. AC-6 and the `exceptionFactory` rule (property → codes) do not say what `fieldErrors` holds then. The result may be an empty-string key or a `500`.                                                                                                                                                                                                                                                                                                            | AC-6 (or the plan's test matrix) states the outcome. `400 validation_failed` without `fieldErrors`, as for invalid JSON, is the consistent choice. Add at least `[]` and `null` to the e2e cases.                                                                                                                                                                                                       |
| F14 | non-blocking | Contract                | Shared vectors `signInEmailVectors`; Request DTO trim note            | The spec says the email trim is Unicode-aware (`String.prototype.trim()`), but every vector uses ASCII whitespace. Zod's `.trim()` and a custom `@Transform` can drift on `U+00A0`, `U+2003` or `U+FEFF` (AGENTS.md §6: Unicode vectors). The UTF-16 length unit also sits next to D-01-11, which is OPEN on length units for BR-002, BR-006 and email syntax. It does not conflict, because the sign-in bound is none of those, but the spec does not say so.                                                                                                                                                                                                                                                                                                     | Add, for example, accept `' a '` and reject `'  '` to `signInEmailVectors`. Add one line saying the transport-bound unit does not pre-decide D-01-11.                                                                                                                                                                                                                                                             |
| F15 | non-blocking | Testability             | OpenAPI and client; Spec checklist trace → Tests                      | ADR-008 (Consequences) requires `ApiError` in OpenAPI, and AGENTS.md §6 requires checking that the OpenAPI document and the generated client agree. The spec makes both deliverables, but no AC or test-trace line covers them, so the plan's AC → test matrix would leave them unverified (AGENTS.md §8.7). Smaller plan items: Nest module wiring for other modules to use the guard (IdentityModule exports), how a handler reads the principal, `@HttpCode(200)` on a `POST`.                                                                                                                                                                                                                         | Add a check, as an AC or as an explicit test-trace line, that the generated document has the sign-in operation with `200` / `400` / `401` → `ApiError`, and that the generated client builds from it. Leave the smaller items to the plan.                                                                                                                                                        |

## Checked

- Coverage: OK. Story AC-1…AC-5, C0–C4, A1–A4 and every Spec-checklist line trace to spec ACs or sections (Spec checklist trace table).
- Testability: OK, with F13 and F15. The ACs are observable and separate. Guard failures are in AC-8 and concurrency in AC-7.
- Faithfulness: OK, with F11. Nothing contradicts the BRD (FR-002, BR-003, BR-005, NFR-004), the epic (LOGIN-01/03, PWD-02, SES-01, §6.3), D-01-15 or the PRD. Throttling is correctly left to US-01-12-api, refresh to US-01-04-api and email syntax to US-01-03-api / D-01-11.
- Boundaries: OK. `identity` only; the guard and `AuthenticatedPrincipal` go through `contracts/` (ADR-010); no Prisma types in DTOs; `app` schema only. The Unit of Work follows api-patterns §1. The filter in `src/common/` follows ADR-008, and the api-patterns §5 wording is listed for Promote.
- Security: OK, with F11. Sign-in is public, and the guard checks signature, HS256, `exp` per `Clock` and the session row + generation. Refresh is stored as a SHA-256 hash only. `validationError` keeps the password out of errors. Logging follows ADR-007 and NFR-004.
- Contract: OK, with F14. Shared vectors for the sign-in form follow ADR-004: subpath, `{ value, note }`, a rule-ID comment, written by the api story.
- Design (web): N/A (api story).
- Conventions: OK, with F12. ADR-005/006/008/009/010 are followed. The `JWT_ACCESS_TTL_SECONDS` vs ADR-010 text conflict goes to the human as D2.
- Size and quality: OK. Eight ACs, one over the guide. The bulk is mandated by ADR-008/009/010, and D3 offers the split.
- Risk: OK. `high` matches `story_rules.risk` (authentication, sessions, migration).
