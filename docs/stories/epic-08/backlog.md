---
artifact_type: backlog
epic: EPIC-08
version: 3
status: APPROVED
updated_at: 2026-12-28T16:44:15Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-08_Weekly_Reflection.md, commit: 90cd1b947495 }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: f50d890b4edd }
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-07_Alignment_Dashboard.md, commit: db474c5515bf }
  - { path: docs/product/archipelago-business-requirements.md, commit: 90cd1b947495 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 1673e850b225 }
  - { path: docs/design/README.md, commit: 90cd1b947495 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 05430b17797e }
  - { path: docs/architecture/module-map.md, commit: 788695e5912b }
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
  - {
      at: 2026-12-28T16:38:31Z,
      from: owner,
      key: BACKLOG_AMEND,
      comment: 'Owner, 2026-12-28 (BRD D77; EPIC-08 §5.2, §5.3, WR-AC-15, 41, 57, 58; design README, corrections of 2026-12-28). Add stories before US-08-01-ops: (1) Weekly Attention names every Goal up to 11, from 12 on ten and Other goals; the Goals of the Current Plan come first and are never in Other goals, also when more than ten; the places left go to the Goals outside the plan with the most time. (2) The Goal Progress table leaves the week page; a third view, Goal progress, shows a line per Goal from Start to End with the Change, a fall in red with its minus sign; its Goals: the Current Plan and the Goals with a Contribution or a Progress Event in the week; every Goal shown, no Other goals, no filter chips. (3) A week with no recorded time shows no Weekly Attention and so no progress. (4) In the legend a Goal name stays on one line, cut with an ellipsis; a repeated name has its Project under it. Open for CLARIFICATION: the colours beyond the eight. US-08-01-ops then depends on the last of these stories and its rows cover the new view.',
    }
---

# EPIC-08 Weekly Reflection — Backlog

29 stories: 13 `api`, 15 `web`, 1 `ops`; three of them are foundation stories that the browser checks
need (US-00-42-api, US-00-40-web, US-00-41-api). 11 `api` stories are `risk: high`: they span more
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
| [US-08-01-web](US-08-01-web/story.md)            | web   | Choose a past week on the Reflection page                             | US-08-01-api | normal | FR-040, BR-028, BR-032, NFR-005, NFR-006                                 | WR-AC-01, WR-AC-02, WR-AC-04, WR-AC-36, WR-AC-46, WR-AC-49, WR-01, Screen 01, Screen 16, D59, D62                                                                                                    | 5   | DONE     |
| [US-08-02-api](US-08-02-api/story.md)            | api   | Read a past week's attention for its review                           | US-08-01-api | high   | FR-041, BR-018, BR-024, BR-025, BR-026, BR-027, BR-028, NFR-002          | WR-AC-07, WR-AC-08, WR-AC-09, WR-AC-10, WR-AC-17, WR-AC-47, WR-AC-48, WR-02, WR-03, D60, D61, D-06-23                                                                                                | 5   | DONE     |
| [US-08-02-web](US-08-02-web/story.md)            | web   | Review the attention of a past week                                   | US-08-02-api | normal | FR-040, FR-041, BR-024, BR-025, BR-026, BR-027, BR-032, NFR-005, NFR-006 | WR-AC-02, WR-AC-04, WR-AC-07, WR-AC-08, WR-AC-09, WR-AC-10, WR-AC-17, WR-AC-47, WR-AC-48, WR-AC-51, WR-02, WR-03, Screen 02, Screen 03, Screen 08, Screen 15, D60                                    | 5   | DONE     |
| [US-08-03-api](US-08-03-api/story.md)            | api   | Read the Goals' progress at the start and end of a past week          | US-08-02-api | high   | FR-041, BR-016, BR-017, BR-018, BR-030                                   | WR-AC-11, WR-AC-12, WR-AC-13, WR-AC-14, WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-42, WR-AC-52, WR-04, EPIC-05 PRG-AC-32, D-05-02, D-03-33, D-05-07, D48                                                   | 5   | DONE     |
| [US-08-03-web](US-08-03-web/story.md)            | web   | Show how the Goals progressed in a past week                          | US-08-03-api | normal | FR-041, BR-030, BR-032, NFR-005, NFR-006                                 | WR-AC-11, WR-AC-12, WR-AC-13, WR-AC-14, WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-42, WR-AC-52, WR-04, Screen 04                                                                                           | 4   | DONE     |
| [US-08-04-api](US-08-04-api/story.md)            | api   | Read a past week's recorded time by Goal and day                      | US-08-02-api | high   | FR-041, BR-013, BR-024, NFR-002                                          | WR-AC-54, WR-AC-55, WR-AC-56, EPIC-08 §5.3, D76                                                                                                                                                      | 4   | DONE     |
| [US-08-04-web](US-08-04-web/story.md)            | web   | Show the recorded time of a past week by day                          | US-08-04-api | normal | FR-041, BR-032, NFR-005, NFR-006                                         | WR-AC-54, WR-AC-55, WR-AC-57, EPIC-08 §5.3, D76                                                                                                                                                      | 4   | DONE     |
| [US-08-05-web](US-08-05-web/story.md)            | web   | Read the week by Goal and choose the Goals shown                      | US-08-04-web | normal | FR-041, BR-032, NFR-005, NFR-006                                         | WR-AC-56, WR-AC-57, EPIC-08 §5.3, D76                                                                                                                                                                | 5   | DONE     |
| [US-08-06-api](US-08-06-api/story.md)            | api   | Save and read the draft answers of a past week                        | US-08-01-api | high   | FR-042, BR-028, BR-029, BR-031, NFR-002, NFR-003, NFR-004                | WR-AC-19, WR-AC-20, WR-AC-21, WR-AC-22, WR-AC-23, WR-AC-34, WR-AC-43, WR-AC-48, WR-05, WR-06, WR-08, WR-15, D-05-20                                                                                  | 5   | DONE     |
| [US-08-06-web](US-08-06-web/story.md)            | web   | Write the reflection answers with autosave                            | US-08-06-api | high   | FR-042, BR-031, BR-032, NFR-005, NFR-006                                 | WR-AC-19, WR-AC-20, WR-AC-21, WR-AC-22, WR-AC-23, WR-AC-24, WR-AC-25, WR-05, WR-06, WR-07, WR-08, Screen 05, Screen 06, Screen 07, D-05-19                                                           | 5   | DONE     |
| [US-08-07-web](US-08-07-web/story.md)            | web   | Load the latest answers after a draft conflict                        | US-08-06-web | normal | FR-042, BR-031, NFR-003, NFR-005                                         | WR-AC-34, WR-AC-43, WR-15, EPIC-08 D31                                                                                                                                                               | 3   | DONE     |
| [US-08-08-api](US-08-08-api/story.md)            | api   | Finalize a past week in one transaction                               | US-08-06-api | high   | FR-043, BR-028, BR-029, NFR-002, NFR-003                                 | WR-AC-03, WR-AC-20, WR-AC-29, WR-AC-30, WR-AC-32, WR-AC-33, WR-AC-35, WR-AC-36, WR-AC-37, WR-AC-38, WR-AC-48, WR-09, WR-10, WR-11, WR-14, EPIC-06 WF-AC-31, D-06-02, BRD D30                         | 5   | DONE     |
| [US-08-09-api](US-08-09-api/story.md)            | api   | Refuse to finalize a week that changed since its review               | US-08-08-api | high   | FR-043, BR-029, NFR-003                                                  | WR-AC-29, WR-AC-31, WR-AC-43, WR-AC-44, WR-AC-45, WR-12, WR-16, EPIC-04 CON-AC-41, EPIC-05 PRG-AC-33, D-04-10, D-05-03, EPIC-08 D22, EPIC-08 D32, D-08-05                                            | 5   | DONE     |
| [US-08-10-api](US-08-10-api/story.md)            | api   | Keep the review of a finalized week as it was                         | US-08-09-api | high   | FR-041, BR-009, BR-010, BR-029, NFR-003                                  | WR-AC-18, WR-AC-34, WR-AC-53, WR-13, EPIC-02 PRJ-BR-020, EPIC-02 PRJ-AC-028, EPIC-02 PRJ-AC-034, EPIC-02 PRJ-AC-041, EPIC-03 GOAL-AC-36, D-02-04, D-03-05, D-08-02                                   | 4   | DONE     |
| [US-08-11-api](US-08-11-api/story.md)            | api   | Prove that a finalized week refuses every change                      | US-08-10-api | normal | BR-015, BR-017, BR-020, BR-029, NFR-003                                  | WR-AC-34, WR-AC-35, WR-AC-39, WR-AC-40, EPIC-07 AD-AC-32, EPIC-07 AD-AC-34, D-04-10, D-05-03, D-06-02, D-07-02                                                                                       | 5   | DONE     |
| [US-08-09-web](US-08-09-web/story.md)            | web   | Finalize a week and see it read-only                                  | US-08-09-api | normal | FR-043, FR-049, BR-029, BR-031, BR-032, NFR-005, NFR-006                 | WR-AC-03, WR-AC-26, WR-AC-27, WR-AC-28, WR-AC-34, WR-AC-35, WR-AC-36, WR-AC-37, WR-AC-38, WR-AC-50, WR-AC-53, WR-09, WR-10, WR-11, WR-13, WR-14, Screen 09, Screen 10, Screen 11, Screen 12, D-08-02 | 4   | DONE     |
| [US-08-10-web](US-08-10-web/story.md)            | web   | Recover from a refused or failed finalization                         | US-08-09-web | normal | FR-043, BR-029, BR-032, NFR-003, NFR-005                                 | WR-AC-30, WR-AC-31, WR-AC-32, WR-AC-33, WR-AC-44, WR-AC-45, WR-12, WR-16, Screen 13, Screen 14, EPIC-08 §7.3                                                                                         | 4   | DONE     |
| [US-08-11-web](US-08-11-web/story.md)            | web   | Open the review of the Previous Week from the Dashboard               | US-08-09-web | normal | FR-034, FR-038, FR-040, BR-028, NFR-005, NFR-006                         | WR-AC-06, EPIC-07 AD-AC-09, EPIC-07 AD-AC-32, EPIC-07 AD-AC-34, EPIC-07 AD-AC-53, EPIC-07 AD-14, EPIC-07 state 10, D69, D-07-02                                                                      | 3   | DONE     |
| [US-08-12-api](US-08-12-api/story.md)            | api   | Say in the planning state whether Reflection reviews the week         | —            | normal | FR-032, FR-040, BR-028                                                   | WR-AC-48, D61, EPIC-08 §11 EPIC-06, D-08-06                                                                                                                                                          | 2   | DONE     |
| [US-08-12-web](US-08-12-web/story.md)            | web   | Open the review of a past week from Weekly Focus                      | US-08-12-api | normal | FR-032, FR-040, BR-028, NFR-005, NFR-006                                 | WR-AC-06, WR-AC-48, D61, EPIC-08 §11 EPIC-06, D-08-06                                                                                                                                                | 2   | DONE     |
| [US-08-13-web](US-08-13-web/story.md)            | web   | Keep the Updated notice right after an account change and a late save | US-08-09-web | high   | FR-039, FR-049, NFR-005                                                  | EPIC-07 AD-AC-47, EPIC-07 AD-10, D56, D75, D-07-11, D-08-03                                                                                                                                          | 3   | DONE     |
| [US-08-14-api](US-08-14-api/story.md)            | api   | Review the progress of the Current Plan and the active Goals          | US-08-10-api | high   | FR-041, BR-029, BR-030                                                   | WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-53, EPIC-08 §5.2, D77, D-08-02, D-08-18, D-08-22                                                                                                                 | 4   | DONE     |
| [US-08-14-web](US-08-14-web/story.md)            | web   | Show the progress of the week as a view of Weekly Attention           | US-08-14-api | normal | FR-041, BR-030, BR-032, NFR-005, NFR-006                                 | WR-AC-11, WR-AC-12, WR-AC-13, WR-AC-14, WR-AC-15, WR-AC-16, WR-AC-41, WR-AC-42, WR-AC-54, WR-AC-58, WR-04, Screen 04, EPIC-08 §5.2, EPIC-08 §5.3, D77, D-08-22                                       | 5   | DONE     |
| [US-08-15-web](US-08-15-web/story.md)            | web   | Name up to 11 Goals and every planned Goal in Weekly Attention        | US-08-14-web | normal | FR-041, BR-032, NFR-005, NFR-006                                         | WR-AC-57, EPIC-08 §5.3, D77, D-08-13, D-08-19, D-08-22                                                                                                                                               | 5   | DONE     |
| [US-08-01-ops](US-08-01-ops/story.md)            | ops   | Verify Reflection by keyboard in real Safari and at 320 px            | US-08-15-web | normal | BR-032, NFR-005, NFR-006                                                 | WR-AC-06, WR-AC-39, WR-AC-40, D-08-01, D-08-04, D65                                                                                                                                                  | 4   | READY    |

**Order.** The rows are the delivery order. `depends_on` names one story; what else a story builds
on stands in its Notes and is earlier in the table: every section of the week page on US-08-02-web,
US-08-09-web on the answers of US-08-06-web and US-08-07-web, every browser check that needs a past
week on US-00-41-api. US-08-14-api, US-08-14-web and US-08-15-web change sections delivered by
US-08-03-web to US-08-05-web (BRD D77) and come before the manual pass. An api and a web story of one
subject share a number, so some numbers exist in one layer only.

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
| WR-AC-11 | US-08-03-api, US-08-03-web, US-08-14-web                                                         |                                                                              |
| WR-AC-12 | US-08-03-api, US-08-03-web, US-08-14-web                                                         |                                                                              |
| WR-AC-13 | US-08-03-api, US-08-03-web, US-08-14-web                                                         |                                                                              |
| WR-AC-14 | US-08-03-api, US-08-03-web, US-08-14-web                                                         |                                                                              |
| WR-AC-15 | US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web                                           | the Goals of BRD D77 come with US-08-14-api                                  |
| WR-AC-16 | US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web                                           |                                                                              |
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
| WR-AC-41 | US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web                                           |                                                                              |
| WR-AC-42 | US-08-03-api, US-08-03-web, US-08-14-web                                                         |                                                                              |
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
| WR-AC-53 | US-08-10-api, US-08-09-web, US-08-14-api                                                         | names and states kept (D-08-02)                                              |
| WR-AC-54 | US-08-04-api, US-08-04-web, US-08-14-web                                                         |                                                                              |
| WR-AC-55 | US-08-04-api, US-08-04-web                                                                       |                                                                              |
| WR-AC-56 | US-08-04-api, US-08-05-web                                                                       |                                                                              |
| WR-AC-57 | US-08-04-web, US-08-05-web, US-08-15-web                                                         | up to 11 Goals, the plan never in Other goals: US-08-15-web                  |
| WR-AC-58 | US-08-14-api, US-08-14-web                                                                       |                                                                              |

Requirements outside epic §9:

| Requirement                                   | Covered by                                                                         | Note                                                                 |
| --------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| WR-01, WR-02                                  | US-08-01-api, US-08-01-web, US-08-02-api, US-08-02-web                             |                                                                      |
| WR-03, WR-04                                  | US-08-02-api, US-08-02-web, US-08-03-api, US-08-03-web, US-08-14-api, US-08-14-web |                                                                      |
| WR-05…WR-08, WR-15                            | US-08-06-api, US-08-06-web, US-08-07-web                                           |                                                                      |
| WR-09…WR-11, WR-13, WR-14                     | US-08-08-api, US-08-09-web, US-08-10-api                                           |                                                                      |
| WR-12, WR-16                                  | US-08-09-api, US-08-10-web                                                         |                                                                      |
| Screens 01, 16                                | US-08-01-web                                                                       |                                                                      |
| Screens 02, 03, 08, 15                        | US-08-02-web                                                                       |                                                                      |
| Screen 04                                     | US-08-03-web, US-08-14-web                                                         |                                                                      |
| Screens 05–07                                 | US-08-06-web                                                                       |                                                                      |
| Screens 09–12                                 | US-08-09-web                                                                       |                                                                      |
| Screens 13, 14                                | US-08-10-web                                                                       |                                                                      |
| No past week; invalid `week`                  | US-08-01-web; US-08-02-web                                                         | epic §10                                                             |
| §5.3 Weekly Attention (D76, D77)              | US-08-04-api, US-08-04-web, US-08-05-web, US-08-14-web, US-08-15-web               |                                                                      |
| §7.2, §7.3                                    | US-08-08-api, US-08-09-api, US-08-09-web, US-08-10-web                             |                                                                      |
| §11 links from the Dashboard and Weekly Focus | US-08-11-web, US-08-12-api, US-08-12-web                                           | D-08-06                                                              |
| NFR-002 (Workspace isolation)                 | US-08-01-api, US-08-02-api, US-08-04-api, US-08-06-api, US-08-08-api               |                                                                      |
| NFR-004 (answers never logged)                | US-08-06-api                                                                       |                                                                      |
| NFR-005, NFR-006                              | every web story (browser checks), US-08-01-ops                                     | D-08-01                                                              |
| NFR-010                                       | EPIC-11 REL-19                                                                     | measured there                                                       |
| FR-049 (no success toast)                     | US-08-09-web                                                                       | WR-AC-50                                                             |
| BR-029 exception: account deletion            | EPIC-09                                                                            | deletes by `workspace_id`; the tables of this epic have it (ADR-011) |
| BR-032 (`en`, `uk`)                           | every web story with new texts                                                     |                                                                      |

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

## Amendment (v3)

- **Added (`PROPOSED`), before the manual pass:** US-08-14-api (`risk: high`), US-08-14-web,
  US-08-15-web. They deliver BRD D77.
- **Changed in a `READY` story:** only `depends_on` of US-08-01-ops (US-08-13-web → US-08-15-web), as
  the owner asked and as was done for US-00-18-ops in EPIC-03. Its criteria are not rewritten: what
  its rows and data must now cover is D-08-22 item 5, which its CLARIFICATION applies.
- **Delivered behaviour that changes:** the Goal set of US-08-03-api, the table of US-08-03-web, the
  eight Goals and the chips of US-08-04-web and US-08-05-web. Those stories stay `DONE`.
- **Decisions:** D-08-22 added; D-08-13 and D-08-19 carry an **Amended** line.
- **Epic context:** the passages of D77 added and the changed ones copied again. Passages only
  delivered stories used are left out: ADR-004, ADR-005, ADR-013, the revision amendment of ADR-011,
  D56, D75, D-05-20, D-07-11.
- **Drop on approval:** none.

## Feedback addressed (v3)

| Request (owner, 2026-12-28)                                                       | What changed                          |
| --------------------------------------------------------------------------------- | ------------------------------------- |
| (1) Up to 11 Goals by name; ten and Other goals from 12 on; the plan always named | US-08-15-web AC-1 to AC-3             |
| (2) Goal progress as the third view, the table removed                            | US-08-14-web AC-1 to AC-4             |
| (2) Its Goals: the Current Plan and those with activity                           | US-08-14-api                          |
| (2) Every Goal, no Other goals, no filter chips                                   | US-08-14-web AC-3                     |
| (3) No recorded time: no Weekly Attention, no progress                            | US-08-14-web AC-4                     |
| (4) One line with an ellipsis; the Project under a repeated name                  | US-08-15-web AC-4; US-08-14-web Notes |
| The colours beyond the eight, open for CLARIFICATION                              | US-08-15-web Notes; Open questions    |
| US-08-01-ops last, its rows cover the new view                                    | its `depends_on`; D-08-22 item 5      |

## Open questions

Nothing blocks slicing.

- **Product decisions:** none is `OPEN` ([decisions.md](decisions.md)); D-08-22 is new.
- **Found while slicing:** the names kept at finalization depend on the Goal set that D77 changes; a
  Goal only in the Original Plan without activity would lose them and the finalized week would answer
  `500`. US-08-14-api AC-4 guards it.
- **Left to CLARIFICATION:** the order of the Goals outside the Current Plan in the progress review
  (US-08-14-api); the colours beyond the eight, also for more than ten Goals of the plan, the Project
  of a repeated name in the tooltip and in the By goal grid, and how the full name of a cut chip is
  read (US-08-15-web).
- **Added beyond the epic:** US-00-42-api, a defect of EPIC-01 found by US-00-40-web (D-08-07), and
  US-00-41-api, without which no browser check of this epic could open the week page (D-08-04).
- **Needs ADR:** none.
- **Mockup:** the Goal progress view is not drawn; the design README describes it (US-08-14-web).
- **PRD drift:** none found that contradicts a rule.
