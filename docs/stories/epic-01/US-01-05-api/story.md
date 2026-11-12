---
id: US-01-05-api
epic: EPIC-01
layer: api
title: Sign out
risk: high
depends_on: null
brd_refs: [FR-004, BR-003]
epic_refs: [SES-AC-05]
version: 1
---

# US-01-05-api — Sign out

**As** a signed-in user **I want** signing out to revoke my credentials **so that** nobody can
continue my session.

- **AC-1** Given a signed-in session, when sign-out is requested, then its access and refresh
  credentials are refused afterwards. _(SES-AC-05, SES-03)_
- **AC-2** Given sign-out with credentials that are already revoked or expired, then it succeeds
  without error and changes nothing else. _(SES-03, fail closed)_

Notes: module `identity`. Small on purpose: the BFF part is US-01-05-web.
