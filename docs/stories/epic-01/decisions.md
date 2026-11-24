---
artifact_type: epic_decisions
epic: EPIC-01
version: 30
updated_at: 2026-11-24T10:45:00Z
produced_by: backlog-sync
feedback:
  - {
      at: 2026-11-12T11:43:54Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Re-slice EPIC-01 under the revised harness. Keep US-00-01-api and US-00-01-web as DONE rows, unchanged. Write every other story anew (their story.md files were removed on purpose); keep an ID when the story keeps its scope, never reuse a dropped ID. Apply: layer_rules incl. apps/api/docs/api-patterns.md and apps/web/docs/web-patterns.md §10 (no story re-decides what they settle); ADR-004 (an api story whose rule a web form mirrors owns its vector set); PRD scope and PRD drift notes; api-patterns §4 conventions not decided (API error format, ID strategy, ...) under Open questions as 'needs an ADR' with the first story that needs each; carry-overs per decisions.md (D-01-01, D-01-02, D-01-09).",
    }
  - {
      at: 2026-11-14T22:11:29Z,
      from: BACKLOG_AMEND,
      comment: "Add a web story for form refinements. Styles: primary accent #FF5A00 for borders, focus, icons, active nav item and large text, #c2410c kept for button fills under white text (supersedes D-01-14, option a); input focus-visible = 2px border coloured by state, no box-shadow; password Show/Hide button without its own hover and focus ring, the field shows the 2px border via focus-within; small shadow on form buttons; hover style on links. Errors: form-level and unexpected server errors shown as persistent toasts (sonner, dismissed by the user), field errors stay under fields; 429 also toasts but the countdown stays on the disabled button; a field's error indicator clears as soon as the user edits that field, re-validated on next submit; invalid forms send nothing (already true). Email syntax check deferred to the registration/reset forms once D-01-11 is decided.",
    }
  - {
      at: 2026-11-24T10:33:14Z,
      from: BACKLOG_AMEND,
      comment: 'Оновити backlog.md лише для EPIC_REVIEW: актуальні inputs (decisions v29, ADR, patterns), лічильники, Open questions (D-01-11/21 закриті, ADR-002 Accepted, ADR для множини не потрібен); без нових історій. Передати в майбутні епіки: F5 Edge BroadcastChannel (follow-up US-01-05-web), F6 правило журналу Caddy для /api/auth/google/callback, перехід захищених сторінок на Suspense замість instant = false.',
    }
---

# EPIC-01 — Decisions

Migrated from the slice's Q1–Q8, accepted by the human on 2026-11-09 (Q8: 2026-11-10).

### D-01-01 — Onboarding steps

- **Status:** DECIDED
- **Decision:** Not in the EPIC-01 backlog. The EPIC-06 backlog carries them over: one web story per step (Project, Goal, Weekly Focus), each depending on the create API it calls (EPIC-02/03/06), plus the Welcome "Create First Project" button. Covers ONB-AC-04 (button), 07…22, 24, UI-AC-08. EPIC-01 becomes `DONE` without them and is not reopened for them. See D-01-09 for the forms.
- **Source:** human, 2026-11-09, slice review; carry-over to EPIC-06 instead of an EPIC-01 backlog v2: human, 2026-11-11
- **Affects:** EPIC-01 backlog, EPIC-02/03/06 backlogs
- **Hands off to:** EPIC-06

### D-01-02 — Dashboard after onboarding

- **Status:** DECIDED
- **Decision:** ONB-AC-25…28 are covered by the EPIC-07 Dashboard backlog; US-00-04-web ships only a placeholder Dashboard.
- **Source:** human, 2026-11-09, slice review
- **Affects:** US-00-04-web, EPIC-07 backlog
- **Hands off to:** EPIC-07

### D-01-03 — Technical decisions from epic §9

- **Status:** DECIDED
- **Decision:** Settled in CLARIFICATION / SPECIFICATION of US-01-01-api and US-01-04-api; a session-versioning ADR is approved before the US-01-01-api spec is approved.
- **Source:** human, 2026-11-09, slice review
- **Affects:** US-01-01-api, US-01-04-api, US-01-12-api
- **Note (backlog v3, 2026-11-12):** login abuse controls (epic §9.3) moved with LOGIN-AC-05/06 from US-01-01-api to US-01-12-api; they are settled there.

### D-01-04 — Email language

- **Status:** DECIDED
- **Decision:** Emails use the UI locale of the triggering request, `en` fallback (US-00-02-api, US-01-06-api, US-01-09-api).
- **Source:** human, 2026-11-09, slice review
- **Affects:** US-00-02-api, US-01-06-api, US-01-09-api, US-01-14-api

### D-01-05 — Language toggle on auth pages

- **Status:** DECIDED
- **Decision:** The EN/УКР toggle is also shown top-right on the auth layout (US-00-03-web).
- **Source:** human, 2026-11-09, slice review
- **Affects:** US-00-03-web

### D-01-06 — Email status location

- **Status:** DECIDED
- **Decision:** On `/account` (US-01-08-web); the rest of Account/Settings is EPIC-09.
- **Source:** human, 2026-11-09, slice review
- **Affects:** US-01-08-web

### D-01-07 — Profile menu

- **Status:** DECIDED
- **Decision:** Log out only for now; other items arrive with their EPIC-09 pages (US-00-04-web).
- **Source:** human, 2026-11-09, slice review
- **Affects:** US-00-04-web

### D-01-08 — Google sign-in

- **Status:** DECIDED
- **Decision:** Added as US-01-11-api/web after D18–D21; flow per ADR-002 (proposed — approve before the US-01-11-api spec). Account-page parts (GOOG-08) belong to EPIC-09.
- **Source:** human, 2026-11-10, slice review
- **Affects:** US-01-16-api, US-01-17-api, US-01-11-web
- **Note (backlog v3, 2026-11-12):** US-01-11-api was split into US-01-16-api (sign in / register) and US-01-17-api (link); ADR-002 must be accepted before the US-01-16-api spec.

### D-01-09 — Create forms reusable in the onboarding wizard

- **Status:** DECIDED
- **Decision:** The Project (EPIC-02), Goal (EPIC-03) and Weekly Focus (EPIC-06) create forms are built so the onboarding steps of D-01-01 reuse the same form inside the wizard: the step adds the shared progress indicator and Skip Setup around it, and a successful save continues to the next step instead of the form's own navigation (UI-AC-08, ONB-AC-10, 14, 18, 19). How this is achieved is decided in those stories' SPECIFICATION and PLANNING.
- **Source:** human, 2026-11-11
- **Affects:** EPIC-02/03/06 backlogs (their create-form web stories)
- **Hands off to:** EPIC-02, EPIC-03, EPIC-06

### D-01-10 — Locale in the URL

- **Status:** DECIDED
- **Decision:** Promoted to the project patterns: `apps/web/docs/web-patterns.md` §10
  "Localization" is the rule every web story follows (locale segment on every UI route; links,
  redirects and `returnTo` keep it; BFF handlers under `app/api` are not localized).
- **Source:** human, 2026-11-12, US-00-01-web clarification Q2; promoted 2026-11-12
- **Affects:** every EPIC-01 web story

### D-01-11 — Character semantics of the mirrored rules

- **Status:** DECIDED
- **Question:** BR-002, BR-006 and the email syntax must accept and reject identically in NestJS and Zod "including edge cases and Unicode semantics" (PWD-02, epic §7.11), but do not define them. Which characters count as uppercase, lowercase and special (e.g. Cyrillic letters, spaces, emoji)? Is length (8–128, 2–100) counted in Unicode code points or another unit? Which email forms are valid (e.g. non-ASCII local part or domain)?
- **Decision:** Identical in NestJS and Zod: (1) every mirrored length is `string.length` in UTF-16 code units; (2) password 8–128, never trimmed or normalized, needs one `\p{Lu}`, one `\p{Ll}` (Cyrillic counts), one `[0-9]` and one character that is neither `\p{L}` nor `\p{N}` (punctuation, symbols, space, emoji), with the `u` flag; (3) email, after `trim()`, matches the WHATWG HTML5 `type=email` regex (ASCII only; non-ASCII addresses rejected) and is at most 254 units; (4) Full Name is `trim()`med, 2–100 units, with no `\p{Cc}` character; inner spaces and any script kept as typed.
- **Source:** backlog-sync, 2026-11-12 (gap in BR-002 / BR-006 / REG-AC-03); human, 2026-11-18, US-01-03-api CLARIFICATION Q1–Q4
- **Affects:** US-01-03-api, US-01-03-web, US-01-09-api, US-01-09-web, US-01-10-api, US-01-10-web

### D-01-12 — What an outbox event stores

- **Status:** DECIDED
- **Decision:** An outbox event's payload holds the event type, IDs and the locale only — never a raw token, link, recipient email address or email body (epic §7.3, NFR-004). The owning module's handler builds the email at dispatch time: it resolves the recipient and, for a one-time link, issues a new token then (only its hash stored, older ones invalidated). A retry may therefore send a new link.
- **Source:** human, 2026-11-12, US-00-02-api CLARIFICATION Q1
- **Affects:** US-00-02-api, US-01-03-api, US-01-06-api, US-01-09-api, US-01-14-api

### D-01-13 — Auth and landing route paths

- **Status:** DECIDED
- **Decision:** Under the locale prefix (D-01-10): sign-in `/<locale>/login`, registration `/<locale>/register`, in-app landing `/<locale>/dashboard`. Other auth pages use the same kebab-case style (`/forgot-password`, `/reset-password`, `/verify-email`, `/session-expired`, `/welcome`); each owning story confirms its own path.
- **Source:** human, 2026-11-12, US-00-02-web CLARIFICATION Q4
- **Affects:** US-00-02-web, US-00-04-web, US-01-01-web, US-01-02-web, US-01-03-web, US-01-04-web, US-01-05-web, US-01-06-web, US-01-09-web, US-01-10-web, US-01-11-web

### D-01-14 — Primary orange meets WCAG AA for text

- **Status:** DECIDED
- **Decision:** `--primary` (and `--ring`, which follows it) is `#c2410c` instead of `#f15a24`: white text on it is 5.18:1, above WCAG AA 4.5:1 (NFR-005). One orange everywhere; no second "strong" token. Mockups drawn with the brighter orange are read with this darker value.
- **Source:** human, 2026-11-13, US-00-03-web CLARIFICATION Q7 (re-entry from HUMAN_SPEC_APPROVAL, spec-review v2 F8 option a)
- **Affects:** US-00-03-web and every later web story that uses the primary color
- **Note (2026-11-15):** superseded by D-01-19 — `#c2410c` stays only for fills under white text; the accent is `#FF5A00`.

### D-01-15 — Email storage and case-insensitive matching

- **Status:** DECIDED
- **Decision:** The identity account stores `email` (trimmed, as entered, for display) and `emailNormalized` (trimmed, then lowercased with `toLowerCase()`), with a unique index on `emailNormalized`. Every lookup by email (sign-in, registration uniqueness REG-AC-03, password reset, Google linking GOOG-04) normalizes the input the same way. Which email forms are valid stays with D-01-11.
- **Source:** human, 2026-11-13, US-01-01-api CLARIFICATION Q4
- **Affects:** US-01-01-api, US-01-03-api, US-01-09-api, US-01-16-api, US-01-17-api

### D-01-16 — Client identity for rate limiting

- **Status:** DECIDED
- **Decision:** NestJS sees only the BFF, so on every rate-limited endpoint the BFF forwards the client IP (taken from Caddy's `X-Forwarded-For`) in one request header; NestJS keys its per-client limit on it and trusts it only because the API is private (AGENTS.md §3.5). A missing or malformed value falls into one shared "unknown" bucket. Header name and format are fixed in the US-01-12-api spec.
- **Source:** human, 2026-11-13, US-01-12-api CLARIFICATION Q1
- **Affects:** US-01-12-api, US-01-01-web, US-01-03-api, US-01-03-web, US-01-09-api, US-01-09-web, US-01-14-api, US-01-08-web, US-01-16-api, US-01-11-web
- **Note (2026-11-19):** US-01-03-api and US-01-03-web added to Affects: registration is rate-limited per client (US-01-03-api AC-4), so the register call forwards `X-Client-Ip` (US-01-03-web CLARIFICATION Q8).

### D-01-17 — Where the Full Name is stored

- **Status:** DECIDED
- **Decision:** US-01-13-api adds `app.users.full_name` (`text NOT NULL`; existing rows backfilled with the email local part) and returns it from `GET /api/v1/account`. US-01-03-api writes it at registration with BR-006 validation, and US-01-16-api per GOOG-03; neither adds a second name column.
- **Source:** human, 2026-11-14, US-01-13-api CLARIFICATION Q1
- **Affects:** US-01-13-api, US-01-03-api, US-01-16-api

### D-01-18 — Navigation terms in Ukrainian

- **Status:** DECIDED
- **Decision:** The app shell's navigation terms are, en → uk: Dashboard «Дашборд», Projects «Проєкти», Goals «Цілі», Contributions «Внески», Weekly Focus «Тижневий фокус», Reflection «Рефлексія», Workspace «Робочий простір», Settings «Налаштування», Account «Акаунт», Collapse «Згорнути», Expand «Розгорнути», Personal Workspace «Особистий робочий простір», Menu «Меню». Later stories use the same words for these sections in titles, links and messages.
- **Source:** human, 2026-11-14, US-00-04-web CLARIFICATION Q5, Q11
- **Affects:** US-00-04-web, every later web story of EPIC-01 and EPIC-02…09

### D-01-19 — Two oranges: accent and button fill

- **Status:** DECIDED
- **Decision:** Supersedes D-01-14 (option a). `#FF5A00` is the primary accent for borders, focus indicators, icons, the active navigation item and large text; `#c2410c` stays only for button fills under white text (5.18:1). White text on `#FF5A00` is 3.13:1 and fails WCAG AA for normal text, so it is never used there. Token names are settled in the US-00-05-web spec; web-patterns §9 is updated at its HUMAN_ACCEPTANCE.
- **Source:** human, 2026-11-14/15, conversation before the BACKLOG_AMEND of backlog v4 (told the 3.13:1 figure)
- **Affects:** US-00-05-web; every later web story that uses the accent or a primary button

### D-01-20 — Where form errors appear

- **Status:** DECIDED
- **Decision:** Form-level and unexpected server errors appear as toasts (`sonner`, chosen over `react-toastify`) that stay until the user dismisses them (WCAG 2.2.1); field errors stay as text under their fields. A `429` also shows a toast, while the countdown stays on the disabled submit button. Editing a field clears its error indicator at once; it is validated again on the next submit. An invalid form sends no request. Replaces the "form-level alert" of web-patterns §7 / §10a at the US-00-05-web HUMAN_ACCEPTANCE.
- **Source:** human, 2026-11-14/15, conversation before the BACKLOG_AMEND of backlog v4
- **Affects:** US-00-05-web, US-01-01-web (display only, changed by US-00-05-web), US-01-03-web, US-01-04-web, US-01-08-web, US-01-09-web, US-01-10-web, US-01-11-web

### D-01-21 — Accent contrast on non-white surfaces

- **Status:** DECIDED
- **Question:** D-01-19 was decided on the white-card figure (3.13:1). On the other surfaces `#FF5A00` is below WCAG AA even for large text and non-text (3:1, NFR-005): on `--background` `#f7f8fa` 2.94:1, on `--primary-soft` `#fff1ea` (the active nav item background) 2.83:1, on `--muted` `#f3f4f6` 2.84:1. Which applies: (a) use the accent only on white surfaces and keep `#c2410c` for the active nav item and anything on the canvas or soft fills; (b) change the active nav item background (e.g. to white) so the accent sits on white; (c) accept the shortfall for those cases (a recorded NFR-005 exception); (d) another option?
- **Decision:** (a) `#FF5A00` is used only on white surfaces (cards, inputs, popovers, the header). On the canvas `#f7f8fa`, the sidebar and soft fills (the active nav item on `#fff1ea`) the accent is `#c2410c` (4.69:1 on `#fff1ea`); button fills under white text stay `#c2410c` (D-01-19). Token names are settled in the US-00-05-web spec.
- **Source:** backlog-sync, 2026-11-15 (contrast check of D-01-19 against `src/styles/theme.css`); decided by the human, 2026-11-15, US-00-05-web CLARIFICATION Q1
- **Affects:** US-00-05-web , every later web story that uses the accent

### D-01-22 — Links, focus ring and input borders

- **Status:** DECIDED
- **Decision:** Refines D-01-19. Links are `#c2410c` in every state (hover adds an underline only), because `#FF5A00` on white is 3.13:1, below 4.5:1 for body-size text. Buttons and links keep one 2px focus ring in `#c2410c` on every surface; the input's 2px focus border is `#FF5A00` (inputs sit on white). The resting input border reaches at least 3:1 on white (WCAG 1.4.11); the exact gray is set in the US-00-05-web spec.
- **Source:** human, 2026-11-14, US-00-05-web CLARIFICATION Q9–Q11 (re-entry from SPEC_REVIEW F1, F2)
- **Affects:** US-00-05-web; every later web story with links, buttons or inputs

### D-01-23 — How Welcome is not re-offered (ONB-07)

- **Status:** DECIDED
- **Decision:** No onboarding state is stored. Welcome is offered only by the redirect after registration (US-01-03-web, REG-04) and after a Google sign-up that creates an account (US-01-11-web, GOOG-06); normal sign-in opens Dashboard (LOGIN-02) and no page, menu or link points to `/<locale>/welcome`. A direct visit to the URL still renders Welcome; it creates nothing and Skip for Now opens Dashboard.
- **Source:** human, 2026-11-15, US-01-02-web CLARIFICATION Q1
- **Affects:** US-01-02-web, US-01-03-web, US-01-11-web

### D-01-24 — Expired vs ended sessions (SES-AC-08, UI-03)

- **Status:** DECIDED
- **Decision:** NestJS answers a session that reached its 30-day absolute or 7-day idle limit with `401 session_expired`, from refresh and from every protected operation; every other session failure (revoked, replaced by a newer sign-in, unknown, tampered or already-used refresh token) stays `401 session_invalid`. When a session is both expired and replaced, `session_invalid` wins. The BFF treats both codes as "session ended" (clear local session, Session Expired screen), and the Session Expired screen may word the two causes differently. ADR-008 is unchanged: it lets stories add codes.
- **Source:** human, 2026-11-15, US-01-04-api CLARIFICATION Q1
- **Affects:** US-01-04-api, US-01-05-api, US-01-15-web, every web story that calls a protected endpoint

### D-01-25 — BFF call timeout and Session Expired reasons (UF-03, SES-AC-08)

- **Status:** DECIDED
- **Decision:** Every BFF call to NestJS (`apps/web` `lib/api`) has a 5 s timeout; a timeout, like a 5xx or a network failure, is an ordinary unexpected failure and never ends the session. When NestJS ends a session (D-01-24), a page redirects to `/<locale>/session-expired?reason=<expired|replaced>&returnTo=<internal path>`: `session_expired` → `expired`, `session_invalid` → `replaced`; a BFF route handler answers `401 { code }` and the client redirects the same way. The session cookie outlives the BFF session row by 7 days (`Max-Age` = 30-day cap + 7 days), so a request that carries the cookie but has no valid local session (missing, or past the 30-day cap) is also an ended session and goes to Session Expired with `reason=expired` (FR-003, UF-03). Only a request without the session cookie keeps the normal login redirect.
- **Source:** human, 2026-11-14, US-00-04-web HUMAN_ACCEPTANCE F10 (timeout); human, 2026-11-15, US-01-15-web CLARIFICATION Q4 (reasons) and Q8 (30-day limit)
- **Affects:** US-01-15-web, US-01-04-web, every web story that calls NestJS

### D-01-26 — Session Recovery sign-in lives on Session Expired (LOGIN-02, UF-03)

- **Status:** DECIDED
- **Decision:** Re-authentication after an ended session happens on `/<locale>/session-expired` itself: **Log in with Email** reveals the email + password form there, and only that sign-in (and the Google flow started there, US-01-11-web) honors the validated `returnTo` (`internalReturnPath`, locale segment replaced by the current locale; otherwise Dashboard). `/<locale>/login` never reads `returnTo` and always opens Dashboard. `/session-expired` is a public and an auth path, like `/login`: a request with a session cookie is sent to Dashboard.
- **Source:** human, 2026-11-15, US-01-04-web CLARIFICATION Q1, Q2, Q4
- **Affects:** US-01-04-web, US-01-01-web (unchanged Login), US-01-11-web

### D-01-27 — Personal Workspace has a kind, not a stored name

- **Status:** DECIDED
- **Decision:** `app.workspaces` stores `kind` (`PERSONAL` only in MVP) and no name; the UI shows the localized label «Особистий робочий простір» / "Personal Workspace" (D-01-18). Registration creates one personal Workspace per user with an `OWNER` Membership (`app.memberships`). A workspace name arrives with shared workspaces (post-MVP).
- **Source:** human, 2026-11-18, US-01-03-api CLARIFICATION Q5
- **Affects:** US-01-03-api, US-01-16-api, every later story that reads the current workspace (EPIC-02…09)

### D-01-28 — Placeholder Terms of Service and Privacy Policy pages

- **Status:** DECIDED
- **Decision:** Until the real documents exist (BRD §13, deferred, owner: user), US-01-03-web adds placeholder pages `/<locale>/terms` and `/<locale>/privacy`: public for everyone, signed in or not (`PUBLIC_PATHS`, not `AUTH_PATHS`), in the auth card layout, each with a title and one localized line saying the document is being prepared. Consent text links them and opens them in a new tab (`target="_blank" rel="noopener noreferrer"` with a visually hidden "opens in a new tab"), so a half-filled form is kept. The Google consent line (GOOG-03, US-01-11-web) links the same pages. Real content later replaces only the page body.
- **Source:** human, 2026-11-19, US-01-03-web CLARIFICATION Q5, Q13
- **Affects:** US-01-03-web, US-01-11-web

### D-01-29 — Verification link and the web origin

- **Status:** DECIDED
- **Decision:** The verification email links to `<WEB_BASE_URL>/<locale>/verify-email?token=<token>`. `WEB_BASE_URL` is a new required api setting (the web app's public origin), validated at startup; every emailed link the api builds starts from it. The verify page keeps the token out of referrers, third-party assets and analytics (epic §7.8).
- **Source:** human, 2026-11-19, US-01-06-api CLARIFICATION Q1
- **Affects:** US-01-06-api, US-01-06-web, US-01-09-api, US-01-14-api

### D-01-30 — Verification outcomes and "Email Already Verified" (EV-06, EV-AC-11)

- **Status:** DECIDED
- **Decision:** The verify POST has three outcomes: success; `verification_link_expired` (an unused token at or after its expiry); `verification_link_invalid` (unknown or already used, one neutral code). The api never answers "already verified" for a token, so a link reveals nothing about its account. The verify result page shows **Email Already Verified** only to a signed-in user whose own account is Verified (known from the account read model); everyone else gets the neutral invalid/used state.
- **Source:** human, 2026-11-19, US-01-06-api CLARIFICATION Q2
- **Affects:** US-01-06-api, US-01-06-web
- **Note (2026-11-22):** `verification_link_invalid` also covers a superseded (invalidated) token, whatever its expiry (BR-004: a new token invalidates prior unused ones), as specified in US-01-06-api and approved at its HUMAN_SPEC_APPROVAL on 2026-11-19; the verify page shows the neutral invalid/used state for it (US-01-06-web CLARIFICATION Q9).

### D-01-31 — "Current session" for the dismissed Unverified banner (EV-05, EV-AC-08, UI-12)

- **Status:** DECIDED
- **Decision:** Dismissing the Dashboard Unverified banner lasts for the browser session: it is kept in a cookie without `Max-Age`/`Expires`, set by a same-origin BFF route and read on the server, and deleted when the BFF session ends (sign-out and every `endSession()`). A browser restart, a sign-out or a new sign-in counts as a new session and shows the banner again. Nothing is stored in the `bff` session record.
- **Source:** human, 2026-11-22, US-01-07-web CLARIFICATION Q2
- **Affects:** US-01-07-web

### D-01-32 — What the verification-email cooldown counts from (EV-04, EV-AC-06, BR-004)

- **Status:** DECIDED
- **Decision:** The 60-second resend cooldown counts from the last accepted request for a verification email — registration or an accepted resend — not from token creation (tokens are issued at dispatch, D-01-12). The time is stored on the user in the same transaction as the outbox event and read under the `users` row lock, so two quick requests never produce two emails and a resend within 60 s of registration is refused.
- **Source:** human, 2026-11-23, US-01-14-api CLARIFICATION Q1
- **Affects:** US-01-14-api, US-01-08-web

### D-01-33 — Forgot Password refusals and eligibility (RESET-01, RESET-AC-04, BR-005, UF-06)

- **Status:** DECIDED
- **Decision:** The 60-second cooldown and the `password_reset` throttle refuse visibly with `429 rate_limited` and `Retry-After`. Both are keyed on the normalized email (HMAC), never on the user row, so a known and an unknown email are refused alike; the cooldown counts from the last accepted request for that email. Every existing account, Verified or Unverified, is eligible for the reset email; every other answer is the same `204`.
- **Source:** human, 2026-11-23, US-01-09-api CLARIFICATION Q1, Q2
- **Affects:** US-01-09-api, US-01-09-web

### D-01-34 — Side effects of a completed password reset (RESET-03, BR-004, NFR-008)

- **Status:** DECIDED
- **Decision:** In the same transaction that consumes the reset token and stores the new password, a successful reset also (1) sets `email_verified_at = now` when the account is Unverified — the link reached that inbox, the same proof a verification link gives; and (2) deletes the `sign_in` throttle's `account` counter for the account's normalized email, so the user is not left waiting on Login (the `client` counter is kept). The completion endpoint has no throttle of its own.
- **Source:** human, 2026-11-23, US-01-10-api CLARIFICATION Q1–Q3
- **Affects:** US-01-10-api, US-01-10-web

### D-01-35 — Server-only auth entry for `proxy.ts` and route handlers (epic-review F5)

- **Status:** DECIDED
- **Decision:** Carried to a small web story in the receiving epic. `apps/web/src/proxy.ts` and the BFF route handlers import the `@/features/auth` barrel, which also re-exports client components; `next build` therefore prints 2 Turbopack warnings about `BroadcastChannel` in the Edge Runtime (`use-signed-out-listener.ts`, `use-log-out.ts`). Proxy runs on Node.js and the build passes, so EPIC-01 accepts the warning. The receiving story gives `proxy.ts` and the route handlers an entry point that pulls no client code, before more client components join the barrel; how is settled at its SPECIFICATION / PLANNING.
- **Source:** human, 2026-11-24, EPIC_REVIEW (epic-review v1 F5); deferred by US-01-05-web plan D9 and review F3
- **Affects:** US-01-05-web (origin; unchanged), the receiving web story
- **Hands off to:** EPIC-02 (the next epic with web pages; chosen by backlog-sync, the human confirms at the backlog gate)

### D-01-36 — Production access log omits the Google callback query (epic-review F6)

- **Status:** DECIDED
- **Decision:** The production reverse proxy (Caddy) access log must not record the query string of `/api/auth/google/callback`, because it carries the Google `code` and `state` (NFR-004, epic §7.13). Next.js cannot enforce or test this; it belongs in the production deployment configuration and its runbook, and is checked before the first production deploy.
- **Source:** human, 2026-11-24, EPIC_REVIEW (epic-review v1 F6); US-01-11-web spec-review F8
- **Affects:** US-01-11-web (origin; unchanged), production deployment
- **Hands off to:** the deployment/infrastructure work — no epic for it exists yet (EPIC-01…08 are product epics); the owner names the epic or runbook that receives it

### D-01-37 — Protected pages move from `instant = false` to Suspense-streamed session reads

- **Status:** DECIDED
- **Decision:** Today every `(protected)` and `(onboarding)` page awaits `requireAccount(locale)` before any markup and sets `export const instant = false` (web-patterns §6), so a navigation blocks on the session. The receiving epic moves these pages to reading the session inside `<Suspense>` so navigation can be instant, keeping the server-side redirect on an ended session (web-patterns §2, D-01-25); the web-patterns §6 rule is updated in that story. How is settled at its SPECIFICATION / PLANNING.
- **Source:** human, 2026-11-24, EPIC_REVIEW (epic-review v1 follow-up)
- **Affects:** `apps/web` pages under `(protected)` and `(onboarding)` (Dashboard, Account, Welcome); every later protected page
- **Hands off to:** EPIC-02 (the next epic with web pages; chosen by backlog-sync, the human confirms at the backlog gate)
