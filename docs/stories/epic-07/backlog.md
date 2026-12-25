---
artifact_type: backlog
epic: EPIC-07
version: 3
status: APPROVED
updated_at: 2026-12-25T12:07:00Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-07_Alignment_Dashboard.md, commit: ef81d66c1dff }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-06_Weekly_Focus_Planning.md, commit: d1c041a47c54 }
  - { path: docs/epics/EPIC-08_Weekly_Reflection.md, commit: d1c041a47c54 }
  - { path: docs/product/archipelago-business-requirements.md, commit: 42cfb0211e6b }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 42cfb0211e6b }
  - { path: docs/design/README.md, commit: ef81d66c1dff }
  - { path: docs/adr/ADR-001-web-testing.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-007-logging-format.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-011-workspace-scoping.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-012-optimistic-concurrency.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-013-pagination.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-014-weeks-module.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-016-idempotent-mutations.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-017-date-library.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-018-name-ordering.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-019-list-reads.md, commit: f50d890b4edd }
  - { path: docs/adr/ADR-020-locale-aware-formatting.md, commit: d1c041a47c54 }
  - { path: docs/adr/ADR-021-browser-checks-for-web-stories.md, commit: d1c041a47c54 }
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: docs/architecture/module-map.md, commit: d295fecb52f7 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: infra/AGENTS.md, commit: d1c041a47c54 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/stories/epic-03/decisions.md, version: 45 }
  - { path: docs/stories/epic-04/decisions.md, version: 37 }
  - { path: docs/stories/epic-05/decisions.md, version: 21 }
  - { path: docs/stories/epic-06/decisions.md, version: 33 }
---

# EPIC-07 Alignment Dashboard — Backlog

12 stories: 3 `api`, 8 `web`, 1 `ops`; no foundation story. Two are `risk: high` because they
span more than one backend module: the Dashboard week (US-07-01-api, `analytics` and `weeks`) and
the Goals' details and recorded time (US-07-02-api, `analytics`, `goals` and `contributions`)
(D-07-01). Deferred to EPIC-08: Review Week (AD-AC-09, AD-14) and the proof of the Finalized state
on a really finalized week (D-07-02). The Dashboard after onboarding that EPIC-01 deferred
(D-01-02) is covered here.

## Stories

| ID                                    | Layer | Title                                                         | Depends on   | Risk   | BRD refs                                                                          | Epic refs                                                                                                                                                                                        | ACs | Status |
| ------------------------------------- | ----- | ------------------------------------------------------------- | ------------ | ------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- | ------ |
| [US-07-01-api](US-07-01-api/story.md) | api   | Read the Dashboard week with both plan versions compared      | —            | high   | FR-034, FR-035, FR-038, BR-018, BR-024, BR-025, BR-026, BR-027, NFR-002           | AD-AC-02, AD-AC-05, AD-AC-10, AD-AC-11, AD-AC-12, AD-AC-13, AD-AC-15, AD-AC-17, AD-AC-23, AD-AC-24, AD-AC-26, AD-AC-30, AD-AC-32, AD-AC-33, AD-AC-43, AD-AC-49, AD-AC-50, AD-AC-53, D69, D-06-23 | 5   | DONE   |
| [US-07-02-api](US-07-02-api/story.md) | api   | Read each Focus Goal's priority, progress and recorded time   | US-07-01-api | high   | FR-036, BR-016, BR-024, NFR-002, NFR-010                                          | AD-AC-18, AD-AC-22, AD-AC-54, AD-05, D73, D74                                                                                                                                                    | 4   | DONE   |
| [US-07-03-api](US-07-03-api/story.md) | api   | Derive the Dashboard insights from fixed rules                | US-07-02-api | normal | FR-037, BR-025, BR-027                                                            | AD-AC-35, AD-AC-36, AD-AC-37, AD-AC-38, AD-AC-39, AD-AC-40, AD-AC-41, AD-AC-42, AD-AC-45, AD-AC-46, AD-AC-48, AD-11, D55                                                                         | 5   | DONE   |
| [US-07-01-web](US-07-01-web/story.md) | web   | Show the chosen week and its Summary Cards                    | US-07-01-api | normal | FR-005, FR-034, FR-035, BR-024, BR-025, BR-026, BR-032, NFR-005, NFR-006, NFR-010 | AD-AC-01, AD-AC-02, AD-AC-03, AD-AC-04, AD-AC-05, AD-AC-10, AD-AC-14, AD-AC-16, AD-AC-26, AD-AC-30, EPIC-01 EV-05, EPIC-01 UI-12, D-01-02, D70, D71                                              | 5   | DONE   |
| [US-07-02-web](US-07-02-web/story.md) | web   | Compare Planned and Actual Attention on the Dashboard         | US-07-01-api | normal | FR-035, BR-019, BR-024, BR-025, BR-026, BR-027, NFR-005, NFR-006                  | AD-AC-08, AD-AC-12, AD-AC-14, AD-AC-15, AD-AC-17, AD-AC-19, AD-AC-20, AD-AC-21, AD-AC-22, AD-AC-23, AD-AC-24, AD-AC-30, AD-AC-43, AD-AC-44, AD-AC-48, AD-13                                      | 5   | DONE   |
| [US-07-03-web](US-07-03-web/story.md) | web   | Show the Focus Goals with their recorded time and progress    | US-07-02-api | normal | FR-036, BR-010, BR-011, NFR-005, NFR-006                                          | AD-AC-04, AD-AC-07, AD-AC-21, AD-AC-22, AD-AC-54, AD-05, AD-12, EPIC-01 ONB-06, D73, D74                                                                                                         | 5   | DONE   |
| [US-07-04-web](US-07-04-web/story.md) | web   | Open Add Contribution on the Contributions page from a link   | US-07-03-web | normal | FR-022, FR-038, NFR-005                                                           | AD-AC-51, D57                                                                                                                                                                                    | 3   | DONE   |
| [US-07-05-web](US-07-05-web/story.md) | web   | Show the insights of the chosen plan version                  | US-07-03-api | normal | FR-037, BR-025, BR-027, BR-032, NFR-005, NFR-006                                  | AD-AC-04, AD-AC-08, AD-AC-16, AD-AC-29, AD-AC-35, AD-AC-36, AD-AC-37, AD-AC-38, AD-AC-39, AD-AC-41, AD-AC-45, AD-11, D55                                                                         | 4   | DONE   |
| [US-07-06-web](US-07-06-web/story.md) | web   | Guide a Current Week without a plan to the next step          | US-07-05-web | normal | FR-007, FR-038, BR-014, BR-022, BR-025, NFR-005, NFR-006                          | AD-AC-25, AD-AC-27, AD-AC-28, AD-AC-29, AD-AC-51, AD-AC-52, AD-07, EPIC-01 ONB-AC-25, EPIC-01 ONB-AC-26, EPIC-01 ONB-AC-27, EPIC-01 ONB-AC-28, EPIC-01 UI-18, D-01-02, D57, D58                  | 5   | DONE   |
| [US-07-07-web](US-07-07-web/story.md) | web   | Show the Previous Week by its status                          | US-07-01-api | normal | FR-034, FR-038, BR-020, BR-025, BR-028, BR-029, NFR-005, NFR-006                  | AD-AC-08, AD-AC-31, AD-AC-32, AD-AC-34, AD-AC-53, AD-AC-54, AD-09, D61, D69                                                                                                                      | 4   | DONE   |
| [US-07-08-web](US-07-08-web/story.md) | web   | Say Updated when the user returns to recalculated values      | US-07-07-web | normal | FR-039, FR-049, NFR-005                                                           | AD-AC-06, AD-AC-33, AD-AC-42, AD-AC-47, AD-10, D56, D-05-18, D-05-22, D-07-05, D-07-09, D-07-10                                                                                                  | 4   | DONE   |
| [US-07-01-ops](US-07-01-ops/story.md) | ops   | Verify the Dashboard by keyboard in real Safari and at 320 px | US-07-08-web | normal | NFR-005, NFR-006, BR-032                                                          | D-07-01, D65                                                                                                                                                                                     | 4   | DONE   |

**Order.** The rows are the delivery order. A web story that reads a new part of the Dashboard
endpoint names its api story in `depends_on`; it also builds on web stories above it, as its Notes
say: US-07-02-web on US-07-01-web, US-07-03-web and US-07-05-web on the version choice of
US-07-02-web, US-07-05-web on the link of US-07-04-web, US-07-07-web on all sections before it.

**First implementations:** the feature folder `analytics` in the web (US-07-01-web); a read of the
first week of use in `weeks` (US-07-01-api); all-time minutes per Goal in `contributions`
(US-07-02-api); a signed percentage-point format (US-07-02-web); a page opened with a dialog open
(US-07-04-web); a notice about the tab's own saves (US-07-08-web).

**Reused:** `WeekAttention.of` (US-06-11-api), the cells of the Weekly Focus Comparison
(US-06-11-web), the return re-read (D-05-18), the existing Project, Goal count and eligible Goal
reads (D-07-03), the browser checks (US-00-38-ops).

## Coverage

| Epic AC  | Covered by                         | Note                                                                                                                      |
| -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| AD-AC-01 | US-07-01-web                       | delivered by EPIC-01 (sign in opens `/dashboard`); the page behind it is replaced                                         |
| AD-AC-02 | US-07-01-api, US-07-01-web         |                                                                                                                           |
| AD-AC-03 | US-07-01-web                       | invalid `period` dropped (D71)                                                                                            |
| AD-AC-04 | US-07-01-web, 03-web, 05-web       | US-07-02-web puts the comparison between the cards and the Goals                                                          |
| AD-AC-05 | US-07-01-api, US-07-01-web         |                                                                                                                           |
| AD-AC-06 | US-07-08-web                       | on top of the delivered return re-read (D-05-18)                                                                          |
| AD-AC-07 | US-07-03-web                       |                                                                                                                           |
| AD-AC-08 | US-07-02-web, 05-web, 07-web       | past week: View Plan, no edit link                                                                                        |
| AD-AC-09 | EPIC-08                            | deferred, D-07-02 (epic §11)                                                                                              |
| AD-AC-10 | US-07-01-api, US-07-01-web         |                                                                                                                           |
| AD-AC-11 | US-07-01-api                       |                                                                                                                           |
| AD-AC-12 | US-07-01-api, US-07-02-web         |                                                                                                                           |
| AD-AC-13 | US-07-01-api                       | minutes from `WeekAttention.of` (US-06-11-api)                                                                            |
| AD-AC-14 | US-07-01-web, 02-web               | rounding is display only                                                                                                  |
| AD-AC-15 | US-07-01-api, US-07-02-web         |                                                                                                                           |
| AD-AC-16 | US-07-01-web, 05-web               | no score anywhere                                                                                                         |
| AD-AC-17 | US-07-01-api, US-07-02-web         |                                                                                                                           |
| AD-AC-18 | US-07-02-api                       |                                                                                                                           |
| AD-AC-19 | US-07-02-web                       |                                                                                                                           |
| AD-AC-20 | US-07-02-web                       |                                                                                                                           |
| AD-AC-21 | US-07-02-web, 03-web               | insights: AD-AC-41                                                                                                        |
| AD-AC-22 | US-07-02-api, US-07-02-web, 03-web |                                                                                                                           |
| AD-AC-23 | US-07-01-api, US-07-02-web         | stored versions never change: US-06-12-api                                                                                |
| AD-AC-24 | US-07-01-api, US-07-02-web         |                                                                                                                           |
| AD-AC-25 | US-07-06-web                       |                                                                                                                           |
| AD-AC-26 | US-07-01-api, US-07-01-web         |                                                                                                                           |
| AD-AC-27 | US-07-06-web                       |                                                                                                                           |
| AD-AC-28 | US-07-06-web                       |                                                                                                                           |
| AD-AC-29 | US-07-05-web, 06-web               |                                                                                                                           |
| AD-AC-30 | US-07-01-api, US-07-01-web, 02-web |                                                                                                                           |
| AD-AC-31 | US-07-07-web                       |                                                                                                                           |
| AD-AC-32 | US-07-01-api, US-07-07-web         | finalized weeks seeded until EPIC-08 (D-07-02)                                                                            |
| AD-AC-33 | US-07-01-api, US-07-08-web         |                                                                                                                           |
| AD-AC-34 | US-07-07-web                       | writes to a finalized week are already refused (EPIC-04, US-06-12-api AC-4); proven on a really finalized week in EPIC-08 |
| AD-AC-35 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-36 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-37 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-38 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-39 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-40 | US-07-03-api                       |                                                                                                                           |
| AD-AC-41 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-42 | US-07-03-api, US-07-08-web         |                                                                                                                           |
| AD-AC-43 | US-07-01-api, US-07-02-web         |                                                                                                                           |
| AD-AC-44 | US-07-02-web                       |                                                                                                                           |
| AD-AC-45 | US-07-03-api, US-07-05-web         |                                                                                                                           |
| AD-AC-46 | US-07-03-api                       |                                                                                                                           |
| AD-AC-47 | US-07-08-web                       | saves of this tab only (D-07-05), only when the shown data differ (D-07-09)                                               |
| AD-AC-48 | US-07-03-api, US-07-02-web         | the 40 + 30 + 20 example is a test vector                                                                                 |
| AD-AC-49 | US-07-01-api                       |                                                                                                                           |
| AD-AC-50 | US-07-01-api                       | drafts are never stored (EPIC-06, WF-AC-16)                                                                               |
| AD-AC-51 | US-07-04-web, 06-web               |                                                                                                                           |
| AD-AC-52 | US-07-06-web                       |                                                                                                                           |
| AD-AC-53 | US-07-01-api, US-07-07-web         | the Review Week part: EPIC-08                                                                                             |
| AD-AC-54 | US-07-02-api, US-07-03-web, 07-web | 07-web: the finalized banner does not say that the page's values are fixed                                                |

Requirements outside epic §7:

| Requirement                           | Covered by                                     | Note                                                     |
| ------------------------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| AD-01…AD-08, AD-11, AD-13             | US-07-01-web to US-07-07-web                   | through the criteria above                               |
| AD-09, AD-10                          | US-07-07-web, 08-web                           |                                                          |
| AD-12                                 | US-07-03-web                                   |                                                          |
| AD-14                                 | EPIC-08                                        | D-07-02                                                  |
| States 01, 02, 08, 13, 14, 15         | US-07-01-web, 02-web, 05-web                   |                                                          |
| State 03                              | US-07-03-web                                   |                                                          |
| State 04                              | US-07-05-web                                   |                                                          |
| States 05, 06                         | US-07-06-web                                   |                                                          |
| State 07                              | US-07-01-web, 02-web, 05-web                   |                                                          |
| States 09, 10, 11                     | US-07-07-web                                   | state 10 completed in EPIC-08                            |
| States 12, 16                         | US-07-08-web                                   |                                                          |
| §10 edge cases 1, 2, 4–6, 20          | US-07-01-api                                   |                                                          |
| §10 edge cases 3, 14                  | US-07-02-api, US-07-03-web                     |                                                          |
| §10 edge cases 7, 8                   | US-07-07-web                                   |                                                          |
| §10 edge case 9                       | US-07-02-web                                   |                                                          |
| §10 edge cases 10–13                  | US-07-03-api                                   | a total above 100% cannot be stored (BR-019)             |
| §10 edge cases 15, 16                 | US-07-08-web, 01-web                           |                                                          |
| §10 edge case 17                      | US-07-06-web                                   |                                                          |
| §10 edge cases 18, 19                 | EPIC-04 (delivered)                            | Contribution rules; the read follows (US-07-01-api AC-5) |
| FR-049 (no toast on a failed re-read) | US-07-08-web                                   |                                                          |
| NFR-005, NFR-006                      | every web story (browser checks), US-07-01-ops | D-07-01 item 4                                           |
| NFR-010 (LCP below 2 s, p95)          | EPIC-11 REL-19                                 | measured there; US-07-02-api bounds its queries          |
| BR-032 (`en`, `uk`)                   | every web story                                |                                                          |

**Carried over**

| From                               | What                                                                  | Covered by                   |
| ---------------------------------- | --------------------------------------------------------------------- | ---------------------------- |
| EPIC-01 D-01-02                    | ONB-AC-25 (no Project)                                                | US-07-06-web AC-3            |
| EPIC-01 D-01-02                    | ONB-AC-26 (Project, no Goal; D58)                                     | US-07-06-web AC-4            |
| EPIC-01 D-01-02                    | ONB-AC-27, UI-18 (saved records only)                                 | US-07-01-web, 03-web, 06-web |
| EPIC-01 D-01-02                    | ONB-AC-28 (missing entities created later from the standard sections) | US-07-06-web AC-3, AC-4      |
| EPIC-07, Carried over from EPIC-01 | the Unverified-email banner stays (EV-05, UI-12)                      | US-07-01-web AC-4            |

**Handed off by this backlog:** D-07-02 → EPIC-08.

## Open questions

Nothing blocks slicing.

- **Product decisions:** none is `OPEN`. D-07-10 (a change only in a Goal's time in all weeks shows
  the Updated notice) was decided at the clarification of US-07-08-web, as D-07-04, D-07-05 and
  D-07-09 were before it: [decisions.md](decisions.md).
- **Needs ADR:** none. The read of the first week of use that US-07-01-api added to the `weeks`
  contract (A2) does not change the module's ownership (ADR-014).
- **Size exception:** US-07-08-web touches the success paths of the saves in `contributions`,
  `focus` and `goals` besides `analytics`; split per feature, no part would be visible to a user.
- **Wording, aligned 2026-12-25:** BRD FR-039 (D75, v1.17) and the epic (§5, AD-10, AD-AC-47) now
  say "in the same tab" and "what the Dashboard shows differs", as D-07-05, D-07-09 and D-07-10
  read D56.
- **After the epic review:** its findings that wait for a later epic are D-07-11.
- **Mockup against the epic:** the mockup draws Add Contribution in the Missing Activity insight in
  every current week; AD-AC-29 wins, so US-07-05-web shows it only with an eligible Goal.
- **PRD drift:** none found that contradicts a rule. PRD §10 does not list a Goal's recorded time in
  the week and in all weeks (FR-036, D73); the epic and the BRD win.

## Amendment (v2)

Owner decisions of 2026-12-23 (amend). No story added, dropped or reordered; every `DONE` story is
unchanged.

- **`READY` stories edited in place:** US-07-07-web and US-07-08-web (`story.md` v2), neither of them
  started. An amend normally replaces a `READY` story by a new one; here the owner asked to update
  these two and to add no story.
- **US-07-08-web:** AC-2 and AC-3 follow D-07-05 (only a save in this same tab) and D-07-09 (only
  when the data of the shown week really differ); Notes name both and D-07-10.
- **US-07-07-web:** AC-2, the banner of a finalized week says only that the plan and the recorded
  time are locked (AD-AC-54, design README → EPIC-07); Notes take finding F2 of the US-07-06-web
  review, the leftovers of the red runs in two browser specs.
- **US-07-01-ops:** checked, not edited; its row for the Updated notice still holds.
- **Decisions:** `decisions.md` v6: D-07-05 `DECIDED`, D-07-09 added (`DECIDED`), D-07-10 added
  (`OPEN`, found while applying D-07-09), preamble updated.
- **Epic context:** `epic-context.md` v2 adds the finalized banner to the quote of README → EPIC-07.
- **Rerun:** re-pinned. The epic and the design README (`ef81d66`): the finalized banner above; what a
  failed re-read shows, already US-07-08-web AC-4 (D-05-22); Review Week with EPIC-08, already
  D-07-02. `api-patterns.md` and the module map: records of delivered stories, no effect.
- **Drop on approval:** none.
