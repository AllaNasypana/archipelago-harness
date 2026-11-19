---
artifact_type: specification_review
story: US-01-03-api
layer: api
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-18T20:21:47Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 21 }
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
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: b468d173de63 }
---

# US-01-03-api — Spec review (v2, reviews spec v2)

## Verdict

PASS — the one blocking finding of v1 (F1) is resolved and spec v2 has no new blocking issue;
the remaining notes are for HUMAN_SPEC_APPROVAL.

No input is stale (story v2, clarification v1, decisions v21 and every commit match the spec's
`inputs`). Code claims re-checked against the repository: `MaxUtf16Length` registers as
`maxLength` and lives in `identity/presentation/` today (the move to `src/common/` is real);
the pipe's `toSnakeCase` turns `controlCharacters` / `isEmail` / `passwordPolicy` /
`matchesPassword` / `minLength` / `equals` into the codes the DTO table lists; `ThrottlePolicy`
has `account` required today (the optional-scope change is real and stated); `AttemptThrottle.reserve`
throws `ThrottledError` inside its Unit of Work before saving and runs cleanup only after
commit, so AC-4's "nothing written" holds; `clearAfterSuccess` releases only the client
reservation, so AC-4's "a `201` leaves earlier failures" holds; `Vector.value` is `string`, so the
`VectorSet` shape fits every listed vector and `passwordConfirmationPassword` is a separate
export; `clientKeyFrom` exists in `identity/presentation/client-key.ts`.

## Findings

### Previous version (v1)

| #   | v1 severity  | Status   | What changed in spec v2                                                                                                                                                             |
| --- | ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | AC-3 now limits "no row added" to `users`, `workspaces`, `memberships`, `outbox_events`, `auth_sessions` and states the client's `registration` counter records exactly one failure. |
| F2  | non-blocking | resolved | Six ACs recorded under Open points for confirmation at HUMAN_SPEC_APPROVAL.                                                                                                         |
| F3  | non-blocking | resolved | `VectorSet` shape unchanged; the compared password is a separate export `passwordConfirmationPassword: string` in `password.ts`.                                                    |
| F4  | non-blocking | resolved | `identity/contracts` exports exactly four rule decorators (named, with constraint names and codes); `RegisterRequestDto` takes `Min/MaxUtf16Length` from `src/common/`; two users named. |
| F5  | non-blocking | resolved | Fixture impact of `time_zone NOT NULL` without default listed under Open points; `DEFAULT 'UTC'` left to the human.                                                                 |
| F6  | non-blocking | resolved | Open point says to raise the D-01-16 "Affects" gap (US-01-03-web must send `X-Client-Ip`) at HUMAN_SPEC_APPROVAL.                                                                    |
| F7  | non-blocking | resolved | Test levels, AC-3: concurrent pair uses distinct client keys, with the reason.                                                                                                      |

### This version (v2)

| #   | Severity     | Area         | Spec location                  | Finding                                                                                                                                                                                                                                       | Fix                                                                                                         |
| --- | ------------ | ------------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Faithfulness | Request DTO, `email` row       | Clarification C3 says the regex is applied with `@Matches`; the spec uses a custom `IsEmailAddress` (constraint name `isEmail`, code `is_email`) wrapping the same regex. The rule is identical; only the `fieldErrors` code differs from `matches`. Reasonable, and it is the code the web story will map. | None needed; mention at HUMAN_SPEC_APPROVAL so US-01-03-web maps `is_email`.                                |
| F9  | non-blocking | Contract     | Request DTO, `@ApiProperty`    | `locale` is documented as `enum: ['en', 'uk']` while the server accepts any value (and maps it to `en`), so the generated client type is narrower than the server's behavior. Harmless for the BFF, which only sends `en`/`uk`.              | Accept as is, or document it as an optional string with the `en`/`uk` meaning in the description.           |

## Checked

- Coverage: OK — story AC-1…AC-5, C1–C6, A1–A4, Q7–Q10 and every Spec-checklist item are in the spec; F6 hand-off kept as an Open point.
- Testability: OK — F1 and F7 resolved; each AC has its own observable outcome and test level, with error/edge cases (AC-2 to AC-6) separate.
- Faithfulness: OK (F8) — rules trace to BR-001/002/005/006, REG-01…05, REG-AC-02…10, ONB-AC-01/02, D-01-04/11/12/15/16/27, C1–C6; nothing added without a source.
- Boundaries: OK — workflow owns controller/DTOs, reaches `identity` and `workspaces` only via `contracts/`; one Unit of Work (AGENTS.md §3.9); hashing outside the transaction (api-patterns §1); outbox in-transaction (§3.10); no Prisma types across contracts; `app` schema only; `common/` move has two named users.
- Security: OK — public endpoint with reason (D-01-16, AGENTS.md §3.5); logs carry `userId` and allowlisted throttle fields only; event has no email/name/token (D-01-12); Argon2id per ADR-009; password never trimmed.
- Contract: OK (F9) — `fullName`, `email`, `password`, `passwordConfirmation` vector sets with boundaries and Unicode cases (ADR-004); export shape now unambiguous.
- Design (web): n/a (api).
- Conventions: OK — ADR-008 errors, ADR-005 IDs, ADR-006 `Clock`, ADR-007 logging, api-patterns §6 migration; optional throttle scope and `common/` validators listed for promotion.
- Size and quality: OK — six ACs and cross-module scope are the story's stated exception, recorded for human confirmation.
- Risk: OK — `high` matches the story (migration, cross-module transaction, authentication, outbox).
