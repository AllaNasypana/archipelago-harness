---
artifact_type: backlog
epic: EPIC-01
version: 3
status: APPROVED
updated_at: 2026-11-12T15:41:37Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: AGENTS.md, commit: ae6b8e9275f2 }
  - { path: apps/api/AGENTS.md, commit: e417318873ab }
  - { path: apps/api/docs/api-patterns.md, commit: e417318873ab }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: e417318873ab }
feedback:
  - {
      at: 2026-11-12T11:43:54Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Re-slice EPIC-01 under the revised harness. Keep US-00-01-api and US-00-01-web as DONE rows, unchanged. Write every other story anew (their story.md files were removed on purpose); keep an ID when the story keeps its scope, never reuse a dropped ID. Apply: layer_rules incl. apps/api/docs/api-patterns.md and apps/web/docs/web-patterns.md §10 (no story re-decides what they settle); ADR-004 (an api story whose rule a web form mirrors owns its vector set); PRD scope and PRD drift notes; api-patterns §4 conventions not decided (API error format, ID strategy, ...) under Open questions as 'needs an ADR' with the first story that needs each; carry-overs per decisions.md (D-01-01, D-01-02, D-01-09).",
    }
---

# EPIC-01 Authentication and User Onboarding — Backlog

30 stories: 6 foundation (`US-00`, folder `epic-00/`) and 24 epic stories; 14 `api`, 16 `web`;
2 `DONE`, 28 `PROPOSED`. Of the proposed ones, 22 are `risk: high`, 6 `normal`. Table order is
the delivery order. The onboarding steps (Project → Goal → Weekly Focus) and the Dashboard after
onboarding are not in this backlog: they are carried by EPIC-06 and EPIC-07 (D-01-01, D-01-02).
Seven ADRs are still missing and ADR-002 is still `Proposed`; each blocks a named story (Open questions).

## Stories

| ID                                               | Layer | Title                                   | Depends on   | Risk   | BRD refs                                       | Epic refs                                  | ACs | Status   |
| ------------------------------------------------ | ----- | --------------------------------------- | ------------ | ------ | ---------------------------------------------- | ------------------------------------------ | --- | -------- |
| [US-00-01-api](../epic-00/US-00-01-api/story.md) | api   | Database access and Unit of Work        | —            | high   | BR-001, NFR-003                                | REG-03, §6.1                               | 3   | DONE     |
| [US-00-01-web](../epic-00/US-00-01-web/story.md) | web   | Localization setup                      | —            | high   | NFR-005                                        | UI-AC-05                                   | 4   | DONE     |
| [US-00-02-api](../epic-00/US-00-02-api/story.md) | api   | Transactional outbox and email delivery | —            | high   | BR-001, NFR-004                                | REG-03, EV-01, EV-AC-01, §7.10             | 5   | DONE     |
| [US-00-02-web](../epic-00/US-00-02-web/story.md) | web   | BFF session store and cookie            | —            | high   | NFR-001, NFR-004                               | SES-05, SES-AC-04, §7.1                    | 5   | READY    |
| [US-00-03-web](../epic-00/US-00-03-web/story.md) | web   | Auth layout and form fields             | —            | normal | NFR-005, NFR-006, NFR-007                      | UI-AC-01…04, UI-AC-06                      | 5   | READY    |
| [US-01-01-api](US-01-01-api/story.md)            | api   | Sign in with email and password         | —            | high   | FR-002, BR-003, BR-005, NFR-004                | LOGIN-AC-02, 07, 08, SES-AC-08, 11         | 5   | READY    |
| [US-01-12-api](US-01-12-api/story.md)            | api   | Throttle sign-in attempts               | —            | high   | FR-002, BR-005, NFR-004, NFR-008               | LOGIN-AC-05, 06                            | 4   | READY    |
| [US-01-13-api](US-01-13-api/story.md)            | api   | Get the signed-in account               | —            | high   | FR-045, FR-005, NFR-002                        | EV-AC-02, 09, SES-AC-08                    | 4   | READY    |
| [US-00-04-web](../epic-00/US-00-04-web/story.md) | web   | App shell                               | US-01-13-api | high   | FR-045, NFR-005, NFR-007                       | §8 shared visual language, UF-04 step 1    | 5   | READY    |
| [US-01-01-web](US-01-01-web/story.md)            | web   | Sign-in page                            | US-01-12-api | high   | FR-002, NFR-006                                | LOGIN-AC-01…05, UI-02                      | 5   | READY    |
| [US-01-04-api](US-01-04-api/story.md)            | api   | Session refresh and lifetime            | —            | high   | FR-003, BR-003                                 | SES-AC-01…03, 08                           | 4   | READY    |
| [US-01-15-web](US-01-15-web/story.md)            | web   | Renew and end sessions in the BFF       | US-01-04-api | high   | FR-003, NFR-001                                | SES-AC-03, 08, UF-03                       | 4   | READY    |
| [US-01-04-web](US-01-04-web/story.md)            | web   | Session Expired and recovery            | US-01-04-api | high   | FR-003                                         | SES-AC-09…11, UI-03                        | 5   | READY    |
| [US-01-05-api](US-01-05-api/story.md)            | api   | Sign out                                | —            | high   | FR-004, BR-003                                 | SES-AC-05                                  | 2   | READY    |
| [US-01-05-web](US-01-05-web/story.md)            | web   | Log out from the profile menu           | US-01-05-api | high   | FR-004, FR-045                                 | SES-AC-05…07, UI-04, UF-04                 | 4   | READY    |
| [US-01-02-web](US-01-02-web/story.md)            | web   | Welcome screen                          | —            | normal | FR-007                                         | ONB-AC-04…06, 18…20, 23, 29, UI-AC-06, 07  | 4   | READY    |
| [US-01-03-api](US-01-03-api/story.md)            | api   | Register an account                     | —            | high   | FR-001, BR-001, 002, 005, 006, NFR-003         | REG-AC-02…07, 09, 10, ONB-AC-01, 02        | 5   | READY    |
| [US-01-03-web](US-01-03-web/story.md)            | web   | Registration page                       | US-01-03-api | high   | FR-001, BR-002, BR-006                         | REG-AC-01…06, 08, 10, ONB-AC-01, 03, UI-01 | 5   | READY    |
| [US-01-06-api](US-01-06-api/story.md)            | api   | Verify email                            | —            | high   | FR-005, BR-004, NFR-003, NFR-004               | EV-AC-01, 03…05, 11, UI-14                 | 5   | READY    |
| [US-01-06-web](US-01-06-web/story.md)            | web   | Verify email pages                      | US-01-06-api | high   | FR-005                                         | EV-AC-04, 10…12, UI-10, UI-11              | 5   | READY    |
| [US-01-07-web](US-01-07-web/story.md)            | web   | Unverified banner on Dashboard          | US-01-13-api | normal | FR-005, NFR-005                                | EV-AC-08, UI-12                            | 4   | READY    |
| [US-01-14-api](US-01-14-api/story.md)            | api   | Resend the verification email           | —            | high   | FR-005, BR-004, NFR-008                        | EV-AC-06, 07, 12                           | 5   | READY    |
| [US-01-08-web](US-01-08-web/story.md)            | web   | Email status on the Account page        | US-01-14-api | normal | FR-005, FR-011, NFR-005                        | EV-AC-06, 09, UI-13                        | 4   | READY    |
| [US-01-09-api](US-01-09-api/story.md)            | api   | Request a password reset                | —            | high   | FR-006, BR-004, BR-005, NFR-004, 008           | RESET-AC-01…04                             | 5   | READY    |
| [US-01-09-web](US-01-09-web/story.md)            | web   | Forgot password and Check your inbox    | US-01-09-api | normal | FR-006                                         | RESET-AC-01, 04, 11, UI-06, UI-07          | 4   | READY    |
| [US-01-10-api](US-01-10-api/story.md)            | api   | Reset the password                      | —            | high   | FR-006, BR-002, BR-003, BR-004, NFR-003        | RESET-AC-02, 05…10, SES-AC-12              | 5   | READY    |
| [US-01-10-web](US-01-10-web/story.md)            | web   | Reset password form and result          | US-01-10-api | normal | FR-006, BR-002                                 | RESET-AC-05, 09, 11, UI-08, UI-09          | 4   | READY    |
| [US-01-16-api](US-01-16-api/story.md)            | api   | Sign in or register with Google         | —            | high   | FR-047, BR-033, BR-001, BR-003, NFR-001, 004   | GOOG-AC-02…04, 08…10                       | 5   | READY    |
| [US-01-17-api](US-01-17-api/story.md)            | api   | Link Google to an existing account      | —            | high   | FR-047, FR-002, FR-006, BR-033, BR-003, BR-005 | GOOG-AC-05…07, 11, 12                      | 5   | READY    |
| [US-01-11-web](US-01-11-web/story.md)            | web   | Continue with Google buttons and flow   | US-01-16-api | high   | FR-047, NFR-001, NFR-004, NFR-006              | GOOG-AC-01, 04, 08, 10, UI-19, UF-08       | 5   | READY    |

- **Order.** Sign-in comes before registration so credential issuance and the protected-operation
  check exist when registration signs the user in (REG-04). The account read (US-01-13-api) comes
  before the app shell because the profile button shows the user's name. Google comes last: it
  reuses sign-in, registration, throttling and reset, and needs ADR-002 accepted.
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
| LOGIN-AC-02    | US-01-01-api, US-01-01-web                             |                                                                   |
| LOGIN-AC-03…04 | US-01-01-web, US-00-03-web                             |                                                                   |
| LOGIN-AC-05    | US-01-12-api, US-01-01-web                             | web shows the rate-limited state                                  |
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
| UI-AC-01…04    | US-00-03-web                                           | used by US-01-01/03/04/10-web                                     |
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

| Decision | Hands off to    | What this backlog does                                                                      |
| -------- | --------------- | ------------------------------------------------------------------------------------------- |
| D-01-01  | EPIC-06         | ONB-AC-04 (button), 07…22, 24, UI-AC-08, UI-15…17 deferred; Welcome ships Skip for Now only |
| D-01-02  | EPIC-07         | ONB-AC-25…28, UI-18 deferred; US-00-04-web ships a placeholder Dashboard                    |
| D-01-09  | EPIC-02, 03, 06 | constraint on their create forms only; no EPIC-01 story                                     |

## Open questions

Nothing blocks slicing. Each item below blocks the named story at the stage given.

**Needs an ADR** (api-patterns §4, web-patterns §10, AGENTS.md §5, §7) — the first story that needs
it is `BLOCKED` until the ADR is accepted:

| Convention / decision                           | First story needing it | Later users                                               |
| ----------------------------------------------- | ---------------------- | --------------------------------------------------------- |
| ID strategy                                     | US-00-02-api           | every api story adding a table                            |
| Date/time handling (storage, expiry, transport) | US-00-02-api           | US-01-01/04/06/09/10/14-api (deadlines, token expiry)     |
| Logging format                                  | US-00-02-api           | US-01-12-api (abuse telemetry), every api story           |
| API error format                                | US-01-01-api           | every api endpoint; mapped once in `lib/api` (web §7)     |
| Password hashing algorithm and parameters       | US-01-01-api           | US-01-03-api, US-01-10-api (AGENTS.md §7, epic §7.2)      |
| Session versioning / generation (epic §6.3)     | US-01-01-api           | US-01-04/05/10/16/17-api (D-01-03)                        |
| Pagination                                      | none in EPIC-01        | —                                                         |
| Locale-aware plural/number formatting           | US-01-08-web           | US-01-09-web — only if a wait is shown as counted seconds |

- **ADR-002 is `Proposed`:** accept it before the US-01-16-api specification is approved
  (D-01-08); US-01-17-api and US-01-11-web follow it.
- **OPEN product decision:** D-01-11 — character semantics of the mirrored rules (BR-002, BR-006,
  email syntax). Blocks US-01-03-api at CLARIFICATION; see [decisions.md](decisions.md).
- **PRD drift: PRD §4 / §15 "Settings" vs BRD A9, FR-011 and EPIC-01 EV-05.** The PRD lists email
  status (and name, change password, deletion) under Settings; the BRD and the epic put them on the
  Account page. The epic wins; US-01-08-web uses `/account` (D-01-06). The owner may fix the PRD.
- **PRD scope check:** no story slices a PRD §4 Excluded / Later item (no social login other than
  Google, no Remember Me, MFA, avatar or admin UI).

## Feedback addressed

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
