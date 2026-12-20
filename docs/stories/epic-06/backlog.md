---
artifact_type: backlog
epic: EPIC-06
version: 9
status: APPROVED
updated_at: 2026-12-20T20:50:12Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: 47877ffecd0b }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: 5055a55519c8 }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: 2e2d0081cc75 }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 2e2d0081cc75 }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: 2e2d0081cc75 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 2e2d0081cc75 }
  - { path: docs/epics/EPIC-07_Alignment_Dashboard.md, commit: 2e2d0081cc75 }
  - { path: docs/epics/EPIC-08_Weekly_Reflection.md, commit: 5055a55519c8 }
  - { path: docs/product/archipelago-business-requirements.md, commit: 9061999841ec }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 9061999841ec }
  - { path: docs/design/README.md, commit: 9061999841ec }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 6713c3d23d6b }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-011-workspace-scoping.md, commit: 5d84d25a944e }
  - { path: docs/adr/ADR-012-optimistic-concurrency.md, commit: 327695232163 }
  - { path: docs/adr/ADR-013-pagination.md, commit: 4acc679544fe }
  - { path: docs/adr/ADR-014-weeks-module.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-015-unique-name-comparison.md, commit: 96d4ee834c4d }
  - { path: docs/adr/ADR-016-idempotent-mutations.md, commit: 9fd29f1103f7 }
  - { path: docs/adr/ADR-017-date-library.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-018-name-ordering.md, commit: 17d13e09a788 }
  - { path: docs/adr/ADR-019-list-reads.md, commit: 4acc679544fe }
  - { path: docs/adr/ADR-020-locale-aware-formatting.md, commit: d9920eda5a3f }
  - { path: docs/adr/ADR-021-browser-checks-for-web-stories.md, commit: a2e100d5f2e5 }
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: d8ff700121af }
  - { path: docs/architecture/module-map.md, commit: a86ea4797ac7 }
  - { path: apps/web/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/web/docs/web-patterns.md, commit: 103ee8ea68fd }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/stories/epic-03/decisions.md, version: 45 }
  - { path: docs/stories/epic-04/decisions.md, version: 37 }
  - { path: docs/stories/epic-05/decisions.md, version: 21 }
---

# EPIC-06 Weekly Focus Planning — Backlog

42 stories (US-06-19-web replaces US-06-01-web, D-06-24), two of them foundation: 18 `api`, 22
`web`, 2 `ops`. 5 `risk: high`: confirm the first plan (US-06-02-api) and save a new version
(US-06-07-api), each one transaction across `weeks`, `goals` and `focus`; the attention
calculation (US-06-11-api), the one contract four modules feed and EPIC-07 and EPIC-08 reuse
(D-06-01); US-00-35-web (sign-in); and the archive of a Project with its Goals (US-06-22-api), one
transaction across `projects` and `goals` with a migration of existing rows. Deferred: WF-AC-31 (Reflection finalizes a week without a plan → EPIC-08) and a real
timezone change (WF-AC-32 part → EPIC-09), both D-06-02. The onboarding wizard EPIC-01 deferred
(D-01-01, D-01-09) is sliced here as three web stories (D-06-04). Amendment v2 (owner, 2026-12-16,
D-06-21) adds one foundation story, US-00-35-web: the sign-in and session-clear handlers redirect on
the application origin, not on the internal host the request URL carries behind the reverse proxy.
It is `risk: high` (sign-in and sessions), depends on no story and is accepted before the first
production deployment.
Amendment v3 (owner, 2026-12-16, D-06-22) adds one api story, US-06-17-api: the confirm and the
save refuse a `goals` item that is itself an array with `400 validation_failed` (BR-019,
D-06-10), a defect of the DTO US-06-02-api and US-06-07-api share; valid requests are unchanged.
Amendment v4 (owner, 2026-12-16, D-06-24): a contract gap found at US-06-01-web CLARIFICATION
added US-06-18-api and US-06-19-web in place of US-06-01-web. Amendment v5 (owner, 2026-12-17,
D-06-26) adds one foundation story, US-00-36-web: a save or action started offline fails at once
and is never sent later — see [Amendment (v5)](#amendment-v5). Amendment v6 (owner, 2026-12-17,
D-06-29; BRD D43–D45) adds nine stories: archiving a Project archives its Goals and Restore brings
them back, a current or future plan with an inactive Goal needs a review, and the confirmations
name the Goals and weeks — see [Amendment (v6)](#amendment-v6). Amendment v7 (owner, 2026-12-20,
D-06-34) adds one api story, US-06-25-api: the plan limits of BR-019 are checked by one function in
`focus/domain` that the confirm and the save call; the DTO stays the first line and no answer
changes — see [Amendment (v7)](#amendment-v7). Amendment v8 (owner, 2026-12-20, D-06-37; BRD D46)
adds US-06-26-api and US-06-26-web: a plan has at least 1 Goal and at most 100, by its total; the
limit of five is gone — see [Amendment (v8)](#amendment-v8).

## Stories

| ID                                               | Layer | Title                                                                          | Depends on   | Risk   | BRD refs                                        | Epic refs                                                | ACs | Status   |
| ------------------------------------------------ | ----- | ------------------------------------------------------------------------------ | ------------ | ------ | ----------------------------------------------- | -------------------------------------------------------- | --- | -------- |
| [US-06-01-api](US-06-01-api/story.md)            | api   | Tell the planning state of a week                                              | —            | normal | FR-032, BR-018, BR-020, BR-029, NFR-002         | WF-AC-01, 02, 27, 28, 32, D-06-02, 06                    | 5   | DONE     |
| [US-06-02-api](US-06-02-api/story.md)            | api   | Confirm the first plan of a week                                               | US-06-01-api | high   | FR-028, BR-019, BR-020, BR-022, NFR-002, 003    | WF-AC-04, 06…11, 16                                      | 5   | DONE     |
| [US-06-03-api](US-06-03-api/story.md)            | api   | Read the plan of a week                                                        | US-06-02-api | normal | FR-028, FR-030, BR-019, BR-020, BR-022, NFR-002 | WF-AC-05, 10, 14, 29, 30, GOAL-AC-31, 32, PRJ-AC-027     | 5   | DONE     |
| [US-06-04-api](US-06-04-api/story.md)            | api   | Refuse a plan for an ineligible Goal or a closed week                          | US-06-02-api | normal | BR-020…022, BR-029, NFR-003                     | WF-AC-02, 03, 05, 25, 27, 28                             | 4   | DONE     |
| [US-06-05-api](US-06-05-api/story.md)            | api   | Recommend Expected Attention for chosen Goals                                  | US-06-03-api | normal | FR-031, FR-014, BR-023, NFR-002                 | WF-AC-33, 35, PRJ-AC-021, D-06-07                        | 4   | DONE     |
| [US-06-07-api](US-06-07-api/story.md)            | api   | Save a changed plan as a new version                                           | US-06-04-api | high   | FR-030, BR-019, BR-020, BR-022, BR-029, NFR-003 | WF-AC-08, 12…15, 19, 20, 27, 28                          | 5   | DONE     |
| [US-06-09-api](US-06-09-api/story.md)            | api   | Read last week's plan to carry it forward                                      | US-06-03-api | normal | FR-029, BR-021, BR-022, NFR-002                 | WF-AC-21…24, 26                                          | 4   | DONE     |
| [US-06-10-api](US-06-10-api/story.md)            | api   | List the versions of a week's plan                                             | US-06-07-api | normal | FR-030, BR-020, BR-023, NFR-002                 | WF-AC-13, 18, 19                                         | 3   | DONE     |
| [US-06-17-api](US-06-17-api/story.md)            | api   | Refuse nested arrays among the Goals of a plan write                           | US-06-07-api | normal | BR-019                                          | WF-AC-04, 06, D-06-10, 18, 22                            | 3   | DONE     |
| [US-06-11-api](US-06-11-api/story.md)            | api   | Calculate Actual, Focus and Unplanned Attention for a week                     | US-06-10-api | high   | FR-033, BR-024…026, NFR-002                     | WF-AC-01, 36…40                                          | 5   | DONE     |
| [US-06-12-api](US-06-12-api/story.md)            | api   | Keep saved plans untouched by Project, Goal, progress and Contribution changes | US-06-11-api | normal | BR-009…011, BR-016, BR-020, BR-029              | WF-AC-13, 19, 28, 35, 39, PRJ/GOAL/PRG carry-overs       | 4   | DONE     |
| [US-06-18-api](US-06-18-api/story.md)            | api   | Name the neighbouring weeks in the planning state                              | US-06-01-api | normal | FR-032, BR-018, BR-020, NFR-002                 | WF-AC-02, 27, D-06-06, 08, 24                            | 3   | DONE     |
| [US-06-20-api](US-06-20-api/story.md)            | api   | Mark a plan Needs Review for an inactive Goal                                  | US-06-10-api | normal | BR-019, BR-022, FR-028, BR-018, NFR-002         | WF-AC-09, 41…43, PRJ-AC-027, GOAL-AC-31                  | 5   | DONE     |
| [US-06-21-api](US-06-21-api/story.md)            | api   | Name the Goals and weeks an archive or a completion affects                    | US-06-20-api | normal | BR-009, BR-010, BR-019, FR-015, FR-019, FR-020  | WF-AC-41, 42, PRJ-AC-023, GOAL-AC-23, 28                 | 4   | DONE     |
| [US-06-22-api](US-06-22-api/story.md)            | api   | Archive a Project with its Goals and restore them together                     | US-06-12-api | high   | BR-009, BR-011, BR-014, FR-015, NFR-002, 003    | PRJ-AC-024, 025, 028, 032, 034, GOAL-AC-35, 36           | 5   | DONE     |
| [US-06-23-api](US-06-23-api/story.md)            | api   | Tell a Goal archived with its Project from one archived on its own             | US-06-22-api | normal | BR-011, BR-009, NFR-002                         | GOAL-AC-34, 35                                           | 3   | DONE     |
| [US-06-25-api](US-06-25-api/story.md)            | api   | Check the plan limits once in the focus domain                                 | US-06-17-api | normal | BR-019                                          | WF-AC-04, 07, 08, D-06-10, 34                            | 4   | DONE     |
| [US-06-26-api](US-06-26-api/story.md)            | api   | Accept a plan of up to 100 Goals                                               | US-06-25-api | normal | BR-019, FR-028, FR-030, FR-031                  | WF-AC-04, 07, 33, D-06-10, 15, 34, 37                    | 5   | DONE     |
| [US-00-35-web](../epic-00/US-00-35-web/story.md) | web   | Redirect sign-in and session-clear to the application origin                   | —            | high   | FR-003, FR-047, NFR-001                         | D-06-21, EPIC-01 GOOG-AC-04, 08, SES-AC-09               | 4   | DONE     |
| [US-06-01-web](US-06-01-web/story.md)            | web   | Open a week on Weekly Focus                                                    | US-06-01-api | normal | FR-032, BR-018, BR-020, BR-032, NFR-005, 006    | WF-AC-02, 27, 28, D-06-06                                | 5   | DROPPED  |
| [US-06-19-web](US-06-19-web/story.md)            | web   | Open a week on Weekly Focus                                                    | US-06-18-api | normal | FR-032, BR-018, BR-020, BR-032, NFR-005, 006    | WF-AC-02, 27, 28, D-06-06, 24                            | 5   | DONE     |
| [US-06-03-web](US-06-03-web/story.md)            | web   | Show the plan of a week                                                        | US-06-03-api | normal | FR-028, FR-032, BR-019, BR-020, BR-022, NFR-005 | WF-AC-03, 09, 10, 14, 27, 29, GOAL-AC-31, 32, PRJ-AC-027 | 5   | DONE     |
| [US-06-02-web](US-06-02-web/story.md)            | web   | Create and confirm a first weekly plan                                         | US-06-02-api | normal | FR-028, FR-049, FR-050, BR-019, BR-022, NFR-005 | WF-AC-04, 05, 11, 16, D-01-09                            | 5   | DONE     |
| [US-06-04-web](US-06-04-web/story.md)            | web   | Check Planned Attention before Confirm                                         | US-06-04-api | normal | FR-028, FR-051, BR-019, BR-020, BR-022, NFR-005 | WF-AC-05…10, 27, 28                                      | 5   | DONE     |
| [US-06-05-web](US-06-05-web/story.md)            | web   | Show Expected Attention while planning                                         | US-06-05-api | normal | FR-031, BR-023, NFR-005                         | WF-AC-33, 34, D-06-07                                    | 3   | DONE     |
| [US-06-06-web](US-06-06-web/story.md)            | web   | Reorder the Focus Goals                                                        | US-06-02-web | normal | FR-028, BR-020, BR-023, NFR-005, NFR-006        | WF-AC-33                                                 | 4   | DONE     |
| [US-06-07-web](US-06-07-web/story.md)            | web   | Edit a confirmed plan and save a new version                                   | US-06-07-api | normal | FR-030, FR-049, BR-020, BR-022, NFR-003, 005    | WF-AC-12, 14, 15, 20, GOAL-AC-31, 32                     | 5   | DONE     |
| [US-00-36-web](../epic-00/US-00-36-web/story.md) | web   | Fail a save at once when the browser is offline                                | —            | normal | NFR-003, FR-049, FR-050                         | D-06-26                                                  | 5   | DONE     |
| [US-06-08-web](US-06-08-web/story.md)            | web   | Ask before unsaved plan changes are lost                                       | US-06-07-web | normal | FR-030, FR-050, NFR-005                         | WF-AC-16, 17, D-02-23                                    | 4   | DONE     |
| [US-06-09-web](US-06-09-web/story.md)            | web   | Start a week from last week's plan                                             | US-06-09-api | normal | FR-029, BR-021, BR-022, NFR-005                 | WF-AC-21…26                                              | 4   | DONE     |
| [US-06-10-web](US-06-10-web/story.md)            | web   | Show the Version History of a week                                             | US-06-10-api | normal | FR-030, BR-020, NFR-005, NFR-006                | WF-AC-13, 18, 19                                         | 3   | DONE     |
| [US-06-11-web](US-06-11-web/story.md)            | web   | Compare the plan with Actual Attention                                         | US-06-11-api | normal | FR-033, BR-024…026, NFR-005, NFR-006            | WF-AC-36…38, 40                                          | 5   | DONE     |
| [US-06-20-web](US-06-20-web/story.md)            | web   | Show why a plan needs a review                                                 | US-06-20-api | normal | BR-019, FR-028, BR-032, NFR-005                 | WF-AC-09, 10, 41…43                                      | 4   | DONE     |
| [US-06-21-web](US-06-21-web/story.md)            | web   | Name the affected weeks in Archive Goal and Mark as Completed                  | US-06-21-api | normal | BR-010, FR-019, FR-020, FR-049, NFR-005         | GOAL-AC-23, 24, 28, WF-AC-42                             | 4   | DONE     |
| [US-06-22-web](US-06-22-web/story.md)            | web   | Name the Goals and weeks in the Archive Project dialog                         | US-06-22-api | normal | BR-009, FR-015, FR-049, NFR-005                 | PRJ-AC-023…025, 032                                      | 4   | DONE     |
| [US-06-23-web](US-06-23-web/story.md)            | web   | Show that Restore Project brings back a Goal archived with it                  | US-06-23-api | normal | BR-011, BR-009, BR-032, NFR-005                 | GOAL-AC-34, 35                                           | 3   | DONE     |
| [US-06-24-ops](US-06-24-ops/story.md)            | ops   | Correct the archived-parent rows of the keyboard runbook                       | US-06-23-web | normal | BR-009, BR-011, NFR-005                         | CON-AC-27, GOAL-AC-35                                    | 4   | READY    |
| [US-06-13-web](US-06-13-web/story.md)            | web   | Create the first Project in the onboarding wizard                              | —            | normal | FR-007, FR-012, FR-045, FR-050, NFR-005         | ONB-AC-04, 07…10, 18…22, 24, UI-AC-07, 08, D-06-05       | 5   | DONE     |
| [US-06-14-web](US-06-14-web/story.md)            | web   | Create the first Goal in the onboarding wizard                                 | US-06-13-web | normal | FR-007, FR-014, FR-016, FR-050, NFR-005         | ONB-AC-10…14, 18, 19, 21, 24                             | 4   | DONE     |
| [US-06-15-web](US-06-15-web/story.md)            | web   | Set the first Weekly Focus in the onboarding wizard                            | US-06-02-api | normal | FR-007, FR-018, FR-028, BR-019, FR-050, NFR-005 | ONB-AC-15…21                                             | 4   | DONE     |
| [US-06-26-web](US-06-26-web/story.md)            | web   | Let the plan form take more than five Goals                                    | US-06-26-api | normal | BR-019, FR-028, FR-030, FR-031, BR-032, NFR-005 | WF-AC-04, 33, D-06-15, 37                                | 4   | READY    |
| [US-06-16-ops](US-06-16-ops/story.md)            | ops   | Verify Weekly Focus and the onboarding wizard by keyboard and at 320 px        | US-06-15-web | normal | NFR-005, NFR-006, FR-050, FR-051, BR-032        | D-06-01                                                  | 5   | READY    |

US-06-01-web is `DROPPED` (2026-12-16): contract gap found at its CLARIFICATION (Q1, C1; D-06-24);
replaced by US-06-19-web.

- **Order.** Api first, as in EPIC-05: the week's planning state (US-06-01-api), which every write
  and the page use; the first write, which adds the plan tables (US-06-02-api); the plan read
  (US-06-03-api); the refusals (US-06-04-api); Expected (US-06-05-api); a new version
  (US-06-07-api); Carry Forward and History reads; the attention calculation (US-06-11-api); the
  independence checks last, once every write exists (US-06-12-api). Web: the page frame, then the
  read view (US-06-03-web) before the form that confirms (US-06-02-web), so a confirm lands on a
  view that exists; then the form's checks, Expected, reorder, Edit, the leave guard, Carry
  Forward, History and Comparison; the wizard after the form it reuses (D-06-04); the pass last
  (D-06-01). Numbers pair an api story with the web story that consumes it, so 06, 08, 13–15
  have no api partner and 12 has no web one. Amendment v2: US-00-35-web is listed first among the
  web stories; it touches only the BFF sign-in and session-clear handlers, so it may start at any
  point, and it is accepted before the first production deployment (D-06-21). Amendment v3:
  US-06-17-api follows the last DONE api story; it changes only the plan-write DTO of `focus`,
  and no story waits on it (D-06-22). Amendment v4: US-06-18-api follows the last DONE api
  story; US-06-19-web takes the place of US-06-01-web as the page frame, first among the open web
  stories (D-06-24). Amendment v5: US-00-36-web follows the last DONE web story (US-06-07-web), first
  among the open web stories; it changes only the shared query client, and no story waits on it
  (D-06-26). Amendment v6 (D-06-29): the four api stories follow the last DONE api story, the rule
  first (US-06-20-api), then the read that reuses it (US-06-21-api), the cascade (US-06-22-api) and
  the read that tells the two kinds of archived Goal apart (US-06-23-api); the four web stories and
  the runbook correction (US-06-24-ops) follow US-06-11-web, before the wizard and the pass, which
  stays last. US-06-22-web also calls US-06-21-api; US-06-24-ops needs US-06-22-api's migration.
  Amendment v7: US-06-25-api follows the last DONE api story; it changes only `focus` domain and
  use cases, and no story waits on it (D-06-34). Amendment v8 (D-06-37): US-06-26-api follows
  US-06-25-api, the last change to the plan limits; US-06-26-web follows the last web story
  (US-06-15-web) and comes before US-06-16-ops, which starts only after US-06-26-web is `DONE`:
  its `tests.md` is an input of the pass, though `depends_on` (US-06-15-web) does not enforce it.
- **`depends_on`** names the api story whose endpoint the web story calls, or the story it builds
  on. Others it uses, earlier in the order: US-06-01-api for every api write (planning state);
  US-06-03-api for US-06-02-web (eligible Goals) and US-06-09-api (Goal states); US-06-02-web for
  US-06-04/05/07/09-web and US-06-15-web (the plan form); the shared vectors of US-06-02-api for
  US-06-04-web; US-06-13-web and US-06-14-web for US-06-15-web (the wizard, Back to step 2).
  US-06-13-web calls only Create Project of EPIC-02 (`DONE`), so it has no `depends_on`.
- **First implementations** (later stories reuse them):

  | Rule                                                         | First story  | Promotes at its HUMAN_ACCEPTANCE                   |
  | ------------------------------------------------------------ | ------------ | -------------------------------------------------- |
  | The planning state of a week; the D40 range (module: spec)   | US-06-01-api | module map `weeks` row; api-patterns §4 Week row   |
  | Plan tables, the plan write (`focus`)                        | US-06-02-api | module map `focus` row                             |
  | The attention calculation contract (EPIC-07, EPIC-08 reuse)  | US-06-11-api | module map `analytics` row (D-06-23)               |
  | A week calendar on the shared DatePicker                     | US-06-19-web | web pattern, if another feature must follow it     |
  | A reorderable table, by pointer and keyboard                 | US-06-06-web | web pattern 9a, if another feature reorders a list |
  | A one-decimal percentage and "<0.1%" (ADR-020 style)         | US-06-11-web | web pattern 10, for EPIC-07 and EPIC-08            |
  | A mutation started offline fails at once, never sent later   | US-00-36-web | web pattern 07 (BFF errors), every form and action |
  | Needs Review reasons, one rule for the badge and the dialogs | US-06-20-api | module map `focus` row                             |
  | The workflow `project-archiving` (D43)                       | US-06-22-api | module map workflow row → `delivered`              |

- **Reused, not reinvented:** `weeks` `assertOpen`, `finalizedOf`, `currentWeek` (ADR-014);
  `goals` `summariesOf` and its locks, `projects` `lockOfChild` (module map); ADR-011 helper and
  codes; ADR-012 `version`, `stale_write` and the stale re-read hook (`use-stale-edit`); ADR-016
  §6 no retry; the shared `Select`, `DatePicker`, `Tooltip`, `Banner`, `page-state-block`, the
  leave guard (D-02-23) and the page re-read with its hold rule (D-05-18, D-05-19); error-only
  toasts (FR-049); the Create and Edit Project and Goal forms (D-01-09).
- **Justified size exceptions** are stated in the Notes of US-06-19-web (one page frame with its
  week control), US-06-13-web (the wizard frame with its first step) and US-06-22-api (one
  transaction across `projects` and `goals` with its migration).

## Coverage

| Epic AC  | Covered by                                                         | Note                                                            |
| -------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| WF-AC-01 | US-06-01-api, US-06-11-api                                         | the week of its fixed timezone (ADR-014)                        |
| WF-AC-02 | US-06-01-api, 02-api, 04-api, 18-api, US-06-19-web                 | D40: refused by the api, Next and calendar limited by the web   |
| WF-AC-03 | US-06-04-api, US-06-03-web                                         |                                                                 |
| WF-AC-04 | US-06-02-api, 25-api, 26-api, US-06-02-web, 26-web                 | at least 1, at most 100 by the total (D46, D-06-37)             |
| WF-AC-05 | US-06-03-api, 04-api, US-06-02-web, 04-web                         | Select lists eligible Goals only; api refuses                   |
| WF-AC-06 | US-06-02-api, US-06-04-web                                         | shared vectors (ADR-004)                                        |
| WF-AC-07 | US-06-02-api, 25-api, US-06-04-web                                 |                                                                 |
| WF-AC-08 | US-06-02-api, 07-api, 25-api, US-06-04-web                         | Confirm and Save `aria-disabled`                                |
| WF-AC-09 | US-06-02-api, US-06-03-web, 04-web, US-06-20-api, 20-web           | Needs Review persists; a second reason (D44)                    |
| WF-AC-10 | US-06-02-api, 03-api, US-06-03-web, 04-web                         |                                                                 |
| WF-AC-11 | US-06-02-api, US-06-02-web                                         |                                                                 |
| WF-AC-12 | US-06-07-api, US-06-07-web                                         |                                                                 |
| WF-AC-13 | US-06-07-api, 10-api, 12-api, US-06-10-web                         |                                                                 |
| WF-AC-14 | US-06-03-api, 07-api, US-06-03-web, 07-web                         |                                                                 |
| WF-AC-15 | US-06-07-api, US-06-07-web                                         | order-only save: no version (D41); Open question below          |
| WF-AC-16 | US-06-02-api, US-06-02-web, 08-web                                 | no draft endpoint                                               |
| WF-AC-17 | US-06-08-web                                                       | D-02-23 guard                                                   |
| WF-AC-18 | US-06-10-api, US-06-10-web                                         |                                                                 |
| WF-AC-19 | US-06-07-api, 10-api, 12-api, US-06-10-web                         |                                                                 |
| WF-AC-20 | US-06-07-api, US-06-07-web                                         |                                                                 |
| WF-AC-21 | US-06-09-api, US-06-09-web                                         |                                                                 |
| WF-AC-22 | US-06-09-api, US-06-09-web                                         |                                                                 |
| WF-AC-23 | US-06-09-api, US-06-09-web                                         |                                                                 |
| WF-AC-24 | US-06-09-api, US-06-09-web                                         |                                                                 |
| WF-AC-25 | US-06-04-api, US-06-09-web                                         |                                                                 |
| WF-AC-26 | US-06-09-api, US-06-09-web                                         |                                                                 |
| WF-AC-27 | US-06-01-api, 04-api, 07-api, 18-api, US-06-19-web, 03-web, 04-web | past weeks read-only, finalized or not                          |
| WF-AC-28 | US-06-01-api, 04-api, 07-api, 12-api, US-06-19-web                 | finalized weeks seeded (D-06-02)                                |
| WF-AC-29 | US-06-03-api, US-06-03-web                                         |                                                                 |
| WF-AC-30 | US-06-03-api                                                       | no server draft; a week end creates nothing                     |
| WF-AC-31 | **deferred**                                                       | EPIC-08: Reflection finalizes; nothing here blocks it (D-06-02) |
| WF-AC-32 | US-06-01-api; **deferred** part                                    | test-written timezone entry; a real change → EPIC-09 (D-06-02)  |
| WF-AC-33 | US-06-05-api, US-06-05-web, 06-web                                 | ties follow the plan order (D41)                                |
| WF-AC-34 | US-06-05-web                                                       |                                                                 |
| WF-AC-35 | US-06-05-api, US-06-12-api                                         |                                                                 |
| WF-AC-36 | US-06-11-api, US-06-11-web                                         |                                                                 |
| WF-AC-37 | US-06-11-api, US-06-11-web                                         |                                                                 |
| WF-AC-38 | US-06-11-api, US-06-11-web                                         |                                                                 |
| WF-AC-39 | US-06-11-api, US-06-12-api                                         |                                                                 |
| WF-AC-40 | US-06-11-api, US-06-11-web                                         |                                                                 |
| WF-AC-41 | US-06-20-api, 21-api, US-06-20-web                                 | current and future weeks; History's Current item too            |
| WF-AC-42 | US-06-20-api, 21-api, US-06-20-web, 21-web                         | latest completion, in the week's timezone                       |
| WF-AC-43 | US-06-20-api, US-06-20-web                                         | derived on read; no version written                             |

Requirements outside §6 that need a home:

| Requirement                                                        | Covered by                                    | Note                                                        |
| ------------------------------------------------------------------ | --------------------------------------------- | ----------------------------------------------------------- |
| §7 states 01, 08, 14, 15 (empty, confirmed, past, future)          | US-06-19-web, US-06-03-web, US-06-02-web      |                                                             |
| §7 states 02–05 (draft, 100%, Needs Review, overallocation)        | US-06-02-web, 04-web, 05-web                  |                                                             |
| §7 states 06, 07 (Carry Forward, ineligible carried)               | US-06-09-web                                  |                                                             |
| §7 states 09, 10 (Edit, saved new version)                         | US-06-07-web                                  | no success toast (FR-049; README)                           |
| §7 states 11–13 (History, comparison, Unplanned)                   | US-06-10-web, US-06-11-web                    |                                                             |
| §7 state 16 (Unsaved Changes)                                      | US-06-08-web                                  |                                                             |
| §7 Navigation: URL, refresh, Back/Forward, tabs, week calendar     | US-06-18-api, US-06-19-web                    | README → Tabs, Week control                                 |
| §4.1 reorder (BRD D41)                                             | US-06-02-api, 07-api, US-06-06-web, 07-web    |                                                             |
| §9 edge cases                                                      | the stories of each row above                 | concurrent save: US-06-02-api, 07-api, 07-web               |
| §12 / BR-026 one decimal, "<0.1%", tooltip                         | US-06-11-web                                  |                                                             |
| §8 one owner of the attention calculation; DoD 6 (EPIC-07)         | US-06-11-api                                  | owning module: Open questions                               |
| FR-049 no success notification                                     | US-06-02-web, US-06-07-web                    |                                                             |
| FR-050 Unsaved Changes; FR-051 Enter                               | US-06-08-web, US-06-04-web, 13…15-web, 16-ops |                                                             |
| NFR-005 keyboard, tables, dialogs, reorder                         | every web story; US-06-16-ops                 |                                                             |
| NFR-006 / 320 px                                                   | US-06-06-web, 11-web, US-06-16-ops            | manual rows in the pass                                     |
| Localization gate (BR-032, FR-044)                                 | every web story                               | `en` + `uk` in the same change                              |
| D-06-21 redirects on the application origin (FR-003, FR-047)       | US-00-35-web                                  | live behind-proxy row deferred to the pass                  |
| D-06-22 nested arrays in `goals` refused (BR-019, D-06-10)         | US-06-17-api                                  | confirm and save DTOs                                       |
| D-06-24 neighbouring Mondays, last plannable Sunday (FR-032)       | US-06-18-api, US-06-19-web                    | the web only renders them                                   |
| D-06-26 offline save fails at once (NFR-003, ADR-016 §6)           | US-00-36-web                                  | live offline row deferred to the pass                       |
| D-06-34 BR-019 limits in `focus/domain`, one function (api AGENTS) | US-06-25-api                                  | DTO stays the first line; answers unchanged                 |
| D-06-37 / BRD D46: no limit of five; 100 accepted, 101 refused     | US-06-26-api, US-06-26-web, US-06-16-ops      | server check and shared vectors stay; live rows in the pass |
| D43 cascade: PRJ-AC-024, 025, 028, 032, GOAL-AC-35, FR-015, BR-009 | US-06-22-api, US-06-22-web                    | one transaction, workflow `project-archiving`               |
| D43 migration of Projects already archived; BR-014 (cont., D23)    | US-06-22-api                                  | D-06-27 (the Project's archive time)                        |
| BR-011 D43: restore path of a Goal archived with its Project       | US-06-23-api, US-06-23-web                    | Contributions rows unchanged (README → EPIC-04)             |
| D45 confirmations: PRJ-AC-023, GOAL-AC-23, 28, FR-015, 019, 020    | US-06-21-api, US-06-21-web, 22-web            | one dialog each, data read first                            |
| PRJ-AC-027, GOAL-AC-31 plans need a review (D44)                   | US-06-20-api, US-06-20-web                    |                                                             |
| EPIC-04 CON-AC-27; runbook rows P-7, P-9, G-Gamma (D43)            | US-06-24-ops                                  | delivered rows already restore Project first                |

### Carried over

| Decision | From    | What this backlog does                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01-01  | EPIC-01 | Welcome Create First Project (ONB-AC-04, UI-AC-07) → US-06-13-web AC-1; steps ONB-AC-07…22, 24, UI-AC-08, UI-15…17 → US-06-13-web, 14-web, 15-web (D-06-04)                                                                                                                                                                                                                                                 |
| D-01-09  | EPIC-01 | the plan form is built reusable (US-06-02-web Notes) and reused in step 3 (US-06-15-web AC-1); the Project and Goal create forms reused in steps 1 and 2; Back to a saved step uses their edit forms (BRD D42)                                                                                                                                                                                              |
| D-01-23  | EPIC-01 | constraint: no onboarding state is stored — conflicts with the README's step redirect → D-06-05 (OPEN)                                                                                                                                                                                                                                                                                                      |
| D-02-03  | EPIC-02 | Archived-Project Goals stay with a warning (PRJ-AC-027) → US-06-03-api AC-3, US-06-03-web AC-3, and mark current and future plans (D44) → US-06-20-api; Restore rebuilds no plan (PRJ-AC-032) and Priority changes only Expected (PRJ-AC-021) → US-06-05-api AC-3, US-06-12-api AC-1; Restore now brings back the Goals archived with the Project (D43, D-06-29) → US-06-22-api; §13.5 → US-06-10-api Notes |
| D-02-04  | EPIC-02 | Project operations never rewrite plan versions (PRJ-AC-028, 034, 041) → US-06-12-api AC-1                                                                                                                                                                                                                                                                                                                   |
| D-02-23  | EPIC-02 | the leave guard is reused by the plan form (US-06-08-web) and the wizard steps (US-06-13…15-web)                                                                                                                                                                                                                                                                                                            |
| D-03-05  | EPIC-03 | GOAL-AC-31, 32 → US-06-03-api AC-3, US-06-07-api AC-4, US-06-03-web AC-3, US-06-07-web AC-4; GOAL-AC-36 → US-06-12-api AC-2                                                                                                                                                                                                                                                                                 |
| D-05-04  | EPIC-05 | PRG-AC-34 (plans untouched by progress) → US-06-12-api AC-3                                                                                                                                                                                                                                                                                                                                                 |

Not received here: D-01-02 (EPIC-07), D-05-03 (EPIC-08, 09; reused as the precedent of D-06-02).
**Handed off by this backlog:** D-06-02 → EPIC-08 (WF-AC-31; plan versions of a really finalized
week) and EPIC-09 (a real timezone change, WF-AC-32). The attention contract of US-06-11-api is
reused by EPIC-07 and EPIC-08 as their epics already state.

## Open questions

Nothing blocks slicing.

- **Mockup text (D46):** `mockups/epic-06-weekly-focus/weekly-focus.js` still renders "of 5 goals
  selected"; README → EPIC-06 → Plan form wins (US-06-26-web).

- **OPEN product decisions** (asked at the clarification of the first story named):
  D-06-05 — a wizard step opened outside a fresh registration (US-06-13-web). D-06-06,
  D-06-27 and D-06-28 are `DECIDED`.
- **Settled:** the owner of the attention calculation is the new module `analytics` (D-06-23, the
  owner's approval in place of an ADR); the module map row was added at US-06-11-api acceptance.
- **Settled:** an order-only save (BR-020, D41) checks `version` under a lock without incrementing
  it (D-06-16, US-06-07-api); ADR-012 → Write records it (2026-12-15).
- **New web feature folder:** the onboarding wizard has no feature in the module map; its name is
  settled at US-06-13-web SPECIFICATION and the map is updated at its acceptance.
- **PRD drift:** PRD §9 "Saving without a substantive change is not possible" vs BRD BR-020 (cont.,
  D41): a new order alone is saved, without a version. PRD §9 also lacks the 4-week limit of D40.
  The owner updates the PRD; slicing follows the BRD.
- **Epic wording (owner):** epic §7 state 09 "Save Changes disabled unless a substantive, valid
  change exists" predates D41; WF-AC-15 and §4.3 allow an order-only save, which the stories
  follow.
- **ADR-021 (Proposed):** real-browser checks for web stories; not sliced until the owner accepts
  it. The web stories' manual checks are deferred to the pass (US-06-16-ops).
- Design README → EPIC-06 has the `**Reference: the HTML mockups**` line (approved 2026-12-15).
- **Superseded carry-overs (D43, D-06-29):** EPIC-02 D-02-03 ("Restore rebuilds nothing") and the
  EPIC-03 §2.4 statement that a Goal's own archive flag is unchanged by its Project predate D43;
  this backlog follows the BRD. Their `decisions.md` files belong to EPIC-02 and EPIC-03 and are not
  edited here; the owner may annotate them.
- **A second recorded pass:** US-06-24-ops (`track: manual`) corrects and re-runs the runbook rows
  of EPIC-03 to EPIC-05 that D43 makes wrong. It is not the epic's verification pass, which stays
  US-06-16-ops, last; an exception to "one verification story per epic", for the owner to confirm.
- **Outside D-06-26:** a read started offline still waits for the connection (TanStack default);
  the feedback names only `useMutation`, so US-00-36-web leaves reads as D-03-42 has them. A
  story for reads needs the owner's request.

## Amendment (v5)

Owner feedback of 2026-12-17 (amend): "Додати web-сторі: Save без інтернету. Зараз TanStack Query
ставить мутацію на паузу офлайн: тосту немає, Cancel заблокований, запит іде сам, коли зʼявиться
мережа. Потрібно: запит одразу завершується помилкою, форма показує свій тост про невдале
збереження, чернетка лишається, нічого не надсилається повторно. Стосується всіх форм з
useMutation (QUERY_DEFAULTS у query-provider)".

- **Added (`PROPOSED`, `risk: normal`):** [US-00-36-web](../epic-00/US-00-36-web/story.md) — a
  save or action started offline fails at once with its own failure toast or message, keeps the
  entered values, and is never sent when the connection returns (`depends_on: null`; the shared
  query client, built by an earlier foundation story, is `DONE`). Foundation, not EPIC-06: it
  reaches every `useMutation` hook of the app. ID `US-00-36` checked unused in every backlog, in
  `docs/` and in Git history.
- **Why no ADR:** the rule is already Accepted — NFR-003 (cont., D30) and ADR-016 §6 ("Neither
  the BFF nor a mutation hook repeats a mutation on its own"); a paused mutation sent on
  reconnect breaks it. The story enforces it; no new convention.
- **Drop on approval:** none. No `READY`, `ACTIVE`, `DONE` or `DROPPED` story changed. US-06-16-ops
  (`READY`) is not edited: the live offline check reaches it as a deferred manual row of
  US-00-36-web's `tests.md`.
- **Decisions:** `decisions.md` v19 adds D-06-26 (DECIDED, owner).
- **Rerun:** `apps/api/docs/api-patterns.md` moved at `d8ff700` (US-06-18-api: `weekEndOf`,
  `FIRST_WEEK_START`) and `docs/architecture/module-map.md` at `4f2f2c7` (delivery records of
  US-06-18-api, US-06-19-web and later web stories): re-pinned; both record delivered work and
  change no story, order or coverage. No other pinned input moved.
- **Epic context:** `epic-context.md` v5 names the amendment; the passages the new story needs
  (NFR-003, FR-049, FR-050, ADR-016 §6, Foundations → Messages, Forms) were in v4.

## Amendment (v6)

Owner feedback of 2026-12-17 (amend, translated): when a Project is archived, archive every Goal of
it that is not archived yet; before that, warn that the Project has Goals that will be archived and,
if they are in future plans, say so; archive only after the confirmation. An archived Goal in a
future plan is highlighted like a completed one and the plan is marked Needs Review. Completing or
archiving a Goal that is in future plans asks first. The owner then agreed: Restore Project restores
exactly the Goals archived with it; Needs Review covers the current and future weeks, a Goal
completed during the plan's own week excluded; one dialog names the Goals and the weeks. Written as
BRD v1.10 D43–D45 (commit `2e2d008`), recorded as D-06-29.

- **Added (`PROPOSED`):** api — US-06-20-api (Needs Review reasons; `focus`), US-06-21-api (what
  an archive or a completion affects; `focus`), US-06-22-api (the cascade and its migration;
  workflow `project-archiving`; `risk: high`), US-06-23-api (a Goal archived with its Project told
  apart; `goals`). web — US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`),
  US-06-22-web (`projects`). ops — US-06-24-ops (runbook rows, `track: manual`). IDs 20–24 checked
  unused in every backlog, in `docs/` and in Git history.
- **Re-sliced from the owner's outline:** the Goal read that tells a Goal archived with its Project
  from one archived on its own is its own api story (US-06-23-api): without it the Goal Details
  banner of README → EPIC-03 → Archived parent has no data (a contract gap found now, not at
  CLARIFICATION); its banner is its own web story (US-06-23-web). The Contributions rows need no
  story (`contribution-row-restriction.tsx` already offers Restore Project only when both are
  archived). The runbook correction is its own ops story because no `READY` story may change.
- **Facts checked in the code:** `goals` imports `projects` (`ArchiveGoal` uses
  `ProjectReferences`), so the cascade lives in `apps/api/src/workflows/` (only `registration`
  exists); `needsReview` comes from the total only (`focus/domain/weekly-plan.ts`
  `planTotalsOf`); `goal_transitions` stores `completed`, `reopened`, `archived`, `restored` with
  `occurred_at`; nothing marks a Goal archived with its Project, so US-06-22-api adds it by
  migration and backfills the Goals of Projects already archived (D43, D-06-27).
- **`DONE` stories whose tests change:** US-06-12-api AC-1 (`focus-plan-independence`) and the
  EPIC-02 Project archive and restore tests; not edited, US-06-22-api changes their tests (Notes).
- **`READY` stories checked, none edited, none dropped:**
  - US-06-09-web — no conflict: a carried draft still blocks Confirm on an inactive Goal (BR-021);
    D44 marks confirmed plans only.
  - US-06-10-web — no conflict if it shows each version's `needsReview` as the read gives it: after
    US-06-20-api the Current item of a current or future week can be marked for inactive Goals,
    earlier items by total only (BR-019 D44). README → History asks for no reason line there.
  - US-06-16-ops — no conflict: its AC-1 takes every deferred row of the new web stories; its
    preparation (AC-5) now also makes an inactive Goal in a plan. It does not cover P-7, P-9 and
    the G-Gamma rows (US-06-24-ops) and stays the last story.
  - US-06-08-web, 11-web, 13…15-web, US-00-36-web — not affected (no Needs Review, Goal lifecycle or
    archive behaviour in their ACs).
- **Drop on approval:** none.
- **Decisions:** `decisions.md` v21 adds D-06-27, D-06-28 and D-06-29 (DECIDED, owner).
- **Rerun:** EPIC-02…07, the BRD, the PRD, the design README and the module map moved at
  `2e2d008` and are re-pinned. EPIC-07's change (a second Needs Review reason; the unallocated
  share unchanged) and EPIC-04/05's restore wording need no other story.
- **Epic context:** `epic-context.md` v6 re-copies the changed passages (BR-009…011, 019, 022,
  FR-020, 028, the EPIC-02 and EPIC-03 rows, README → Confirmed view) and adds BR-014 (cont.), FR-015,
  FR-019, D43, D45, README → Archive dialog, Dialogs, Archived parent, Restricted rows, Needs Review,
  EPIC-02 PRJ-BR-013…018, PRJ-AC-023…025, EPIC-03 §2.3, GOAL-AC-23, 28, 35, EPIC-04 CON-AC-27 and
  ADR-016 §4. To stay within 80,000 bytes it drops passages only `DONE` stories needed: the
  sign-in rules of US-00-35-web (FR-003, FR-047, NFR-001, infrastructure, ADR-002, ADR-010),
  ADR-004, ADR-005, ADR-013 → response, three ADR-020 bullets, PRJ-AC-021, 041, EPIC-02 §13.5,
  EPIC-04 §7, EPIC-05, EPIC-07 §4 and §11 passages except rounding, EPIC-08 and D-05-04, and
  shortens D-03-05; the screen table is quoted without its header.

## Amendment (v7)

Owner feedback of 2026-12-20 (amend): "Додати api-сторі: BR-019 — ліміти плану (1–5 цілей, сума
Planned Attention не більше 100) мають перевірятися в focus/domain однією функцією, яку викликають
ConfirmFirstPlan і SavePlanChanges. Перевірки в DTO лишаються першою лінією; поведінка API і тексти
помилок не змінюються".

- **Added (`PROPOSED`, `risk: normal`):** [US-06-25-api](US-06-25-api/story.md) — one
  `focus/domain` function checks the count (1–5) and the total (≤ 100) of a plan's Goals; the
  confirm and the save call it and refuse what breaks it, also when called without the DTO; every
  HTTP answer, OpenAPI and the client stay as they are (`depends_on: US-06-17-api`, the last
  change to the shared plan-write DTO). ID `US-06-25` checked unused in every backlog, in `docs/`
  and in Git history.
- **Why now:** `apps/api/AGENTS.md` → Data access and concurrency (commit `cb8c055`): "An invariant
  has one home in `domain/`. A DTO check in front of it is a second line of defence". Checked in the
  code: today only `WeeklyPlanGoalsRequestDto` enforces the limits; neither use case does.
- **Scope:** the owner names the count and the total; distinct Goals and the 1–100 range of each
  Planned Attention (also BR-019) are not added — a question for the story's CLARIFICATION.
- **`DONE` stories whose tests grow:** US-06-02-api and US-06-07-api (unit tests of the use
  cases); not edited. Their HTTP tests stay as they are (US-06-25-api AC-4).
- **`READY` stories checked, none edited, none dropped:** US-06-15-web confirms through the same
  endpoint, whose answers do not change; US-06-13-web, 14-web, US-06-16-ops and US-06-24-ops do not
  touch plan writes.
- **Drop on approval:** none.
- **Decisions:** `decisions.md` v26 adds D-06-34 (DECIDED, owner).
- **Rerun:** re-pinned, none changes a story, the order or the coverage:
  - `AGENTS.md` (`399f2b1`): §5.2 quality bar and the `test:scripts` row — rules for the
    stages, no product change.
  - `apps/api/AGENTS.md` (`cb8c055`): Data access and concurrency — binds the open api work; its
    last bullet is the reason for US-06-25-api.
  - `apps/web/AGENTS.md` (`cb8c055`): folder layout of `ui/`, `layout/`, `providers/`,
    `styles/` and Rendering and data flow — implementation rules for the open web stories; no AC
    changes.
  - `docs/architecture/module-map.md` (`027f608`): tables reformatted and delivery records of
    US-06-20…23 — records delivered work.
- **Epic context:** `epic-context.md` v7 names the amendment; BR-019 and ADR-008 → status,
  validation, mapping, which the new story needs, were in v6.

## Amendment (v8)

Owner feedback of 2026-12-20 (amend): BR-019 changed (BRD v1.11, Q47/D46, commit `9061999`) —
"щонайменше 1 унікальна Focus Goal; верхня межа випливає з суми ≤100, тобто не більше 100"; the
limit of 5 is removed; the server check stays and the vectors have a sharp bound (100 accepted,
101 refused). Stories before US-06-16-ops: api (domain `MAX_FOCUS_GOALS`, both DTOs, OpenAPI
`maxItems`, shared vectors) and web (plan form limit and hint, BFF Expected Attention query, `en`/`uk`
texts). No `DONE` story is reopened; US-06-16-ops verifies the new rule.

- **Added (`PROPOSED`, `risk: normal`):** [US-06-26-api](US-06-26-api/story.md) (`focus`;
  `depends_on: US-06-25-api`) and [US-06-26-web](US-06-26-web/story.md) (`focus`;
  `depends_on: US-06-26-api`). IDs `US-06-26` checked unused in every backlog, in `docs/` and in
  Git history.
- **Facts checked in the code:** one constant, `MAX_FOCUS_GOALS = 5` in
  `focus/domain/weekly-plan.ts`, feeds `planLimitsRefusalOf`, the plan-write DTO and the Expected
  Attention query DTO (`maxItems: 5` three times in `openapi.json`); no database constraint caps
  the Goals of a plan, so no migration and no `risk: high`. The web limit is `MAX_PLAN_GOALS = 5`
  (`features/focus/constants.ts`), read by `use-plan-form.ts` and the BFF
  `parse-expected-attention-query.ts`; four `en`/`uk` keys say 1–5 or 5. The web runs the `total`
  and `plannedAttention` vectors, filling each `total` entry through the form, so the count
  bound goes into `goals` only and `total` keeps its entries: the web stays green between the two
  stories.
- **`DONE` stories whose tests change, not edited:** US-06-02, 05, 07, 17, 25-api (US-06-26-api
  Notes); the plan form, empty-week and BFF query tests of the web (US-06-26-web Notes).
- **`READY` stories checked, none edited, none dropped:**
  - US-06-16-ops — no conflict: its AC-1 takes every deferred row of the web stories, so the
    deferred check of US-06-26-web (more than five Goals at 320 px, the Select after the fifth Goal)
    reaches it; its AC-3 "plan form with five Goals" stays a valid 320 px case. It starts only after
    US-06-26-web is `DONE` (Order).
  - US-06-24-ops — not affected (runbook rows of archived parents).
- **Drop on approval:** none.
- **Decisions:** `decisions.md` v29 adds D-06-37 (DECIDED, owner); D46 replaces the "1–5" of
  D-06-34, whose one-function rule stands.
- **Rerun:** re-pinned; none changes a story, the order or the coverage beyond this amendment:
  - the epic, BRD, PRD and design README (`9061999`): D46 itself (WF-AC-04, BR-019, FR-007,
    FR-028, README → Plan form, A5 superseded); the WF-AC-04 coverage note "five-Goal hint (BRD
    A5)" is replaced. The mockup leftover is under Open questions.
  - the epic again (`47877ff`): §9 row "6+ selected Goals" became "More than 100 selected Goals"
    (not reachable with valid values; the server refuses such a plan), the D46 wording the stories
    already follow — US-06-26-api refuses 101 Goals; no story, AC or order changes.
  - `docs/architecture/module-map.md` (`a86ea47`): delivery records of US-06-13…15-web.
  - `apps/web/docs/web-patterns.md` (`103ee8e`): §8 File roles allows `client.ts` imports and names
    a component folder by `index.tsx` — binds US-06-26-web as every web story; no AC changes.
- **Epic context:** `epic-context.md` v8 re-copies the passages D46 changed (BR-019, FR-007, FR-028,
  the glossary, README → EPIC-06 screen table and Plan form), replaces A5 by D46 and adds ADR-004 →
  Decision for the vectors. To stay within 80,000 bytes it drops passages only `DONE` stories
  needed: ADR-014 → ownership, timezone, contract, lock and ADR-012 → Decision.
