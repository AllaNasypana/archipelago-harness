---
id: US-05-16-web
epic: EPIC-05
layer: web
title: Re-read the visible page when the Workspace revision changes
risk: high
depends_on: US-05-13-api
brd_refs: [NFR-002, NFR-003]
epic_refs: [D-05-18, D-05-19, D-05-20, D-05-24, D-05-28]
version: 2
---

# US-05-16-web — Re-read the visible page when the Workspace revision changes

**As** a signed-in user with the same Workspace open on another tab or device **I want** the page
I am looking at to show a change made there without my leaving the tab **so that** two open
windows side by side agree.

- **AC-1** Given a visible tab that is online, when the Workspace revision read through a BFF
  `GET` differs from the baseline, then the page re-reads as US-05-15-web does, with the same
  hold; an unchanged revision re-reads nothing. The baseline is the first revision read after the
  page loads and after each return re-read, adopted without a re-read. _(D-05-18 (2); D-05-19)_
- **AC-2** Given the tab is visible and online, then the revision is read every 5 seconds; given
  it is hidden or offline, then it is not read; when it is visible and online again, polling
  resumes 5 seconds later, with no immediate poll. _(D-05-24)_
- **AC-3** Given the BFF revision route, then it reads the api with the server-side session only,
  returns no token or session data, and answers an ended session `401 { code }` the way the other
  BFF `GET` reads do (no session change in a `GET`); and given a poll fails (an ended session
  included), then the page does not redirect, shows no toast, changes nothing, and polling
  continues. _(NFR-002; D-03-41; D-05-28)_

UI: no new screen and no mockup state. Strings: none expected; any new one `en` + `uk`.

Notes: `depends_on` US-05-13-api (the revision endpoint and the regenerated client); it builds on
the listener and hold of US-05-15-web, earlier in the order. The BFF route is a new GET route
handler in `app/api` (web pattern 11 for its session rules, 7 for errors). The re-read after the
tab's own change is not doubled: the tab learns its own new revision without a second re-read,
settled at SPECIFICATION. D-05-24 and D-05-28 decided at CLARIFICATION. Risk high (owner, 2026-12-14, for the whole re-read work). The checks across windows,
browsers and devices are deferred to US-05-20-ops.
