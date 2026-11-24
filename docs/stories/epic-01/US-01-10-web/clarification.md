---
artifact_type: clarification
story: US-01-10-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-23T16:30:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/stories/epic-01/US-01-10-api/spec.md, version: 1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 56491240d762 }
---

# US-01-10-web — Clarification

## Hypothesis

A public `/<locale>/reset-password?token=…` page shows New Password + Confirm Password with the
shared checklist, posts through a thin BFF route to `POST /api/v1/auth/password-reset/confirm`,
and on `204` sends the user to Login with a "password updated" notice; the open questions are what
happens to a visitor who already has a session, and how the mockup's result cards map onto the
form.

## Questions

### Q1 [navigation] — A signed-in visitor opens the reset link

- **Status:** answered
- **Question:** Is `/reset-password` usable with a session cookie (public, not an auth path), with
  the BFF route ending the local session on `204`; or does it redirect to the Dashboard like
  `/forgot-password`?
- **Why it matters:** A redirect makes the emailed link unusable while signed in. Without ending
  the local session, the `204` → Login redirect bounces to Dashboard (`AUTH_PATHS`) on a session
  the api has already revoked (RESET-03).
- **Recommended:** Public, not in `AUTH_PATHS` (like `/verify-email`, `(public)` group); on `204`
  the BFF route deletes the local `bff.session` row and clears the cookie, so Login opens.
- **Answer:** "Дозволити, BFF завершує сесію (Recommended)"
- **Decision:** `/reset-password` is in `PUBLIC_PATHS` only (page in the `(public)` group); with
  a session cookie it renders normally. On `204` the BFF route deletes the local `bff.session`
  row (no NestJS call: the api already revoked it) and clears the cookie, then answers `204`.

### Q2 [states] — The "Updating your password…" card

- **Status:** answered
- **Question:** While the update runs, does the form stay visible with the button loading
  ("Updating…", fields locked), or does it switch to the mockup's separate "Updating your
  password…" card?
- **Why it matters:** UI-09 lists "updating"; story AC-4 says the button shows loading. A swap
  hides the fields if a `400` comes back.
- **Recommended:** Form stays; button loading "Updating…" with spinner (web-patterns §10a,
  sign-in / register precedent); no separate card.
- **Answer:** "Форма лишається, кнопка завантажується (Recommended)"
- **Decision:** During the request the form stays; the submit button shows a spinner and
  "Updating…" and is locked; the mockup's "Updating your password…" card is not used.

### Q3 [design] — Answered from the repo (inherited and settled)

- **Status:** answered-from-repo
- **Answer:**
  - API (US-01-10-api spec): `POST /api/v1/auth/password-reset/confirm` `{ token, password,
    passwordConfirmation }`, public; `204` empty; `400 validation_failed` with `fieldErrors`
    (`password`: BR-002 codes, `passwordConfirmation`: `matches_password`, `token`: bounds);
    `422 password_reset_link_expired`; `422 password_reset_link_invalid` (unknown, used,
    superseded, lost race); `500 internal_error`; no throttle (C1 of the api story), so no `429`.
  - There is no "check token" endpoint: expired / invalid is known only after a submit. A link
    with no `token` query value shows the invalid state at once, without a request.
  - Path `/<locale>/reset-password` (D-01-13, link built by US-01-09-api); added to
    `PUBLIC_PATHS`. `Referrer-Policy: no-referrer` on `/:locale/reset-password`, and the token
    is removed from the URL (`history.replaceState`) once an expired / invalid outcome is shown,
    as on `/verify-email` (web-patterns §2, US-01-06-web).
  - Success: Login opens with a success notice, not the mockup's success card; RESET-03 and
    RESET-AC-09 ("redirect to Login") win over the mockup (AGENTS.md §5.1). The notice follows
    the `signed-out` precedent: a flag in the Login query read through a Suspense-wrapped notice
    (web-patterns §11, US-01-05-web).
  - Expired / invalid: the mockup cards (clock icon "This reset link has expired." / broken-link
    icon "This reset link is invalid or has already been used.") replace the form, with Request
    New Link → `/<locale>/forgot-password` and Back to Login.
  - Password rules: Zod mirrors BR-002 / D-01-11, tests iterate `passwordVectors`,
    `passwordConfirmationVectors` and `passwordConfirmationPassword` (ADR-004); the
    `PasswordChecklist` and Show/Hide of registration are reused (PWD-03, UI-AC-01); errors at
    submit, cleared on edit (D-01-20, US-01-03-web C1).
  - Errors (D-01-20, web-patterns §7): field errors under the field; `500`, an unexpected answer
    or a network error is an error toast, fields kept, button enabled for retry (AC-4).
  - Submit once: synchronous `useRef` lock, button loading until the route changes (§10a).
- **Decision:** Taken as given unless the human vetoes.

## Decisions

- C1 (Q1): `/reset-password` is public and not an auth path; on `204` the BFF route ends the local
  session (row deleted, cookie cleared, no NestJS call) so Login opens.
- C2 (Q2): Updating = button loading on the visible form; no separate updating card.
- No new epic decision: both answers are local to this story.

## Assumptions

- None beyond the repo answers in Q3.

## Out of scope

- Any change to the API contract (US-01-10-api).
- Google-only specifics (US-01-17-api / later web story).
- The mockup's success card and updating card (Q3, C2).
- Checking the token before a submit (the api has no such endpoint).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(public)/reset-password/page.tsx`; `PUBLIC_PATHS` only; proxy test;
  `Referrer-Policy: no-referrer` in `next.config.ts` with its test.
- Components in `features/auth`: the form (New Password, Confirm Password, Show/Hide,
  `PasswordChecklist`) and the expired / invalid result view (mockup panels, content area only).
- Zod schema mirroring BR-002 / D-01-11 and exact confirmation; tests iterate `passwordVectors`,
  `passwordConfirmationVectors`, `passwordConfirmationPassword` (ADR-004).
- Query: `token` read through a Suspense-wrapped component from unawaited `searchParams`
  (web-patterns §6); missing / empty token → invalid view without a request; token removed from
  the URL once expired / invalid is shown.
- BFF `POST /api/auth/password-reset/confirm`: `withSameOrigin`, adapter in `lib/api` mapping
  `204`, `400 validation_failed` (fieldErrors per field), `422` expired / invalid, anything else →
  unexpected; on `204` deletes the local session row and clears the cookie if present; never logs
  the token or passwords.
- States: default, field errors (submit-time, cleared on edit, incl. server `fieldErrors`),
  loading ("Updating…", one request), expired, invalid, server / network error toast with fields
  kept and retry.
- Success: navigate to `/<locale>/login` with a flag; Login shows a success notice next to the
  `signed-out` one (`loginQuerySchema`).
- `en` + `uk` keys for every string; 360 px, keyboard, focus on the result heading after the view
  switch.

## Story changes

- AC-1 → Given `/<locale>/reset-password?token=…`, then the form shows New Password and Confirm
  Password (hidden, Show/Hide) with the password checklist; it accepts and rejects exactly the
  shared `password` and confirmation vector sets; field errors, including the server's
  `fieldErrors`, appear under the field at submit and clear when it is edited.
  _(RESET-AC-05, UI-08, UI-AC-01, D-01-20)_
- AC-2 → Given the server answers `204`, then Login opens with a password-updated notice and the
  user is not signed in; a visitor who had a session has it ended (cookie cleared).
  _(RESET-AC-09, RESET-03, UI-09, C1)_
- AC-3 → Given `password_reset_link_expired`, or `password_reset_link_invalid`, or no token in
  the link, then the matching expired or invalid view replaces the form with Request New Link
  (to Forgot Password) and Back to Login, and the token is removed from the URL.
  _(UI-09, RESET-AC-11)_
- AC-4 → Given the update is in progress, then the button shows loading ("Updating…") and submits
  once; given a server, unexpected or network error, then an error toast is shown, the fields are
  kept and the user can retry. _(RESET-AC-11, UI-AC-04, D-01-20, C2)_
- AC-5 (new) → Given `/<locale>/reset-password`, then it opens with or without a session and is
  served with `Referrer-Policy: no-referrer`; the BFF route maps the api answers per the BFF error
  format and never logs the token or passwords. _(D-01-13, C1, web-patterns §2)_
- UI line: add "the success and updating cards are not used (RESET-03, C2)".
