---
artifact_type: backlog
epic: EPIC-05
version: 9
status: APPROVED
updated_at: 2026-12-15T10:05:16Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-05_Progress_Tracking.md, commit: 4cc6d28537dd }
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: 4acc679544fe }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 20d137a9d45d }
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: 35187d01d4cb }
  - { path: docs/product/archipelago-business-requirements.md, commit: 20d137a9d45d }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 5055a55519c8 }
  - { path: docs/design/README.md, commit: 4cc6d28537dd }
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
  - { path: docs/adr/ADR-011-workspace-scoping.md, commit: d20b2d6c45c0 }
  - { path: docs/adr/ADR-012-optimistic-concurrency.md, commit: e459ebb1b721 }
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
  - { path: apps/api/docs/api-patterns.md, commit: af8c74a8eb06 }
  - { path: docs/architecture/module-map.md, commit: 0f88fa5c3b23 }
  - { path: apps/web/AGENTS.md, commit: f8554d983c04 }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/stories/epic-03/decisions.md, version: 45 }
  - { path: docs/stories/epic-04/decisions.md, version: 36 }
  - { path: docs/stories/epic-05/decisions.md, version: 13 }
  - { path: docs/stories/epic-05/US-05-09-web/story.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-10-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-10-ops/implementation.md, version: 8 }
  - { path: docs/stories/epic-05/US-05-10-ops/review.md, version: 3 }
feedback:
  - { at: 2026-12-13T20:39:10Z, from: EPIC_REVIEW, key: backlog_gap }
---

# EPIC-05 Progress Tracking — Backlog

24 stories: 1 foundation (`US-00-34-web`, folder `epic-00/`) and 23 epic stories; 8 `api`, 12
`web`, 4 `ops`. 6 `risk: high` — Update a Goal's progress (US-05-02-api): the new Progress Event
table and the one transaction that holds the `weeks` lock and the `projects` lock with the Goal's
conditional write (PRG-AC-35, ADR-014 lock order); the database trigger that refuses any change of
an Event (US-05-08-api, D-05-09); the Workspace revision kept by triggers on every Workspace table
(US-05-13-api, D-05-20); the read-only Contributions of a Completed Goal across `goals` and
`contributions` (US-05-14-api, D-05-16); the two re-read stories that touch every page under
`(protected)` (US-05-15-web, US-05-16-web, D-05-18, D-05-19). The other refusals, the history read
and the independence checks are `normal` (D-05-01, as D-04-12). Deferred: weekly starting progress
(PRG-AC-32 → EPIC-08, D-05-02), finalization through the Finalize action (PRG-AC-33 part →
EPIC-08) and a real timezone change (PRG-AC-29 part → EPIC-09, D-05-03), Weekly Focus plans
untouched (PRG-AC-34 part → EPIC-06, D-05-04). Amendment v4 adds the slider's focus ring in
Safari and one slider look (US-05-09-web, D-05-12, D-05-13) and their re-run in real browsers
(US-05-10-ops). Amendment v5 adds the fix of that re-run's two disabled-slider defects, D-4 and
D-5 (US-05-11-web), and their re-run (US-05-12-ops). Amendment v7 (owner, 2026-12-14) adds the
cross-tab re-reads, the read-only Contributions of a Completed Goal and Edit / Delete on Goal
Details (US-05-13-api…US-05-20-ops); the design update and the product-document edits they need
are owner actions outside the workflow, ordered under Open questions.

## Stories

| ID                                               | Layer | Title                                                        | Depends on   | Risk   | BRD refs                                 | Epic refs                                                | ACs | Status   |
| ------------------------------------------------ | ----- | ------------------------------------------------------------ | ------------ | ------ | ---------------------------------------- | -------------------------------------------------------- | --- | -------- |
| [US-00-34-web](../epic-00/US-00-34-web/story.md) | web   | Declare the shared ProjectOption type once in src/types      | —            | normal | NFR-005                                  | D-04-44                                                  | 3   | DONE     |
| [US-05-01-api](US-05-01-api/story.md)            | api   | Tell the week of an instant                                  | —            | normal | BR-017, BR-018, NFR-002                  | PRG-AC-29, 30, D-05-03                                   | 4   | DONE     |
| [US-05-02-api](US-05-02-api/story.md)            | api   | Update a Goal's progress                                     | US-05-01-api | high   | FR-026, BR-016, BR-017, NFR-002, NFR-003 | PRG-AC-02, 05, 06, 08, 12…15, 17, 21, 22, 35, 36, 39, 40 | 5   | DONE     |
| [US-05-08-api](US-05-08-api/story.md)            | api   | Refuse any change of a Progress Event in the database        | US-05-02-api | high   | BR-017                                   | PRG-AC-12, 16, 17, D-05-09                               | 4   | DONE     |
| [US-05-03-api](US-05-03-api/story.md)            | api   | Refuse progress for a locked Goal or week                    | US-05-02-api | normal | FR-026, BR-009…011, NFR-003              | PRG-AC-24, 26…28, 31, 39, 40, D-02-02, D-03-05           | 4   | DONE     |
| [US-05-04-api](US-05-04-api/story.md)            | api   | List a Goal's Progress History                               | US-05-02-api | normal | FR-027, BR-017, BR-018, NFR-002          | PRG-AC-01, 13, 18…20, 29, 30, 39                         | 4   | DONE     |
| [US-05-05-api](US-05-05-api/story.md)            | api   | Keep Contributions and lifecycle apart from Progress Events  | US-05-04-api | normal | BR-009…011, BR-016, BR-017               | PRG-AC-16, 25, 30, 33, 34, EPIC-04 CON-AC-31, D-04-10    | 4   | DONE     |
| [US-05-04-web](US-05-04-web/story.md)            | web   | Show the Progress History on Goal Details                    | US-05-04-api | normal | FR-027, BR-032, NFR-005, NFR-006         | PRG-AC-18…20, 29, 30, D-03-39, 41, 42                    | 5   | DONE     |
| [US-05-02-web](US-05-02-web/story.md)            | web   | Update a Goal's progress from Goal Details                   | US-05-02-api | normal | FR-026, FR-049…051, BR-010, BR-011       | PRG-AC-03…07, 10, 11, 22…24, 26…28, 38                   | 5   | DONE     |
| [US-05-06-web](US-05-06-web/story.md)            | web   | Check the new progress and Note in Update Progress           | US-05-02-web | normal | FR-026, BR-016, BR-017                   | PRG-AC-02, 05, 08, 09                                    | 4   | DONE     |
| [US-05-03-web](US-05-03-web/story.md)            | web   | Show a stale or refused save in Update Progress              | US-05-03-api | normal | FR-026, BR-010, BR-011, NFR-003          | PRG-AC-24, 26, 27, 36, 37, 39                            | 4   | DONE     |
| [US-05-07-ops](US-05-07-ops/story.md)            | ops   | Verify the Progress screens by keyboard                      | US-05-03-web | normal | NFR-005, NFR-006, FR-050, FR-051         | PRG-AC-03, 04, 20, D-05-06                               | 3   | DONE     |
| [US-05-09-web](US-05-09-web/story.md)            | web   | Give the Progress slider one look and a visible focus ring   | US-05-03-web | normal | FR-026, NFR-005, NFR-007                 | PRG-AC-04, 09, D-05-12, D-05-13                          | 4   | DONE     |
| [US-05-10-ops](US-05-10-ops/story.md)            | ops   | Re-run the keyboard rows of the Progress slider              | US-05-09-web | normal | NFR-005, NFR-006, NFR-007                | PRG-AC-04, D-05-06, D-05-12, D-05-13                     | 4   | DONE     |
| [US-05-11-web](US-05-11-web/story.md)            | web   | Keep the disabled Progress slider still and its thumb solid  | US-05-09-web | normal | FR-026, NFR-005, NFR-007                 | PRG-AC-04, D-05-13, D-05-14, D-05-15                     | 3   | DONE     |
| [US-05-12-ops](US-05-12-ops/story.md)            | ops   | Re-run the disabled-slider rows of the Progress pass         | US-05-11-web | normal | NFR-005, NFR-006, NFR-007                | PRG-AC-04, D-05-06, D-05-13, D-05-14, D-05-15            | 4   | DONE     |
| [US-05-13-api](US-05-13-api/story.md)            | api   | Keep a Workspace revision that every Workspace write bumps   | —            | high   | NFR-002, NFR-003                         | D-05-18, D-05-20                                         | 4   | DONE     |
| [US-05-14-api](US-05-14-api/story.md)            | api   | Keep the Contributions of a Completed Goal read-only         | —            | high   | BR-010, BR-014, BR-015, FR-024, FR-025   | EPIC-04 CON-AC-15, 26, 33, 40, 41, D-05-16               | 5   | DONE     |
| [US-05-15-web](US-05-15-web/story.md)            | web   | Re-read the page on return to the tab without losing input   | —            | high   | FR-050, NFR-003, NFR-005                 | D-05-18, 19, 22, 23, D-03-42                             | 4   | DONE     |
| [US-05-16-web](US-05-16-web/story.md)            | web   | Re-read the visible page when the Workspace revision changes | US-05-13-api | high   | NFR-002, NFR-003                         | D-05-18, 19, 20, 24                                      | 3   | DONE     |
| [US-05-17-web](US-05-17-web/story.md)            | web   | Show the Contributions of a Completed Goal read-only         | US-05-14-api | normal | BR-010, FR-023…025, FR-049, NFR-005      | EPIC-04 CON-AC-18, 26, 32, 33, D-05-16, D-05-25          | 4   | DONE     |
| [US-05-18-web](US-05-18-web/story.md)            | web   | Delete a Contribution from Goal Details                      | US-05-14-api | normal | FR-025, FR-049, BR-009, BR-011, BR-015   | EPIC-04 CON-AC-18, 26, 29…32, D-05-16, D-05-17           | 4   | DONE     |
| [US-05-19-web](US-05-19-web/story.md)            | web   | Edit a Contribution from Goal Details                        | US-05-14-api | normal | FR-024, FR-049…051, BR-012…015, NFR-003  | EPIC-04 CON-AC-19, 20, 23…26, 32, D-05-16, D-05-17       | 4   | DONE     |
| [US-05-20-ops](US-05-20-ops/story.md)            | ops   | Verify cross-tab re-reads and the new Contribution actions   | US-05-19-web | normal | FR-050, NFR-003, NFR-005, NFR-006        | D-05-06, 16, 17, 18, 19                                  | 4   | DONE     |

- **Order.** The foundation move (D-04-44) first; it calls nothing and no story depends on it.
  Then `weeks` (US-05-01-api), which both the write (the week of the Event's timestamp) and the
  history (each Event's week, timezone and Finalized flag) use. Then the write (US-05-02-api), the
  database trigger that keeps its Events unchangeable (US-05-08-api, added by amendment v2: next,
  so every later test that writes Events runs against it and its cleanup), its refusals
  (US-05-03-api), the history read (US-05-04-api) and the independence checks
  (US-05-05-api, which need Events, Contributions and every lifecycle action). Api before web: the
  history section first (US-05-04-web), so the dialog has a history to refresh; then the dialog
  (US-05-02-web, after US-05-03-api so its button states match the refusals), its validation
  (US-05-06-web) and its conflict and refused states (US-05-03-web); the keyboard pass last,
  before `EPIC_REVIEW` (D-05-06). Amendment v4 adds the slider fix of that pass's defect D-2
  (US-05-09-web, after the dialog's last state story US-05-03-web) and its re-run
  (US-05-10-ops). Amendment v5 adds the fix of that re-run's defects D-4 and D-5 (US-05-11-web,
  after US-05-09-web, the last story that changed the slider) and its re-run (US-05-12-ops),
  which was then the last story. Amendment v7 (D-05-21): the revision (US-05-13-api) and the
  Completed-Goal refusal with its list field (US-05-14-api) first; then the re-read on return
  with the hold rule (US-05-15-web), the revision poll (US-05-16-web), the Completed rows on the
  list (US-05-17-web), Delete then Edit on Goal Details (US-05-18-web, US-05-19-web), and the
  pass (US-05-20-ops), now the last story. Owner actions gate three starts (Open questions).
- **`depends_on`** names the api story whose endpoint the web story calls, or the story it builds
  on. Others it uses, earlier in the order: US-05-01-api for US-05-04-api; US-05-04-web for
  US-05-02-web (its history query is invalidated after a save); the shared vectors of US-05-02-api
  for US-05-06-web; the `409 stale_write` of US-05-02-api for US-05-03-web. Amendment v7: US-05-15-web
  for US-05-16-web (the listener and hold it extends); US-05-17-web for US-05-18-web and
  US-05-19-web (the row restriction and the Completed refusal in the dialogs); US-05-18-web for
  US-05-19-web (the Actions column, the widened `LatestContribution`).
- **First implementations** (later stories reuse them):

  | Rule                                                | First story  | Promotes at its HUMAN_ACCEPTANCE                       |
  | --------------------------------------------------- | ------------ | ------------------------------------------------------ |
  | The week of an instant (`weeks` contract, ADR-014)  | US-05-01-api | done: module map `weeks` row, api-patterns §4 Week row |
  | Progress Events, the progress write (`goals`)       | US-05-02-api | module map (`goals` row)                               |
  | An immutable table: DB trigger and its test cleanup | US-05-08-api | api pattern §3 (cleanup), §6 (trigger in a migration)  |
  | A date with time in the week's timezone (ADR-020)   | US-05-04-web | web pattern 10, if another feature must follow it      |
  | A range input with one look in every browser        | US-05-09-web | web pattern 9a, if another feature uses a slider       |
  | Workspace revision by triggers, its catalog test    | US-05-13-api | ADR-011 amended first (owner); module map, api §6      |
  | Re-read on return / revision, with the hold rule    | US-05-15-web | web pattern 13; D-03-42 amended by D-05-18             |

- **Reused, not reinvented:** ADR-011 helper and codes; ADR-012 `version`, `stale_write` and the
  re-read hooks (`use-stale-edit`, `use-edit-contribution-reload`); ADR-013 envelope, cursor codec
  and `totalCount`; the paged-list hook (US-00-26-web) and Load More (D-03-39, D-03-44); ADR-019
  TanStack read with D-03-41, D-03-42; the form dialog, its leave guard and inline save error
  (US-04-04-web, D-04-27); error-only toasts (D-02-22); the "Finalized" badge of a Contribution
  row; `projects` `lockOfChild`; `weeks` `assertOpen` and `finalizedOf`; the Goal Details banners
  and lock line of EPIC-03.
- **Justified size exceptions** are stated in the Notes of US-05-04-web (one section with all its
  states), US-05-02-web (one dialog with its trigger) and US-05-15-web (one hold rule read from
  three features).

## Coverage

| Epic AC   | Covered by                                                  | Note                                                                         |
| --------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| PRG-AC-01 | US-05-04-api                                                | 0% at creation delivered by EPIC-03 (US-03-01-api); here: no Event           |
| PRG-AC-02 | US-05-02-api, US-05-06-web                                  | shared vectors (ADR-004)                                                     |
| PRG-AC-03 | US-05-02-web, US-05-07-ops                                  |                                                                              |
| PRG-AC-04 | US-05-02-web, 07-ops, 09-web, 10-ops, 11-web, 12-ops        | disabled slider: defects D-4, D-5 → US-05-11-web, US-05-12-ops               |
| PRG-AC-05 | US-05-02-api, US-05-02-web, US-05-06-web                    | Note rules: D-05-05                                                          |
| PRG-AC-06 | US-05-02-api, US-05-02-web                                  |                                                                              |
| PRG-AC-07 | US-05-02-web                                                |                                                                              |
| PRG-AC-08 | US-05-02-api, US-05-06-web                                  | api refuses, web disables                                                    |
| PRG-AC-09 | US-05-06-web, US-05-09-web                                  |                                                                              |
| PRG-AC-10 | US-05-02-web                                                |                                                                              |
| PRG-AC-11 | US-05-02-web                                                | FR-049, D-02-22                                                              |
| PRG-AC-12 | US-05-02-api, US-05-08-api                                  |                                                                              |
| PRG-AC-13 | US-05-02-api, US-05-04-api                                  |                                                                              |
| PRG-AC-14 | US-05-02-api                                                | `Clock` inside the transaction (epic §8)                                     |
| PRG-AC-15 | US-05-02-api                                                | no timestamp in the request                                                  |
| PRG-AC-16 | US-05-05-api, US-05-08-api                                  | no edit or delete endpoint; the database refuses both (D-05-09)              |
| PRG-AC-17 | US-05-02-api, US-05-08-api                                  |                                                                              |
| PRG-AC-18 | US-05-04-api, US-05-04-web                                  | timestamp, then ID (epic §8)                                                 |
| PRG-AC-19 | US-05-04-api, US-05-04-web                                  |                                                                              |
| PRG-AC-20 | US-05-04-api, US-05-04-web, US-05-07-ops                    | 10 rows, Load More, `totalCount`                                             |
| PRG-AC-21 | US-05-02-api                                                |                                                                              |
| PRG-AC-22 | US-05-02-api, US-05-02-web                                  |                                                                              |
| PRG-AC-23 | US-05-02-web                                                | the confirmation is EPIC-03's (US-03-08-api, US-03-08-web); kept separate    |
| PRG-AC-24 | US-05-03-api, US-05-02-web, US-05-03-web                    |                                                                              |
| PRG-AC-25 | US-05-05-api                                                | Reopen itself: EPIC-03 (US-03-08-api)                                        |
| PRG-AC-26 | US-05-03-api, US-05-02-web, US-05-03-web                    |                                                                              |
| PRG-AC-27 | US-05-03-api, US-05-02-web, US-05-03-web                    |                                                                              |
| PRG-AC-28 | US-05-03-api, US-05-02-web                                  | Restore order enforced by EPIC-03 (BR-011)                                   |
| PRG-AC-29 | US-05-01-api, US-05-04-api, US-05-04-web; **deferred** part | second timezone entry written by the test; a real change → EPIC-09 (D-05-03) |
| PRG-AC-30 | US-05-01-api, 04-api, 05-api, 04-web                        | finalized weeks seeded (D-05-03)                                             |
| PRG-AC-31 | US-05-03-api                                                | seeded (D-05-03)                                                             |
| PRG-AC-32 | **deferred**                                                | no reader in EPIC-05; EPIC-08 Progress Review (BR-030, FR-041), D-05-02      |
| PRG-AC-33 | US-05-05-api; **deferred** part                             | through the Finalize action → EPIC-08 (D-05-03)                              |
| PRG-AC-34 | US-05-05-api; **deferred** part                             | Contributions here; Weekly Focus plans → EPIC-06 (D-05-04)                   |
| PRG-AC-35 | US-05-02-api                                                |                                                                              |
| PRG-AC-36 | US-05-02-api, US-05-03-web                                  | ADR-012                                                                      |
| PRG-AC-37 | US-05-03-web                                                | the web re-reads (ADR-012)                                                   |
| PRG-AC-38 | US-05-02-web, US-05-06-web                                  |                                                                              |
| PRG-AC-39 | US-05-02-api, 03-api, 04-api, US-05-03-web                  |                                                                              |
| PRG-AC-40 | US-05-02-api, US-05-03-api                                  |                                                                              |

Requirements outside §5 that need a home:

| Requirement                                          | Covered by                                             | Note                                      |
| ---------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------- |
| Epic §6 desktop states 01–16                         | US-05-04-web, US-05-02-web, US-05-06-web, US-05-03-web | each story names its mockup states        |
| Epic §2.3.4 / C14 defensive finalized-week refusal   | US-05-03-api                                           | seeded (D-05-03)                          |
| Epic §2.3.6 timezone change never re-buckets         | US-05-01-api                                           | test-written entry; real change → EPIC-09 |
| Epic §8 constraints (bounds, index, one transaction) | US-05-02-api                                           |                                           |
| FR-049 no success notification                       | US-05-02-web                                           | D-02-22                                   |
| FR-050 (D35) dialog form, FR-051 Enter               | US-05-02-web, US-05-07-ops                             |                                           |
| NFR-005 keyboard, tables, dialogs                    | every web story; US-05-07-ops                          | D-05-06                                   |
| NFR-006 / 320 px                                     | US-05-04-web, US-05-07-ops                             | manual check at acceptance                |
| Localization gate (BR-032, FR-044)                   | every web story                                        | `en` + `uk` in the same change            |
| D-04-44 duplicate `ProjectOption`                    | US-00-34-web                                           | carried over                              |
| D-2: no focus ring on the slider in Safari (NFR-005) | US-05-09-web, US-05-10-ops                             | US-05-07-ops pass, D-05-12                |
| One slider look in Chrome, Firefox, Safari           | US-05-09-web, US-05-10-ops                             | owner request, D-05-12; look: D-05-13     |
| D-3: Firefox Ctrl+Enter (FR-051)                     | **not here**                                           | known F-6, EPIC-11 gate (D-03-47)         |
| D-4: focus leaves Reload under the pointer (NFR-005) | US-05-11-web, US-05-12-ops                             | US-05-10-ops pass, PR-17                  |
| D-5: fill shows through the disabled thumb           | US-05-11-web, US-05-12-ops                             | US-05-10-ops pass; look: D-05-14          |
| Default Safari plain Tab skips slider and buttons    | US-05-12-ops (runbook §4)                              | epic review F3; D-05-15                   |
| D-05-16 Completed Goal: no Contribution edit/delete  | US-05-14-api, 17-web, 18-web, 19-web, 20-ops           | owner 2026-12-14; BRD/EPIC-04 owner edit  |
| D-05-17 Edit and Delete on Goal Details              | US-05-18-web, US-05-19-web, US-05-20-ops               | owner 2026-12-14; design update D-05-21   |
| D-05-18 re-read on return and on revision change     | US-05-13-api, US-05-15-web, 16-web, 20-ops             | amends D-03-42                            |
| D-05-19 hold rule                                    | US-05-15-web, US-05-16-web, US-05-20-ops               |                                           |
| D-05-20 Workspace revision by triggers               | US-05-13-api                                           | ADR-011 amended by the owner first        |
| Feedback story 7: the design update                  | handed off to EPIC-09 (D-05-33), not a story           | outside write paths, D-05-21              |

### Carried over

| Decision         | From    | What this backlog does                                                                                                                                                                                                                             |
| ---------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-02-02          | EPIC-02 | no Progress change while the parent Project is archived → US-05-03-api AC-2 (PRJ-AC-026); the archive race (EPIC-02 §13.7) → US-05-03-api AC-4, settled in its specification                                                                       |
| D-02-04          | EPIC-02 | Project Archive, Restore, Edit never rewrite Progress Events → US-05-05-api AC-3 (PRJ-AC-028, 034, 041)                                                                                                                                            |
| D-02-22          | EPIC-02 | no success toast on Progress save → US-05-02-web AC-3                                                                                                                                                                                              |
| D-03-05          | EPIC-03 | GOAL-AC-25, 29 (progress blocked for a Completed or Archived Goal) → US-05-03-api AC-1, 2; GOAL-AC-22 (100% never completes) → US-05-02-api AC-1; GOAL-AC-26 (Reopen keeps progress, no Event) → US-05-05-api AC-2; GOAL-AC-36 → US-05-05-api AC-3 |
| D-03-39          | EPIC-03 | Load More reused for the history (10 rows) → US-05-04-web AC-2                                                                                                                                                                                     |
| D-03-41, D-03-42 | EPIC-03 | ended session in a BFF `GET`, no retry, no focus refetch → US-05-04-web AC-4                                                                                                                                                                       |
| D-04-10          | EPIC-04 | CON-AC-31 with real Progress Events → US-05-05-api AC-1                                                                                                                                                                                            |
| D-04-44          | EPIC-04 | `ProjectOption` to `src/types/project.ts` → US-00-34-web                                                                                                                                                                                           |

Not received here: EPIC-01 hands nothing to EPIC-05. **Handed off by this backlog:** D-05-02 →
EPIC-08 (PRG-AC-32); D-05-03 → EPIC-08 (PRG-AC-33 through Finalize, the Finalize race) and EPIC-09
(a timezone change never moves an Event); D-05-04 → EPIC-06 (plans untouched by progress);
D-05-08 → EPIC-09 (a timezone entry never starts in the past); D-05-10 → EPIC-09 (account
deletion's way past the Event triggers); D-05-20 → EPIC-09 (account deletion past the revision
triggers); D-05-31 → EPIC-09 (one `isUuid`); D-05-32 → EPIC-09 (a timeout for the revision poll);
D-05-33 → EPIC-09 (the D-05-21 design update).

## Open questions

Nothing blocks slicing.

- **Document changes (v7; no stage may write these files, `stage-map.yaml` → `write_paths`).**
  Each is owned by a story and promoted at its HUMAN_ACCEPTANCE if the owner has not made it
  earlier; 2 and 3 are asked for before the start, so CONTEXT meets no conflict:
  1. **Done (2026-12-15, `5d84d25`).** ADR-011, the revision trigger's write into `app.workspaces` from other modules' tables
     (D-05-20; owner approval recorded there) — owned by US-05-13-api.
  2. **Done (2026-12-15, `5d84d25`).** Before `/so:start US-05-14-api` (owned by it): amend BRD BR-014 (cont., D24), FR-024, FR-025 and EPIC-04
     (§3 Edit and Delete, CON-AC-26 or a new AC, Q-04-2, §13 item 6) for D-05-16. Until then the
     BRD wins over the decision at CONTEXT (AGENTS.md §5.1).
  3. **Handed off to EPIC-09 (D-05-33); "mockup first" was waived.** Before `/so:start US-05-17-web` (the README and EPIC-04 lines owned by US-05-18-web): the
     design update (feedback story 7, D-05-21) — mockups
     `epic-04-contributions/01-contributions-list.html`, `07-goal-details.html` and/or
     `epic-05-progress/01-goal-details.html`, and README → EPIC-04 (From Goal Details, Restricted
     rows) for the Actions column of the section and the Completed-Goal rows; a line in EPIC-04
     for D-05-17. Or waive "mockup first", as for D-05-13 and D-05-14.
- **Deviation from the owner's list, to confirm at this gate (D-05-21):** story 7 is not sliced
  (an ops story cannot write `docs/design/`); story 3 is two stories (US-05-15-web,
  US-05-16-web); the list row's Completed state joins US-05-14-api (contract gap:
  `ContributionGoalDto` has no status); US-05-14-api is proposed `high` (two modules).
- **OPEN product questions:** none. D-05-22, D-05-23 (US-05-15-web CLARIFICATION), D-05-24
  (US-05-16-web) and D-05-25 (US-05-17-web) are `DECIDED`, as are D-05-05, D-05-13, D-05-14 and
  D-05-15.
- **Promotions:** D-05-18 amends EPIC-03's D-03-42 (that file is not edited here); web pattern 13
  gets the rule at US-05-15-web acceptance; the module map `workspaces` row and api pattern §6 at
  US-05-13-api acceptance.
- **Engineering, settled at SPECIFICATION:** the revision column and trigger shape, the read
  endpoint and BFF route names, the Completed refusal code (`goal_completed` is the candidate) and
  its place in the refusal order (D-04-24, D-04-30, D-04-31). No convention needs a new ADR beyond
  the ADR-011 amendment.
- **ADR-021 (Proposed):** real-browser checks for web stories; not sliced until the owner accepts
  it. Manual checks of the web stories are deferred to the epic's pass (US-05-20-ops).
- **PRD drift:** none found. The PRD Contribution rules speak only of creating for a Completed
  Goal; nothing there on cross-tab refresh.
- Design README → EPIC-05 has the `**Reference: the HTML mockups**` line (approved 2026-12-12).
- **Design docs:** the D-05-13 and D-05-14 slider looks are not drawn in `docs/design/` yet; the
  owner updates them outside the workflow.
- **Outside this stage (epic review v1):** F4 (commits `c0bbf48`, `3a2a8e2`) is accepted by the
  owner (D-05-34); F8 (one `isUuid` for the cursor parsers) is handed off to EPIC-09 (D-05-31).

## Amendment (v2)

- **Added:** [US-05-08-api](US-05-08-api/story.md) — Refuse any change of a Progress Event in the
  database (`PROPOSED`, proposed `risk: high`, `depends_on: US-05-02-api`), placed right after
  US-05-02-api and before US-05-03-api and US-05-05-api. ID checked unused in Git history.
- **Decisions:** `decisions.md` v5 adds D-05-09 (DECIDED, owner): Event immutability is also
  enforced in the database. It supersedes the line of US-05-02-api `spec.md` → Out of scope ("A
  database rule against UPDATE/DELETE of Events"); that DONE story and its files are unchanged.
- **READY stories unchanged:** US-05-05-api AC-4 (no endpoint edits or deletes an Event) stays;
  its tests write Events after US-05-08-api, so they run against the trigger.
- **Drop on approval:** none.
- **v3:** inputs re-pinned after the US-05-01-api commit (`af8c74a8eb06`) changed
  `api-patterns.md` §4 and the module map `weeks` row; both only record its promotion, so no
  story, AC or coverage row changes.

## Amendment (v4)

- **Added (`PROPOSED`, `risk: normal`):** [US-05-09-web](US-05-09-web/story.md) — the slider's
  focus ring and one look (`depends_on: US-05-03-web`, the last story that changed the dialog's
  slider states); [US-05-10-ops](US-05-10-ops/story.md) — `track: manual`, the re-run of the
  slider rows (`depends_on: US-05-09-web`). The only verification pass (US-05-07-ops) is `DONE`,
  so the deferred checks of the new web story need a pass of their own (US-04-26-ops precedent).
  IDs `US-05-09`, `US-05-10` checked unused in every backlog and in Git history.
- **Decisions:** `decisions.md` v8 adds D-05-12 (DECIDED, owner) and D-05-13 (OPEN).
- **Not sliced:** D-3 (Firefox Ctrl+Enter) is the known F-6 miss, handed to the EPIC-11
  accessibility gate by D-03-47 (review F9 of US-05-07-ops).
- **Drop on approval:** none. No `DONE` story or its files changed.
- **Epic context:** `epic-context.md` v1 written (the epic had none): the BRD rules, ADR decisions
  and design passages the two new stories need, plus the cross-cutting BRD rules.
- **Inputs re-pinned:** module map at `0f88fa5c3b23` (the `goals` row records US-05-02/03/04-web)
  and `infra/AGENTS.md` at `3a2a8e20eb52` (deferred manual checks run by the epic's pass); neither
  changes a story or a coverage row.

## Amendment (v5)

- **Added (`PROPOSED`, `risk: normal`):** [US-05-11-web](US-05-11-web/story.md) — focus stays on
  Reload over the disabled slider (D-4) and the disabled thumb hides the fill (D-5), with the
  enabled slider unchanged (`depends_on: US-05-09-web`); [US-05-12-ops](US-05-12-ops/story.md) —
  `track: manual`, the re-run of PR-17, PR-19, PR-24 (5), (6) and runbook §4 per D-05-15
  (`depends_on: US-05-11-web`). US-05-10-ops is `DONE`, so the new web story's deferred checks
  need a pass of their own (US-04-26-ops, US-05-10-ops precedent). IDs `US-05-11`, `US-05-12`
  checked unused in every backlog and in Git history.
- **Decisions:** `decisions.md` v11 adds D-05-14 and D-05-15 (OPEN) and the **Hands off to:**
  EPIC-09 line of D-05-10.
- **Drop on approval:** none. No `DONE` story or its files changed.
- **Epic context:** `epic-context.md` v2 names the new stories; the quotes they need (NFR-005,
  NFR-007, FR-026, design README → Conflict, Dialogs, Update Progress dialog) were already in v1.
- **v6:** `decisions.md` re-pinned at v11, the version this amendment wrote; no story, AC or
  coverage row changes.

## Amendment (v7)

Owner feedback of 2026-12-14 (amend; DONE rows unchanged, no story dropped).

- **Added (`PROPOSED`):** US-05-13-api (high), US-05-14-api (high), US-05-15-web (high),
  US-05-16-web (high), US-05-17-web, US-05-18-web, US-05-19-web, US-05-20-ops (`track: manual`).
  IDs `US-05-13`…`US-05-20` checked unused in every backlog and in Git history.
- **Feedback → stories:** 1 → US-05-13-api; 2 → US-05-14-api (+ the list row's Completed state);
  3 → US-05-15-web + US-05-16-web; 4 → US-05-17-web; 5 → US-05-18-web; 6 → US-05-19-web; 7 →
  owner action (D-05-21); 8 → US-05-20-ops.
- **Decisions:** `decisions.md` v13 adds D-05-16…D-05-20 (DECIDED, owner, 2026-12-14), D-05-21
  (placement) and D-05-22…D-05-25 (OPEN).
- **Drop on approval:** none.
- **Epic context:** `epic-context.md` v3 adds the BRD, ADR, design and EPIC-04 passages the new
  stories need; the passages the owner actions change are marked stale by design.
- **Inputs:** EPIC-04 pinned at `35187d01d4cb`; `decisions.md` at v13.
