---
artifact_type: specification_review
story: US-01-03-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-19T11:26:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-03-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 22 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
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
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 8b515b92c709 }
---

# US-01-03-web — Spec review

## Verdict

PASS. The spec covers every story AC, clarification decision (C1–C6, D-01-16, D-01-28) and
Spec-checklist item. It stays inside the BFF and web-pattern boundaries and matches the
US-01-03-api contract. The four findings are all non-blocking; the human should look at them at
HUMAN_SPEC_APPROVAL.

## Findings

| #  | Severity     | Area             | Spec location                                     | Finding                                                                                                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                                           |
| -- | ------------ | ---------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 | non-blocking | Size and quality | Acceptance criteria; Open points                  | The spec has 7 ACs, but `story_rules.small` allows at most 5 (the story has 5). AC-6 (429 / unexpected, from D-01-20 and Q11) and AC-7 (placeholder pages, D-01-28) both have a source, and each needs its own tests. However, the Open points do not mention the overrun. US-01-03-api raised the same overrun (6 ACs) for human confirmation.                                                     | Add an Open point asking the human to confirm the 7 ACs at HUMAN_SPEC_APPROVAL, as US-01-03-api did.                                                                                                                                   |
| F2 | non-blocking | Design / Testability | AC-1 order; Design "Corrections applied" (a); Components `register-form.tsx`; Form `password` | AC-1 says "in this order" and lists the checklist after Password **and** Confirm password, and `register-form.tsx` renders it after the four `Field`s. Correction (a) says the checklist replaces the mockup's hint, which sits directly under Password, and Password's `describedBy` points to the checklist. A test of AC-1's order would lock in the placement after Confirm password, which may not be what was meant. | State where the checklist goes, either under Password before Confirm password (where the mockup's hint is) or after Confirm password. Then make AC-1's order, the component row and the Design note say the same thing. |
| F3 | non-blocking | Contract         | Form `acceptTerms`; BFF `lib/api/register.ts` signature | `z.boolean({ error: 'equals' }).refine(v => v === true, 'equals')` infers `acceptTerms: boolean`, but the adapter takes `RegisterRequestDto`, where `acceptTerms: true`. Under `strict`, the parsed body does not type-check against the adapter without a cast, and the web rules forbid casts that silence errors.                                                                   | The spec must state how two things hold at once. First, the body the BFF parses must be assignable to `RegisterRequestDto` (`acceptTerms: true`) without a cast. Second, the form must keep starting unchecked with `defaultValues.acceptTerms = false`, so the form schema's input type must still allow `false`. The narrowing belongs to `registerRequestSchema` or the adapter, not the form schema; leave the exact mechanism to spec-writer or planning. |
| F4 | non-blocking | Security         | BFF and data, "Session effects"                   | The spec says success stores "a new `bff.session` row" and sets the cookie. It does not say what happens when the POST carries an existing session cookie, for example a stale cookie or a direct POST from a signed-in tab. `createSession` replaces the current cookie's row (`insertSession(…, currentHash)`), so there is no fixation, but the spec should say so (AGENTS.md §7: session fixation). | Add one line: an existing session cookie's row is replaced and a fresh id is issued (`createSession`), as on sign-in. Add a route int-spec case for it, or state that the sign-in coverage applies.                         |

## Checked

- **Coverage**: OK.
  - Story AC-1…AC-5 map to spec AC-1…AC-5.
  - C1–C6, Q7–Q12, D-01-16 (Q8) and D-01-28 (Q13) are all present.
  - Every Spec-checklist line is covered: route, metadata, placeholder pages and `PUBLIC_PATHS`; fields, consent and checklist; Zod codes and vectors; BFF route; UI states; payload; `en`/`uk`; a11y and 360 px.
- **Testability**: OK.
  - Each AC is observable on its own.
  - Error and edge cases have their own ACs: AC-2 invalid input, AC-3 duplicate, AC-5 post-commit failure, AC-6 429 and unexpected.
  - The Test levels table maps every AC. See F2 for the order assertion.
- **Faithfulness**: OK.
  - AC-6 is supported by D-01-20 and Q11, and AC-7 by D-01-28, C5 and BRD §13.
  - Skipping the "Account Created!" panel follows C4. No Google elements per Q12.
  - Nothing contradicts REG-01…05, BR-002, BR-005, BR-006, FR-001 or the PRD.
- **Boundaries**: OK.
  - Business rules stay in NestJS; Zod only mirrors them.
  - §8 file roles are respected: component, hook, util, schema and types each in its own file.
  - NestJS errors are mapped once, in `lib/api/register.ts` (§7). The new `session_not_established` code is a BFF code, which ADR-008 allows stories to add.
  - Tokens stay in `bff.session`. The `bff` schema is the only one touched.
  - Cited Next.js docs exist under `apps/web/node_modules/next/dist/docs/` (page, layout, route-groups, generate-metadata, route, use-router, link).
- **Security**: OK, with F4.
  - The route uses `withSameOrigin`.
  - The outgoing body is rebuilt from parsed fields, and `X-Client-Ip` comes from `clientIpFrom` (D-01-16, §11).
  - Nothing is logged.
  - The 409 disclosure is the approved BR-005 exception.
  - New-tab links use `rel="noopener noreferrer"`.
- **Contract**: OK, with F3.
  - Endpoint, fields, `X-Client-Ip`, and the 201, 400 (codes), 409, 429 + `Retry-After` and 500 answers all match the US-01-03-api spec and the generated `RegisterData`, `RegisterRequestDto` and `RegisterResponseDto`.
  - Each mirrored field names its vector set. All the sets exist in `packages/shared/src/validation-vectors/`, including `passwordConfirmationPassword`.
  - `acceptTerms` has no set; the api spec defines none, and the spec covers it with explicit cases.
  - Zod 4.6.7 supports `when` on refinements (`zod/v4/core/checks.d.ts`).
- **Design (web)**: OK, with F2.
  - Covers the mockup panels Default, Validation errors, Duplicate email, Loading and Password visibility, plus corrections (a)–(f).
  - `AuthLayout` with no app shell (UI-AC-06). Every UI state has a row.
  - Every new key has `en` and `uk`. The generic `min_length` and `equals` texts are already listed as an Open point for the human.
- **Conventions**: OK.
  - No project-wide convention is invented.
  - Candidates for promotion are listed for HUMAN_ACCEPTANCE (§2 `PUBLIC_PATHS`, §10a `.refine` minimum lengths and `when`, adapter-mapped BFF codes).
- **Size and quality**: see F1. Otherwise there are no speculative layers. Extracting the shared hook and session-establishing code is left to planning, which is appropriate.
- **Risk**: OK. `risk: high` matches `story_rules.risk.high_when`: the story touches authentication, sessions, cookies and the BFF token boundary.
