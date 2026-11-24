---
id: US-01-03-web
epic: EPIC-01
layer: web
title: Registration page
risk: high
depends_on: US-01-03-api
brd_refs: [FR-001, BR-002, BR-006]
epic_refs:
  [
    REG-AC-01,
    REG-AC-02,
    REG-AC-03,
    REG-AC-04,
    REG-AC-05,
    REG-AC-06,
    REG-AC-08,
    REG-AC-10,
    ONB-AC-01,
    ONB-AC-03,
    UI-01,
  ]
version: 2
---

# US-01-03-web — Registration page

**As** a visitor **I want** a registration form that tells me what is wrong as I type **so that**
I can create my account in one go.

- **AC-1** Given a visitor on `/<locale>/register`, then the page shows Full Name, Email, Password
  and Confirm Password (hidden, Show/Hide), a Terms/Privacy consent checkbox whose Terms of Service
  and Privacy Policy links open the placeholder pages in a new tab, the full password checklist and
  a link to sign in. _(REG-AC-01, REG-AC-02, UI-01, UI-AC-01, D-01-28)_
- **AC-2** Given invalid input, when the visitor submits, then nothing is sent and each failing
  field shows its error under it, accepting and rejecting exactly the shared vector sets for Full
  Name, email, password and confirmation, including a confirmation mismatch and missing consent;
  editing a field clears its error (D-01-20). While the password is typed, the checklist marks each
  BR-002 rule as met or not met. _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06, BR-002, D-01-11,
  D-01-20)_
- **AC-3** Given the server answers "already registered", then "This email is already registered"
  is shown under the Email field with a link to sign in, and Email is focused. _(REG-AC-04,
  REG-02)_
- **AC-4** Given success, then a BFF session is established and Welcome opens directly; the browser
  timezone and the current locale were sent with the registration, and the BFF forwarded
  `X-Client-Ip`. _(REG-AC-08, ONB-AC-01, ONB-AC-03, REG-05, D-01-04, D-01-16, D-01-23)_
- **AC-5** Given the account was created but the session could not be established, then the form
  is replaced by a message offering sign-in, and the registration cannot be submitted again.
  _(REG-AC-10, REG-03)_

UI: `docs/design/mockups/epic-01-auth/create-account.png`, `registration-states.png` (content area
only). Corrections: checklist per BR-002 (the mockup's "6–15 chars, letter+number" is superseded);
the explicit consent checkbox stays; Google elements arrive with US-01-11-web. Strings: `en` +
`uk`.

Notes: `features/auth`; imports the `fullName`, `email` and `password` vector sets written by
US-01-03-api (ADR-004). Layout and fields from US-00-03-web, session from US-00-02-web.

Out of scope: the mockup's "Account Created!" panel; real Terms of Service and Privacy Policy
content; the Next.js navigation insight in `lib/auth/session.ts` (clarification C6).
