---
artifact_type: backlog
epic: EPIC-08
version: 2
status: APPROVED
updated_at: 2026-12-25T15:47:10Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-08_Weekly_Reflection.md, commit: 1673e850b225 }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: f50d890b4edd }
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-07_Alignment_Dashboard.md, commit: db474c5515bf }
  - { path: docs/product/archipelago-business-requirements.md, commit: 1673e850b225 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 1673e850b225 }
  - { path: docs/design/README.md, commit: 1673e850b225 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 6713c3d23d6b }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-007-logging-format.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-011-workspace-scoping.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-012-optimistic-concurrency.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-013-pagination.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-014-weeks-module.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-015-unique-name-comparison.md, commit: 96d4ee834c4d }
  - { path: docs/adr/ADR-016-idempotent-mutations.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-017-date-library.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-018-name-ordering.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-019-list-reads.md, commit: db474c5515bf }
  - { path: docs/adr/ADR-020-locale-aware-formatting.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-021-browser-checks-for-web-stories.md, commit: d1c041a47c54 }
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: docs/architecture/module-map.md, commit: 93270a2edd5d }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: infra/AGENTS.md, commit: d1c041a47c54 }
  - { path: docs/stories/epic-01/decisions.md, version: 31 }
  - { path: docs/stories/epic-02/decisions.md, version: 25 }
  - { path: docs/stories/epic-03/decisions.md, version: 45 }
  - { path: docs/stories/epic-04/decisions.md, version: 37 }
  - { path: docs/stories/epic-05/decisions.md, version: 21 }
  - { path: docs/stories/epic-06/decisions.md, version: 33 }
  - { path: docs/stories/epic-07/decisions.md, version: 8 }
feedback:
  - {
      at: 2026-12-25T15:44:00Z,
      from: owner,
      key: BACKLOG_AMEND,
      comment: 'додати api-сторі risk: high: реєстраційний throttle читає now до блокування лічильника, тому одночасна вільна спроба отримує 429 rate_limited; поставити її перед US-00-40-web, яка від неї залежить',
    }
---

# EPIC-08 Weekly Reflection — Backlog

26 stories: 12 `api`, 13 `web`, 1 `ops`; three of them are foundation stories that the browser checks
need (US-00-42-api, US-00-40-web, US-00-41-api). 10 `api` stories are `risk: high`: they span more
than one backend module or write under the week lock (D-08-01), US-00-41-api writes the data of
several modules on a local database, and US-00-42-api changes the attempt throttle of authentication
(D-08-07). No criterion of the epic is deferred.

## Stories

| ID                                               | Layer | Title                                                                 | Depends on   | Risk   | BRD refs                                                                 | Epic refs                                                                                                                                                                                            | ACs | Status   |
| ------------------------------------------------ | ----- | --------------------------------------------------------------------- | ------------ | ------ | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | -------- |
| [US-00-42-api](../epic-00/US-00-42-api/story.md) | api   | Admit simultaneous registrations within the free attempts             | —            | high   | FR-001, NFR-003, NFR-008                                                 | EPIC-01 LOGIN-04, EPIC-01 REG-AC-07, D-01-16, D-08-07                                                                                                                                                | 3   | DONE     |
| [US-00-40-web](../epic-00/US-00-40-web/story.md) | web   | Make the browser sign-up helper reliable                              | US-00-42-api | normal | NFR-004, NFR-005                                                         | ADR-021, D-07-11, EPIC-07 EPIC_REVIEW F5                                                                                                                                                             | 4   | DONE     |
| [US-00-41-api](../epic-00/US-00-41-api/story.md) | api   | Give a local test account past weeks with data                        | —            | high   | BR-013, BR-020, BR-028, NFR-002, NFR-005, NFR-006                        | WR-AC-02, ADR-021, ADR-014, D-08-04                                                                                                                                                                  | 4   | DONE     |
| [US-08-01-api](US-08-01-api/story.md)            | api   | List the past weeks with their reflection status                      | —            | high   | FR-040, BR-018, BR-028, NFR-002                                          | WR-AC-02, WR-AC-04, WR-AC-05, WR-AC-46, WR-AC-48, WR-AC-49, WR-01, D59, D61, D62                                                                                                                     | 5   | DONE     |
| [US-08-01-web](US-08-01-web/story.md)            | web   | Choose a past week on the Reflection page                             | US-08-01-api | normal | FR-040, BR-028, BR-032, NFR-005, NFR-006                                 | WR-AC-01, WR-AC-02, WR-AC-04, WR-AC-36, WR-AC-46, WR-AC-49, WR-01, Screen 01, Screen 16, D59, D62                                                                                                    | 5   | READY    |
| [US-08-02-api](US-08-02-api/story.md)            | api   | Read a past week's attention for its review                           | US-08-01-api | high   | FR-041, BR-018, BR-024, BR-025, BR-026, BR-027, BR-028, NFR-002          | WR-AC-07, WR-AC-08, WR-AC-09, WR-AC-10, WR-AC-17, WR-AC-47, WR-AC-48, WR-02, WR-03, D60, D61, D-06-23                                                                                                | 5   | DONE     |
| [US-08-02-web](US-08-02-web/story.md)            | web   | Review the attention of a past week                                   | US-08-02-api | normal | FR-040, FR-041, BR-024, BR-025, BR-026, BR-027, BR-032, NFR-005, NFR-006 | WR-AC-02, WR-AC-04, WR-AC-07, WR-AC-08, WR-AC-09, WR-AC-10, WR-AC-17, WR-AC-47, WR-AC-48, WR-AC-51, WR-02, WR-03, Screen 02, Screen 03, Screen 08, Screen 15, D60                                    | 5   | READY    |
| [US-08-03-api](US-08-03-api/story.md)            | api   | Read the Goals' progress at the start and end of a past week          | US-08-02-api | high   | FR-041, BR-016, BR-017, BR-018, BR-030                                   | WR-AC-11, WR-AC-12, WR-AC-13, WR-AC-14, WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-42, WR-AC-52, WR-04, EPIC-05 PRG-AC-32, D-05-02, D-03-33, D-05-07, D48                                                   | 5   | DONE     |
| [US-08-03-web](US-08-03-web/story.md)            | web   | Show how the Goals progressed in a past week                          | US-08-03-api | normal | FR-041, BR-030, BR-032, NFR-005, NFR-006                                 | WR-AC-11, WR-AC-12, WR-AC-13, WR-AC-14, WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-42, WR-AC-52, WR-04, Screen 04                                                                                           | 4   | READY    |
| [US-08-04-api](US-08-04-api/story.md)            | api   | Read a past week's recorded time by Goal and day                      | US-08-02-api | high   | FR-041, BR-013, BR-024, NFR-002                                          | WR-AC-54, WR-AC-55, WR-AC-56, EPIC-08 §5.3, D76                                                                                                                                                      | 4   | DONE     |
| [US-08-04-web](US-08-04-web/story.md)            | web   | Show the recorded time of a past week by day                          | US-08-04-api | normal | FR-041, BR-032, NFR-005, NFR-006                                         | WR-AC-54, WR-AC-55, WR-AC-57, EPIC-08 §5.3, D76                                                                                                                                                      | 4   | READY    |
| [US-08-05-web](US-08-05-web/story.md)            | web   | Read the week by Goal and choose the Goals shown                      | US-08-04-web | normal | FR-041, BR-032, NFR-005, NFR-006                                         | WR-AC-56, WR-AC-57, EPIC-08 §5.3, D76                                                                                                                                                                | 5   | READY    |
| [US-08-06-api](US-08-06-api/story.md)            | api   | Save and read the draft answers of a past week                        | US-08-01-api | high   | FR-042, BR-028, BR-029, BR-031, NFR-002, NFR-003, NFR-004                | WR-AC-19, WR-AC-20, WR-AC-21, WR-AC-22, WR-AC-23, WR-AC-34, WR-AC-43, WR-AC-48, WR-05, WR-06, WR-08, WR-15, D-05-20                                                                                  | 5   | DONE     |
| [US-08-06-web](US-08-06-web/story.md)            | web   | Write the reflection answers with autosave                            | US-08-06-api | normal | FR-042, BR-031, BR-032, NFR-005, NFR-006                                 | WR-AC-19, WR-AC-20, WR-AC-21, WR-AC-22, WR-AC-23, WR-AC-24, WR-AC-25, WR-05, WR-06, WR-07, WR-08, Screen 05, Screen 06, Screen 07, D-05-19                                                           | 5   | READY    |
| [US-08-07-web](US-08-07-web/story.md)            | web   | Load the latest answers after a draft conflict                        | US-08-06-web | normal | FR-042, BR-031, NFR-003, NFR-005                                         | WR-AC-34, WR-AC-43, WR-15, EPIC-08 D31                                                                                                                                                               | 3   | READY    |
| [US-08-08-api](US-08-08-api/story.md)            | api   | Finalize a past week in one transaction                               | US-08-06-api | high   | FR-043, BR-028, BR-029, NFR-002, NFR-003                                 | WR-AC-03, WR-AC-20, WR-AC-29, WR-AC-30, WR-AC-32, WR-AC-33, WR-AC-35, WR-AC-36, WR-AC-37, WR-AC-38, WR-AC-48, WR-09, WR-10, WR-11, WR-14, EPIC-06 WF-AC-31, D-06-02, BRD D30                         | 5   | DONE     |
| [US-08-09-api](US-08-09-api/story.md)            | api   | Refuse to finalize a week that changed since its review               | US-08-08-api | high   | FR-043, BR-029, NFR-003                                                  | WR-AC-29, WR-AC-31, WR-AC-43, WR-AC-44, WR-AC-45, WR-12, WR-16, EPIC-04 CON-AC-41, EPIC-05 PRG-AC-33, D-04-10, D-05-03, EPIC-08 D22, EPIC-08 D32, D-08-05                                            | 5   | READY    |
| [US-08-10-api](US-08-10-api/story.md)            | api   | Keep the review of a finalized week as it was                         | US-08-09-api | high   | FR-041, BR-009, BR-010, BR-029, NFR-003                                  | WR-AC-18, WR-AC-34, WR-AC-53, WR-13, EPIC-02 PRJ-BR-020, EPIC-02 PRJ-AC-028, EPIC-02 PRJ-AC-034, EPIC-02 PRJ-AC-041, EPIC-03 GOAL-AC-36, D-02-04, D-03-05, D-08-02                                   | 4   | READY    |
| [US-08-11-api](US-08-11-api/story.md)            | api   | Prove that a finalized week refuses every change                      | US-08-10-api | normal | BR-015, BR-017, BR-020, BR-029, NFR-003                                  | WR-AC-34, WR-AC-35, WR-AC-39, WR-AC-40, EPIC-07 AD-AC-32, EPIC-07 AD-AC-34, D-04-10, D-05-03, D-06-02, D-07-02                                                                                       | 5   | READY    |
| [US-08-09-web](US-08-09-web/story.md)            | web   | Finalize a week and see it read-only                                  | US-08-09-api | normal | FR-043, FR-049, BR-029, BR-031, BR-032, NFR-005, NFR-006                 | WR-AC-03, WR-AC-26, WR-AC-27, WR-AC-28, WR-AC-34, WR-AC-35, WR-AC-36, WR-AC-37, WR-AC-38, WR-AC-50, WR-AC-53, WR-09, WR-10, WR-11, WR-13, WR-14, Screen 09, Screen 10, Screen 11, Screen 12, D-08-02 | 4   | READY    |
| [US-08-10-web](US-08-10-web/story.md)            | web   | Recover from a refused or failed finalization                         | US-08-09-web | normal | FR-043, BR-029, BR-032, NFR-003, NFR-005                                 | WR-AC-30, WR-AC-31, WR-AC-32, WR-AC-33, WR-AC-44, WR-AC-45, WR-12, WR-16, Screen 13, Screen 14, EPIC-08 §7.3                                                                                         | 4   | READY    |
| [US-08-11-web](US-08-11-web/story.md)            | web   | Open the review of the Previous Week from the Dashboard               | US-08-09-web | normal | FR-034, FR-038, FR-040, BR-028, NFR-005, NFR-006                         | WR-AC-06, EPIC-07 AD-AC-09, EPIC-07 AD-AC-32, EPIC-07 AD-AC-34, EPIC-07 AD-AC-53, EPIC-07 AD-14, EPIC-07 state 10, D69, D-07-02                                                                      | 3   | READY    |
| [US-08-12-api](US-08-12-api/story.md)            | api   | Say in the planning state whether Reflection reviews the week         | —            | normal | FR-032, FR-040, BR-028                                                   | WR-AC-48, D61, EPIC-08 §11 EPIC-06, D-08-06                                                                                                                                                          | 2   | READY    |
| [US-08-12-web](US-08-12-web/story.md)            | web   | Open the review of a past week from Weekly Focus                      | US-08-12-api | normal | FR-032, FR-040, BR-028, NFR-005, NFR-006                                 | WR-AC-06, WR-AC-48, D61, EPIC-08 §11 EPIC-06, D-08-06                                                                                                                                                | 2   | READY    |
| [US-08-13-web](US-08-13-web/story.md)            | web   | Keep the Updated notice right after an account change and a late save | US-08-09-web | normal | FR-039, FR-049, NFR-005                                                  | EPIC-07 AD-AC-47, EPIC-07 AD-10, D56, D75, D-07-11, D-08-03                                                                                                                                          | 3   | READY    |
| [US-08-01-ops](US-08-01-ops/story.md)            | ops   | Verify Reflection by keyboard in real Safari and at 320 px            | US-08-13-web | normal | BR-032, NFR-005, NFR-006                                                 | WR-AC-06, WR-AC-39, WR-AC-40, D-08-01, D-08-04, D65                                                                                                                                                  | 4   | READY    |

**Order.** The rows are the delivery order. `depends_on` names one story; what else a story builds
on stands in its Notes and is earlier in the table: every section of the week page on US-08-02-web,
US-08-09-web on the answers of US-08-06-web and US-08-07-web, every browser check that needs a past
week on US-00-41-api. An api and a web story of one subject share a number, so some numbers exist in
one layer only.

**First implementations:** the module `reflections` and the workflow `week-finalization`; a paged
read of past weeks, "mark finalized" and the exclusive lock in `weeks` (US-08-01-api, US-08-08-api);
the progress at a week's start and end in `goals` (US-08-03-api); minutes by Goal and day in
`contributions` (US-08-04-api); a chart, with Recharts (US-08-04-web); an autosaved form
(US-08-06-web); names kept at finalization (US-08-10-api).

**Reused:** `WeekAttention.of` (D-06-23), the cards and the comparison of the Dashboard, the week
lock already taken by Contribution, progress and plan writes (ADR-014), Load More (ADR-013), the
page re-read and its hold (D-05-18, D-05-19), the browser checks (US-00-38-ops).

## Coverage

| Epic AC  | Covered by                                                                                       | Note                                                                         |
| -------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| WR-AC-01 | US-08-01-web                                                                                     |                                                                              |
| WR-AC-02 | US-00-41-api, US-08-01-api, US-08-01-web, US-08-02-web                                           |                                                                              |
| WR-AC-03 | US-08-08-api, US-08-09-web                                                                       | the current week has no page in Reflection (US-08-02-web AC-5)               |
| WR-AC-04 | US-08-01-api, US-08-01-web, US-08-02-web                                                         |                                                                              |
| WR-AC-05 | US-08-01-api                                                                                     | pending weeks never enter the checks of the current week                     |
| WR-AC-06 | US-08-11-web, US-08-12-web, US-08-01-ops                                                         |                                                                              |
| WR-AC-07 | US-08-02-api, US-08-02-web                                                                       | the web shows the dates the api gives                                        |
| WR-AC-08 | US-08-02-api, US-08-02-web                                                                       |                                                                              |
| WR-AC-09 | US-08-02-api, US-08-02-web                                                                       |                                                                              |
| WR-AC-10 | US-08-02-api, US-08-02-web                                                                       |                                                                              |
| WR-AC-11 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-12 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-13 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-14 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-15 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-16 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-17 | US-08-02-api, US-08-02-web                                                                       |                                                                              |
| WR-AC-18 | US-08-10-api                                                                                     | read-only pages; proven in the api                                           |
| WR-AC-19 | US-08-06-api, US-08-06-web                                                                       |                                                                              |
| WR-AC-20 | US-08-06-api, US-08-06-web, US-08-08-api                                                         |                                                                              |
| WR-AC-21 | US-08-06-api, US-08-06-web                                                                       |                                                                              |
| WR-AC-22 | US-08-06-api, US-08-06-web                                                                       |                                                                              |
| WR-AC-23 | US-08-06-api, US-08-06-web                                                                       |                                                                              |
| WR-AC-24 | US-08-06-web                                                                                     |                                                                              |
| WR-AC-25 | US-08-06-web                                                                                     |                                                                              |
| WR-AC-26 | US-08-09-web                                                                                     |                                                                              |
| WR-AC-27 | US-08-09-web                                                                                     |                                                                              |
| WR-AC-28 | US-08-09-web                                                                                     |                                                                              |
| WR-AC-29 | US-08-08-api, US-08-09-api                                                                       |                                                                              |
| WR-AC-30 | US-08-08-api, US-08-10-web                                                                       |                                                                              |
| WR-AC-31 | US-08-09-api, US-08-10-web                                                                       |                                                                              |
| WR-AC-32 | US-08-08-api, US-08-10-web                                                                       |                                                                              |
| WR-AC-33 | US-08-08-api, US-08-10-web                                                                       |                                                                              |
| WR-AC-34 | US-08-06-api, US-08-07-web, US-08-10-api, US-08-11-api, US-08-09-web                             |                                                                              |
| WR-AC-35 | US-08-08-api, US-08-11-api, US-08-09-web                                                         |                                                                              |
| WR-AC-36 | US-08-01-web, US-08-08-api, US-08-09-web                                                         |                                                                              |
| WR-AC-37 | US-08-08-api, US-08-09-web                                                                       |                                                                              |
| WR-AC-38 | US-08-08-api, US-08-09-web                                                                       |                                                                              |
| WR-AC-39 | US-08-11-api, US-08-01-ops                                                                       | refusals delivered by EPIC-04, proven on a really finalized week             |
| WR-AC-40 | US-08-11-api, US-08-01-ops                                                                       | refusals delivered by EPIC-05 and EPIC-06, proven on a really finalized week |
| WR-AC-41 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-42 | US-08-03-api, US-08-03-web                                                                       |                                                                              |
| WR-AC-43 | US-08-06-api, US-08-07-web, US-08-09-api                                                         |                                                                              |
| WR-AC-44 | US-08-09-api, US-08-10-web                                                                       |                                                                              |
| WR-AC-45 | US-08-09-api, US-08-10-web                                                                       |                                                                              |
| WR-AC-46 | US-08-01-api, US-08-01-web                                                                       |                                                                              |
| WR-AC-47 | US-08-02-api, US-08-02-web                                                                       |                                                                              |
| WR-AC-48 | US-08-01-api, US-08-02-api, US-08-02-web, US-08-06-api, US-08-08-api, US-08-12-api, US-08-12-web |                                                                              |
| WR-AC-49 | US-08-01-api, US-08-01-web                                                                       |                                                                              |
| WR-AC-50 | US-08-09-web                                                                                     |                                                                              |
| WR-AC-51 | US-08-02-web                                                                                     |                                                                              |
| WR-AC-52 | US-08-03-api, US-08-03-web                                                                       | second timezone entry written by the test until EPIC-09                      |
| WR-AC-53 | US-08-10-api, US-08-09-web                                                                       | names and states kept (D-08-02)                                              |
| WR-AC-54 | US-08-04-api, US-08-04-web                                                                       |                                                                              |
| WR-AC-55 | US-08-04-api, US-08-04-web                                                                       |                                                                              |
| WR-AC-56 | US-08-04-api, US-08-05-web                                                                       |                                                                              |
| WR-AC-57 | US-08-04-web, US-08-05-web                                                                       |                                                                              |

Requirements outside epic §9:

| Requirement                                   | Covered by                                                           | Note                                                                 |
| --------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| WR-01, WR-02                                  | US-08-01-api, US-08-01-web, US-08-02-api, US-08-02-web               |                                                                      |
| WR-03, WR-04                                  | US-08-02-api, US-08-02-web, US-08-03-api, US-08-03-web               |                                                                      |
| WR-05…WR-08, WR-15                            | US-08-06-api, US-08-06-web, US-08-07-web                             |                                                                      |
| WR-09…WR-11, WR-13, WR-14                     | US-08-08-api, US-08-09-web, US-08-10-api                             |                                                                      |
| WR-12, WR-16                                  | US-08-09-api, US-08-10-web                                           |                                                                      |
| Screens 01, 16                                | US-08-01-web                                                         |                                                                      |
| Screens 02, 03, 08, 15                        | US-08-02-web                                                         |                                                                      |
| Screen 04                                     | US-08-03-web                                                         |                                                                      |
| Screens 05–07                                 | US-08-06-web                                                         |                                                                      |
| Screens 09–12                                 | US-08-09-web                                                         |                                                                      |
| Screens 13, 14                                | US-08-10-web                                                         |                                                                      |
| No past week; invalid `week`                  | US-08-01-web; US-08-02-web                                           | epic §10                                                             |
| §5.3 Weekly Attention (D76)                   | US-08-04-api, US-08-04-web, US-08-05-web                             |                                                                      |
| §7.2, §7.3                                    | US-08-08-api, US-08-09-api, US-08-09-web, US-08-10-web               |                                                                      |
| §11 links from the Dashboard and Weekly Focus | US-08-11-web, US-08-12-api, US-08-12-web                             | D-08-06                                                              |
| NFR-002 (Workspace isolation)                 | US-08-01-api, US-08-02-api, US-08-04-api, US-08-06-api, US-08-08-api |                                                                      |
| NFR-004 (answers never logged)                | US-08-06-api                                                         |                                                                      |
| NFR-005, NFR-006                              | every web story (browser checks), US-08-01-ops                       | D-08-01                                                              |
| NFR-010                                       | EPIC-11 REL-19                                                       | measured there                                                       |
| FR-049 (no success toast)                     | US-08-09-web                                                         | WR-AC-50                                                             |
| BR-029 exception: account deletion            | EPIC-09                                                              | deletes by `workspace_id`; the tables of this epic have it (ADR-011) |
| BR-032 (`en`, `uk`)                           | every web story with new texts                                       |                                                                      |

**Carried over**

| From                                | What                                                                 | Covered by                                            |
| ----------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| EPIC-02 D-02-04                     | PRJ-BR-020, PRJ-AC-028, 034, 041 for Reflections and finalized weeks | US-08-10-api AC-1                                     |
| EPIC-03 D-03-05                     | GOAL-AC-36 for Reflections and finalized weeks                       | US-08-10-api AC-2                                     |
| EPIC-04 D-04-10                     | CON-AC-41: Finalize racing a Contribution change                     | US-08-09-api AC-3; US-08-11-api AC-1                  |
| EPIC-05 D-05-02                     | PRG-AC-32: the weekly starting and ending progress                   | US-08-03-api AC-1                                     |
| EPIC-05 D-05-03                     | PRG-AC-33; Finalize racing a progress update                         | US-08-09-api AC-4; US-08-11-api AC-2                  |
| EPIC-06 D-06-02                     | WF-AC-31; plan versions of a really finalized week                   | US-08-08-api AC-3; US-08-11-api AC-3                  |
| EPIC-06, design README → Past weeks | the link of the past-week banner                                     | US-08-12-api, US-08-12-web                            |
| EPIC-07 D-07-02                     | AD-AC-09, AD-AC-53, AD-14 (Review Week)                              | US-08-11-web AC-1, AC-2                               |
| EPIC-07 D-07-02                     | state 10, AD-AC-32, AD-AC-34 on a really finalized week              | US-08-11-api AC-4; US-08-11-web AC-3                  |
| EPIC-07 D-07-11 item 1              | the sign-up helper of the browser checks                             | US-00-40-web, US-00-42-api (its cause in the api)     |
| EPIC-07 D-07-11 item 2              | the Dashboard stores after an account change                         | US-08-13-web AC-1                                     |
| EPIC-07 D-07-11 item 3              | Updated and the finalization; a save that settles late; `WeekRef`    | US-08-13-web AC-2, AC-3 (D-08-03); US-08-02-api Notes |

**Handed off by this backlog:** none. A second timezone entry is written by the tests until EPIC-09
delivers the change of the profile timezone, which D-05-03 and D-06-02 already hand to EPIC-09.

## Amendment (v2)

- **Added (`PROPOSED`, `risk: high`):** US-00-42-api, first in the order. Cause and numbers:
  [implementation.md](../epic-00/US-00-40-web/implementation.md) of US-00-40-web → Cause found.
- **Changed in a started story:** only `depends_on` of US-00-40-web (none → US-00-42-api), as the owner
  asked. Its `story.md` stays at version 2, so its artifacts stay current and the story is not
  replaced; the same was done for US-00-18-ops in EPIC-03. Its row now also counts its 4 criteria.
- **Decisions:** D-08-07 added.
- **Unchanged:** every other story, its status and order; the coverage of the epic's criteria.
- **Drop on approval:** none.

## Feedback addressed (v2)

| Request (owner, 2026-12-25)                                         | What changed                            |
| ------------------------------------------------------------------- | --------------------------------------- |
| An api story, `risk: high`, for the free attempt refused with `429` | US-00-42-api                            |
| Before US-00-40-web, which depends on it                            | first row; `depends_on` of US-00-40-web |

## Open questions

Nothing blocks slicing.

- **Product decisions:** none is `OPEN`. D-08-01…06 were approved with version 1 of this backlog
  (2026-12-25); D-08-07 is new ([decisions.md](decisions.md)).
- **Added beyond the epic:** US-00-42-api, a defect of EPIC-01 found by US-00-40-web (D-08-07), and
  US-00-41-api, without which no browser check of this epic could open the week page (D-08-04).
- **Needs ADR:** none. The new operations of `weeks` and `workflows/week-finalization/` are in
  ADR-014 and the module map; Recharts is approved in the epic (§12).
- **Size exceptions:** US-08-02-web moves the cards and the comparison out of `analytics` to share
  them, which is a change in two feature folders; a copy would break web-patterns §8.
- **Left to CLARIFICATION** (technical or small): whether sign-in and Google sign-in get the
  guarantee of US-00-42-api too; the mechanism of US-00-41-api; the order of the Goals outside the
  plan (US-08-04-api); when an autosave starts and what happens to text typed just before leaving
  (US-08-06-web); whether a changed Contribution note, or a new name or state of a Goal or Project,
  counts as a change of the week (US-08-09-api, US-08-10-api); Other goals in the By goal view
  (US-08-05-web); the page offline (US-08-10-web).
- **PRD drift:** none found that contradicts a rule.
