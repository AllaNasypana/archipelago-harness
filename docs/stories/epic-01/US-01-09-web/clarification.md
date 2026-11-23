---
artifact_type: clarification
story: US-01-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T13:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 28 }
  - { path: docs/stories/epic-01/US-01-09-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: a8b0ffeb452b }
---

# US-01-09-web — Clarification

## Hypothesis

A public `/<locale>/forgot-password` page posts the email through a thin BFF route to
`POST /api/v1/auth/password-reset`, then shows a neutral Check Your Inbox view whose Resend
follows the server's 60 s cooldown; the open questions are where Check Your Inbox lives and what
it shows, since no mockup draws it.

## Questions

### Q1 [navigation] — Where Check Your Inbox lives

- **Status:** answered
- **Question:** Is Check Your Inbox a state of `/forgot-password` (no URL change), or its own route?
- **Why it matters:** A route would need the email in the URL or in storage to resend (privacy,
  logs); a state is lost on reload. Decides routes, `PUBLIC_PATHS`, tests.
- **Recommended:** A client state of `/forgot-password`. The email never enters a URL; a reload
  or Back shows the empty form, which is a safe restart.
- **Answer:** "State of the page (Recommended)"
- **Decision:** Check Your Inbox is a client state of `/forgot-password`; the email stays in
  component state only, never in a URL or storage; reload shows the empty form.

### Q2 [copy] — What Check Your Inbox shows

- **Status:** answered
- **Question:** Does it echo the submitted email ("If an account exists for anna@example.com…")
  and offer "Use a different email"?
- **Why it matters:** Copy and states; echoing what the user typed reveals nothing (RESET-AC-01).
- **Recommended:** Yes to both, plus "The link expires in 30 minutes" and Back to Login.
- **Answer:** "Echo email + change link (Recommended)"
- **Decision:** Check Your Inbox shows "If an account exists for <email>, we've sent a reset link.
  It expires in 30 minutes.", Resend, "Use a different email" (back to the form with the email
  kept) and Back to Login. The same text for every email.

### Q3 [states] — Resend timing and result

- **Status:** answered
- **Question:** After a `204`, Resend is disabled with a 60 s countdown started on the client
  (BR-004's fixed value); a `429` restarts it from `Retry-After`; a successful Resend shows an
  `info` toast ("We sent a new link") and restarts the 60 s. Agree?
- **Why it matters:** RESET-AC-04, UI-07 "60-second cooldown, resend loading, error".
- **Recommended:** Yes; the server stays authoritative, the client countdown only mirrors it.
- **Answer:** "Yes (Recommended)"
- **Decision:** After `204`, Resend is disabled with "Resend (Ns)" counting down from 60; a `429`
  restarts it from `Retry-After` and shows the rate-limit toast; a `204` on Resend shows an `info`
  toast and restarts the 60 s; a server error shows an error toast and leaves Resend enabled.

### Q4 [navigation] — Signed-in user opens Forgot Password

- **Status:** answered
- **Question:** Redirect a signed-in user to the Dashboard (like Login / Register), or let them
  use the page?
- **Why it matters:** `AUTH_PATHS` membership, proxy test.
- **Recommended:** Redirect, like the other auth pages.
- **Answer:** "Redirect (Recommended)"
- **Decision:** `/forgot-password` joins `PUBLIC_PATHS` and `AUTH_PATHS`; with a session cookie the
  proxy redirects to `/<locale>/dashboard`.

### Q5 [design] — Answered from the repo (inherited and settled)

- **Status:** answered-from-repo
- **Answer:**
  - API contract (US-01-09-api spec): `POST /api/v1/auth/password-reset` `{ email, locale }`,
    public; `204` empty for any well-formed email; `400 validation_failed` with
    `fieldErrors.email`; `429 rate_limited` + `Retry-After` for cooldown or throttle, identical
    for known and unknown emails (D-01-33); `500 internal_error`. `X-Client-Ip` forwarded by the
    BFF (D-01-16).
  - Path `/<locale>/forgot-password` (D-01-13); added to `PUBLIC_PATHS` (US-01-01-web spec Out of
    scope names this story). The Login link already points there.
  - Email rule: Zod mirrors `EMAIL_PATTERN`, trim, ≤ 254 UTF-16 units, tested with
    `emailVectors` (D-01-11, ADR-004).
  - Errors (D-01-20, web-patterns §7): field error under the field, cleared when the field is
    edited; a server or unexpected error is a persistent error toast, not the inline alert the
    mockup draws; the email is kept. A `429` on submit toasts and puts the countdown on the
    disabled button ("Send Reset Link (42s)", web-patterns §10a).
  - Countdown text uses the compact "(42s)" form of sign-in, so no plural formatting is needed
    (backlog Open question "Locale-aware plural/number formatting" does not apply).
  - Submit: one request per press, loading label "Sending Reset Link…" with spinner
    (web-patterns §10a, mockup Loading panel).
  - Layout: auth layout, mail icon, title, subtitle, Email field, Send Reset Link, Back to Login
    (mockup `forgot-password-states.png`, content area only).
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- C1 (Q1): Check Your Inbox is a client state of `/forgot-password`; the email is never in a URL
  or storage.
- C2 (Q2): It echoes the typed email, says the link expires in 30 minutes, and offers Resend, "Use
  a different email" and Back to Login; same text for every email.
- C3 (Q3): Resend countdown from 60 s after `204`, from `Retry-After` after `429`; success shows an
  `info` toast.
- C4 (Q4): `/forgot-password` is public and an auth path (signed-in → Dashboard).
- No new epic decision: all answers are local to this story (D-01-33 already binds the contract).

## Assumptions

- None beyond the repo answers in Q5.

## Out of scope

- The Reset Password page and its result states (US-01-10-web).
- Any change to the API contract (US-01-09-api).
- Keeping Check Your Inbox across a reload (C1).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(auth)/forgot-password/page.tsx`; `PUBLIC_PATHS` + `AUTH_PATHS`; proxy test.
- Components in `features/auth`: the form and the Check Your Inbox view (one client component or
  two), mockup panels Default / Validation error / Loading; the Error (server) panel replaced by a
  toast (D-01-20).
- Zod schema: trim, `EMAIL_PATTERN`, ≤ 254 UTF-16 units; tests iterate `emailVectors`.
- BFF `POST /api/auth/password-reset`: `withSameOrigin`, no session, forwards `X-Client-Ip` and
  `locale`; adapter in `lib/api` mapping `204`, `400 validation_failed` (fieldErrors.email),
  `429 rate_limited` + `Retry-After`, anything else → unexpected; never logs the email.
- States: default, field error (cleared on edit), loading (spinner, "Sending Reset Link…", one
  request), submit `429` (toast + "Send Reset Link (Ns)" on the disabled button), server error
  toast with email kept, Check Your Inbox (echoed email, 30 min, Resend countdown, Resend
  loading, `info` toast, `429` restart, error toast), "Use a different email" back to the form.
- Countdown: constant `aria-label` while waiting (web-patterns §10a), "(Ns)" format.
- `en` + `uk` keys for every string; 360 px, keyboard, focus after the view switch (heading).

## Story changes

- AC-1 → Given a well-formed email is submitted and the server answers `204`, then the page shows
  Check Your Inbox with the same text for any email: the typed email, "expires in 30 minutes",
  Resend, "Use a different email" and Back to Login; the email never appears in the URL.
  _(RESET-AC-01, UI-06, UI-07, C1, C2)_
- AC-2 → Given an invalid email, then the inline error accepts and rejects exactly the shared
  `email` vector set and clears when the field is edited; given a server or unexpected error, then
  an error toast is shown and the email is kept; given `429`, then a toast is shown and the
  submit button counts down from `Retry-After`. _(UI-06, RESET-AC-11, D-01-20)_
- AC-3 → Given Check Your Inbox, then Resend is disabled with a countdown from 60 s (or from
  `Retry-After` after a `429`); when pressed it shows loading, and a `204` shows an `info` toast
  and restarts the 60 s. _(RESET-AC-04, UI-07, C3)_
- AC-4 unchanged.
- AC-5 (new) → Given `/<locale>/forgot-password`, then it is open without a session and a
  signed-in user is redirected to the Dashboard; the BFF route forwards the client IP and locale
  and maps the api answers per the BFF error format. _(D-01-13, D-01-16, C4)_
