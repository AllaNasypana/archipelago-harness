---
artifact_type: specification_review
story: US-01-07-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-22T21:04:15Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-07-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 26 }
  - { path: docs/stories/epic-01/US-01-13-api/spec.md, version: 1 }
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
  - { path: apps/web/docs/web-patterns.md, commit: bdfa978c62d1 }
---

# US-01-07-web — Spec review

# US-01-07-web — Spec review

## Verdict

PASS — spec v2 resolves both blocking findings of v1 (F1 `absent`/`ended` through
`sessionFailureResponse`, F2 `risk: high`) and its v1 notes F3–F6; only non-blocking points remain
for the plan.

## Previous findings (v1)

| #   | Severity     | Status   | Where checked in spec v2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | AC-6, BFF and data → Route: `getSessionState()` (state only, built on `lookupRow`, no credential) → `absent` → `session_missing`, `ended` → `session_expired`, both via `sessionFailureResponse` (runs `endSession()`, which also clears the dismissal cookie). AC-7 and the client-call row hand both codes to `useSessionEndedRedirect`, which already handles them (`use-session-ended-redirect.ts`). Failures move to `lib/api/errors.ts`, so codes stay mapped in one place (web-patterns §7). Route test row covers both. |
| F2  | blocking     | resolved | Front matter `risk: high`; Summary names the `high_when` clause (sessions, cookies).                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| F3  | non-blocking | resolved | Open points lists the `lib/auth/constants.ts` deviation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| F4  | non-blocking | resolved | `use-unverified-banner.ts` uses `useErrorToast()` (`show` / `clear`).                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| F5  | non-blocking | resolved | Route and Design: gate is the last child after the subtitle.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| F6  | non-blocking | resolved | AC-2 names cookie (fresh render) vs. preserved client state (Back/Forward); test rows split.                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Findings

| #   | Severity     | Area        | Spec location                                                 | Finding                                                                                                                                                                                                                                                                                                                                                     | Fix                                                                                                                                                                                                                                                     |
| --- | ------------ | ----------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F7  | non-blocking | Design      | Design → Markup ("foreground on `primary-soft`, no new pair") | web-patterns §9: "`src/styles/theme.spec.ts` asserts the values and every used pair". `foreground` text (`section-title` and the body text) on `primary-soft` is a new text pair; `theme.spec.ts` lists `primary`/`primary-soft` and `ring`/`primary-soft` but not `foreground`/`primary-soft`. Only the decorative icon is exempt (§9 `status-icon` note). | Plan adds `['foreground', 'primary-soft', 4.5]` to the pair table in `theme.spec.ts` (#111827 on #fff1ea passes easily) and to the test matrix.                                                                                                         |
| F8  | non-blocking | Testability | Tests → unit `session.spec.ts`                                | AGENTS.md §6: session lifecycle changes require integration tests. The spec changes `createSession`, `endSession`, `signOutSession` and adds `getSessionState` over the real row lookup, but lists unit tests only; `lib/auth/session.int-spec.ts` already has `createSession`, `endSession`, `signOutSession` and `getSession` integration suites.         | Plan extends `session.int-spec.ts`: each of the three clears the dismissal cookie, and `getSessionState` returns `absent` / `ended` (lapsed and deleted row) / `active` against the database.                                                           |
| F9  | non-blocking | Boundaries  | Components → `unverified-banner-gate.tsx`                     | The gate carries the show/hide decision inline (`account?.emailVerified === false && !isBannerDismissed(…)`). The precedent `VerifyEmailGate` delegates its decision to a util (`readVerifyViewer`), and web-patterns §8 puts logic in role-named files tested without rendering.                                                                           | Optional: planner may move the decision into a pure `utils/` function (e.g. account + dismissed → boolean) with its own unit test; the gate test then covers wiring only.                                                                               |
| F10 | non-blocking | Conventions | Components → `require-account.ts`; front matter               | web-patterns §11 states `requireAccount` "returns `{ fullName }` on success"; the spec widens it to `{ fullName, emailVerified }`. Also `story.md` v2 still says `risk: normal` while the spec (and workflow state) are `high`.                                                                                                                             | Update the §11 sentence and record the dismissal-cookie rule (owner `lib/auth/unverified-banner-cookie.ts`, cleared by `createSession`/`endSession`/`signOutSession`) at HUMAN_ACCEPTANCE (AGENTS.md §8 promotion). Orchestrator aligns the story risk. |

## Checked

- Coverage: OK — story AC-1…AC-4 → spec AC-1…AC-4; C1, D-01-31 (AC-2, AC-5, AC-6), C3 (Out of scope), C4 (AC-3), A1 (Strings), A2 (Out of scope) and every Spec-checklist item are present.
- Testability: OK — each AC is observable; errors (AC-6 403/401/401/500, AC-7) have their own AC; F8 for test level.
- Faithfulness: OK — nothing beyond EV-05, EV-AC-08, UI-12, FR-005, NFR-005/006/007 and D-01-31; clearing in `createSession` follows D-01-31 "a new sign-in counts as a new session".
- Boundaries: OK, F9 — `getSessionState` exposes no row or credential (web-patterns §11); cookie owned in `lib` (§8); session state changed only in an `app/api` route with `withSameOrigin` (§11); one request-cached `requireAccount` (no second NestJS call); client imports by direct path (§7); `mutationFn` never rejects; no `bff` schema change. Proxy matcher excludes `/api`, so the route is not redirected.
- Security: OK — same-origin (CSRF), `HttpOnly`, `SameSite=Lax`, `Secure` in production, live session required to set, ended/absent session cleared before the `401`, no log, cookie carries no secret or personal data.
- Contract: OK — only `GET /api/v1/account`; `emailVerified: boolean` is in US-01-13-api spec v1 (AC-1, AC-3, DTO table) and already mapped by `lib/api/get-account.ts`. No mirrored form field, so no vector set.
- Design (web): OK, F7 — mockup panel 3 and correction C1 applied; app shell untouched; every UI state listed; `en` + `uk` for all three new keys; D-01-18 terms ("акаунт"); `Button` `ghost`/`icon` (`size-9`) exists.
- Conventions: OK, F10 — no new project-wide convention needing an ADR.
- Size and quality: OK — small single-layer web story.
- Risk: OK — spec `risk: high` matches `story_rules.risk.high_when` (sessions, cookies) and the orchestrator's risk.
