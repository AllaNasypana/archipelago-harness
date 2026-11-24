---
id: US-01-13-api
epic: EPIC-01
layer: api
title: Get the signed-in account
risk: high
depends_on: null
brd_refs: [FR-045, FR-005, NFR-002]
epic_refs: [EV-AC-02, EV-AC-09, SES-AC-08]
version: 2
---

# US-01-13-api — Get the signed-in account

**As** a signed-in user **I want** the app to know my name and email status **so that** it can
show who is signed in and whether my email is verified.

- **AC-1** Given a valid session, when `GET /api/v1/account` is called, then `200` returns
  `{ fullName, email, emailVerified }` of the caller with `Cache-Control: no-store`. _(FR-045,
  EV-05, EV-AC-09)_
- **AC-2** Given no credential or a credential of a revoked session, then the request is refused
  as unauthenticated. _(SES-AC-08)_
- **AC-3** Given an Unverified user, then the request succeeds the same way. _(EV-AC-02,
  LOGIN-03)_
- **AC-4** Given any request, then only the caller's own account is returned, whatever identifiers
  the request carries. _(NFR-002)_
- **AC-5** Given existing users, when the migration runs, then each gets a Full Name (the email
  local part) and the column is required. _(D-01-17)_

Notes: module `identity`; the first protected endpoint, using the check of US-01-01-api. Consumers: US-00-04-web, US-01-07-web, US-01-08-web.
Adds `users.full_name` (D-01-17); US-01-03-api writes and validates it (BR-006). Decisions:
`clarification.md` C1–C4.

Out of scope: editing the Full Name (EPIC-09); timezone, language, password presence and resend
eligibility (owning stories).
