---
artifact_type: backlog
epic: EPIC-01
version: 9
status: APPROVED
updated_at: 2026-11-24T20:13:11Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: fb914d2224d7 }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: fb914d2224d7 }
  - { path: apps/web/AGENTS.md, commit: 925726dc4316 }
  - { path: apps/web/docs/web-patterns.md, commit: 363a001507e7 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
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
  - {
      at: 2026-11-24T15:40:38Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Оновити лише pin web-patterns.md до d7e44db; EPIC-02 підтверджую; D-01-36 лишити',
    }
  - {
      at: 2026-11-24T17:23:48Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Оновити лише pins до fb914d2; більше нічого не змінювати',
    }
  - {
      at: 2026-11-24T19:38:45Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'Оновити лише pins до 363a001; більше нічого не змінювати',
    }
  - {
      at: 2026-11-24T20:12:42Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'Повторити рецензію на 381e013',
    }
---

# EPIC-01 Authentication and User Onboarding — Backlog

31 stories: 7 foundation (`US-00`, folder `epic-00/`) and 24 epic stories; 14 `api`, 17 `web`;
all 31 `DONE`, none `DROPPED`; the epic is in `EPIC_REVIEW`.
Table order is the delivery order. The onboarding steps (Project → Goal → Weekly Focus) and the Dashboard after
onboarding are not in this backlog: they are carried by EPIC-06 and EPIC-07 (D-01-01, D-01-02).
ADR-001…010 are all `Accepted`; `decisions.md` has no `OPEN` entry (D-01-01…37 are `DECIDED`).

## Stories

| ID                                               | Layer | Title                                   | Depends on   | Risk   | BRD refs                                       | Epic refs                                  | ACs | Status |
| ------------------------------------------------ | ----- | --------------------------------------- | ------------ | ------ | ---------------------------------------------- | ------------------------------------------ | --- | ------ |
| [US-00-01-api](../epic-00/US-00-01-api/story.md) | api   | Database access and Unit of Work        | —            | high   | BR-001, NFR-003                                | REG-03, §6.1                               | 3   | DONE   |
| [US-00-01-web](../epic-00/US-00-01-web/story.md) | web   | Localization setup                      | —            | high   | NFR-005                                        | UI-AC-05                                   | 4   | DONE   |
| [US-00-02-api](../epic-00/US-00-02-api/story.md) | api   | Transactional outbox and email delivery | —            | high   | BR-001, NFR-004                                | REG-03, EV-01, EV-AC-01, §7.10             | 5   | DONE   |
| [US-00-02-web](../epic-00/US-00-02-web/story.md) | web   | BFF session store and cookie            | —            | high   | NFR-001, NFR-004                               | SES-05, SES-AC-04, §7.1                    | 5   | DONE   |
| [US-00-03-web](../epic-00/US-00-03-web/story.md) | web   | Auth layout and form fields             | —            | normal | NFR-005, NFR-006, NFR-007                      | UI-AC-01…04, UI-AC-06                      | 5   | DONE   |
| [US-01-01-api](US-01-01-api/story.md)            | api   | Sign in with email and password         | —            | high   | FR-002, BR-003, BR-005, NFR-004                | LOGIN-AC-02, 07, 08, SES-AC-08, 11         | 5   | DONE   |
| [US-01-12-api](US-01-12-api/story.md)            | api   | Throttle sign-in attempts               | —            | high   | FR-002, BR-005, NFR-004, NFR-008               | LOGIN-AC-05, 06                            | 4   | DONE   |
| [US-01-13-api](US-01-13-api/story.md)            | api   | Get the signed-in account               | —            | high   | FR-045, FR-005, NFR-002                        | EV-AC-02, 09, SES-AC-08                    | 4   | DONE   |
| [US-00-04-web](../epic-00/US-00-04-web/story.md) | web   | App shell                               | US-01-13-api | high   | FR-045, NFR-005, NFR-007                       | §8 shared visual language, UF-04 step 1    | 5   | DONE   |
| [US-01-01-web](US-01-01-web/story.md)            | web   | Sign-in page                            | US-01-12-api | high   | FR-002, NFR-006                                | LOGIN-AC-01…05, UI-02                      | 5   | DONE   |
| [US-00-05-web](../epic-00/US-00-05-web/story.md) | web   | Refine form styles and error toasts     | —            | normal | NFR-005, NFR-007, FR-002                       | UI-AC-01…04, LOGIN-AC-02, 05, UI-02        | 5   | DONE   |
| [US-01-04-api](US-01-04-api/story.md)            | api   | Session refresh and lifetime            | —            | high   | FR-003, BR-003                                 | SES-AC-01…03, 08                           | 4   | DONE   |
| [US-01-15-web](US-01-15-web/story.md)            | web   | Renew and end sessions in the BFF       | US-01-04-api | high   | FR-003, NFR-001                                | SES-AC-03, 08, UF-03                       | 4   | DONE   |
| [US-01-04-web](US-01-04-web/story.md)            | web   | Session Expired and recovery            | US-01-04-api | high   | FR-003                                         | SES-AC-09…11, UI-03                        | 5   | DONE   |
| [US-01-05-api](US-01-05-api/story.md)            | api   | Sign out                                | —            | high   | FR-004, BR-003                                 | SES-AC-05                                  | 2   | DONE   |
| [US-01-05-web](US-01-05-web/story.md)            | web   | Log out from the profile menu           | US-01-05-api | high   | FR-004, FR-045                                 | SES-AC-05…07, UI-04, UF-04                 | 4   | DONE   |
| [US-01-02-web](US-01-02-web/story.md)            | web   | Welcome screen                          | —            | normal | FR-007                                         | ONB-AC-04…06, 18…20, 23, 29, UI-AC-06, 07  | 4   | DONE   |
| [US-01-03-api](US-01-03-api/story.md)            | api   | Register an account                     | —            | high   | FR-001, BR-001, 002, 005, 006, NFR-003         | REG-AC-02…07, 09, 10, ONB-AC-01, 02        | 5   | DONE   |
| [US-01-03-web](US-01-03-web/story.md)            | web   | Registration page                       | US-01-03-api | high   | FR-001, BR-002, BR-006                         | REG-AC-01…06, 08, 10, ONB-AC-01, 03, UI-01 | 5   | DONE   |
| [US-01-06-api](US-01-06-api/story.md)            | api   | Verify email                            | —            | high   | FR-005, BR-004, NFR-003, NFR-004               | EV-AC-01, 03…05, 11, UI-14                 | 5   | DONE   |
| [US-01-06-web](US-01-06-web/story.md)            | web   | Verify email pages                      | US-01-06-api | high   | FR-005                                         | EV-AC-04, 10…12, UI-10, UI-11              | 5   | DONE   |
| [US-01-07-web](US-01-07-web/story.md)            | web   | Unverified banner on Dashboard          | US-01-13-api | high   | FR-005, NFR-005                                | EV-AC-08, UI-12                            | 4   | DONE   |
| [US-01-14-api](US-01-14-api/story.md)            | api   | Resend the verification email           | —            | high   | FR-005, BR-004, NFR-008                        | EV-AC-06, 07, 12                           | 5   | DONE   |
| [US-01-08-web](US-01-08-web/story.md)            | web   | Email status on the Account page        | US-01-14-api | high   | FR-005, FR-011, NFR-005                        | EV-AC-06, 09, UI-13                        | 4   | DONE   |
| [US-01-09-api](US-01-09-api/story.md)            | api   | Request a password reset                | —            | high   | FR-006, BR-004, BR-005, NFR-004, 008           | RESET-AC-01…04                             | 5   | DONE   |
| [US-01-09-web](US-01-09-web/story.md)            | web   | Forgot password and Check your inbox    | US-01-09-api | normal | FR-006                                         | RESET-AC-01, 04, 11, UI-06, UI-07          | 4   | DONE   |
| [US-01-10-api](US-01-10-api/story.md)            | api   | Reset the password                      | —            | high   | FR-006, BR-002, BR-003, BR-004, NFR-003        | RESET-AC-02, 05…10, SES-AC-12              | 5   | DONE   |
| [US-01-10-web](US-01-10-web/story.md)            | web   | Reset password form and result          | US-01-10-api | high   | FR-006, BR-002                                 | RESET-AC-05, 09, 11, UI-08, UI-09          | 4   | DONE   |
| [US-01-16-api](US-01-16-api/story.md)            | api   | Sign in or register with Google         | —            | high   | FR-047, BR-033, BR-001, BR-003, NFR-001, 004   | GOOG-AC-02…04, 08…10                       | 5   | DONE   |
| [US-01-17-api](US-01-17-api/story.md)            | api   | Link Google to an existing account      | —            | high   | FR-047, FR-002, FR-006, BR-033, BR-003, BR-005 | GOOG-AC-05…07, 11, 12                      | 5   | DONE   |
| [US-01-11-web](US-01-11-web/story.md)            | web   | Continue with Google buttons and flow   | US-01-16-api | high   | FR-047, NFR-001, NFR-004, NFR-006              | GOOG-AC-01, 04, 08, 10, UI-19, UF-08       | 5   | DONE   |

- **Order.** Sign-in comes before registration so credential issuance and the protected-operation
  check exist when registration signs the user in (REG-04). The account read (US-01-13-api) comes
  before the app shell because the profile button shows the user's name. Google comes last: it
  reuses sign-in, registration, throttling and reset, and needs ADR-002 accepted.
- **US-00-05-web next** (backlog v4): it changes the shared form primitives, tokens and error
  display (D-01-19, D-01-20) that every READY web form uses, so it comes right after the sign-in
  page it refines and before the next web story.
- **`depends_on`** names the one api story whose contract a web story consumes. US-01-01-web names
  US-01-12-api because the throttled response completes the sign-in contract of US-01-01-api.
  Web stories with `—` call no API (pure UI or BFF plumbing). Api stories have none.
- **Validation vectors (ADR-004).** US-01-03-api writes the `fullName` (BR-006), `email`
  (REG-AC-03) and `password` (BR-002) sets. US-01-03-web, US-01-09-web and US-01-10-web import
  them; US-01-09-api and US-01-10-api iterate them. The sign-in form mirrors no rule (only required
  fields, PWD-02), so it needs no set.
- **Settled patterns are not re-decided.** Every web story follows web-patterns §2 (optimistic
  redirects), §7 (BFF error format), §8–§9 (file and style layout) and §10 (locale in the URL,
  `en`/`uk` keys in the same change); every api story follows api-patterns §1 (Unit of Work) and §3
  (test levels).
- **Justified size exceptions:** US-01-03-api and US-01-16-api span `identity` and `workspaces`
  through `workflows/registration` because provisioning is one Unit of Work (AGENTS.md §3.9).

## Coverage

| Epic AC        | Covered by                                             | Note                                                              |
| -------------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| REG-AC-01      | US-01-03-web                                           |                                                                   |
| REG-AC-02…06   | US-01-03-api, US-01-03-web                             | api authoritative and owns the vector sets; web mirrors them      |
| REG-AC-07      | US-01-03-api, US-00-01-api                             |                                                                   |
| REG-AC-08      | US-01-03-web, US-00-02-web                             |                                                                   |
| REG-AC-09      | US-01-03-api                                           |                                                                   |
| REG-AC-10      | US-01-03-api, US-01-03-web                             | api: nothing partial; web: post-commit session failure → sign in  |
| LOGIN-AC-01    | US-01-01-web                                           |                                                                   |
| LOGIN-AC-02    | US-01-01-api, US-01-01-web, US-00-05-web               | 00-05: message shown as a dismissible toast (D-01-20)             |
| LOGIN-AC-03…04 | US-01-01-web, US-00-03-web                             |                                                                   |
| LOGIN-AC-05    | US-01-12-api, US-01-01-web, US-00-05-web               | web shows the rate-limited state; 00-05: toast + button countdown |
| LOGIN-AC-06    | US-01-12-api                                           |                                                                   |
| LOGIN-AC-07…08 | US-01-01-api                                           |                                                                   |
| SES-AC-01…02   | US-01-04-api                                           |                                                                   |
| SES-AC-03      | US-01-04-api, US-01-15-web                             |                                                                   |
| SES-AC-04      | US-00-02-web                                           |                                                                   |
| SES-AC-05      | US-01-05-api, US-01-05-web                             |                                                                   |
| SES-AC-06…07   | US-01-05-web                                           |                                                                   |
| SES-AC-08      | US-01-01-api, US-01-04-api, US-01-13-api, US-01-15-web | revoked (01), expired (04), first protected read (13), BFF (15)   |
| SES-AC-09…10   | US-01-04-web                                           |                                                                   |
| SES-AC-11      | US-01-01-api, US-01-04-web                             | api revokes; web shows "signed in on another device"              |
| SES-AC-12      | US-01-10-api                                           |                                                                   |
| EV-AC-01       | US-01-06-api, US-00-02-api                             |                                                                   |
| EV-AC-02       | US-01-13-api, US-01-01-api                             | no verification guard; also LOGIN-AC-08                           |
| EV-AC-03       | US-01-06-api                                           |                                                                   |
| EV-AC-04       | US-01-06-api, US-01-06-web                             |                                                                   |
| EV-AC-05       | US-01-06-api                                           |                                                                   |
| EV-AC-06       | US-01-14-api, US-01-08-web                             |                                                                   |
| EV-AC-07       | US-01-14-api                                           |                                                                   |
| EV-AC-08       | US-01-07-web                                           |                                                                   |
| EV-AC-09       | US-01-13-api, US-01-08-web                             |                                                                   |
| EV-AC-10       | US-01-06-web                                           |                                                                   |
| EV-AC-11       | US-01-06-api, US-01-06-web                             |                                                                   |
| EV-AC-12       | US-01-14-api, US-01-06-web                             |                                                                   |
| RESET-AC-01    | US-01-09-api, US-01-09-web                             |                                                                   |
| RESET-AC-02    | US-01-09-api, US-01-10-api                             | issue (09), consume (10)                                          |
| RESET-AC-03    | US-01-09-api                                           |                                                                   |
| RESET-AC-04    | US-01-09-api, US-01-09-web                             |                                                                   |
| RESET-AC-05    | US-01-10-api, US-01-10-web                             |                                                                   |
| RESET-AC-06…08 | US-01-10-api                                           |                                                                   |
| RESET-AC-09    | US-01-10-api, US-01-10-web                             |                                                                   |
| RESET-AC-10    | US-01-10-api                                           |                                                                   |
| RESET-AC-11    | US-01-09-web, US-01-10-web                             |                                                                   |
| ONB-AC-01      | US-01-03-api, US-01-03-web                             |                                                                   |
| ONB-AC-02      | US-01-03-api                                           |                                                                   |
| ONB-AC-03      | US-01-03-web                                           |                                                                   |
| ONB-AC-04      | US-01-02-web (Skip for Now); **deferred**              | Create First Project button → EPIC-06, D-01-01                    |
| ONB-AC-05…06   | US-01-02-web                                           |                                                                   |
| ONB-AC-07…17   | **deferred**                                           | onboarding steps → EPIC-06, D-01-01; forms reusable per D-01-09   |
| ONB-AC-18…19   | US-01-02-web (Welcome); **deferred**                   | later steps → EPIC-06, D-01-01                                    |
| ONB-AC-20      | US-01-02-web                                           |                                                                   |
| ONB-AC-21…22   | **deferred**                                           | meaningful only once steps save records → EPIC-06, D-01-01        |
| ONB-AC-23      | US-01-02-web                                           |                                                                   |
| ONB-AC-24      | **deferred**                                           | → EPIC-06, D-01-01                                                |
| ONB-AC-25…28   | **deferred**                                           | Dashboard content → EPIC-07, D-01-02                              |
| ONB-AC-29      | US-01-02-web                                           |                                                                   |
| GOOG-AC-01     | US-01-11-web                                           |                                                                   |
| GOOG-AC-02…03  | US-01-16-api                                           |                                                                   |
| GOOG-AC-04     | US-01-16-api, US-01-11-web                             | api signs in; web routes Welcome / Dashboard / return destination |
| GOOG-AC-05…07  | US-01-17-api                                           |                                                                   |
| GOOG-AC-08     | US-01-16-api, US-01-11-web                             | api rejects; web shows the GOOG-07 message                        |
| GOOG-AC-09     | US-01-16-api                                           |                                                                   |
| GOOG-AC-10     | US-01-16-api, US-01-11-web                             |                                                                   |
| GOOG-AC-11…12  | US-01-17-api                                           | accounts without a password: sign-in and reset                    |
| UI-AC-01…04    | US-00-03-web, US-00-05-web                             | used by US-01-01/03/04/10-web; 00-05 refines focus and errors     |
| UI-AC-05       | US-00-01-web                                           | every web story ships `en` + `uk` keys (web-patterns §10)         |
| UI-AC-06       | US-00-03-web, US-01-02-web                             |                                                                   |
| UI-AC-07       | US-01-02-web (Skip for Now); **deferred**              | Create First Project → EPIC-06, D-01-01                           |
| UI-AC-08       | **deferred**                                           | progress indicator spans the steps → EPIC-06, D-01-01, D-01-09    |

Requirements outside §5 that need an explicit home:

| Requirement                                  | Covered by                               | Note                                            |
| -------------------------------------------- | ---------------------------------------- | ----------------------------------------------- |
| REG-05 timezone (UTC fallback), consent time | US-01-03-api, US-01-03-web, US-01-16-api |                                                 |
| ONB-07 Welcome not re-offered                | US-01-02-web                             |                                                 |
| UI-14 verification email template            | US-01-06-api                             | reset email in US-01-09-api; locale per D-01-04 |
| UI-15…17 onboarding step screens             | **deferred**                             | → EPIC-06, D-01-01                              |
| UI-18 Dashboard after onboarding             | **deferred**                             | → EPIC-07, D-01-02                              |
| NFR-006 Login usable at 360 px               | US-00-03-web, US-01-01-web, US-01-11-web |                                                 |
| GOOG-08, UI-20 Google-only Account page      | **out of scope**                         | EPIC-09 (FR-010, FR-011, FR-046), D-01-08       |
| FR-045 profile-menu shortcuts                | **out of scope**                         | arrive with their EPIC-09 pages, D-01-07        |

### Carried over

- **Into EPIC-01:** none. No other epic's `decisions.md` hands off to EPIC-01 (only `epic-01`
  has one; `epic-00` has none).
- **Out of EPIC-01** (applied above, owned by the receiving backlogs):

| Decision | Hands off to    | What this backlog does                                                                       |
| -------- | --------------- | -------------------------------------------------------------------------------------------- |
| D-01-01  | EPIC-06         | ONB-AC-04 (button), 07…22, 24, UI-AC-08, UI-15…17 deferred; Welcome ships Skip for Now only  |
| D-01-02  | EPIC-07         | ONB-AC-25…28, UI-18 deferred; US-00-04-web ships a placeholder Dashboard                     |
| D-01-09  | EPIC-02, 03, 06 | constraint on their create forms only; no EPIC-01 story                                      |
| D-01-35  | EPIC-02         | v5: server-only auth entry for `proxy.ts` and route handlers (epic-review F5); no story here |
| D-01-36  | deployment work | v5: Caddy access log omits the Google callback query (F6); no epic exists yet to receive it  |
| D-01-37  | EPIC-02         | v5: protected pages move from `instant = false` to Suspense session reads; no story here     |

## Open questions

Nothing blocks slicing. Each item below blocks the named story at the stage given.

**Needs an ADR** (api-patterns §4, web-patterns §10, AGENTS.md §5, §7) — the first story that needs
it is `BLOCKED` until the ADR is accepted:

| Convention / decision                           | First story needing it | Later users                                           | Status (v5)      |
| ----------------------------------------------- | ---------------------- | ----------------------------------------------------- | ---------------- |
| ID strategy                                     | US-00-02-api           | every api story adding a table                        | ADR-005 Accepted |
| Date/time handling (storage, expiry, transport) | US-00-02-api           | US-01-01/04/06/09/10/14-api (deadlines, token expiry) | ADR-006 Accepted |
| Logging format                                  | US-00-02-api           | US-01-12-api (abuse telemetry), every api story       | ADR-007 Accepted |
| API error format                                | US-01-01-api           | every api endpoint; mapped once in `lib/api` (web §7) | ADR-008 Accepted |
| Password hashing algorithm and parameters       | US-01-01-api           | US-01-03-api, US-01-10-api (AGENTS.md §7, epic §7.2)  | ADR-009 Accepted |
| Session versioning / generation (epic §6.3)     | US-01-01-api           | US-01-04/05/10/16/17-api (D-01-03)                    | ADR-010 Accepted |
| Pagination                                      | none in EPIC-01        | —                                                     | not needed       |
| Locale-aware plural/number formatting           | none in EPIC-01        | —                                                     | not needed       |

- **Plural formatting (v5): no ADR needed in EPIC-01.** Every `uk` countdown is worded without a
  plural form ("{seconds} с", web-patterns §10, US-01-01-web), so no story formats plurals. A
  later story that needs locale-aware date, number or plural formatting still proposes the ADR
  (web-patterns §10, "Not decided yet").
- **ADR-002 is `Accepted` (v5)** and was followed by US-01-16-api, US-01-17-api and US-01-11-web
  (D-01-08).
- **D-01-11 is `DECIDED` (v5)** — character semantics of the mirrored rules (human, 2026-11-18,
  US-01-03-api CLARIFICATION); see [decisions.md](decisions.md).
- **D-01-21 is `DECIDED` (v5)** — `#FF5A00` only on white surfaces, `#c2410c` elsewhere (human,
  2026-11-15, US-00-05-web CLARIFICATION); see [decisions.md](decisions.md).
- **No ADR needed for `sonner` (v4):** AGENTS.md §3.12 and §9 require an ADR for boundaries,
  module or data ownership, deployment and major components; a UI library falls under §5
  ("demonstrated need"), as `lucide-react` did in US-00-03-web. The need is D-01-20.
- **PRD drift: PRD §4 / §15 "Settings" vs BRD A9, FR-011 and EPIC-01 EV-05.** The PRD lists email
  status (and name, change password, deletion) under Settings; the BRD and the epic put them on the
  Account page. The epic wins; US-01-08-web uses `/account` (D-01-06). The owner may fix the PRD.
- **PRD scope check:** no story slices a PRD §4 Excluded / Later item (no social login other than
  Google, no Remember Me, MFA, avatar or admin UI).

## Feedback addressed (v6)

Comment of 2026-11-24T15:40:38Z (HUMAN_BACKLOG_APPROVAL):

| Request                            | What changed                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Re-pin only `web-patterns.md`      | `apps/web/docs/web-patterns.md` pinned at `d7e44dbd3dc6`; every other pin re-checked, unchanged |
| EPIC-02 confirmed                  | D-01-35 and D-01-37 keep **Hands off to** EPIC-02, now confirmed by the owner                   |
| Keep D-01-36                       | Unchanged: hands off to deployment/infrastructure work, epic to be named later                  |
| Nothing else (implied: no stories) | No row, story or count changed; `decisions.md` stays v30                                        |

## Amendment (v5)

- **Refresh only, for EPIC_REVIEW** (epic-review v1 F1). No story added, changed or dropped; every
  row and every `story.md` is unchanged.
- **Refreshed:** `inputs` (ADR-002, ADR-008, ADR-010, api-patterns, web-patterns,
  `decisions.md` v30), the header counts (31 `DONE`), the "Needs an ADR" table and Open
  questions.
- **Decisions:** `decisions.md` v30 adds D-01-35, D-01-36 and D-01-37, each with **Hands off
  to**, so a later backlog finds them (epic-review F5, F6 and the Suspense follow-up); listed
  under Carried over.
- **Drop on approval:** none.

## Feedback addressed (v5)

Comment of 2026-11-24T10:33:14Z (BACKLOG_AMEND):

| Request                                                    | What changed                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Current inputs (decisions, ADR, patterns)                  | `inputs` re-pinned to the latest commits; `decisions.md` pinned at v30 (v29 + below) |
| Counters                                                   | Header: 31 stories, all `DONE`                                                       |
| Open questions: D-01-11 / D-01-21 closed, ADR-002 Accepted | Open questions rewritten; both decisions `DECIDED`, ADR-002 `Accepted`               |
| No ADR for plurals                                         | Plural row "not needed"; note cites web-patterns §10 ("{seconds} с")                 |
| No new stories                                             | None added; Drop on approval: none                                                   |
| F5 Edge `BroadcastChannel` (US-01-05-web follow-up)        | D-01-35, Hands off to EPIC-02                                                        |
| F6 Caddy log rule for `/api/auth/google/callback`          | D-01-36, Hands off to the deployment/infrastructure work (no epic yet)               |
| Protected pages to Suspense instead of `instant = false`   | D-01-37, Hands off to EPIC-02                                                        |

## Amendment (v4)

- **Added:** [US-00-05-web](../epic-00/US-00-05-web/story.md) — Refine form styles and error
  toasts (`PROPOSED`, `risk: normal`, `depends_on: null`), placed after US-01-01-web. Foundation
  ID because the work is shared tokens, `components/ui` primitives and the toast host; the
  sign-in form is the first adopter. ID checked unused in Git history.
- **Decisions:** D-01-19 (two oranges, supersedes D-01-14 — D-01-14 kept, with a note), D-01-20
  (toasts and field errors), D-01-21 (OPEN, accent contrast on non-white surfaces).
- **DONE stories touched by behavior, not by file:** US-01-01-web AC-3/AC-4 display (alert →
  toast, countdown on the button) and US-00-03-web focus styles change through US-00-05-web;
  their `story.md` files are unchanged.
- **READY stories constrained, not replaced** (each applies D-01-19 / D-01-20 at its own
  CLARIFICATION; their `story.md` files are unchanged):
  - US-01-03-web AC-2 "inline messages appear before submit" — reconcile with D-01-20
    (validated on submit, cleared on edit);
  - US-01-09-web AC-2 and US-01-10-web "server error with retry" — toast per D-01-20, retry
    placement to settle;
  - US-01-11-web AC-4 dismissible Google error — a D-01-20 toast fits;
  - US-01-04-web, US-01-08-web — form-level and cooldown messages per D-01-20;
  - email syntax check stays with US-01-03-web / US-01-09-web / US-01-10-web once D-01-11 is
    decided (not in US-00-05-web).
- **Also refreshed:** `inputs` (ADR-005…010 and the changed rule files), the "Needs an ADR"
  table now shows the accepted ADRs.
- **Drop on approval:** none.

## Feedback addressed (v4)

Comment of 2026-11-14T22:11:29Z (BACKLOG_AMEND):

| Request                                                                     | What changed                                                                                     |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Web story for form refinements                                              | US-00-05-web added after US-01-01-web, 5 ACs                                                     |
| `#FF5A00` accent, `#c2410c` for fills under white text (supersedes D-01-14) | D-01-19 (new, DECIDED); D-01-14 keeps its number with a "superseded by D-01-19" note; story AC-1 |
| 2px state border on focus, no shadow; Show/Hide without own ring/hover      | story AC-2                                                                                       |
| Small shadow on form buttons; link hover                                    | story AC-2                                                                                       |
| Persistent error toasts (sonner), field errors under fields                 | D-01-20 (new, DECIDED); story AC-3                                                               |
| 429 toast, countdown on the disabled button                                 | D-01-20; story AC-4                                                                              |
| Clear a field's error on edit, re-validate on submit; invalid sends nothing | D-01-20; story AC-5                                                                              |
| Email syntax check deferred until D-01-11                                   | story Out of scope; Amendment names the forms that keep it                                       |
| ADR needed for sonner or anything else?                                     | No ADR for `sonner` (Open questions). New OPEN D-01-21: accent contrast below 3:1 off white      |

## Feedback addressed (v3)

Comment of 2026-11-12T11:43:54Z (HUMAN_BACKLOG_APPROVAL):

| Request                                 | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keep US-00-01-api and US-00-01-web DONE | Both rows copied unchanged; their `story.md` files untouched.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Write every other story anew; ID policy | 28 new `story.md` (v1). IDs kept where the scope is the same: US-00-02-api, US-00-02/03/04-web, US-01-01-api/web, US-01-02-web, US-01-03…06-api/web, US-01-07-web, US-01-08-web, US-01-09…10-api/web, US-01-11-web (US-01-01-api and US-01-04-web keep their capability; throttling and BFF renewal moved out). **Retired** (scope split, never to be reused): **US-01-07-api** → US-01-13-api (account read) + US-01-14-api (resend); **US-01-11-api** → US-01-16-api + US-01-17-api. **New:** US-01-12-api (throttling split from sign-in), US-01-15-web (BFF renewal split from Session Expired). New IDs checked unused in Git history. |
| layer_rules, web-patterns §10           | Stories cite web-patterns §2, §7, §9, §10 and api-patterns §1, §3 instead of deciding them (e.g. no "i18n library chosen in PLANNING"; locale prefix on redirects and return paths). Session-cookie redirects placed in US-00-02-web per §2.                                                                                                                                                                                                                                                                                                                                                                                                |
| ADR-004                                 | US-01-03-api owns the `fullName`, `email`, `password` sets; each web form names the set it imports; owner is earlier than every importer. See Stories → Validation vectors.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| PRD scope and drift                     | Scope check and one drift note under Open questions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| api-patterns §4 conventions             | "Needs an ADR" table with the first story for each, plus password hashing, session versioning and plural formatting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Carry-overs D-01-01, D-01-02, D-01-09   | Coverage and Carried over cite them. `decisions.md` v5 adds the missing **Hands off to: EPIC-07** to D-01-02 so the EPIC-07 backlog finds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

Also new in this version: the account read (US-01-13-api) gives the app shell its name instead of
a hidden API call; D-01-11 is raised as OPEN.

Non-blocking findings in the DONE rows (copied unchanged as requested): the US-00-01-api row says 3
ACs while its `story.md` v2 has 4; the US-00-01-web row says `high` while its `story.md` says
`normal`.
