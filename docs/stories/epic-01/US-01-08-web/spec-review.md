---
artifact_type: specification_review
story: US-01-08-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T09:53:28Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 27 }
  - { path: docs/stories/epic-01/US-01-14-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: d4d1abdbf8f9 }
---

# US-01-08-web — Spec review

## Verdict

PASS — spec v2 applies all four points of the human's HUMAN_SPEC_APPROVAL comment (risk `high`,
focus after `409`, `aria-disabled:opacity-50`, hint copy) consistently across ACs, design, strings,
accessibility and the test list, and introduces no new blocking issue.

## Findings

Previous version (v1) had no blocking findings. Status of its non-blocking findings against v2:

| #  | v1 finding                      | Status in v2                                                                                                                                                                                                                                                                                         |
| -- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 | Focus lost on `409` refresh     | resolved — AC-2, Form → `handleResend`/Focus, UI states, Accessibility: focus moves to the Email card `h2` (`id={ACCOUNT_EMAIL_HEADING_ID}`, `tabIndex={-1}`) before `router.refresh()`; the `h2` renders at the same place in every `AccountEmail` state (incl. load error), so React keeps the node. Test list includes it. |
| F2 | Risk `normal` vs `high_when`    | resolved — front matter and Summary state `risk: high` (human decision); matches `story_rules.risk.high_when` (session token sent, `endSession()` possible).                                                                                                                                          |
| F3 | `opacity-60` vs §10a            | resolved — `aria-disabled:pointer-events-none aria-disabled:opacity-50`, citing web-patterns §10a (matches `log-out-button.tsx`); class asserted in the test list.                                                                                                                                  |
| F4 | Hint promised a rate            | resolved — `account.resend.hint` en "You can resend in 60 seconds." / uk "Надіслати повторно можна через 60 секунд."; Design corrections and Open point 4 record it as the human-approved copy.                                                                                                       |
| F5 | Story size at the upper edge    | still applies (non-blocking, unchanged by v2) — carried as F6 below.                                                                                                                                                                                                                                 |

New findings for v2:

| #  | Severity     | Area    | Spec location           | Finding                                                                                                                                                                                                           | Fix                                                                                       |
| -- | ------------ | ------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| F6 | non-blocking | Size    | AC-6; Components; Open point 6 | Unchanged from v1 F5: 6 spec ACs, a new `info` toast tone and edits to DONE code of US-01-06-web / US-01-07-web / `get-account`/`require-account`. Still one feature folder; at the upper edge of one sitting. | No spec change; the plan keeps the DONE-story edits to AC-5 and the `email` field only. |
| F7 | non-blocking | Quality | Front matter            | `updated_at: 2026-11-23T10:00:00Z` is later than this review's clock time (09:53:28Z); `artifact-schema.md` requires the runtime clock.                                                                           | Next spec revision takes `updated_at` from the clock. No re-run needed for this alone.  |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 → spec AC-1…AC-5 (+ AC-6 for the BFF route, from C6); C1–C7 and A1–A4 applied; every Spec-checklist item mapped in "Spec checklist coverage"; the human gate comment is fully reflected (see F1–F4 above).
- **Testability:** OK. Each outcome is observable alone; the new `409` focus target is concrete (`ACCOUNT_EMAIL_HEADING_ID`) and listed in the tests the plan must cover.
- **Faithfulness:** OK. Rule IDs EV-04/05/06/07, EV-AC-06/09/12, UI-13, FR-011, NFR-005, D-01-06/16/18/20/24/25/32 consistent; hint copy now matches the mockup and the human's decision; FR-011 Google part stays out of scope (D-01-08).
- **Boundaries:** OK. `withSameOrigin` route under `app/api`, `server-only` adapter in `lib/api`, token only via `getLiveAccessToken`, 5 s timeout (D-01-25), body rebuilt from a parsed schema, `X-Client-Ip` via `clientIpFrom` (D-01-16), errors mapped by `code` in `apiFailure` (§7), §8 file roles respected; reused helpers (`sessionFailureResponse`, `useRetryCountdown`, `useErrorToast`, `showErrorToast`, `parseRetryAfter`, `useSessionEndedRedirect`, `clientIpFrom`, `requireAccount`, `getAccount`) verified to exist in `apps/web/src`; no `bff` schema change.
- **Security:** OK. CSRF via `withSameOrigin`; no token reaches the client; no raw browser body or `X-Client-Ip` forwarded; adapter never logs; ended session → `endSession()` before `401`; no new cookie.
- **Contract:** OK. Endpoint, `RequestVerificationEmailData`/`Dto`, `AccountResponseDto.email`, statuses `204`/`401`/`409 email_already_verified`/`429 rate_limited` + `Retry-After` match US-01-14-api "Errors"; no shared vectors needed (no mirrored validation rule).
- **Design (web):** OK. Panel 4 of `email-verification.png` + content area of `account-settings-profile.png`; corrections D5, A9, no tabs, "Unverified" wording, Go to Account instead of Send New Link (EV-07); app shell unchanged; all UI states listed; `en` + `uk` for all 18 keys; Next.js docs cited (`page.md`, `route.md`, `use-router.md`, `refresh.md`, `generate-metadata.md`) exist under `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`.
- **Conventions:** OK. Button styling now follows §10a; `info` toast tone and the "notice before refresh uses `showErrorToast` directly" rule are flagged for promotion at HUMAN_ACCEPTANCE (Open point 1); no plural ADR needed (C5).
- **Size and quality:** OK, F6 noted; F7 metadata only.
- **Risk:** OK. `risk: high` matches `story_rules.risk.high_when`; the orchestrator raises `story.risk` (story.md front matter still reads `normal`, which the orchestrator owns).
