---
artifact_type: clarification
story: US-01-03-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-18T13:49:57Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-03-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 21 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: b468d173de63 }
---

# US-01-03-api — Clarification

## Hypothesis

A public `POST /api/v1/auth/register` that validates name, email, password, confirmation, consent
and timezone with rules mirrored byte-for-byte in Zod, then — in one Unit of Work coordinated by
`workflows/registration` — creates the User, the first `workspaces` tables' rows (Workspace +
OWNER Membership) and an outbox event, and returns sign-in credentials; the hard part is pinning
the character semantics left OPEN in D-01-11.

## Questions

### Q1 [validation] — Length unit for 8–128 and 2–100 (D-01-11)

- **Status:** answered
- **Question:** Are password (8–128) and Full Name (2–100) lengths counted in UTF-16 code units
  (`string.length`) or in Unicode code points?
- **Why it matters:** An emoji is 2 units but 1 code point; NestJS and Zod must agree on every
  boundary vector (PWD-02, ADR-004).
- **Recommended:** UTF-16 units — the existing sign-in convention, simplest to mirror.
- **Answer:** "UTF-16 units (Recommended)"
- **Decision:** C1 / D-01-11 — every mirrored length (password 8–128, Full Name 2–100 after
  trim) is `string.length` in UTF-16 code units on both sides.

### Q2 [validation] — Password character classes (D-01-11)

- **Status:** answered
- **Question:** Which characters count as uppercase, lowercase, digit and special?
- **Why it matters:** BR-002 does not say whether Cyrillic letters, spaces or emoji qualify.
- **Recommended:** Unicode letters, ASCII digits; special = neither letter nor number.
- **Answer:** "Unicode letters, ASCII digits (Recommended)"
- **Decision:** C2 / D-01-11 — with the `u` flag on both sides: uppercase `\p{Lu}`, lowercase
  `\p{Ll}` (Cyrillic counts), digit `[0-9]`, special = a character that is neither `\p{L}` nor
  `\p{N}` (punctuation, symbols, space, emoji). Any character is allowed; the password is never
  trimmed or normalized (ADR-009).

### Q3 [validation] — Which email forms are valid (D-01-11)

- **Status:** answered
- **Question:** Which email syntax does registration accept (e.g. non-ASCII local part or
  domain)?
- **Why it matters:** REG-AC-03 needs one syntax both sides apply identically; D-01-15 left this
  to D-01-11. Also binds password reset (US-01-09).
- **Recommended:** The WHATWG HTML5 email regex, max 254 UTF-16 units, after trim.
- **Answer:** "HTML5 email, max 254 (Recommended)"
- **Decision:** C3 / D-01-11 — after `trim()`, the email must match the WHATWG HTML5
  `type=email` regex (ASCII only; a dot in the domain is not required) and be at most 254 UTF-16
  units. Non-ASCII addresses are rejected. The same regex string is used by class-validator
  (`@Matches`) and Zod; uniqueness stays trim + `toLowerCase()` (D-01-15).

### Q4 [validation] — Full Name beyond trim and length

- **Status:** answered
- **Question:** Besides trim and 2–100, is any character rejected (control characters, line
  breaks), and are inner spaces collapsed?
- **Why it matters:** BR-006 only says "trimmed; 2–100"; the name is shown in the header and
  emails.
- **Recommended:** Reject control characters, keep everything else as typed.
- **Answer:** "Reject control chars, keep the rest (Recommended)"
- **Decision:** C4 / D-01-11 — `trim()`, then 2–100 UTF-16 units, and no `\p{Cc}` character
  (line breaks, tabs, other controls). Inner spaces are kept as typed; any script, apostrophe,
  hyphen or emoji is allowed. The trimmed value is stored.

### Q5 [data] — What the personal Workspace stores as its name

- **Status:** answered
- **Question:** Does the Workspace row store a name, and if so which?
- **Why it matters:** UI shows «Особистий робочий простір» / "Personal Workspace" (D-01-18);
  this is the first `workspaces` table.
- **Recommended:** A `kind` and no stored name.
- **Answer:** "A kind, no stored name (Recommended)"
- **Decision:** C5 — `app.workspaces` has `kind` (`PERSONAL` only for now) and no name column;
  the UI shows its localized label. `app.memberships` links user and workspace with role
  `OWNER`; one personal workspace per user (unique). A name arrives with shared workspaces
  (post-MVP).

### Q6 [nfr] — Rate limiting on registration

- **Status:** answered
- **Question:** Does registration get an attempt throttle?
- **Why it matters:** BR-005 allows "already registered", so the endpoint can be used to probe
  emails; the epic requires throttling only for login, resend and reset.
- **Recommended:** A per-client `registration` policy on the existing `AttemptThrottle`.
- **Answer:** "Per-client throttle (Recommended)"
- **Decision:** C6 — a new `registration` `ThrottlePolicy` (api-patterns §9) keyed only on the
  client IP the BFF forwards (D-01-16, no account scope). It is reserved before the uniqueness
  check; a `409 email_already_registered` counts as a failure; a `400 validation_failed` is
  rejected before reserving and does not count. Refusal is `429 rate_limited` with `Retry-After`.
  Policy values (`REGISTRATION_*` config) and whether a success clears the counter are set in the
  spec.

### Q7 [errors] — Error responses

- **Status:** answered-from-repo
- **Question:** How are field and duplicate failures reported?
- **Why it matters:** The web story maps codes to fields and the Login link.
- **Recommended:** —
- **Answer:** ADR-008: `400 validation_failed` with `fieldErrors` (property → constraint codes);
  `409 email_already_registered` (the ADR's own example). REG-02 / BR-005 allow disclosing it.
- **Decision:** `400 validation_failed` + `fieldErrors` for every failed field at once;
  `409 email_already_registered` for a duplicate, also when the unique index loses a race.

### Q8 [response] — What a successful registration returns

- **Status:** answered-from-repo
- **Question:** What does the caller get back?
- **Why it matters:** REG-04: the BFF establishes a session without a second request.
- **Recommended:** —
- **Answer:** AC-1 "credentials for a new session are returned"; the sign-in contract
  (US-01-01-api) already returns the token pair and expiries; ADR-010 sessions.
- **Decision:** `201` with the same credentials body as sign-in; the session row is created in the
  same transaction.

### Q9 [concurrency] — Duplicate under concurrency

- **Status:** answered-from-repo
- **Question:** How is "exactly one account" guaranteed?
- **Why it matters:** AC-3, NFR-003.
- **Recommended:** —
- **Answer:** D-01-15: unique index on `users.email_normalized`, normalized by trim +
  `toLowerCase()`.
- **Decision:** The unique violation rolls back the whole Unit of Work and maps to
  `409 email_already_registered`; no pre-check is relied on.

### Q10 [data] — Locale of the outbox event

- **Status:** answered-from-repo
- **Question:** Where does the event's locale come from?
- **Why it matters:** D-01-04; the verification email (US-01-06-api) reads it.
- **Recommended:** —
- **Answer:** D-01-04 (UI locale of the request, `en` fallback); `OutboxLocale` enum `en|uk`
  (schema.prisma).
- **Decision:** Request body `locale` (`en`|`uk`), missing or other → `en`.

## Decisions

- C1 (Q1): lengths in UTF-16 code units (`string.length`) — goes to D-01-11.
- C2 (Q2): upper `\p{Lu}`, lower `\p{Ll}`, digit `[0-9]`, special = not `\p{L}`/`\p{N}`; never
  trimmed — goes to D-01-11.
- C3 (Q3): email = WHATWG HTML5 regex after trim, ≤254 units, ASCII only — goes to D-01-11.
- C4 (Q4): Full Name = trim, 2–100 units, no `\p{Cc}`; stored trimmed — goes to D-01-11.
- C5 (Q5): Workspace `kind = PERSONAL`, no name column; OWNER Membership; one personal
  workspace per user — new epic decision D-01-27 (affects later workspace-reading stories).
- C6 (Q6): per-client `registration` throttle; duplicates count, validation errors don't;
  `429 rate_limited` + `Retry-After`; values in the spec.

## Assumptions

- A1: Consent is a body field that must be `true`; the stored value is the consent time
  (`termsAcceptedAt`, server clock). No Terms version is stored in MVP.
- A2: Timezone is validated by `Intl` (an IANA name the runtime knows); invalid or missing → `UTC`
  silently (AC-5), never a `400`. Stored on the user as `timeZone`.
- A3: The migration adds `users.terms_accepted_at`, `users.time_zone`, `app.workspaces`,
  `app.memberships`; it creates new tables and columns with defaults only (no destructive step).
- A4: The confirmation must equal the password exactly (`===`, no trim); a mismatch is reported
  on `passwordConfirmation`.

## Out of scope

- The verification email itself (US-01-06-api).
- Registration with Google (US-01-16-api).
- BFF session establishment and Welcome (US-01-03-web).

## Needs an ADR

- None so far.

## Spec checklist

- Endpoint `POST /api/v1/auth/register` (public, no guard); DTO fields `fullName`, `email`,
  `password`, `passwordConfirmation`, `acceptTerms`, `timeZone?`, `locale?`; class-validator rules
  per C1–C4, A4; `@ApiProperty` bounds; regenerated `packages/api-client`.
- Responses: `201` credentials (as sign-in); `400 validation_failed` + `fieldErrors` with codes per
  field; `409 email_already_registered`; `429 rate_limited` + `Retry-After` (C6).
- Domain rules: password policy, name, email syntax as pure functions; timezone fallback (A2).
- `workflows/registration`: one Unit of Work — throttle reserve, User (Unverified, consent time,
  timezone, name), Workspace (C5), OWNER Membership, outbox event (type, ids, locale; D-01-12),
  session (ADR-010); unique-violation → `409`; any failure → full rollback (AC-4).
- Module contracts: `identity` and `workspaces` expose minimal application contracts; no
  cross-module repository imports (AGENTS.md §3.6–3.7).
- Prisma migration (A3) and the `workspaces` module's first tables.
- Vector sets `fullName`, `email`, `password` (and `passwordConfirmation` mismatch cases) in
  `@archipelago/shared/validation-vectors` (ADR-004), incl. Cyrillic, emoji, boundaries 7/8/128/129
  and 1/2/100/101, control characters, BOM/whitespace trim, 254/255 email.
- Logging: one `info` line with `userId` on success; never the email, name or password
  (AGENTS.md §7).
- Throttle policy values and config keys (C6).

## Story changes

Applied after the human's "yes" (story.md v2):

- AC-1 → add "(personal Workspace of kind `PERSONAL`, D-01-27)".
- AC-2 → Given a field breaks its rule — Full Name trimmed 2–100 UTF-16 units without control
  characters (BR-006), email (trimmed, WHATWG HTML5 syntax, ≤254), password policy (BR-002 with
  the D-01-11 classes), confirmation mismatch, missing consent — then nothing is created and the
  response is `400 validation_failed` naming each failed field; the name, email and password rules
  ship shared vector sets that the tests iterate. _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06,
  ADR-004, D-01-11)_
- AC-3 → Given an email already registered in any letter case, including two concurrent
  registrations with one email, then exactly one account exists and the other request gets
  `409 email_already_registered`; repeated attempts from one client are throttled with
  `429 rate_limited`. _(REG-AC-03, REG-AC-04, REG-02, NFR-003, BR-005; C6)_
- Notes: replace "Character semantics of the rules: D-01-11 (OPEN)." with "Character semantics:
  D-01-11 (DECIDED). Workspace shape: D-01-27. Adds a `registration` throttle policy (C6)."
