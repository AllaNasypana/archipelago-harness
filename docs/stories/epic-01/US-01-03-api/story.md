---
id: US-01-03-api
epic: EPIC-01
layer: api
title: Register an account
risk: high
depends_on: null
brd_refs: [FR-001, BR-001, BR-002, BR-005, BR-006, NFR-003]
epic_refs:
  [
    REG-AC-02,
    REG-AC-03,
    REG-AC-04,
    REG-AC-05,
    REG-AC-06,
    REG-AC-07,
    REG-AC-09,
    REG-AC-10,
    ONB-AC-01,
    ONB-AC-02,
  ]
version: 1
---

# US-01-03-api — Register an account

**As** a visitor **I want** to create an account **so that** I get a personal Workspace and am
signed in at once.

- **AC-1** Given a valid Full Name, email, password, matching confirmation and consent, then the
  User (Unverified, with consent time and timezone), personal Workspace, OWNER Membership and a
  registration outbox event are committed in one transaction, and credentials for a new session
  are returned. _(REG-AC-07, REG-AC-09, ONB-AC-01, ONB-AC-02, REG-04)_
- **AC-2** Given a field breaks its rule — Full Name trimmed 2–100 (BR-006), email syntax,
  password policy (BR-002), confirmation mismatch, missing consent — then nothing is created and
  the response names each failed field; the name, email and password rules ship shared vector sets
  that the tests iterate. _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06, ADR-004)_
- **AC-3** Given an email already registered in any letter case, including two concurrent
  registrations with one email, then exactly one account exists and the other request gets the
  "already registered" outcome. _(REG-AC-03, REG-AC-04, REG-02, NFR-003)_
- **AC-4** Given any write of the registration fails, then no User, Workspace, Membership or event
  remains. _(REG-AC-10, BR-001)_
- **AC-5** Given the browser sent a valid IANA timezone, then it becomes the profile timezone;
  missing or invalid, it is UTC. _(REG-05)_

Notes: `workflows/registration` coordinates `identity` and `workspaces` in one Unit of Work
(api-patterns §1, AGENTS.md §3.9) — the justified exception to one module per story. Writes the
vector sets `fullName`, `email` and `password` in `@archipelago/shared/validation-vectors`
(ADR-004); US-01-03-web, US-01-09-api/web and US-01-10-api/web reuse them. The event carries the
request locale (D-01-04); the verification email is US-01-06-api. Character semantics of the rules:
D-01-11 (OPEN).
