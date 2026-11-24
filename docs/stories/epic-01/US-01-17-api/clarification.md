---
artifact_type: clarification
story: US-01-17-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T20:31:18Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-17-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: a6b033101dbc }
---

# US-01-17-api — Clarification

## Hypothesis

US-01-16-api's Google sign-in refuses an unknown `sub` whose verified email already belongs to
an account (`GoogleSignInFailedError('account_exists')`); this story replaces that refusal with a
link inside the same transaction (identity row, email Verified, verification tokens invalidated,
and for an Unverified account the password removed and sessions revoked), then signs in. The
password-less sign-in and reset parts (AC-4, AC-5) already behave as required in code and need
tests.

## Questions

### Q1 [rules] — Notify the account owner when Google is linked

- **Status:** answered
- **Question:** When Google is linked to an existing account, is an email sent ("Google sign-in was
  added to your account"), or nothing?
- **Why it matters:** No requirement names such an email (GOOG-04, BR-033); US-01-10-api left out a
  "password changed" email for the same reason. An email means a new outbox event, template and
  `en`/`uk` copy.
- **Recommended:** No email: linking needs control of the verified Google account for that email
  (BRD §174), which is the same inbox; out of scope like US-01-10-api's.
- **Answer:** "Без листа (Recommended)"
- **Decision:** Linking sends no email and enqueues no outbox event.

### Q2 [rules] — Answered from the repo

- **Status:** answered-from-repo
- **Answer:**
  - Resolution (BR-033, UF-08 step 4): known `sub` → sign in (US-01-16-api); else an account with
    the same normalized email (D-01-15) and `email_verified = true` → link and sign in; else create
    (US-01-16-api). The link replaces US-01-16-api's `account_exists` refusal
    (`google-sign-in.ts`).
  - Link (GOOG-04, GOOG-AC-05): in the workflow's transaction, after locking the `users` row:
    insert the `external_identities` row (`email_at_link` = the Google email as stored for
    US-01-16-api), set `email_verified_at = now` if null, invalidate unused verification tokens,
    then sign in (`session_generation` bump + revoke open sessions, ADR-010) and return
    `isNewAccount: false`.
  - Unverified target (GOOG-AC-06): additionally `password_hash = null` before signing in; the
    generation bump already revokes every session and refresh credential.
  - A Verified target keeps its password (GOOG-04 removes it only for Unverified).
  - The account email is not changed by linking or by later Google email changes (GOOG-05); the
    account already linked to another Google `sub` (unique `(user_id, provider)`) → the generic
    failure (one Google identity per account, GOOG-05, AC-3).
  - Concurrency: the `users` row lock plus the unique `(provider, subject)` and `(user_id,
provider)` indexes; a racing loser gets the generic failure or signs in by `sub` (same rule as
    US-01-16-api AC-4).
  - Throttle: the `google_sign_in` client policy of US-01-16-api unchanged; a link is a success.
    Note carried from US-01-16-api acceptance (F9/F10): a success is **not counted** —
    `clearAfterSuccess` gives back its own reservation and keeps earlier failures (spec v4 AC-5,
    api-patterns §9). The wording "a success clears it" in US-01-16-api story AC-4 and
    clarification Q4/C4 is superseded by this; those artifacts are DONE and frozen.
  - Password-less accounts (GOOG-AC-11, 12): `SignIn` already answers `invalid_credentials` for
    `passwordHash = null` (`sign-in.ts`); Forgot Password is neutral for any account and
    `ConfirmPasswordReset` sets the first hash, leaving `external_identities` untouched
    (US-01-09-api, US-01-10-api). This story adds tests only, unless a gap appears.
  - Pending password-reset tokens of an Unverified account are left alone: they can only reach the
    verified inbox's owner (BR-005), who is the person linking.
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- C1 (Q1): No notification email on link.
- No new epic decision: everything else follows GOOG-04/05, BR-033 and US-01-16-api (Q2).

## Assumptions

- None beyond the repo answers in Q2.

## Out of scope

- Unlinking or managing connected accounts; linking a Google account whose email differs from the
  account email (epic §2 Out of scope).
- The BFF and UI (US-01-11-web); deletion re-authentication (EPIC-09).
- A "Google was linked" notification email (C1).

## Needs an ADR

- None (ADR-002 accepted).

## Spec checklist

- Change the `account_exists` branch of `GoogleSignIn` (US-01-16-api) into a link in the same Unit
  of Work: `users` row lock, insert `external_identities`, `email_verified_at` if null, invalidate
  unused verification tokens, `password_hash = null` for an Unverified target, sign-in session with
  generation bump; `isNewAccount: false`. No outbox event (C1).
- Generic failure when the account already has a Google identity, or on a lost race (Q2).
- No contract change: same endpoint, request, response and `401 google_sign_in_failed`; OpenAPI
  unchanged unless descriptions mention the refusal.
- Throttle unchanged: a link is a success, not counted (`clearAfterSuccess`).
- Logging: `userId` only; a `reason`-free success; never tokens or code.
- Tests: unit (resolution order, Unverified vs Verified target), int (link atomicity, password
  removed and sessions refused for Unverified, verification tokens invalidated, email kept, second
  Google `sub` for a linked account refused, concurrency), e2e (link through the HTTP flow,
  password sign-in `invalid_credentials` for a password-less account, Forgot Password + confirm sets
  the first password and the Google identity stays).

## Story changes

- Notes: replace "Flow per ADR-002 (D-01-08)." with "Flow per ADR-002 (D-01-08); replaces
  US-01-16-api's `account_exists` refusal with the link; no email on link (C1). AC-4 and AC-5 are
  existing behaviour, covered by tests here."
- AC-1…AC-5 unchanged.
