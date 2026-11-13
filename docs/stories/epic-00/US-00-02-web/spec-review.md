---
artifact_type: specification_review
story: US-00-02-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T09:30:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-02-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-02-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 7 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: e417318873ab }
---

# US-00-02-web — Spec review

## Verdict

PASS: spec v2 meets story v3 AC-4 as narrowed by clarification C7, which resolves the only blocking
finding (F1). All v1 non-blocking findings are addressed. Two new non-blocking notes are for the
promotion at acceptance.

## Findings

Previous version (v1) findings:

| #   | Severity     | Status   | How spec v2 resolves it                                                                                                                                                                                                                            |
| --- | ------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | Clarification Q9/C7 narrowed story AC-4 (story v3) to `app/api` route handlers and added the rule that session or account state never changes in a Server Action. Spec AC-4, the API table, Same-origin guard and Out of scope all match it, and `setLocaleCookie` stays unchanged. |
| F2  | non-blocking | resolved | The ACs are regrouped under the 5 story ACs. The error cases are split out as AC-1b and AC-3c.                                                                                                                                                                         |
| F3  | non-blocking | resolved | AC-2 says the protection is structural and hands the RSC payload check to the first story that renders session data.                                                                                                                                                     |
| F4  | non-blocking | resolved | All signatures in the API table now return `Promise<…>`.                                                                                                                                                                                       |
| F5  | non-blocking | resolved | The "every handler is wrapped" rule moved to the promotion note. AC-4 is tested with a stub handler.                                                                                                                                                         |
| F6  | non-blocking | resolved | The `lib/auth` → `features/auth` constants dependency stays, and its reason is stated (`proxy.ts` cannot import `server-only` modules).                                                                                                                  |
| F7  | non-blocking | resolved | The `now` default parameter is linked to ADR-006 and marked for promotion.                                                                                                                                                                        |

New findings (v2):

| #   | Severity     | Area                 | Spec location                                    | Finding                                                                                                                                                                                                                                                                                                                                                                                                  | Fix                                                                                                                                                                                                       |
| --- | ------------ | -------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8  | non-blocking | Faithfulness / Security | Route `app/api/session/clear/route.ts`; AC-3d | C7 says any change of session state goes through a guarded mutating handler. The clear route is an unguarded `GET` that deletes a row. The spec's reasoning holds: a valid session is never ended (it redirects to the dashboard), and only already-dead rows and cookies are removed. Story AC-3 needs this route, because Server Components cannot delete cookies (`cookies.md`). It is still a written exception to the C7 rule. | At acceptance, state the exception in the promoted web-patterns rule: GET routes may clear only a cookie and row that are already invalid, never a valid session. This keeps later stories from widening it. |
| F9  | non-blocking | Boundaries           | Route `src/proxy.ts` (`PUBLIC_PATHS`)            | web-patterns §2 says redirect on a "`(protected)` route". The spec instead treats every path outside `PUBLIC_PATHS = ['/', '/login', '/register']` as protected (fail closed). `proxy.ts` cannot see route groups, so the allowlist is the workable form. But §2's wording and the planned auth pages (`/forgot-password`, `/reset-password`, `/verify-email`, `/session-expired`, D-01-13) now depend on each owning story adding itself to `PUBLIC_PATHS`. | Update the §2 wording at acceptance ("public allowlist in `features/auth`; a new public page adds itself"). No spec change needed.                                                                      |

## Checked

- Coverage: OK. Story AC-1 to AC-5, clarification C1–C7, D-01-13, A1–A3 and every Spec-checklist
  item (schema/migration, store API, fail-closed lookup, guard inputs, error body, proxy
  protection rule, AC-2 proof, config fail-fast, test levels) are present.
- Testability: OK. Each lettered sub-AC is observable on its own, with exact attributes, status
  codes, bodies and redirect targets. The Test levels table maps every AC.
- Faithfulness: F8. Nothing else is added beyond story, C-decisions or rule IDs. SES-02 30-day cap
  and no deadline change on rotation (AC-1c), SES-05, SES-AC-04 and NFR-001/004 are met. SES-04's
  Session Expired screen is correctly left to US-01-04-web.
- Boundaries: F9. Otherwise OK: `bff` schema as `bff_user` only, and `lib/auth`/`lib/db` are
  `server-only`. `proxy.ts` only checks that the cookie exists, and its matcher still excludes
  `api`, so the clear route is not caught by the redirects. The error body follows web-patterns
  §7, file roles follow §8, and web holds no business rules.
- Security: F8. Otherwise OK: a 256-bit CSPRNG identifier with only its hash stored. The cookie is
  `__Host-` with `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/` and no `Domain`. The old row is
  deleted on create (no fixation). Lookup fails closed, DB errors are never treated as signed in,
  and a malformed cookie triggers no query. The `Origin` check uses exact equality and rejects a
  missing or `null` value. `locale` is allowlisted (no open redirect). Nothing is logged, and
  config errors never echo values.
- Contract: OK. No `dependency_spec`, no NestJS call and no mirrored form field, so no vector set
  is needed.
- Design (web): OK. There is no UI, mockup or new string. `origin_not_allowed` becomes an
  `errors.*` key once a UI shows it (web-patterns §7, §10).
- Conventions: OK. IDs follow ADR-005/C3 and timestamps ADR-006. Logging is deferred per ADR-007.
  The cited Next.js docs exist under `apps/web/node_modules/next/dist/docs/01-app/` and back the
  claims (`serverActions.md` lets no-`Origin` requests through, `cookies.md` restricts `.delete`,
  `redirect.md` gives 307 and says to call it outside `try`, plus `instrumentation.md` and
  `proxy.md`).
- Size and quality: OK. There are 5 story ACs with lettered cases and no speculative layers.
  Open points (test DB, packages, `server-only` under Vitest, build-time config,
  `Secure` on localhost) are correctly left to PLANNING.
- Risk: OK. `risk: high` matches `story_rules.risk.high_when` (sessions, cookies, the BFF token
  boundary and the first `bff` migration).
