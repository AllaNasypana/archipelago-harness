---
artifact_type: specification_review
story: US-01-12-api
layer: api
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T17:46:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-12-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-12-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-12-api/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 10 }
  - { path: docs/stories/epic-01/US-01-01-api/spec.md, version: 2 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 5843500a6b06 }
---

# US-01-12-api — Spec review

## Verdict

PASS: spec v2 fixes the three blocking findings of v1. It reserves before verifying, so A5 holds.
It moves cleanup out of the counter transactions with `SKIP LOCKED` and a fixed lock order. It
rejects `maxWait > counterExpiry` at startup. What remains is non-blocking.

## Findings

Findings of v1 (spec v1), re-checked against spec v2:

| #  | Severity     | Area                    | Status   | How spec v2 resolves it |
| -- | ------------ | ----------------------- | -------- | ----------------------- |
| F1 | blocking     | Faithfulness / Security | resolved | Flow step 3 locks or creates, checks and reserves in one transaction before the lookup. The domain decides from the returned rows. Under READ COMMITTED, `ON CONFLICT DO UPDATE` waits for the lock and returns the latest committed row, so attempts on one key are serialized. With a fixed `FakeClock`, attempts 7 and later always see `now < waitUntil`, so AC-6 (a) (10 → 6 verified, 4 refused, counters 6) is deterministic. It is tested at integration level with a delayed, counting hasher. The wrong Argon2 rationale is gone. D1 discloses the remaining effect beyond A2's wording: an attempt arriving while a reservation is still verifying gets `429`, and a failed release stays counted. D1 sends that effect to HUMAN_SPEC_APPROVAL. A5's purpose is kept, so this is not a `clarification_gap`. |
| F2 | blocking     | Boundaries              | resolved | Cleanup is one `DELETE … FOR UPDATE SKIP LOCKED LIMIT n` statement outside every counter transaction, and it never fails the request. Every counter transaction locks account then client. The success transaction locks `users`, then account, then client. Step 3 never locks `users`, so no cycle can form. AC-6 (c) and its integration test cover different keys concurrently while expired rows exist. |
| F3 | blocking     | Testability             | resolved | Startup enforces `base ≤ max ≤ expiry`, unit-tested with `900/900` accepted and `901/900` rejected. The refusal rule also requires a non-expired row. |
| F4 | non-blocking | Faithfulness            | resolved | AC-2 says "keyed per decision D2". D2 names what changes under option A. |
| F5 | non-blocking | Testability             | resolved | The key string is defined from the expanded form, with vectors. Checked: `2001:DB8:0:0:ffff::` → `2001:0db8:0000:0000::/64`. |
| F6 | non-blocking | Testability             | resolved | AC-7 (a) and (b) each have a named e2e test. |
| F7 | non-blocking | Size and quality        | open     | There are still 7 ACs, but AC-6 has parts (a)–(c) and AC-7 has (a)–(b), so about 10 testable units. Open point 4 flags the size. Acceptable; the planner should keep the task order. |
| F8 | non-blocking | Security                | resolved | The header "Set by" row, Open point 1 and the Promote list carry the rule that the BFF overwrites the header and never passes it through. They also carry US-01-01-web's dependency on the header and the `429`/`Retry-After` contract. |

New findings on spec v2:

| #   | Severity     | Area        | Spec location                                      | Finding | Fix |
| --- | ------------ | ----------- | -------------------------------------------------- | ------- | --- |
| F9  | non-blocking | Testability | Client-IP header, "Format"                         | The rule "accepted when `net.isIP(value) !== 0`" contradicts "not accepted: IPv6 zone IDs". On the repo's Node (v24.22.1), `net.isIP('fe80::1%eth0')` returns `6`. | Reject any value that contains `%` explicitly, and add the vector `fe80::1%eth0` → `unknown`. |
| F10 | non-blocking | Testability | Client-IP header, "Key string"                     | IPv4-mapped detection is textual. `::ffff:cb00:7107` also passes `isIP` (`6`), but only the dotted form `::ffff:203.0.113.7` maps to IPv4. The hex form would key as `0000:0000:0000:0000::/64`, the same bucket as `::1`. | Detect `::ffff:0:0/96` on the parsed (expanded) address, and add the hex-form vector. |
| F11 | non-blocking | Testability | Domain rules, "Releasing"; Persistence "Clear on success" | The release rule has two branches: the row still holds this reservation's values, or the row is decremented. Neither covers a row that no longer exists. A concurrent success may have deleted the account row (C3), or cleanup may have removed it. There is one more edge case. If the owner's success deletes the row and a new attempt reserves count 1, a still-running attempt that then ends in `5xx` would decrement the new attempt's failure. Separately, a success deletes the account row, so concurrent attempts still verifying that end in `401` go uncounted. That is correct under C3, but the "exactly N" claims in AC-6 don't mention it. | Make release a no-op on a missing row. Optionally tie the release to the row identity (`id`) it reserved. Note next to AC-6 or the release rule that a success erases concurrent reservations on the account counter. |
| F12 | non-blocking | Conventions | Persistence "Lazy cleanup"; Side effects and logging | A cleanup error is swallowed with no log at all. api-patterns §6 describes failures with `describeError` (`errorClass`, `errorCode`), which carries no key or row data. A silent swallow hides a cleanup that keeps failing. | Either log one constant `warn` with `describeError`, or state why silence is intended. |

## Checked

- Coverage: OK. Story AC-1 to AC-4, C1–C7, A1–A5 and every Spec-checklist item are traced (Spec checklist trace).
- Testability: OK after F3. Minor items: F9, F10, F11.
- Faithfulness: OK. F1 is resolved, and the D1 effect beyond A2's wording goes to the human gate.
- Boundaries: OK. F2 is resolved. Everything stays in `identity`, `src/common` gets only generic header transport, there is no `contracts/` change, the schema is `app` only, the migration is additive, READ COMMITTED with no retry (api-patterns §1), and slow work stays outside transactions.
- Security: OK. Sign-in stays public with the throttle before any account read. Keys are computed for unknown emails, with identical `429` responses (BR-005). The log allowlist excludes email, IP, hash and credentials (ADR-007). F8 is resolved.
- Contract: OK. There are no shared vectors (ADR-004), since no web form mirrors a rule. The OpenAPI `429` with `Retry-After`, the optional header and the drift step are specified.
- Design (web): n/a (api story).
- Conventions: OK. ADR-005, ADR-006 (`Clock`, `now` passed as a parameter, `…Seconds`), ADR-007 (new fields promoted) and ADR-008 (`429 rate_limited`) are applied. Minor: F12.
- Size and quality: F7 (at the limit, acceptable).
- Risk: OK. `high` matches `story_rules.risk` (authentication, Prisma migration).
