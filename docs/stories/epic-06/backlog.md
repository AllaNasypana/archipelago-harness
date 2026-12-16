---
artifact_type: backlog
epic: EPIC-06
version: 4
status: APPROVED
updated_at: 2026-12-16T12:14:43Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: 8d79d398ddf1 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: 5055a55519c8 }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: 4acc679544fe }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 20d137a9d45d }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: 47e74dc6d1f5 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
  - { path: docs/epics/EPIC-07_Alignment_Dashboard.md, commit: 5055a55519c8 }
  - { path: docs/epics/EPIC-08_Weekly_Reflection.md, commit: 5055a55519c8 }
  - { path: docs/product/archipelago-business-requirements.md, commit: 8d79d398ddf1 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 5055a55519c8 }
  - { path: docs/design/README.md, commit: 8d79d398ddf1 }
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
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 2d4e26ab8685 }
  - { path: docs/architecture/module-map.md, commit: fd7f0cc00e8e }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: ebd7a4510479 }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/stories/epic-03/decisions.md, version: 45 }
  - { path: docs/stories/epic-04/decisions.md, version: 37 }
  - { path: docs/stories/epic-05/decisions.md, version: 21 }
---

# EPIC-06 Weekly Focus Planning — Backlog

29 stories (US-06-19-web replaces US-06-01-web, D-06-24), one of them foundation: 12 `api`, 16
`web`, 1 `ops`. 4 `risk: high`: confirm the first plan (US-06-02-api) and save a new version
(US-06-07-api), each one transaction across `weeks`, `goals` and `focus`; and the attention
calculation (US-06-11-api), the one contract four modules feed and EPIC-07 and EPIC-08 reuse
(D-06-01). Deferred: WF-AC-31 (Reflection finalizes a week without a plan → EPIC-08) and a real
timezone change (WF-AC-32 part → EPIC-09), both D-06-02. The onboarding wizard EPIC-01 deferred
(D-01-01, D-01-09) is sliced here as three web stories (D-06-04). Amendment v2 (owner, 2026-12-16,
D-06-21) adds one foundation story, US-00-35-web: the sign-in and session-clear handlers redirect on
the application origin, not on the internal host the request URL carries behind the reverse proxy.
It is `risk: high` (sign-in and sessions), depends on no story and is accepted before the first
production deployment.
Amendment v3 (owner, 2026-12-16, D-06-22) adds one api story, US-06-17-api: the confirm and the
save refuse a `goals` item that is itself an array with `400 validation_failed` (BR-019,
D-06-10), a defect of the DTO US-06-02-api and US-06-07-api share; valid requests are unchanged.
Amendment v4 (owner, 2026-12-16, D-06-24): a contract gap found at US-06-01-web CLARIFICATION —
see [Amendment (v4)](#amendment-v4).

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
| [US-00-35-web](../epic-00/US-00-35-web/story.md) | web   | Redirect sign-in and session-clear to the application origin                   | —            | high   | FR-003, FR-047, NFR-001                         | D-06-21, EPIC-01 GOOG-AC-04, 08, SES-AC-09               | 4   | DONE     |
| [US-06-01-web](US-06-01-web/story.md)            | web   | Open a week on Weekly Focus                                                    | US-06-01-api | normal | FR-032, BR-018, BR-020, BR-032, NFR-005, 006    | WF-AC-02, 27, 28, D-06-06                                | 5   | DROPPED  |
| [US-06-19-web](US-06-19-web/story.md)            | web   | Open a week on Weekly Focus                                                    | US-06-18-api | normal | FR-032, BR-018, BR-020, BR-032, NFR-005, 006    | WF-AC-02, 27, 28, D-06-06, 24                            | 5   | DONE     |
| [US-06-03-web](US-06-03-web/story.md)            | web   | Show the plan of a week                                                        | US-06-03-api | normal | FR-028, FR-032, BR-019, BR-020, BR-022, NFR-005 | WF-AC-03, 09, 10, 14, 27, 29, GOAL-AC-31, 32, PRJ-AC-027 | 5   | DONE     |
| [US-06-02-web](US-06-02-web/story.md)            | web   | Create and confirm a first weekly plan                                         | US-06-02-api | normal | FR-028, FR-049, FR-050, BR-019, BR-022, NFR-005 | WF-AC-04, 05, 11, 16, D-01-09                            | 5   | DONE     |
| [US-06-04-web](US-06-04-web/story.md)            | web   | Check Planned Attention before Confirm                                         | US-06-04-api | normal | FR-028, FR-051, BR-019, BR-020, BR-022, NFR-005 | WF-AC-05…10, 27, 28                                      | 5   | DONE     |
| [US-06-05-web](US-06-05-web/story.md)            | web   | Show Expected Attention while planning                                         | US-06-05-api | normal | FR-031, BR-023, NFR-005                         | WF-AC-33, 34, D-06-07                                    | 3   | DONE     |
| [US-06-06-web](US-06-06-web/story.md)            | web   | Reorder the Focus Goals                                                        | US-06-02-web | normal | FR-028, BR-020, BR-023, NFR-005, NFR-006        | WF-AC-33                                                 | 4   | DONE     |
| [US-06-07-web](US-06-07-web/story.md)            | web   | Edit a confirmed plan and save a new version                                   | US-06-07-api | normal | FR-030, FR-049, BR-020, BR-022, NFR-003, 005    | WF-AC-12, 14, 15, 20, GOAL-AC-31, 32                     | 5   | READY    |
| [US-06-08-web](US-06-08-web/story.md)            | web   | Ask before unsaved plan changes are lost                                       | US-06-07-web | normal | FR-030, FR-050, NFR-005                         | WF-AC-16, 17, D-02-23                                    | 4   | READY    |
| [US-06-09-web](US-06-09-web/story.md)            | web   | Start a week from last week's plan                                             | US-06-09-api | normal | FR-029, BR-021, BR-022, NFR-005                 | WF-AC-21…26                                              | 4   | READY    |
| [US-06-10-web](US-06-10-web/story.md)            | web   | Show the Version History of a week                                             | US-06-10-api | normal | FR-030, BR-020, NFR-005, NFR-006                | WF-AC-13, 18, 19                                         | 3   | READY    |
| [US-06-11-web](US-06-11-web/story.md)            | web   | Compare the plan with Actual Attention                                         | US-06-11-api | normal | FR-033, BR-024…026, NFR-005, NFR-006            | WF-AC-36…38, 40                                          | 5   | READY    |
| [US-06-13-web](US-06-13-web/story.md)            | web   | Create the first Project in the onboarding wizard                              | —            | normal | FR-007, FR-012, FR-045, FR-050, NFR-005         | ONB-AC-04, 07…10, 18…22, 24, UI-AC-07, 08, D-06-05       | 5   | READY    |
| [US-06-14-web](US-06-14-web/story.md)            | web   | Create the first Goal in the onboarding wizard                                 | US-06-13-web | normal | FR-007, FR-014, FR-016, FR-050, NFR-005         | ONB-AC-10…14, 18, 19, 21, 24                             | 4   | READY    |
| [US-06-15-web](US-06-15-web/story.md)            | web   | Set the first Weekly Focus in the onboarding wizard                            | US-06-02-api | normal | FR-007, FR-018, FR-028, BR-019, FR-050, NFR-005 | ONB-AC-15…21                                             | 4   | READY    |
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
  stories (D-06-24).
- **`depends_on`** names the api story whose endpoint the web story calls, or the story it builds
  on. Others it uses, earlier in the order: US-06-01-api for every api write (planning state);
  US-06-03-api for US-06-02-web (eligible Goals) and US-06-09-api (Goal states); US-06-02-web for
  US-06-04/05/07/09-web and US-06-15-web (the plan form); the shared vectors of US-06-02-api for
  US-06-04-web; US-06-13-web and US-06-14-web for US-06-15-web (the wizard, Back to step 2).
  US-06-13-web calls only Create Project of EPIC-02 (`DONE`), so it has no `depends_on`.
- **First implementations** (later stories reuse them):

  | Rule                                                        | First story  | Promotes at its HUMAN_ACCEPTANCE                   |
  | ----------------------------------------------------------- | ------------ | -------------------------------------------------- |
  | The planning state of a week; the D40 range (module: spec)  | US-06-01-api | module map `weeks` row; api-patterns §4 Week row   |
  | Plan tables, the plan write (`focus`)                       | US-06-02-api | module map `focus` row                             |
  | The attention calculation contract (EPIC-07, EPIC-08 reuse) | US-06-11-api | module map `analytics` row (D-06-23)               |
  | A week calendar on the shared DatePicker                    | US-06-19-web | web pattern, if another feature must follow it     |
  | A reorderable table, by pointer and keyboard                | US-06-06-web | web pattern 9a, if another feature reorders a list |
  | A one-decimal percentage and "<0.1%" (ADR-020 style)        | US-06-11-web | web pattern 10, for EPIC-07 and EPIC-08            |

- **Reused, not reinvented:** `weeks` `assertOpen`, `finalizedOf`, `currentWeek` (ADR-014);
  `goals` `summariesOf` and its locks, `projects` `lockOfChild` (module map); ADR-011 helper and
  codes; ADR-012 `version`, `stale_write` and the stale re-read hook (`use-stale-edit`); ADR-016
  §6 no retry; the shared `Select`, `DatePicker`, `Tooltip`, `Banner`, `page-state-block`, the
  leave guard (D-02-23) and the page re-read with its hold rule (D-05-18, D-05-19); error-only
  toasts (FR-049); the Create and Edit Project and Goal forms (D-01-09).
- **Justified size exceptions** are stated in the Notes of US-06-19-web (one page frame with its
  week control) and US-06-13-web (the wizard frame with its first step).

## Coverage

| Epic AC  | Covered by                                                         | Note                                                            |
| -------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| WF-AC-01 | US-06-01-api, US-06-11-api                                         | the week of its fixed timezone (ADR-014)                        |
| WF-AC-02 | US-06-01-api, 02-api, 04-api, 18-api, US-06-19-web                 | D40: refused by the api, Next and calendar limited by the web   |
| WF-AC-03 | US-06-04-api, US-06-03-web                                         |                                                                 |
| WF-AC-04 | US-06-02-api, US-06-02-web                                         | five-Goal hint (BRD A5)                                         |
| WF-AC-05 | US-06-03-api, 04-api, US-06-02-web, 04-web                         | Select lists eligible Goals only; api refuses                   |
| WF-AC-06 | US-06-02-api, US-06-04-web                                         | shared vectors (ADR-004)                                        |
| WF-AC-07 | US-06-02-api, US-06-04-web                                         |                                                                 |
| WF-AC-08 | US-06-02-api, 07-api, US-06-04-web                                 | Confirm and Save `aria-disabled`                                |
| WF-AC-09 | US-06-02-api, US-06-03-web, 04-web                                 | Needs Review persists after confirmation                        |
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

Requirements outside §6 that need a home:

| Requirement                                                    | Covered by                                    | Note                                          |
| -------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------- |
| §7 states 01, 08, 14, 15 (empty, confirmed, past, future)      | US-06-19-web, US-06-03-web, US-06-02-web      |                                               |
| §7 states 02–05 (draft, 100%, Needs Review, overallocation)    | US-06-02-web, 04-web, 05-web                  |                                               |
| §7 states 06, 07 (Carry Forward, ineligible carried)           | US-06-09-web                                  |                                               |
| §7 states 09, 10 (Edit, saved new version)                     | US-06-07-web                                  | no success toast (FR-049; README)             |
| §7 states 11–13 (History, comparison, Unplanned)               | US-06-10-web, US-06-11-web                    |                                               |
| §7 state 16 (Unsaved Changes)                                  | US-06-08-web                                  |                                               |
| §7 Navigation: URL, refresh, Back/Forward, tabs, week calendar | US-06-18-api, US-06-19-web                    | README → Tabs, Week control                   |
| §4.1 reorder (BRD D41)                                         | US-06-02-api, 07-api, US-06-06-web, 07-web    |                                               |
| §9 edge cases                                                  | the stories of each row above                 | concurrent save: US-06-02-api, 07-api, 07-web |
| §12 / BR-026 one decimal, "<0.1%", tooltip                     | US-06-11-web                                  |                                               |
| §8 one owner of the attention calculation; DoD 6 (EPIC-07)     | US-06-11-api                                  | owning module: Open questions                 |
| FR-049 no success notification                                 | US-06-02-web, US-06-07-web                    |                                               |
| FR-050 Unsaved Changes; FR-051 Enter                           | US-06-08-web, US-06-04-web, 13…15-web, 16-ops |                                               |
| NFR-005 keyboard, tables, dialogs, reorder                     | every web story; US-06-16-ops                 |                                               |
| NFR-006 / 320 px                                               | US-06-06-web, 11-web, US-06-16-ops            | manual rows in the pass                       |
| Localization gate (BR-032, FR-044)                             | every web story                               | `en` + `uk` in the same change                |
| D-06-21 redirects on the application origin (FR-003, FR-047)   | US-00-35-web                                  | live behind-proxy row deferred to the pass    |
| D-06-22 nested arrays in `goals` refused (BR-019, D-06-10)     | US-06-17-api                                  | confirm and save DTOs                         |
| D-06-24 neighbouring Mondays, last plannable Sunday (FR-032)   | US-06-18-api, US-06-19-web                    | the web only renders them                     |

### Carried over

| Decision | From    | What this backlog does                                                                                                                                                                                                                                   |
| -------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01-01  | EPIC-01 | Welcome Create First Project (ONB-AC-04, UI-AC-07) → US-06-13-web AC-1; steps ONB-AC-07…22, 24, UI-AC-08, UI-15…17 → US-06-13-web, 14-web, 15-web (D-06-04)                                                                                              |
| D-01-09  | EPIC-01 | the plan form is built reusable (US-06-02-web Notes) and reused in step 3 (US-06-15-web AC-1); the Project and Goal create forms reused in steps 1 and 2; Back to a saved step uses their edit forms (BRD D42)                                           |
| D-01-23  | EPIC-01 | constraint: no onboarding state is stored — conflicts with the README's step redirect → D-06-05 (OPEN)                                                                                                                                                   |
| D-02-03  | EPIC-02 | Archived-Project Goals stay with a warning (PRJ-AC-027) → US-06-03-api AC-3, US-06-03-web AC-3; Restore rebuilds nothing (PRJ-AC-032) and Priority changes only Expected (PRJ-AC-021) → US-06-05-api AC-3, US-06-12-api AC-1; §13.5 → US-06-10-api Notes |
| D-02-04  | EPIC-02 | Project operations never rewrite plan versions (PRJ-AC-028, 034, 041) → US-06-12-api AC-1                                                                                                                                                                |
| D-02-23  | EPIC-02 | the leave guard is reused by the plan form (US-06-08-web) and the wizard steps (US-06-13…15-web)                                                                                                                                                         |
| D-03-05  | EPIC-03 | GOAL-AC-31, 32 → US-06-03-api AC-3, US-06-07-api AC-4, US-06-03-web AC-3, US-06-07-web AC-4; GOAL-AC-36 → US-06-12-api AC-2                                                                                                                              |
| D-05-04  | EPIC-05 | PRG-AC-34 (plans untouched by progress) → US-06-12-api AC-3                                                                                                                                                                                              |

Not received here: D-01-02 (EPIC-07), D-05-03 (EPIC-08, 09; reused as the precedent of D-06-02).
**Handed off by this backlog:** D-06-02 → EPIC-08 (WF-AC-31; plan versions of a really finalized
week) and EPIC-09 (a real timezone change, WF-AC-32). The attention contract of US-06-11-api is
reused by EPIC-07 and EPIC-08 as their epics already state.

## Open questions

Nothing blocks slicing.

- **OPEN product decisions** (asked at the clarification of the first story named):
  D-06-05 — a wizard step opened outside a fresh registration (US-06-13-web). D-06-06 is
  `DECIDED`.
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

## Amendment (v4)

Owner feedback of 2026-12-16 (amend): "Add a small api story before US-06-01-web:
GET /focus/planning-state also returns previousWeekStart, nextWeekStart and lastPlannableWeekEnd;
US-06-01-web depends on it".

- **Added (`PROPOSED`, `risk: normal`):** [US-06-18-api](US-06-18-api/story.md) — the planning
  state also names the previous and next Mondays and the last plannable Sunday
  (`depends_on: US-06-01-api`; one module, `focus`, reading the `weeks` contract, no transaction);
  [US-06-19-web](US-06-19-web/story.md) — the replacement of US-06-01-web, its five ACs carried
  over unchanged, `depends_on: US-06-18-api`. IDs `US-06-18`, `US-06-19` checked unused in every
  backlog and in Git history.
- **Why a replacement, not an edit:** US-06-01-web is `READY` and its `depends_on` cannot change
  (`story_rules.web_depends_on_api`: a contract gap adds the api story and a replacement web
  story, and drops the blocked one). US-06-19-web is the story that "depends on it"; its Notes
  point to the owner's answers in US-06-01-web's clarification (Q1–Q6, C1–C6), which stays.
- **Drop on approval:** US-06-01-web — contract gap found at its CLARIFICATION (Q1, C1; D-06-24).
- **Decisions:** `decisions.md` v16 adds D-06-24 (DECIDED, owner).
- **No other story changed:** no `READY` story names US-06-01-web; no `DONE` story or its files
  changed.
- **Rerun:** the module map moved at `fd7f0cc` (US-06-11-api added the `analytics` row, D-06-23):
  re-pinned; the Open question on the attention calculation's owner and its First
  implementations row now record D-06-23. No other pinned input moved.
- **Epic context:** `epic-context.md` v4 names the amendment; the passages the new stories need
  (FR-032, BR-018, BR-020, D40, ADR-014 → Web, ADR-017, README → Week control) were in v3.
