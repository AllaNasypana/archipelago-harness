---
id: US-01-05-api
epic: EPIC-01
layer: api
title: Sign out
risk: high
depends_on: null
brd_refs: [FR-004, BR-003]
epic_refs: [SES-AC-05]
version: 2
---

# US-01-05-api — Sign out

**As** a signed-in user **I want** signing out to revoke my credentials **so that** nobody can
continue my session.

- **AC-1** Given a live session, when `POST /api/v1/auth/sign-out` is called with its refresh
  token, then it returns `204` and afterwards its access token and refresh token are refused with
  `401 session_invalid`. _(SES-AC-05, SES-03, C1)_
- **AC-2** Given a refresh token that matches a revoked, expired or no session, when sign-out is
  called, then it returns `204` and nothing changes; a missing or malformed body is
  `400 validation_failed`. _(SES-03, C2)_

Notes: module `identity`. Small on purpose: the BFF part is US-01-05-web. No throttle; one info
log with `userId` on revoke (C3). Revokes only the current row, `sessionGeneration` unchanged
(ADR-010).
