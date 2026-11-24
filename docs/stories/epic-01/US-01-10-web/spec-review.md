---
artifact_type: specification_review
story: US-01-10-web
layer: web
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T16:50:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-10-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 56491240d762 }
---

# US-01-10-web — Spec review

## Verdict

PASS. Spec v3 implements the human decision at HUMAN_SPEC_APPROVAL (2026-11-23T16:28:26Z). On a
`204` confirm, the route deletes the local session and then makes a best-effort revoke at NestJS,
in the same order and with the same functions as Logout. No blocking defect was found.

## Findings

### Previous findings (v2)

v2 had no blocking findings. Its two non-blocking findings are both resolved.

| #   | v2 severity  | Status   | Evidence in spec v3                                                                                              |
| --- | ------------ | -------- | ---------------------------------------------------------------------------------------------------------------- |
| F10 | non-blocking | resolved | The "Feedback addressed" section maps the human comment and F10/F11 to their changes.                            |
| F11 | non-blocking | resolved | The Components row now settles the rename to `schemas/token-query-schema.ts` / `tokenQuerySchema`, with its spec. |

### Human comment (HUMAN_SPEC_APPROVAL) — check against the Logout code

| Point                                    | Spec v3                                                                                                       | Code / rule                                                                                                                                       | Result |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Delete the row first, revoke after commit | Step 3: `signOutSession()`, then `if (refreshToken !== null) await signOut(refreshToken)`                    | `app/api/auth/sign-out/route.ts` uses the same order; web-patterns §11 says "only after the commit"                                               | OK     |
| Row lock and token read                  | `signOutSession` → `deleteLockedSession` in one transaction                                                   | `lib/auth/session.ts` `signOutSession` returns the deleted row's refresh token or `null`                                                          | OK     |
| Cookies cleared on every path            | Session and banner cookies cleared in `finally`                                                               | `signOutSession` calls `clearBannerDismissed` and `clearSessionCookie` in `finally`                                                               | OK     |
| Revoke is best-effort                    | `204` for any revoke outcome; nothing shown                                                                   | `lib/api/sign-out.ts` `signOut` returns `void` and never throws, retries or logs; it is anonymous and the body carries only `refreshToken`         | OK     |
| No row, or storage error                 | No revoke; answer `204`                                                                                       | Logout answers `500` here. The spec departs from Logout on purpose and says why: the reset has already committed, so failure is not reported. AC-7 states this explicitly | OK     |
| Confirm failure                          | Session untouched; neither function called                                                                    | AC-2 ("a failed update never ends the local session"), AC-7, "Session effects" and the test hints all agree                                       | OK     |
| A is B                                   | The revoke hits an already-revoked token, and its answer is ignored                                            | US-01-10-api revokes all of the user's sessions in the confirm transaction (RESET-03; api spec, revoke-open step)                                  | OK     |
| C1 deviation                             | AC-7 cites the human decision as superseding "no NestJS call". `clarification.md` is not edited                | Human decision, as the task instructs; not a defect                                                                                                | OK     |

### New findings (v3)

None.

## Checked

- Coverage: OK. Story AC-1…AC-5 map to spec AC-1…AC-6. The human decision is covered by AC-7. C1 (as amended), C2 and every Q3 / Spec-checklist item are present.
- Testability: OK. AC-7 can be observed through mocks (the call order, the token passed, and no call on null/throw/non-`204`), and the test hints list each case. AC-2 and AC-7 do not overlap.
- Faithfulness: OK. The revoke follows RESET-03 ("revokes all active sessions … and NestJS refresh credentials") and the human decision. Nothing contradicts BRD → epic → PRD.
- Boundaries: OK. The spec reuses the server-only Logout pair (`signOutSession`, `lib/api/sign-out.ts`) unchanged. The refresh token never leaves the route handler, session state changes only in an `app/api` handler wrapped in `withSameOrigin` (web-patterns §11), and the `bff` schema is touched only through `lib/auth`.
- Security: OK. No token, password or refresh token appears in a URL, log, body or browser response. The revoke happens only after the local delete commits (fail closed). Cookies are cleared on every `204` path.
- Contract: OK. The confirm endpoint, its fields and its answers match US-01-10-api (APPROVED, DONE), and `/api/v1/auth/sign-out` is the existing Logout contract. The vector sets exist in `@archipelago/shared`.
- Design (web): OK. Nothing changed since v2: the mockup panels and corrections, all UI states, and `en` + `uk` for every key.
- Conventions: OK. No new project-wide convention. The confirm route's session behaviour is listed under items to promote at HUMAN_ACCEPTANCE.
- Size and quality: OK. The revoke adds two existing calls and no new file. The `SignedOutNotice` → `LoginNotice` rename and the schema renames are small and scoped.
- Risk: OK. `risk: high` matches `story_rules.risk.high_when` (sessions, cookies, the BFF token boundary, and now a NestJS revoke), so HUMAN_PLAN_APPROVAL is mandatory.
- Inputs: all present. Every project-document pin matches `git log -1 --abbrev=12`, `decisions.md` is v29, and the dependency spec is v1 APPROVED.
