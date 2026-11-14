---
artifact_type: epic_decisions
epic: EPIC-01
version: 12
updated_at: 2026-11-14T19:55:00Z
produced_by: backlog-sync
feedback:
  - {
      at: 2026-11-12T11:43:54Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Re-slice EPIC-01 under the revised harness. Keep US-00-01-api and US-00-01-web as DONE rows, unchanged. Write every other story anew (their story.md files were removed on purpose); keep an ID when the story keeps its scope, never reuse a dropped ID. Apply: layer_rules incl. apps/api/docs/api-patterns.md and apps/web/docs/web-patterns.md §10 (no story re-decides what they settle); ADR-004 (an api story whose rule a web form mirrors owns its vector set); PRD scope and PRD drift notes; api-patterns §4 conventions not decided (API error format, ID strategy, ...) under Open questions as 'needs an ADR' with the first story that needs each; carry-overs per decisions.md (D-01-01, D-01-02, D-01-09).",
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

- **Status:** OPEN
- **Question:** BR-002, BR-006 and the email syntax must accept and reject identically in NestJS and Zod "including edge cases and Unicode semantics" (PWD-02, epic §7.11), but do not define them. Which characters count as uppercase, lowercase and special (e.g. Cyrillic letters, spaces, emoji)? Is length (8–128, 2–100) counted in Unicode code points or another unit? Which email forms are valid (e.g. non-ASCII local part or domain)?
- **Decision:**
- **Source:** backlog-sync, 2026-11-12 (gap in BR-002 / BR-006 / REG-AC-03)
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

### D-01-15 — Email storage and case-insensitive matching

- **Status:** DECIDED
- **Decision:** The identity account stores `email` (trimmed, as entered, for display) and `emailNormalized` (trimmed, then lowercased with `toLowerCase()`), with a unique index on `emailNormalized`. Every lookup by email (sign-in, registration uniqueness REG-AC-03, password reset, Google linking GOOG-04) normalizes the input the same way. Which email forms are valid stays with D-01-11.
- **Source:** human, 2026-11-13, US-01-01-api CLARIFICATION Q4
- **Affects:** US-01-01-api, US-01-03-api, US-01-09-api, US-01-16-api, US-01-17-api

### D-01-16 — Client identity for rate limiting

- **Status:** DECIDED
- **Decision:** NestJS sees only the BFF, so on every rate-limited endpoint the BFF forwards the client IP (taken from Caddy's `X-Forwarded-For`) in one request header; NestJS keys its per-client limit on it and trusts it only because the API is private (AGENTS.md §3.5). A missing or malformed value falls into one shared "unknown" bucket. Header name and format are fixed in the US-01-12-api spec.
- **Source:** human, 2026-11-13, US-01-12-api CLARIFICATION Q1
- **Affects:** US-01-12-api, US-01-01-web, US-01-09-api, US-01-09-web, US-01-14-api, US-01-08-web, US-01-16-api, US-01-11-web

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
