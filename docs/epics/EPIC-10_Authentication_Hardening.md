# EPIC-10 — Authentication Hardening (EPIC-01 follow-ups)

**Product:** Archipelago  
**Mockups:** none — this epic adds no screen  
**Status:** **Proposed (2026-11-25)** — written from the review of the delivered EPIC-01. The product questions of §6 were answered by the owner on 2026-11-25 (BRD D25, D26, D28) and 2026-12-21 (BRD D54, D63, D64); the epic as a whole is approved at its backlog gate (`/so:epic`)  
**Language:** English  
**Scope:** MVP, before the first production deploy  
**Related epics:** EPIC-01 Authentication and User Onboarding (origin), EPIC-02 Projects (receives D-01-35, D-01-37), EPIC-09 Settings & Localization, EPIC-11 Release Readiness (builds the production infrastructure this epic states requirements for)  
**Numbering:** EPIC-09 is reserved for Settings & Localization (BRD §3.1), so this epic is EPIC-10. The number says nothing about order: see §8.

## 1. Purpose and outcome

EPIC-01 is delivered and merged ([epic review v4](../stories/epic-01/epic-review.md), verdict PASS). Its review, and a later reading of the epic against the code, left items that no epic owns: gaps a production authentication service is expected to close, checks nobody has run, small defects the review accepted for later, and deploy prerequisites that exist only as review notes.

This epic gives each of them an owner and an acceptance criterion. It changes **no approved EPIC-01 business rule**. Where a best practice would add or change product behaviour, the owner was asked (§6): one addition was approved — security notification emails (BRD FR-048, D25) — and it is delivered here, not by reopening EPIC-01.

Outcome: the authentication delivered by EPIC-01 can be deployed to production with its known risks closed or explicitly accepted, and the later epics inherit a checked foundation.

## 2. Scope

### Included

- Baseline security response headers for the web application.
- Bounded retention of expired authentication data.
- Liveness and readiness endpoints for both applications.
- Rate limiting of the Google sign-in start.
- Security notification emails for a password changed by reset and for a linked Google identity (BRD FR-048).
- The small code defects recorded by the EPIC-01 review (F9, F10, F12, F13).
- Integration and e2e tests in CI.
- A production runbook holding the EPIC-01 deploy prerequisites (D-01-36, F7, environment, SMTP, Google OAuth client, client-IP trust).
- The manual verification the EPIC-01 review lists as "not verified by any run".
- Keyboard accessibility of the screens EPIC-01 delivered (BRD NFR-005, D39).

### Excluded

- Work EPIC-01 already handed to another epic: the server-only auth entry and Suspense session reads (D-01-35, D-01-37 → EPIC-02), the onboarding steps (D-01-01 → EPIC-06), the Dashboard after onboarding (D-01-02 → EPIC-07), the Account page parts (GOOG-08, UI-20 → EPIC-09).
- New authentication features: MFA, Remember Me, other social providers, connected-account management (BRD §3.2).
- The production infrastructure itself (images, Compose file, Caddy configuration, backups): this epic records what EPIC-01 requires of it; EPIC-11 builds it.
- The notification email for a password changed on the Account page (FR-010): the page is EPIC-09's, and so is sending that email (FR-048, EPIC-09 SET-18). The "Your password was changed" template is one for both epics (HARD-10).
- Rewriting history for the commit findings F3 and F8, which the owner accepted at the epic gate.

## 3. Findings and requirements

Each requirement names its source and the current state, checked on `dev` @ `33d8300` on 2026-11-25; a _Now_ statement that later work changed says so with its date. Layer: `api`, `web`, or `ops` (CI, runbook, manual check — see §8).

### 3.1 Security hardening

**HARD-01 — Baseline security headers** · `web`  
_Source:_ EPIC-01 §7.1, §7.8; AGENTS.md §7 (cookie-based BFF routes account for XSS).  
_Now:_ `apps/web/next.config.ts` sets only `Referrer-Policy: no-referrer` on `/:locale/verify-email` and `/:locale/reset-password`. No response carries a Content Security Policy, `X-Content-Type-Options`, a framing restriction or HSTS.  
_Requirement:_ every HTML response carries a Content Security Policy that blocks inline script not issued by the application and forbids framing (`frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, and a default `Referrer-Policy` no weaker than `strict-origin-when-cross-origin`; the two token pages keep `no-referrer`. Production responses carry `Strict-Transport-Security`. Whether a header is set by Next.js or by Caddy is a technical-design choice; the runbook (HARD-08) records the split.

**HARD-02 — Retention of expired authentication data** · `api`, `web`  
_Source:_ BRD NFR-011 (data kept only as long as needed), NFR-004; EPIC-01 §7.3, §7.6.  
_Now:_ only `app.throttle_counters` and `bff.google_auth_flow` are cleaned. Rows of `bff.session` are deleted on sign-out or replacement, never on expiry. Expired or revoked `app.auth_sessions`, consumed, invalidated or expired `app.email_verification_tokens` and `app.password_reset_tokens`, and delivered `app.outbox_events` are kept forever.  
_Requirement:_ a row of these tables that can no longer be used is deleted **30 days** after it stopped being usable (BRD NFR-011, D26). Deletion never removes a row a rule still reads: an open session, an unused unexpired token, an undelivered or retrying outbox event, a token the 60-second cooldown still counts from. The mechanism (opportunistic, as `AttemptThrottle.deleteExpired` does, or scheduled) is a technical-design choice; a scheduler dependency is decided in the story plan (AGENTS.md §5).

**HARD-03 — Liveness and readiness** · `api`, `web`  
_Source:_ BRD NFR-010 (availability, operations); AGENTS.md §2 (Docker Compose + Caddy in production).  
_Now:_ neither application exposes a health endpoint, so Compose and Caddy cannot tell a started process from one that can serve.  
_Requirement:_ each application answers an unauthenticated liveness check, and a readiness check that fails while its own database schema is unreachable (`app` for the API, `bff` for the web). The answers carry a status only — no version, configuration, hostname or error text. The endpoints are not rate-limited by the sign-in policies and are excluded from the generated API client unless the design needs them there.

**HARD-04 — Rate limit on the Google sign-in start** · `web` (and `api` if the limit is kept there)  
_Source:_ EPIC-01 GOOG-06 ("Rate limiting also applies to the Google callback"), §7.5; epic review v4, accepted residual risk "Google `start` is unthrottled".  
_Now:_ `GET /api/auth/google/start` is not limited, and every call stores a `bff.google_auth_flow` row and a flow cookie.  
_Requirement:_ starting the Google flow is limited per client, with the same client identity as the other limits (D-01-16). The limit uses the existing `GOOGLE_SIGN_IN_*` values: 10 free starts per client, then a wait from 30 s up to 900 s. A refused start returns the user to the sign-in page with the same rate-limit message as the other limits, not the generic GOOG-07 message; it stores no flow row (BRD D63).

**HARD-10 — Security notification emails** · `api`  
_Source:_ BRD FR-048 (D25); EPIC-01 RESET-03, GOOG-03, GOOG-04.  
_Now:_ EPIC-01 sends only the verification and the reset email. A password changed through a reset link, and a Google identity linked to an existing account — including the GOOG-04 case that removes the account's password — produce no message to the account holder.  
_Requirement:_
- After a password is set or changed through a reset link, the account email receives "Your password was changed".
- After a Google identity is linked to an existing account, the account email receives "Google sign-in was added to your account"; when the link removed the password (GOOG-04) the email says so and names Forgot Password as the way to set one.
- Each email is an outbox event written in the transaction of the change and delivered after commit (AGENTS.md §3.10), with the payload rule of D-01-12 (IDs and locale only); `en` and `uk` texts exist from the start (BR-032).
- Language (BRD D54, FR-048): the language saved on the account when there is one; otherwise the interface language of the request that caused the change. It replaces the rule of D-01-04 for these emails and is one rule for this epic and EPIC-09 (SET-11), whichever is delivered first; until EPIC-09 saves a language on accounts, only the second half applies.
- "Your password was changed" is also sent by EPIC-09 SET-18 for a change on the Account page: whichever of EPIC-09 and EPIC-10 is delivered first creates the template, and the other reuses it.
- The email contains no token and no link that signs in or changes the account; it tells the user what to do if the change was not theirs (reset the password; contact is out of scope until a support channel exists).
- A new Google registration, an ordinary sign-in and a sign-in that replaces another session send nothing. A failed delivery never undoes or blocks the change.

### 3.2 Defects accepted by the EPIC-01 review

**HARD-05 — Compile-time check of provider wiring** · `api`  
_Source:_ epic review F9.  
_Now:_ `provide(Type, [tokens])` (`apps/api/src/common/provide.ts`) types `inject` as `InjectionToken[]`; a swapped or missing token fails only at boot.  
_Requirement:_ a token list whose length or order does not match the constructor is a type error. `api-patterns.md` §2 is updated in the same story.

**HARD-06 — Web review leftovers** · `web`  
_Source:_ epic review F10, F12, F13.  
_Requirement:_
- `apps/web/prisma.config.ts` line 1 no longer says the app reads `DATABASE_URL` through `@nestjs/config` (F10).
- `field-focus` uses `outline-hidden` instead of `outline-none`, so a focused field stays visible in forced-colors mode, with no layout change (F12; `web-patterns.md` §9a Focus).
- `theme.spec.ts` asserts `muted-foreground` on `card` at 4.5:1, the ratio the inactive locale toggle needs as text (F13). _As of 2026-12-21:_ the assertion exists (`apps/web/src/styles/theme.spec.ts`, added with US-02-01-web), so F13 and HARD-AC-12 are already met; the story only confirms it.

### 3.3 Delivery pipeline

**HARD-07 — Integration and e2e tests in CI** · `ops`  
_Source:_ AGENTS.md §6 ("integration and e2e tests run locally"); epic review "Not verified by any run".  
_Now:_ `.github/workflows/ci.yml` runs format, lint, typecheck, unit tests and build. The 290 api integration, 310 api e2e and 252 web integration tests (counts of 2026-11-25, after EPIC-01; EPIC-02…06 added more) — the ones that prove transactions, session lifecycle, authorization, the outbox and the OpenAPI drift check — run only on a developer machine. The first CI run on `dev` (2026-11-24, EPIC-01 merge) was green for the steps it has.  
_Requirement:_ CI runs `test:int` for both applications and `test:e2e` for the API against a PostgreSQL service of the pinned version, with the `app`/`bff` schemas and roles created as locally (`infra/docker/initdb`), on every pull request and on pushes to `dev` and `main`. A failure blocks the merge. AGENTS.md §6 is updated to say so. Precondition (owner, 2026-12-22): the random timeouts of the tests that send mail to Mailpit (EPIC-06 epic review F15) are found and fixed first, and CI gets a Mailpit service as in `infra/docker`.

### 3.4 Production prerequisites from EPIC-01

**HARD-08 — Production runbook for authentication** · `ops`  
_Source:_ D-01-36 (received here and by EPIC-11 REL-04), epic review F6, F7, "For the human" 3; D-01-16; EPIC-01 §9.8.  
_Now:_ `docs/runbooks/` holds no production runbook. (On 2026-11-25 it held only `.gitkeep`; as of 2026-12-21 it holds the manual-verification runbooks `keyboard-verification.md` and `cross-tab-reread-verification.md`.)  
_Requirement:_ `docs/runbooks/` contains a production runbook whose pre-deploy checklist covers at least:
1. The reverse-proxy access log omits the query string of `/api/auth/google/callback` (Google `code` and `state`; D-01-36, NFR-004).
2. The client IP the BFF forwards as `X-Client-Ip` is trustworthy (D-01-16). The BFF takes the rightmost `X-Forwarded-For` entry (`apps/web/src/lib/api/client-ip.ts`), which is correct only while exactly one trusted proxy sits in front of it: the web port is reachable only through Caddy, and no second proxy or CDN is added without changing that rule. Otherwise a client can choose its own limit bucket, or every user shares one.
3. A recorded review of the 9 `app` and 3 `bff` migrations of EPIC-01 before the first deploy that includes them (AGENTS.md §7; F7).
4. A production value for every key of `apps/api/.env.example` and `apps/web/.env.example`, with the secrets generated per environment (`THROTTLE_KEY_SECRET` and the others) and kept out of the repository.
5. The SMTP provider and sender domain (BRD §13), and a delivered verification and reset email. The provider and the sender domain are an open owner decision, due before this epic starts (§8).
6. The Google OAuth client with the exact redirect URI of each environment (EPIC-01 §9.8).
7. Which layer sets each header of HARD-01, and the health endpoints of HARD-03 wired into the Compose health checks.

**HARD-09 — Manual verification of EPIC-01 in a real browser** · `ops`  
_Source:_ epic review "Not verified by any run".  
_Requirement:_ each check below is run on a production-like build (`next start`), in `en` and `uk`, and its result is recorded with evidence in the story's `implementation.md` (`infra/AGENTS.md`, Manual verification); a failed check becomes a story of this epic or of the named owner:
1. Hover, pressed, focus and forced-colors states of buttons, links and fields; header height with the 40 px controls.
2. Every EPIC-01 screen at 320 px width without horizontal page scroll (NFR-006). Done by US-00-16-web (EPIC-03 foundation, AC-1): this epic records that result and does not repeat the pass.
3. A real Google round trip: new account, known account, link to a Verified and to an Unverified account, cancel.
4. After verifying the email, the Unverified banner disappears on the verifying tab's next navigation and in another open tab.
5. Back-forward cache: a page restored after sign-out shows no protected content.
6. Delivery of both emails through the real SMTP provider (with HARD-08.5). It cannot run until the owner has chosen the provider and the sender domain (§8).
7. Keyboard only, in the current Chrome, Safari and Firefox (BRD NFR-005, D39): every EPIC-01 screen is completed without a pointer — the forms of HARD-11 and the mobile navigation drawer. The header menus are not part of this check: they were rebuilt by US-00-13-web and verified by US-00-18-ops (`docs/runbooks/keyboard-verification.md`, rows M). Safari is checked with "Press Tab to highlight each item on a webpage" off and on.

### 3.5 Keyboard accessibility of the EPIC-01 screens

**HARD-11 — Keyboard pass of the authentication screens** · `web`  
_Source:_ BRD NFR-005 (D39), FR-051; WCAG 2.2 — 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11, 1.3.5, 3.3.8.  
_Now:_ the forms and the navigation drawer were built keyboard-operable story by story, with no single criterion and no check outside Chrome. The header menus are not part of this requirement or of HARD-09 item 7: the profile menu is rebuilt with the languages menu by a foundation story of EPIC-03 (BRD D38; delivered as US-00-13-web).  
_Requirement:_
- Sign in, registration, Forgot Password, Reset Password and Check Your Inbox: the Tab order follows the visual order, including Show/Hide of a password field and the links under the form; Enter submits (FR-051 leaves these forms unchanged); after a failed submit the focus is on the first field with an error.
- Every field of these forms carries the `autocomplete` value of its purpose (WCAG 1.3.5), and a password field accepts paste and a password manager (WCAG 3.3.8).
- The mobile navigation drawer follows the dialog rule of NFR-005: the focus stays inside it, Escape closes it, and the focus returns to the Menu button.
- A defect found by HARD-09 item 7 in Safari or Firefox is fixed here.

## 4. Acceptance criteria

### Security hardening
- **HARD-AC-01:** Every HTML response carries a Content Security Policy, `X-Content-Type-Options: nosniff`, a framing restriction and a default `Referrer-Policy`; `/<locale>/verify-email` and `/<locale>/reset-password` still answer `Referrer-Policy: no-referrer`.
- **HARD-AC-02:** With the policy enforced, every EPIC-01 flow works with no CSP violation: registration, sign-in, Google sign-in, sign-out across tabs, verification, password reset, Welcome.
- **HARD-AC-03:** A production response carries `Strict-Transport-Security`; a local `http://localhost` response does not.
- **HARD-AC-04:** A `bff.session` row past its lifetime, an `app.auth_sessions` row revoked or expired, a consumed, invalidated or expired verification or reset token, and a delivered outbox event are deleted once they have been unusable for 30 days, and not earlier.
- **HARD-AC-05:** Cleanup never deletes an open session, an unused unexpired token, an undelivered or retrying outbox event, or the data the resend and reset cooldowns read; a cleanup failure never fails the user's request.
- **HARD-AC-06:** The API and the web each answer liveness without a session; readiness fails while that application's database schema is unreachable and recovers when it returns.
- **HARD-AC-07:** A health answer exposes no version, configuration, host or error detail, and is written to no log with a secret.
- **HARD-AC-08:** Starting the Google flow above the limit is refused per client, stores no flow row, and returns the user to the sign-in page with the rate-limit message of the other limits, not the generic GOOG-07 message; the limit follows the `GOOGLE_SIGN_IN_*` values (10 free starts, a wait from 30 s up to 900 s); a start under the limit behaves as before (BRD D63).

- **HARD-AC-17:** Completing a password reset sends "Your password was changed" to the account email — in the language saved on the account when there is one, otherwise in the interface language of the request (BRD D54) — after the change is committed; the reset itself succeeds when delivery fails.
- **HARD-AC-18:** Linking Google to an existing Verified account sends "Google sign-in was added to your account"; linking to an Unverified account (GOOG-04) sends the variant that says the password was removed.
- **HARD-AC-19:** A new Google registration, a sign-in with a known Google identity and an email/password sign-in send no notification email.
- **HARD-AC-20:** A notification email and its outbox payload contain no token, password, session identifier or sign-in link, and both `en` and `uk` texts exist.

### Defects
- **HARD-AC-09:** A `provide()` call with a missing, extra or misordered token does not compile; every existing module still boots (e2e).
- **HARD-AC-10:** `apps/web/prisma.config.ts` describes the web application correctly.
- **HARD-AC-11:** A focused field is distinguishable in forced-colors mode, and its focus style causes no layout shift.
- **HARD-AC-12:** `theme.spec.ts` fails if `muted-foreground` on `card` drops below 4.5:1.

### Pipeline and production
- **HARD-AC-13:** A pull request whose change breaks an api integration, api e2e or web integration test cannot merge: CI runs them against PostgreSQL and fails.
- **HARD-AC-14:** CI uses the same PostgreSQL version, schemas and roles as `infra/docker`, and no secret or production value.
- **HARD-AC-15:** `docs/runbooks/` contains the authentication runbook with the seven checklist items of HARD-08, each with how to verify it.
- **HARD-AC-16:** Every check of HARD-09 has a recorded result (pass, or the story that fixes it) before this epic is accepted. Item 6 needs the real SMTP provider (§8); item 2's result is that of US-00-16-web.

### Keyboard accessibility
- **HARD-AC-21:** Each authentication form is completed and submitted with the keyboard alone, in visual Tab order; a failed submit puts the focus on the first field with an error; every field has its `autocomplete` value and the password fields accept paste.
- **HARD-AC-22:** The navigation drawer keeps the focus inside while open and returns it to the Menu button on close; the keyboard pass of HARD-09 item 7 has a recorded result for Chrome, Safari and Firefox.

## 5. Security and privacy notes

- Health endpoints and CSP reports are new unauthenticated surfaces: they return and log nothing listed in AGENTS.md §7.
- Cleanup deletes by time and state only; it logs counts and IDs, never a token hash, session identifier or email.
- A CSP that needs per-request nonces changes how pages are rendered and cached; that trade-off is decided in the HARD-01 story specification, and a rule that later epics must follow moves to `web-patterns.md` at its acceptance.
- Nothing here changes the BFF boundary: tokens stay server-side, the browser keeps only the opaque session cookie (AGENTS.md §3.3).

## 6. Product questions and the owner's answers (2026-11-25)

| ID | Question | Answer | Recorded in |
|---|---|---|---|
| PD-1 | Should the user get an email when the password is changed by a reset, when a Google identity is linked, and when a sign-in replaces a session on another device? | **Password and Google: yes. Replaced session: no.** | BRD FR-048, D25 → HARD-10 |
| PD-2 | Keep the composition rule of PWD-01, or move to a length-based rule with a breached-password check (NIST SP 800-63B)? | **Keep PWD-01.** BR-002 is unchanged. | BRD Appendix A, round 6 |
| PD-3 | How long are expired sessions, used tokens and delivered outbox events kept? | **30 days.** | BRD NFR-011, D26 → HARD-02 |
| PD-4 | Do the header logo and name link to the Dashboard (epic review F11, commit `363a001`)? | **Yes, recorded.** | BRD FR-045, D28; `docs/design/README.md` (App shell) |
| PD-5 | Should authentication events be kept as a user-visible or operator-visible audit trail? | **Post-MVP** (owner, 2026-12-21; not asked on 2026-11-25). Structured logs (ADR-007) are the only record in MVP. | BRD D64 |
| PD-6 | What does a refused Google sign-in start show, and which limit applies (HARD-04)? | **The sign-in page with the same rate-limit message as the other limits; the existing `GOOGLE_SIGN_IN_*` values** (owner, 2026-12-21). | BRD D63 → HARD-04, HARD-AC-08 |
| PD-7 | In which language are the security notification emails written (HARD-10)? | **The language saved on the account when there is one; otherwise the interface language of the request** (owner, 2026-12-21). One rule with EPIC-09 SET-11. | BRD D54, FR-048 → HARD-10, HARD-AC-17 |

REG-02 (the registration form says an email is already registered) is an approved, documented exception to non-enumeration and is not reopened here; registration is rate-limited per client.

## 7. Items reviewed and closed without work

| Item | Decision |
|---|---|
| Epic review F3 (`2d03a27` subject), F8 (four out-of-story commits) | Accepted by the owner at the epic gate; history is not rewritten. From now on a behaviour change goes through a story. |
| Epic review F2 (dirty tree at review) | Closed by the accept commit. |
| "CI has never run" | Closed: the CI run on `dev` for the EPIC-01 merge (2026-11-24) is green. Its missing test levels are HARD-07. |
| A Google sign-up that succeeds in NestJS but cannot become a BFF session leaves the account created | Accepted: the same outcome as REG-03 for email registration; the next Continue with Google signs the user in by `sub`. |

## 8. Delivery notes

- **Order.** HARD-07 pays back most when done first (written on 2026-11-25, "before EPIC-02 adds more database-backed tests"; EPIC-02…06 have since added them, which makes it more valuable, not less). HARD-05 and HARD-06 are small and independent. HARD-01…04, HARD-08 and HARD-09 are due before the first production deploy, not before EPIC-02.
- **Layers.** HARD-07, HARD-08 and HARD-09 are `ops` stories (`docs/workflow/stage-map.yaml` → `story_rules.layers.ops`; rules in `infra/AGENTS.md`): a workflow file, a runbook, recorded manual checks. HARD-08 item 7 and the Compose health checks depend on the HARD-01 and HARD-03 stories.
- **Risk.** HARD-02 adds deletes on session and token tables, HARD-04 touches the sign-in boundary, HARD-10 adds outbox events to the reset and Google-link transactions, and HARD-07 changes CI: all are `risk: high` by the story rules.
- **Open owner decision.** The SMTP provider and the sender domain are not chosen (BRD §13, §14; EPIC-11 §8 item 2). Owner: the product owner. Deadline: before EPIC-10 starts, because HARD-08 item 5, HARD-09 item 6 and HARD-AC-16 cannot be met without them.
- **Promotion.** The header split, the cleanup pattern and the health endpoint convention move to `web-patterns.md` / `api-patterns.md` at their stories' acceptance, so the later epics reuse them.

## 9. Related gaps this epic does not close

Found in the same review; both now have an owner (BRD D27, 2026-11-25).

1. **Release readiness** — PRD §17 step 5 and the production infrastructure — is [EPIC-11](EPIC-11_Release_Readiness.md). The authentication runbook of HARD-08 becomes one part of its production runbook.
2. **EPIC-09** has an epic file: [EPIC-09](EPIC-09_Settings_and_Localization.md). Account deletion (FR-046) removes the data of every module built in EPIC-02…08, so it is delivered after them.

## 10. Definition of Done

- HARD-AC-01…22 are covered by an automated test or by a recorded manual result where the criterion says so.
- PD-1…PD-7 are answered and recorded in the BRD (§6); the audit trail of PD-5 is post-MVP (BRD D64).
- Conventions settled here are promoted to the pattern documents, AGENTS.md §6 describes the new CI, and the runbook exists.
- No EPIC-01 acceptance criterion regresses: the full EPIC-01 test suites pass in CI.

## Shared MVP localization release gate (approved 2026-11-09)

Any user-facing text this epic adds (a rate-limit message, the notification emails of HARD-10) is externalized with `en` and `uk` keys from the start (BR-032).

## Revision log

| Change | Source |
|---|---|
| 2026-11-25: created from the review of EPIC-01 after delivery | epic review v4 (F5–F13, "For the human"), D-01-16, D-01-36, code check on `dev` @ `33d8300` |
| 2026-11-25: owner's answers applied — HARD-10 and HARD-AC-17…20 added (security notification emails), retention set to 30 days, PWD-01 kept, header logo link recorded; `ops` layer and EPIC-09 / EPIC-11 referenced | BRD FR-048, NFR-011, FR-045, D25–D28 |
| 2026-11-28: EPIC-01 screens checked at 320 px, not 360 | BRD D33 (NFR-006) |
| 2026-11-29: HARD-11, HARD-09 item 7 and HARD-AC-21…22 added (keyboard accessibility of the EPIC-01 screens; Chrome, Safari, Firefox) | BRD D39 (NFR-005) |
| 2026-12-21: HARD-04 and HARD-AC-08 — the refused start and the limit values; HARD-10 and HARD-AC-17 — one language rule and one "Your password was changed" template with EPIC-09; PD-5 answered, PD-6 and PD-7 recorded. SMTP provider stated as an open owner decision due before the epic starts (HARD-08 item 5, HARD-09 item 6, HARD-AC-16, §8). HARD-09 item 7 no longer lists the header menus; item 2 points to US-00-16-web. _Now_ statements of HARD-06 (F13), HARD-07, HARD-08 and the §8 order note marked with their dates | owner, 2026-12-21: BRD D54, D63, D64; FR-048; US-00-13-web, US-00-16-web, US-00-18-ops; `theme.spec.ts`, `docs/runbooks/` |
| 2026-12-22: HARD-07 — the Mailpit timeouts are fixed before the integration tests run in CI | owner; EPIC-06 epic review F15 |
