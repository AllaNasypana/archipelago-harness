---
artifact_type: specification_review
story: US-01-15-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T10:05:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-15-web/story.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-15-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 19 }
  - { path: docs/stories/epic-01/US-01-04-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 67528c7c4569 }
---

# US-01-15-web — Spec review

## Verdict

PASS. The blocking F1 is resolved by the human decision C6 / D-01-25 (cookie = cap + 7 days, a
cookie with no valid row goes to Session Expired `expired`), and spec v2 aligns AC-4, AC-5 and AC-7
with it. F2–F6 are resolved. What remains is non-blocking.

## Findings

### Previous findings (v1)

| #   | Status   | How spec v2 resolves it                                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | The owner chose option (b): clarification Q8 → C6, and decisions.md v19 D-01-25. Spec AC-4 sends both "NestJS refuses" and "cookie present, no valid row" to Session Expired with `reason`/`returnTo`. Only "no cookie" goes to Login. AC-7 sets `Max-Age` = cap + 604 800 s. `SessionLookup` `absent`/`ended`/`active` separates the cases. The clear-route int cases cover no row, past `expires_at` and a malformed cookie. Story v3 AC-3 matches. |
| F2  | resolved | Open points name the §11 change for HUMAN_SPEC_APPROVAL ("Approving the spec approves this change"). The §11 promote list now lists `renewSessionCredentials` and drops `replaceSessionCredentials`.                                                                                                                                                                                                                       |
| F3  | resolved | "Client import rule": `useSessionEndedRedirect` stays off the barrel. Client consumers inside `features/auth` import it directly. A consumer outside the feature is left to a later §8 proposal. The rule is in the §7 promote list.                                                                                                                                                                                      |
| F4  | resolved | `get-account.spec.ts` row: `Authorization: Bearer <new token>` after a renewal, and a `401` after a renewal with exactly one `fetch` and one `getLiveAccessToken`.                                                                                                                                                                                                                                                                    |
| F5  | resolved | AC-6: when the locked re-read finds the row missing or expired, there is no refresh and no save, and the local `session_expired` applies. `session.int-spec.ts` covers it.                                                                                                                                                                                                                                                     |
| F6  | resolved | `lockSessionRow` names `"bff"."session"` through an exported `BFF_DB_SCHEMA` (it exists, unexported, in `lib/db/database-config.ts`). `session-repository.int-spec.ts` proves the lock works with `search_path` set to `public` and that it serializes.                                                                                                                                                                                                 |

### New findings (v2)

| #   | Severity     | Area         | Spec location                                                        | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                                                                     |
| --- | ------------ | ------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F7  | non-blocking | Conventions  | Whole spec                                                           | Spec v2 is a re-entry (`feedback` lists spec-review v1). It has no **Feedback addressed** section (stage-contract "Before working" step 3). The F-references are scattered inline (F2–F6). F1, the only blocking finding, has no explicit mapping to C6.                                                                                                                                                                                    | Add the section: F1 → C6 / D-01-25 → AC-4, AC-5, AC-7, `SessionLookup`, clear-route cases. Then F2–F6 → where each is addressed.                                                                                                                        |
| F8  | non-blocking | Testability  | Tests → `get-account.spec.ts` / `live-access-token.spec.ts`; AC-3    | AC-3 says an outage ends nothing. A failure of the lock transaction itself is not shown to map to `unexpected` with the row and cookie kept. Examples: Prisma `maxWait` 5 s or `timeout` 15 s exceeded (pool exhaustion under many tabs), or a DB error. Today only `getAccount`'s outer `try/catch` would catch the throw. No test row asserts it.                                                                                       | State that a throw from `renewSessionCredentials` / `withLockedSession` is `unexpectedFailure` and ends nothing. Add one unit case, e.g. `getLiveAccessToken` or `renewSessionCredentials` rejects → `getAccount` returns `unexpected` with no `endSession`. |
| F9  | non-blocking | Faithfulness | Open points "Existing sessions"                                      | A session created before deploy keeps `Max-Age` = cap. Its absolute expiry still lands on Login, which deviates from FR-003 / UF-03 for up to 30 days. C6 does not cover this transitional case. The spec states it and does not re-issue cookies. It is low impact before the MVP release.                                                                                                                                                 | Name it at HUMAN_SPEC_APPROVAL as an accepted transitional deviation, together with the §11 pattern change.                                                                                                                                         |
| F10 | non-blocking | Coverage     | clarification.md Q8 (not the spec)                                   | Clarification Q8 still says `Status: open`, although it has an answer and decision C6, and the artifact is `APPROVED`. This is not a spec defect: the spec correctly relies on C6.                                                                                                                                                                                                                                                       | The orchestrator or story-clarifier should set Q8 to `answered` on the next touch. No spec change is needed.                                                                                                                                                         |

## Checked

- Coverage: OK (F10 is outside the spec). Story v3 AC-1…AC-4 map to spec AC-1…AC-7. C1–C6, Q5's §7 reading, D-01-24 and D-01-25 are reflected. Every clarification Spec-checklist item is traced, including the new C6 cookie-lifetime item.
- Testability: F8. The 30 000 / 29 999 ms boundary, the reason mapping, the `returnTo` reject vectors, the local-ended cases, the vanished-row race and the raw lock each have a test row.
- Faithfulness: F9. AC-4 now meets FR-003 AC-1/AC-2 and UF-03 for new sessions (C6). `session_missing` is limited to "no cookie" (D-01-25, ADR-008 lets stories add codes).
- Boundaries: OK. Dependency direction is `features → lib/api → lib/auth → lib/db`; renewal is injected, so `lib/auth` never imports `lib/api`. The shared files (`lib/utils/session-ended.ts`, the pure `features/auth/utils`) carry no `server-only`, and the hook avoids the barrel. Tokens stay in `bff.session`. Only the `bff` schema is touched, by an additive nullable migration reviewed per AGENTS.md §7. The §11 render-time write is flagged for approval. `requireSession` has no page callers left (grep), so leaving it unchanged loses no `returnTo`.
- Security: OK. The reason comes only from the server lookup and probe. `returnTo` must be an internal path with a locale prefix. The proxy overwrites `x-return-to` with `request:` headers, so it is never sent to the client. An arbitrary or empty cookie value at most ends a session that is already invalid. Cookies are cleared with `__Host-` attributes. Nothing new is logged. A cross-site GET to the clear route can only trigger a renewal, or end a session that is already ended.
- Contract: OK. `POST /api/v1/auth/refresh` (`RefreshSessionData`), its `200` shape, `401 session_invalid|session_expired`, the `400` → `unexpected` mapping, and `GET /account` `session_expired` all match US-01-04-api AC-1…AC-6. No mirrored form field, so no vector set.
- Design (web): OK. No UI and no new keys (`errors.unexpected` reused). The Session Expired copy belongs to US-01-04-web. The interim landing on Login, until `/session-expired` is in `PUBLIC_PATHS`, is stated. Cited Next docs (`proxy.md`, `skipProxyUrlNormalize.md`, `headers.md`, `redirect.md`) as verified in v1.
- Conventions: F7. The 5 s timeout (D-01-25), the 7-day cookie grace (C6) and `session_missing` (ADR-008) are all decided. The pattern changes (§2, §7, §11) are listed for promotion.
- Size and quality: OK. One BFF concern. It is larger than v1 because of C6, but it adds no speculative layer. Removing the unused `replaceSessionCredentials` / `updateSessionCredentials` is in scope.
- Risk: OK. `high` matches `story_rules.risk`: sessions, cookies, the BFF token boundary, and a `bff` migration.
