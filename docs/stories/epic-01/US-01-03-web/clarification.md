---
artifact_type: clarification
story: US-01-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-19T07:10:27Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 22 }
  - { path: docs/stories/epic-01/US-01-03-api/spec.md, version: 2 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 8b515b92c709 }
---

# US-01-03-web — Clarification

## Hypothesis

A public `/<locale>/register` page whose form mirrors the US-01-03-api rules through the shared
vectors, posts through a new BFF route that forwards `X-Client-Ip` and turns the NestJS `201`
credentials into a BFF session, then opens Welcome; the hard parts are when errors show, how a
duplicate email and a post-commit session failure look, and what the success transition is.

## Questions

### Q1 [states] — When do field errors appear: as you type, or on submit?

- **Status:** answered
- **Question:** The story says "tells me what is wrong as I type" and AC-2 "inline messages appear
  before submit", but D-01-20 (and web-patterns §10a) settle that field errors are checked on
  submit, cleared as soon as the field is edited, and checked again only on the next submit.
  Which wins for the registration form?
- **Why it matters:** Decides the form's validation mode, the AC-2 wording and its tests.
- **Recommended:** Keep D-01-20 for field errors (submit-time, cleared on edit). The "as I type"
  feedback comes from the password checklist: each BR-002 rule shows met / not met live while
  typing (status, not an error). AC-2 is reworded accordingly.
- **Answer:** "D-01-20 + live checklist (Recommended)"
- **Decision:** C1 — Field errors follow D-01-20 (on submit, cleared on edit, an invalid form
  sends nothing). The password checklist (length 8–128, uppercase, lowercase, digit, special)
  updates live while typing as status, not as an error.

### Q2 [states] — Where the duplicate-email message appears

- **Status:** answered
- **Question:** NestJS answers `409 email_already_registered` without `fieldErrors`. D-01-20 says
  a code without fields is a toast, but the mockup (`registration-states.png`, "Duplicate email")
  draws it under the Email field with a "Log in" link. Which one?
- **Why it matters:** BFF mapping (field error vs code), AC-3 test, focus behavior.
- **Recommended:** Under the Email field with the Sign-in link (the BFF maps the `409` to
  `fieldErrors.email = ['email_already_registered']`), because the message is about that field
  and needs a link, which a toast handles badly.
- **Answer:** "Under Email + Sign in link (Recommended)"
- **Decision:** C2 — The BFF maps NestJS `409 email_already_registered` to a BFF `409` whose
  `fieldErrors.email` is `['email_already_registered']` (exact body for the spec). The form shows
  "This email is already registered" under Email with a Sign in link to `/<locale>/login` and
  focuses Email; no toast. This is not an exception to D-01-20: the failure reaches the form as a
  field error.

### Q3 [states] — Account created but session not established (AC-5)

- **Status:** answered
- **Question:** How should the page look when NestJS created the account but the BFF could not
  store the session?
- **Why it matters:** REG-03 / REG-AC-10: no second submit, a path to sign in.
- **Recommended:** Replace the form with a short panel: "Your account was created, but we
  couldn't sign you in. Please sign in." plus a Sign in button to `/<locale>/login`; the form is
  gone, so it cannot be submitted again.
- **Answer:** "Replace form with a panel (Recommended)"
- **Decision:** C3 — When NestJS answered `201` but the BFF could not establish the session
  (bad credentials body or a session-store error), the BFF answers a distinct code (name for the
  spec, e.g. `session_not_established`), and the page replaces the form with a panel: "Your account
  was created, but we couldn't sign you in. Please sign in." and a Sign in button to
  `/<locale>/login`. Nothing is resubmitted.

### Q4 [design] — Success transition

- **Status:** answered
- **Question:** The mockup's "Success (account created)" panel shows "Account Created!" with a
  "Continue to Welcome" button. AC-4 / REG-04 say Welcome opens. Show that intermediate panel, or
  go straight to Welcome?
- **Why it matters:** One extra screen and click, its copy, and the AC-4 test.
- **Recommended:** Straight to `/<locale>/welcome` (the button keeps its loading state until the
  route changes, web-patterns §10a); Welcome already greets the user.
- **Answer:** "Straight to Welcome (Recommended)"
- **Decision:** C4 — On success the page navigates to `/<locale>/welcome` (D-01-23: the only
  redirect that offers Welcome); the submit button stays loading until the route changes. The
  mockup's "Account Created!" panel is not built.

### Q5 [navigation] — Terms of Service and Privacy Policy links

- **Status:** answered
- **Question:** The consent text links Terms of Service and Privacy Policy, but those documents do
  not exist (BRD §13 "Deferred — owner: user (placeholder pages acceptable for dev)"). What do the
  links do?
- **Why it matters:** Whether this story adds placeholder pages or plain text.
- **Recommended:** Plain text without links in this story ("I agree to the Terms of Service and
  Privacy Policy"); the links are added when the documents exist. No placeholder pages.
- **Answer:** "Links to placeholder pages"
- **Decision:** C5 — The consent text links "Terms of Service" and "Privacy Policy" to two
  placeholder pages added by this story. Path, tab behavior and content: Q13.

### Q6 [scope] — The Next.js "uncached data during navigation" insight in `lib/auth/session.ts`

- **Status:** answered
- **Question:** The human reported a Next.js Instant insight at `apps/web/src/lib/auth/session.ts:39`
  (`lookupRow`, `findSessionByHash`). Is fixing it part of this story?
- **Why it matters:** Scope of this story vs a separate fix.
- **Recommended:** Not in this story (it predates it and concerns session lookup during
  navigation); handle it as a separate backlog story or fix.
- **Answer:** "Not here, separate item (Recommended)"
- **Decision:** C6 — Out of scope; handled as a separate backlog story or fix.

### Q7 [navigation] — Route and a signed-in visitor

- **Status:** answered-from-repo
- **Answer:** `/<locale>/register` (D-01-13). `/register` is already in `PUBLIC_PATHS` and
  `AUTH_PATHS` (`features/auth/constants.ts`), so the proxy sends a visitor with a session cookie
  to Dashboard (web-patterns §2). The "Sign in" link goes to `/<locale>/login`.
- **Decision:** Page at `(auth)/register`; no new proxy rule.

### Q8 [bff] — Client IP on the register call

- **Status:** answered-from-repo
- **Answer:** Registration is rate-limited (US-01-03-api AC-4). Web-patterns §11: a BFF call to a
  rate-limited endpoint sends `X-Client-Ip` from `clientIpFrom` and rebuilds the body from parsed
  fields. D-01-16 does not list US-01-03-web under Affects (US-01-03-api spec, Open points).
- **Decision:** The BFF register route forwards `X-Client-Ip`; D-01-16 Affects gains
  US-01-03-web.

### Q9 [bff] — Error codes from the api

- **Status:** answered-from-repo
- **Answer:** US-01-03-api spec "Request DTO" / "Errors": `400 validation_failed` with
  `fieldErrors` codes `is_string`, `min_length`, `max_length`, `control_characters`, `is_email`,
  `password_policy`, `matches_password`, `equals`; `409 email_already_registered`;
  `429 rate_limited` + `Retry-After`; `500 internal_error`. Zod messages are those codes
  (web-patterns §10a); lengths use `.refine(v => v.length …)` (UTF-16, D-01-11).
- **Decision:** The Zod schema uses exactly these codes and imports `fullNameVectors`,
  `emailVectors`, `passwordVectors`, `passwordConfirmationVectors` (+
  `passwordConfirmationPassword`) for its tests (ADR-004).

### Q10 [bff] — Timezone and locale sent with registration

- **Status:** answered-from-repo
- **Answer:** REG-05 and US-01-03-api AC-6: `timeZone` is optional and never a `400`; anything
  invalid falls back to `UTC` server-side. `locale` is the current UI locale (D-01-04).
- **Decision:** The client sends `Intl.DateTimeFormat().resolvedOptions().timeZone` and the
  current locale; no timezone field on the form.

### Q11 [states] — Rate limit and unexpected errors

- **Status:** answered-from-repo
- **Answer:** D-01-20 and web-patterns §7, §10a: `429` → toast without a number, countdown on the
  disabled submit button; unexpected / `5xx` / network → `errors.unexpected` toast; at most one
  error toast, a new one per failed attempt.
- **Decision:** Same as sign-in (`useRetryCountdown`, `showErrorToast`).

### Q12 [scope] — Google elements

- **Status:** answered-from-repo
- **Answer:** Story UI note: Google elements arrive with US-01-11-web.
- **Decision:** No Google button, divider or Google consent line here.

### Q13 [navigation] — Placeholder Terms and Privacy pages: where and how they open

- **Status:** answered
- **Question:** Follow-up to Q5. Do the links open the pages in a new tab or the same tab?
- **Why it matters:** In the same tab the visitor leaves the form and loses what they typed
  (nothing is stored); a new tab keeps the form.
- **Recommended:** New tab (`target="_blank" rel="noopener noreferrer"`, with a visually hidden
  "opens in a new tab" for screen readers). Pages at `/<locale>/terms` and `/<locale>/privacy`
  (D-01-13 style), public for everyone, signed in or not (`PUBLIC_PATHS`, not `AUTH_PATHS`), in
  the auth card layout, with a title and one localized line saying the document is being prepared.
  US-01-11-web's Google consent line links the same pages.
- **Answer:** "New tab, pages as described (Recommended)"
- **Decision:** D-01-28 — Placeholder pages `/<locale>/terms` and `/<locale>/privacy`, public for
  everyone (`PUBLIC_PATHS`, not `AUTH_PATHS`), in the auth card layout, each with a title and one
  localized line saying the document is being prepared. Consent links open them in a new tab
  (`target="_blank" rel="noopener noreferrer"` plus a visually hidden "opens in a new tab").
  US-01-11-web's Google consent line links the same pages.

## Decisions

- C1 (Q1): field errors per D-01-20 (submit-time, cleared on edit); the password checklist updates
  live while typing.
- C2 (Q2): duplicate email shown under the Email field with a Sign in link (BFF maps the `409` to
  an `email` field error); no toast.
- C3 (Q3): account created but no session → the form is replaced by a panel with a Sign in
  button; nothing is resubmitted.
- C4 (Q4): success navigates straight to `/<locale>/welcome`; no "Account Created!" panel.
- C5 (Q5): Terms of Service and Privacy Policy are links to placeholder pages added here.
- D-01-28 (Q13): placeholder `/<locale>/terms` and `/<locale>/privacy`, public, auth card layout,
  opened in a new tab; US-01-11-web links the same pages — recorded in the epic's decisions.md.
- D-01-16 (Q8): Affects gains US-01-03-web (the register call forwards `X-Client-Ip`) — recorded
  in the epic's decisions.md.

- C6 (Q6): the Next.js "uncached data during navigation" insight in `lib/auth/session.ts` is not
  part of this story.

## Assumptions

- A1: Copy follows `create-account.png` where it is not overridden: heading "Create your account",
  subtitle "Start your journey to a focused life", labels Full name / Email address / Password /
  Confirm password, "Create account", "Already have an account? Sign in". Ukrainian strings and the
  error texts per code are written in the spec; the human reviews them at HUMAN_SPEC_APPROVAL.
- A2: The checklist shows the five BR-002 rules (8–128 characters, uppercase, lowercase, digit,
  special character) with the D-01-11 semantics, computed by the same predicates as the Zod schema;
  it replaces the mockup's "6–15 characters…" hint (story UI note).
- A3: Show/Hide works independently on Password and Confirm password (`PasswordInput`, UI-AC-01).

## Out of scope

- Continue with Google on this page (US-01-11-web).
- The verification email (US-01-06-api / US-01-06-web).
- The "Account Created!" success panel of the mockup (C4).
- Real Terms of Service and Privacy Policy content (BRD §13, owner: user).
- The Next.js "uncached data during navigation" insight in `lib/auth/session.ts` (C6).

## Needs an ADR

- None.

## Spec checklist

- Route `(auth)/register/page.tsx` at `/<locale>/register`; metadata title; placeholder
  `/<locale>/terms` and `/<locale>/privacy` pages and their `PUBLIC_PATHS` entries (D-01-28).
- Form fields with `Field` + `Input` / `PasswordInput` (web-patterns §10a), consent checkbox with
  the two new-tab links, the live password checklist (A2), Sign in link.
- Zod schema mirroring US-01-03-api's rules and codes (`min_length`, `max_length`,
  `control_characters`, `is_email`, `password_policy`, `matches_password`, `equals`), UTF-16
  lengths via `.refine`, tested with `fullNameVectors`, `emailVectors`, `passwordVectors`,
  `passwordConfirmationVectors` / `passwordConfirmationPassword` (ADR-004).
- BFF route `POST /api/auth/register` (`withSameOrigin`): parse body, rebuild it from parsed fields,
  forward `X-Client-Ip` (`clientIpFrom`), `lib/api/register.ts` adapter (5 s timeout, `Result<T>`),
  map `400` field errors, `409` → `email` field error (C2), `429` with `Retry-After`, other →
  `unexpected`; on `201` create the BFF session like sign-in; a failure after `201` → the distinct
  code of C3.
- UI states: idle, submitting (button loading until navigation), field errors (C1), duplicate
  email (C2), `429` toast + countdown, unexpected toast, session-not-established panel (C3),
  success → `/<locale>/welcome` (C4).
- Payload: `timeZone` from `Intl.DateTimeFormat().resolvedOptions().timeZone`, `locale` = current
  locale (Q10).
- `en` and `uk` keys for every string, including `errors.email_already_registered`,
  `errors.control_characters`, `errors.is_email`, `errors.password_policy`,
  `errors.matches_password`, `errors.equals` and the placeholder pages.
- a11y: labels, checklist status not by colour alone, keyboard order, 360 px.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given a visitor on `/<locale>/register`, then the page shows Full Name, Email,
  Password and Confirm Password (hidden, Show/Hide), a Terms/Privacy consent checkbox whose Terms
  of Service and Privacy Policy links open the placeholder pages in a new tab, the full password
  checklist and a link to sign in. _(REG-AC-01, REG-AC-02, UI-01, UI-AC-01, D-01-28)_
- AC-2 changed to: Given invalid input, when the visitor submits, then nothing is sent and each
  failing field shows its error under it, accepting and rejecting exactly the shared vector sets
  for Full Name, email, password and confirmation, including a confirmation mismatch and missing
  consent; editing a field clears its error (D-01-20). While the password is typed, the checklist
  marks each BR-002 rule as met or not met. _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06, BR-002,
  D-01-11, D-01-20)_
- AC-3 changed to: Given the server answers "already registered", then "This email is already
  registered" is shown under the Email field with a link to sign in, and Email is focused.
  _(REG-AC-04, REG-02)_
- AC-4 changed to: Given success, then a BFF session is established and Welcome opens directly;
  the browser timezone and the current locale were sent with the registration, and the BFF
  forwarded `X-Client-Ip`. _(REG-AC-08, ONB-AC-01, ONB-AC-03, REG-05, D-01-04, D-01-16, D-01-23)_
- AC-5 changed to: Given the account was created but the session could not be established, then
  the form is replaced by a message offering sign-in, and the registration cannot be submitted
  again. _(REG-AC-10, REG-03)_
- Out of scope added: the "Account Created!" panel; real Terms/Privacy content; the Next.js
  navigation insight in `lib/auth/session.ts`.
