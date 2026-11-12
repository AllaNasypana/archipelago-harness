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
version: 1
---

# US-01-03-web — Registration page

**As** a visitor **I want** a registration form that tells me what is wrong as I type **so that**
I can create my account in one go.

- **AC-1** Given a visitor, then the page shows Full Name, Email, Password and Confirm Password
  (hidden, Show/Hide), a Terms/Privacy consent checkbox, the full password checklist and a link to
  sign in. _(REG-AC-01, REG-AC-02, UI-01, UI-AC-01)_
- **AC-2** Given invalid input, then inline messages appear before submit, accepting and rejecting
  exactly the shared vector sets for Full Name, email and password, and a confirmation mismatch or
  missing consent is shown. _(REG-AC-02, REG-AC-03, REG-AC-05, REG-AC-06, BR-002)_
- **AC-3** Given the server answers "already registered", then "This email is already registered"
  is shown with a link to sign in. _(REG-AC-04, REG-02)_
- **AC-4** Given success, then a BFF session is established and Welcome opens; the browser timezone
  and the current locale were sent with the registration. _(REG-AC-08, ONB-AC-01, ONB-AC-03,
  REG-05, D-01-04)_
- **AC-5** Given the account was created but the session could not be established, then the user
  is offered sign-in and the registration is not submitted again. _(REG-AC-10, REG-03)_

UI: `docs/design/mockups/epic-01-auth/create-account.png`, `registration-states.png` (content area
only). Corrections: checklist per BR-002 (the mockup's "6–15 chars, letter+number" is superseded);
the explicit consent checkbox stays; Google elements arrive with US-01-11-web. Strings: `en` +
`uk`.

Notes: `features/auth`; imports the `fullName`, `email` and `password` vector sets written by
US-01-03-api (ADR-004). Layout and fields from US-00-03-web, session from US-00-02-web.
