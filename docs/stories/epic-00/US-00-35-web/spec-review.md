---
artifact_type: specification_review
story: US-00-35-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T09:16:49Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-35-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-35-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-35-web/spec.md, version: 2 }
verdict: PASS
---

# US-00-35-web — Spec review

## Verdict

PASS. F1 is fixed: every failure outcome that AC-1 and AC-3 name now has its own test on a
differing origin, and the fix breaks nothing around it.

## Previous findings

| #   | Status                    | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved                  | AC-1 and the BFF table name the same failures: no flow, `error`, missing or invalid `code`/`state`, api failure, session not established, plus `429`. These match the branches of `callback/route.ts`. Tests AC-1 has an `it.each` case for each one. The triggers already exist in `callback/route.int-spec.ts`: no-UUID-subject 200 at :335, api 500 at :320, 429 at :507. AC-3 keeps "outage", which the `clear/route.ts` doc comment and its last branch support, and Tests AC-3 adds the account-call `500` case (existing trigger at :313). |
| F2  | resolved (owner's choice) | Step 4 is kept, and the spec now states the env and the db restart it needs. This is acceptable.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Findings

None new.

## Checked

- Coverage: story AC-1…4 map to spec AC-1…4. C1 → the setup repairs. C2 → the deferred check. C3 → `appUrl` and AC-5. Every item on the Spec checklist is present. OK.
- Testability: each AC has its own row of differing-origin cases. Those cases assert the full origin (Open points), and the error cases are enumerated. OK.
- Context: quotes verified in v1 and unchanged since: D-06-21, GOOG-AC-04/08, ADR-002 §2 callback, ADR-010 BFF. Every Sources quote is met or named Out of scope. OK.
- Faithfulness: v2 adds no behavior beyond the extra cases. The failure list matches the code and story AC-1's "any failure". OK.
- Boundaries: `appUrl` is a server-only helper in `lib/auth/app-origin.ts` (§8). The request URL is no longer a redirect base. No business rule and no schema change. OK.
- Security: `APP_ORIGIN` is existing validated config with no fallback (AC-5). `APP_ORIGIN` has no other reader in `src` that a stub could affect: its only other user is `withSameOrigin`, which none of these GET handlers uses. The callback still logs nothing (NFR-004). Statuses and headers are unchanged. OK.
- Contract: no NestJS call or mirrored field changes. OK.
- Design (web): no UI and no strings. OK.
- Conventions: none invented. OK.
- Code claims: the callback int spec reads `origin` from `APP_ORIGIN` (:18) and calls `unstubAllEnvs` (:124). The clear int spec's `afterEach` has only `unstubAllGlobals` (:107), so the spec's note that it must add `unstubAllEnvs` is correct. OK.
- Size and quality: the story is small, and the spec has no code beyond the signature and the two setup lines. OK.
- Risk: `high` matches the story and `story_rules` (sign-in, sessions). OK.
