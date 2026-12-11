---
artifact_type: backlog
epic: EPIC-04
version: 13
status: APPROVED
updated_at: 2026-12-11T23:08:22Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-04_Contributions_Management.md, commit: 35187d01d4cb }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 20d137a9d45d }
  - { path: docs/product/archipelago-business-requirements.md, commit: 20d137a9d45d }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 5055a55519c8 }
  - { path: docs/design/README.md, commit: c4bf11163a90 }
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
  - { path: apps/api/docs/api-patterns.md, commit: 5cbca0676551 }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
  - { path: apps/web/AGENTS.md, commit: 87090850634c }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: infra/AGENTS.md, commit: ab7923dc1e19 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/stories/epic-03/decisions.md, version: 45 }
  - { path: docs/stories/epic-03/backlog.md, version: 9 }
feedback:
  - {
      at: 2026-12-07T22:17:26Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Owner, 2026-12-08: lower the risk by redistributing. (1) US-04-04-api Create stays high but without requestId: the idempotent repeat (its AC-4, ADR-016 §3) becomes its own api story, risk normal, right after Create. (2) Create adds one internal function of the contributions module — lock the weeks, check the Goal, run the write — that Edit and Delete reuse. (3) US-04-07-api Edit and US-04-08-api Delete are risk normal. (4) AC-4 of Delete (Goal/Project lifecycle and Contributions do not touch each other) moves to its own small api story, risk normal. US-04-01-api stays normal. Web stories that depend on requestId depend on the new story.',
    }
  - {
      at: 2026-12-07T22:28:42Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Owner, 2026-12-08: the request_id column is created by US-04-04-api Create, in the migration that creates the table, in its final shape (with its unique index per Workspace) but left empty and with no repeat logic; US-04-16-api only starts to use it and has no migration, so it alters no existing table. Change nothing else.',
    }
  - {
      at: 2026-12-08,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Owner, 2026-12-08: US-04-04-api Create takes the required requestId and stores it; the column is request_id uuid NOT NULL with the unique index (workspace_id, request_id), exactly as ADR-016 §3, created in the table's migration. Create has no repeat behaviour. US-04-16-api adds only the repeat: on a violation of that index it returns the Contribution already created with 200; it has no migration. This replaces 'left empty' of D-04-12 item 7 and closes the open question about NOT NULL. Change nothing else.",
    }
  - {
      at: 2026-12-08,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Owner, 2026-12-08: the daily-total warning over 24 hours (CON-AC-09, BR-012) is needed in Edit Contribution too, not only in Add; the epic's CON-AC-09 now says so. In Edit the day's total counts the edited entry with its new values and not its stored ones, so the totals read (US-04-06-api) must be able to leave out one Contribution; a web story shows the warning in the Edit dialog (extend US-04-10-web or US-04-13-web, or add a story, whichever keeps stories small) and depends on what it needs. Record it in decisions.md and remove the item from Open questions. Change nothing else.",
    }
  - {
      at: 2026-12-08,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Owner, 2026-12-08: CON-AC-11 is rewritten in the epic (commit on the epic branch): a successful Create shows no success notification (BRD FR-049); when the Contribution just added is not in the list as shown (its date outside the dates, or its Goal or Project outside the filters), an inline status under the filters says it was saved and links to its week ('Show that week'), with Close; it disappears on the next change of a filter; an entry that is in the list gets no line. Mockup: docs/design/mockups/epic-04-contributions/01-contributions-list.html, state Saved outside the list; design README → EPIC-04 → Saved outside the list. Add it to US-04-04-web, or as its own small web story if that keeps stories small; update D-04-09 and remove the CON-AC-11 item from Open questions. The epic's CON-AC-09 (warning in Edit) is committed too. Change nothing else.",
    }
  - {
      at: 2026-12-08,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: "Owner, 2026-12-08: BR-013 vs ADR-014 is settled by wording only (commit on the epic branch): BRD v1.7 BR-013 and EPIC-04 §4, §5, §6, CON-AC-06 say Today is the date in the timezone of the current week, as ADR-014; no behaviour and no story scope changes. Remove the item from Open questions, fix any story text that says 'profile timezone' for today or the current week, record it in decisions.md, and record the hand-off to EPIC-09 (EPIC-09 §10 item 6: the week boundary after a timezone change — gap or overlap; suggested rule: the current week is the latest week that has started). Move the pins of the epic, the BRD and the design README to the new commit. Change nothing else.",
    }
  - {
      at: 2026-12-08T10:14:18Z,
      from: owner,
      comment: 'D-04-16: move US-04-01-api and US-04-02-api above US-00-25-web; US-00-25-web depends_on US-04-02-api; add a web story "Read today through the BFF" (BFF GET over US-04-02-api''s today read, depends_on US-04-02-api) before US-00-25-web, and make US-00-25-web depend on it instead',
    }
  - {
      at: 2026-12-08T13:27:41Z,
      from: owner,
      comment: "Owner decision 2026-12-08: BR-008 and GOAL-AC-06 changed (commit 20d137a). A new or changed Goal Deadline is not before today (profile timezone); an unchanged past Deadline is kept on edit; Overdue (FR-021) is unchanged. Add one api story (Create Goal and Update Goal reject such a Deadline on the server) and one web story (the Deadline DatePicker on Create/Edit Goal gets min = today, and the form shows the api's error), the web story depending on the api story. Keep every existing story and its status unchanged.",
    }
  - {
      at: 2026-12-08,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'STALE_INPUT — docs/design/README.md changed since 35187d01d4cb; apps/api/docs/api-patterns.md changed since 63841d71728f; docs/architecture/module-map.md changed since 03e7e57b7fca. Keep the v9 amendment (D-04-18, US-04-21-api, US-04-21-web), re-read the three files at HEAD and pin every input at its current last commit.',
    }
  - {
      at: 2026-12-11T11:35:24Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: "Owner, 2026-12-11: three additions to deliver in EPIC-04. (1) Add Contribution gets a Project select: choosing a Project narrows the Goal select to its Goals; choosing a Goal with no Project chosen fills the Project; changing the Project keeps the Goal if it belongs to the new Project, else clears it and lists the new Project's Goals. Edit shows the Project read-only like the Goal; Add from Goal Details shows the Project fixed like the Goal. (2) From Goal Details to /contributions?goalId=…, the Project filter is already set to that Goal's Project. (3) Make the web code more readable: one folder per component (e.g. components/ui/date-picker/ with its parts and tests, the main component in the index file); in chat the same day: it applies to feature components too. Also consider epic-review findings F4 (one isDateShape in lib/utils) and F7 (stale backlog text, decisions.md version, hand-off list missing D-04-17 → EPIC-09 and D-04-11 CA-6 → EPIC-11).",
    }
  - {
      at: 2026-12-11T12:54:37Z,
      from: owner,
      comment: 'Розширити US-00-28-web: правило «папка на компонент» (D-04-35) поширюється також на src/providers (query-provider.tsx, leave-guard-provider.tsx)',
    }
  - {
      at: 2026-12-11T23:05:34Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: "Owner feedback at HUMAN_EPIC_ACCEPTANCE (2026-12-12), one foundation web story to deliver in EPIC-04: move the flat non-component files out of apps/web/src/components/ui. (1) Styles: field-surface.ts (fieldSurface), popover-surface.ts (popoverSurface, popoverItem) and button-variants.ts (buttonVariants, cva) move as they are to apps/web/src/styles/ as .ts files next to the CSS; only import paths change. (2) Functions: field-label-id.ts (fieldLabelId) moves to apps/web/src/lib/utils/. (3) toast-pause-context.ts stays flat in components/ui, as the contexts of src/providers do (D-04-38). No behaviour change. This amends D-04-37 (a shared non-component file stays flat in components/ui) and the lines of web patterns 08 and 09 that name these paths; F17 of the epic review (backlog version) is fixed by this amend's version bump.",
    }
---

# EPIC-04 Contributions Management — Backlog

43 stories: 11 foundation (`US-00`, folder `epic-00/`) and 32 epic stories; 12 `api`, 29 `web`,
2 `ops`. US-00-28-web was dropped and replaced by US-00-32-web (v12); US-00-33-web is added by
the v13 amendment (see Amendment). 1 `risk: high` — Create a Contribution (US-04-04-api): a new module and the first use case
that holds the week lock of `weeks` and the Goal/Project lock of `goals`/`projects` in one
transaction (CON-AC-41). It adds the one internal function that locks the weeks, checks the Goal
and runs the write; Edit and Delete reuse it and are `normal`, as are the repeated create
(US-04-16-api) and the lifecycle-independence checks (US-04-17-api) — the owner's decision D-04-12.
Deferred in part: Progress Events untouched (CON-AC-31 → EPIC-05), finalization through the real
Finalize action (→ EPIC-08), a profile timezone change (→ EPIC-09); D-04-10. No product question
is `OPEN`.

## Stories

| ID                                               | Layer | Title                                                           | Depends on   | Risk   | BRD refs                                 | Epic refs                                   | ACs | Status   |
| ------------------------------------------------ | ----- | --------------------------------------------------------------- | ------------ | ------ | ---------------------------------------- | ------------------------------------------- | --- | -------- |
| [US-00-23-api](../epic-00/US-00-23-api/story.md) | api   | Keep deleteExpired within its batch limit                       | —            | normal | NFR-011, NFR-008                         | D-04-01, D-03-49                            | 3   | DONE     |
| [US-00-24-web](../epic-00/US-00-24-web/story.md) | web   | Move the focus to the first filter after Clear filters          | —            | normal | NFR-005, FR-017                          | D-04-01, D-03-48, GOAL-AC-17                | 3   | DONE     |
| [US-04-01-api](US-04-01-api/story.md)            | api   | Keep each week open or finalized under one lock                 | —            | normal | BR-015, BR-018, NFR-003                  | CON-AC-12, 17, 21, 22, 41, D-03-03          | 5   | DONE     |
| [US-04-02-api](US-04-02-api/story.md)            | api   | Report today and the week of a date                             | —            | normal | BR-013, BR-018, NFR-002                  | CON-AC-06, 07, 19, D-04-08                  | 4   | DONE     |
| [US-04-20-web](US-04-20-web/story.md)            | web   | Read today through the BFF                                      | US-04-02-api | normal | BR-013, BR-018, NFR-002                  | CON-AC-06, 07, D-04-08, D-04-16             | 4   | DONE     |
| [US-00-25-web](../epic-00/US-00-25-web/story.md) | web   | Choose a date in the shared DatePicker                          | US-04-20-web | normal | FR-016, FR-018, FR-051, NFR-005, NFR-006 | D-04-01, D-03-50, GOAL-AC-06                | 5   | DONE     |
| [US-00-26-web](../epic-00/US-00-26-web/story.md) | web   | Share one paged-list hook between the lists                     | —            | normal | FR-013, FR-017, NFR-005                  | D-04-07, D-03-39, 41, 42, 44                | 4   | DONE     |
| [US-04-21-api](US-04-21-api/story.md)            | api   | Refuse a new Goal Deadline before today                         | —            | normal | BR-008, BR-018, FR-016, FR-018           | EPIC-03 GOAL-AC-06, 11, 20, D-04-18         | 5   | DONE     |
| [US-04-21-web](US-04-21-web/story.md)            | web   | Limit the Goal Deadline to today or later                       | US-04-21-api | normal | BR-008, FR-016, FR-018, FR-050           | EPIC-03 GOAL-AC-06, 11, D-04-18             | 5   | DONE     |
| [US-04-03-api](US-04-03-api/story.md)            | api   | Tell whether a Goal can take a Contribution on a date           | —            | normal | BR-014, BR-010, BR-011, NFR-002          | CON-AC-13…16, 26, D-03-05                   | 5   | DONE     |
| [US-04-04-api](US-04-04-api/story.md)            | api   | Create a Contribution                                           | —            | high   | FR-022, BR-012…015, NFR-002              | CON-AC-01, 02, 04, 05, 07, 08, 12…17, 40…41 | 4   | DONE     |
| [US-04-16-api](US-04-16-api/story.md)            | api   | Repeat a Contribution create without a duplicate                | —            | normal | FR-022, NFR-002, NFR-003                 | CON-AC-40, epic §11, D-04-12                | 3   | DONE     |
| [US-04-05-api](US-04-05-api/story.md)            | api   | List Contributions with filters                                 | —            | normal | FR-023, BR-015, NFR-002                  | CON-AC-18, 33…35, 40, D-04-02, D-04-06      | 5   | DONE     |
| [US-04-06-api](US-04-06-api/story.md)            | api   | Total the Contributions that match the filters                  | —            | normal | FR-022, FR-023, BR-012, NFR-002          | CON-AC-09, 30, 35, D-04-04, D-04-13         | 4   | DONE     |
| [US-04-05-web](US-04-05-web/story.md)            | web   | Contributions List page                                         | US-04-05-api | normal | FR-023, NFR-005, NFR-006                 | CON-AC-18, 33, 34, 39, 42, CF-08            | 5   | DONE     |
| [US-04-09-web](US-04-09-web/story.md)            | web   | Filter the Contributions List through the URL                   | US-04-05-api | normal | FR-023, NFR-005, NFR-006                 | CON-AC-35…39, 42, D-04-02, D-03-48          | 5   | DONE     |
| [US-04-06-web](US-04-06-web/story.md)            | web   | Show the range and total time of the list                       | US-04-06-api | normal | FR-023, BR-032                           | CON-AC-30, 35, D15, D-04-04                 | 4   | DONE     |
| [US-04-04-web](US-04-04-web/story.md)            | web   | Add a Contribution from the Contributions List                  | US-04-16-api | normal | FR-022, FR-049…051, BR-012, NFR-006      | CON-AC-01…07, 10…14, 17, CF-01, CF-06       | 5   | DONE     |
| [US-04-19-web](US-04-19-web/story.md)            | web   | Say when an added Contribution is outside the list              | US-04-02-api | normal | FR-022, FR-049, NFR-005                  | CON-AC-11, D-04-09                          | 4   | DONE     |
| [US-04-10-web](US-04-10-web/story.md)            | web   | Warn when a day's total exceeds 24 hours                        | US-04-06-api | normal | FR-022, BR-012                           | CON-AC-09                                   | 3   | DONE     |
| [US-04-11-web](US-04-11-web/story.md)            | web   | Show a Goal's Contributions on Goal Details                     | US-04-06-api | normal | FR-022, FR-023, NFR-005                  | CON-AC-15, 16, 33, CF-02, D-04-04           | 4   | DONE     |
| [US-04-12-web](US-04-12-web/story.md)            | web   | Add a Contribution from Goal Details                            | US-04-16-api | normal | FR-022, FR-049, FR-050, NFR-006          | CON-AC-01, 11, 15, 16, CF-02                | 4   | DONE     |
| [US-04-07-api](US-04-07-api/story.md)            | api   | Edit a Contribution                                             | —            | normal | FR-024, BR-012…015, NFR-002, NFR-003     | CON-AC-04, 05, 07, 18…20, 24…26, 28, 40, 41 | 5   | DONE     |
| [US-04-07-web](US-04-07-web/story.md)            | web   | Edit a Contribution from the list                               | US-04-07-api | normal | FR-024, FR-050, FR-051, NFR-006          | CON-AC-18, 20, 23…26, 32, CF-04             | 5   | DONE     |
| [US-04-13-web](US-04-13-web/story.md)            | web   | Show cross-week and conflict states in Edit Contribution        | US-04-07-api | normal | FR-024, NFR-003, NFR-005                 | CON-AC-19, 32, CF-07, D-04-03               | 4   | DONE     |
| [US-04-18-web](US-04-18-web/story.md)            | web   | Warn when an edit makes a day's total exceed 24 hours           | US-04-06-api | normal | FR-022, FR-024, BR-012                   | CON-AC-09, D-04-13                          | 3   | DONE     |
| [US-04-08-api](US-04-08-api/story.md)            | api   | Delete a Contribution                                           | —            | normal | FR-025, BR-009, BR-011, BR-015, NFR-003  | CON-AC-18, 26, 30, 40, 41, D-04-12          | 4   | DONE     |
| [US-04-17-api](US-04-17-api/story.md)            | api   | Keep Goal and Project lifecycle apart from Contributions        | —            | normal | BR-009, BR-011, BR-016                   | CON-AC-31, D-02-04, D-03-05, GOAL-AC-36     | 3   | DONE     |
| [US-04-08-web](US-04-08-web/story.md)            | web   | Delete a Contribution from the list                             | US-04-08-api | normal | FR-025, FR-049, NFR-005, NFR-006         | CON-AC-18, 26, 29, 30, 32, CF-05            | 5   | DONE     |
| [US-04-14-web](US-04-14-web/story.md)            | web   | Restore a Goal or Project from a Contribution row               | US-04-05-api | normal | FR-015, FR-020, FR-049, BR-011           | CON-AC-26…28                                | 4   | DONE     |
| [US-04-15-ops](US-04-15-ops/story.md)            | ops   | Verify the Contributions screens by keyboard                    | US-04-14-web | normal | NFR-005, NFR-006, FR-050, FR-051         | D-04-11, D-03-02, D-03-48, D-03-50          | 4   | DONE     |
| [US-00-27-web](../epic-00/US-00-27-web/story.md) | web   | Give each shared UI component its own folder                    | —            | normal | NFR-005                                  | D-04-35, D-04-36                            | 4   | DONE     |
| [US-04-22-web](US-04-22-web/story.md)            | web   | Give each Contributions component its own folder                | US-00-27-web | normal | NFR-005                                  | D-04-35, D-04-36, EPIC_REVIEW F4            | 4   | DONE     |
| [US-04-23-web](US-04-23-web/story.md)            | web   | Choose a Project to narrow the Goals in Add Contribution        | US-04-22-web | normal | FR-022, FR-050, FR-051, NFR-006          | CON-AC-01, 02, CF-01, D-04-32, D-04-33      | 5   | DONE     |
| [US-04-24-web](US-04-24-web/story.md)            | web   | Show the Project read-only in Edit and in Add from Goal Details | US-04-23-web | normal | FR-022, FR-024, NFR-005, NFR-006         | CON-AC-23, 24, CF-02, CF-04, D-04-32        | 3   | DONE     |
| [US-04-25-web](US-04-25-web/story.md)            | web   | Preset the Project filter from Goal Details                     | US-04-22-web | normal | FR-023, NFR-005                          | CON-AC-35…38, D-04-34, D-04-04              | 4   | DONE     |
| [US-00-28-web](../epic-00/US-00-28-web/story.md) | web   | Give each layout and i18n component its own folder              | US-00-27-web | normal | NFR-005                                  | D-04-35, D-04-36                            | 4   | DROPPED  |
| [US-00-32-web](../epic-00/US-00-32-web/story.md) | web   | Give each layout, i18n and provider component its own folder    | US-00-27-web | normal | NFR-005                                  | D-04-35, D-04-36, D-04-38                   | 4   | DONE     |
| [US-00-29-web](../epic-00/US-00-29-web/story.md) | web   | Give each Auth component its own folder                         | US-00-27-web | normal | NFR-005                                  | D-04-35, D-04-36                            | 4   | DONE     |
| [US-00-30-web](../epic-00/US-00-30-web/story.md) | web   | Give each Projects component its own folder                     | US-00-27-web | normal | NFR-005                                  | D-04-35, D-04-36                            | 4   | DONE     |
| [US-00-31-web](../epic-00/US-00-31-web/story.md) | web   | Give each Goals component its own folder                        | US-00-27-web | normal | NFR-005                                  | D-04-35, D-04-36                            | 4   | DONE     |
| [US-04-26-ops](US-04-26-ops/story.md)            | ops   | Re-run the keyboard rows of the new Project fields              | US-04-25-web | normal | NFR-005, NFR-006, FR-050, FR-051         | D-04-11, D-04-32, D-04-34, D-04-36          | 4   | DONE     |
| [US-00-33-web](../epic-00/US-00-33-web/story.md) | web   | Move the shared style and helper files out of components/ui     | US-00-27-web | normal | NFR-005                                  | D-04-46, D-04-37, D-04-38                   | 4   | DONE     |

- **Dropped.** US-00-28-web (2026-12-11, v12 amendment): the owner widened its scope to
  `src/providers` (D-04-38); a `READY` story is never rewritten, so US-00-32-web replaces it.
- **Order.** Foundation first (D-04-01): the `deleteExpired` fix stands alone; Clear-filters focus
  (US-00-24-web) and the DatePicker (US-00-25-web) before the Contributions filters and forms that
  follow them; the paged-list hook (US-00-26-web, D-04-07) before the Contributions List. The
  DatePicker takes today from the api (D-04-16), so `weeks` (US-04-01-api), today (US-04-02-api)
  and its BFF read (US-04-20-web) come before it; the other foundation web stories call no new
  endpoint (`depends_on: null`). The Goal Deadline pair (US-04-21-api, then US-04-21-web, D-04-18)
  follows the delivered DatePicker and comes before the keyboard pass (US-04-15-ops), which
  re-runs the Deadline rows.
- **Api before web.** `weeks` (US-04-01-api) before every mutation; today and the week of a date
  (US-04-02-api) before the BFF today read (US-04-20-web) and the DatePicker (D-04-16); the Goal
  eligibility contract (US-04-03-api) before Create; the repeated
  create (US-04-16-api) right after Create (D-04-12); Create, List and Totals before the first
  screens, so the list has data. Edit and Delete api come right before their web stories and
  reuse Create's internal lock-check-write function (D-04-12); the lifecycle-independence checks
  (US-04-17-api) follow Delete, as they need all three mutations.
- **Web.** The list page, then its filters and the range line, then Add (list, then the status line
  for an entry outside the list, then warning, then Goal Details), then Edit (dialog, then cross-week and conflict states, then the daily-total warning,
  D-04-13), then Delete, then Restore from a row; the keyboard pass last, before
  `EPIC_REVIEW` (D-04-11).
- **v11 amendment (D-04-35, D-04-36).** The folder rule first (US-00-27-web, `components/ui`; it
  promotes the rule), then the Contributions folders (US-04-22-web, with F4) so the Project
  stories are written in the new layout; then Add's Project select (US-04-23-web), the read-only
  Project of Edit and Goal Details Add (US-04-24-web, on the field the select introduces) and the
  preset Project filter (US-04-25-web); then the other areas (US-00-32-web, which replaces
  US-00-28-web and adds `src/providers` (v12, D-04-38), and US-00-29…31-web, each only on
  US-00-27-web, in any order); the keyboard re-run (US-04-26-ops) last, so it sees the final
  layout.
- **v13 amendment (D-04-46).** US-00-33-web moves the shared style files of `components/ui` to
  `src/styles` and `fieldLabelId` to `src/lib/utils`; no story depends on it, so it comes last.
  It changes no behaviour, so the keyboard pass is not re-run.
- **`depends_on`** names the one api story whose contract the web story calls first, with one
  exception by the owner's decision D-04-16: US-00-25-web names the web story US-04-20-web, whose
  BFF today read it uses. Every later web story that needs today reuses that route. The others
  it reads are earlier in the order and named in its Notes: Create (US-04-04-api) for
  US-04-04-web and US-04-12-web, which depend on US-04-16-api for the repeat; today and weeks
  (US-04-02-api) for US-04-04, 06, 09, 11, 13-web, and the `depends_on` of US-04-19-web; totals (US-04-06-api) for US-04-04-web's refresh; the list
  (US-04-05-api) for US-04-11-web; Edit (US-04-07-api) and the Edit dialog (US-04-07-web) for
  US-04-18-web. US-04-10-web, US-04-12-web and US-04-19-web extend the dialog of US-04-04-web (US-04-19-web
  its success on the list, with the filters of US-04-09-web); US-04-13-web and
  US-04-18-web extend the Edit dialog of US-04-07-web.
- **Row actions arrive with their stories:** the list starts without actions (US-04-05-web);
  Add, Edit, Delete and Restore are added by US-04-04, 07, 08 and 14-web.
- **First implementations** (each later story reuses them):

  | Rule                                                                        | First story  | Promotes at its HUMAN_ACCEPTANCE                                                           |
  | --------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------ |
  | Focus after Clear filters (D-03-48)                                         | US-00-24-web | web pattern 04; design README → Filters                                                    |
  | Shared `DatePicker` (D-03-50)                                               | US-00-25-web | pattern 10a; design README → Dates                                                         |
  | Shared paged-list hook (D-04-07)                                            | US-00-26-web | web pattern 04 or 06                                                                       |
  | Week rows, finalized state, lock order (ADR-014)                            | US-04-01-api | api-patterns §1, §4 Week row; module map                                                   |
  | `requestId` for creates without a natural key (ADR-016 §3)                  | US-04-16-api | api-patterns §4 Repeated mutations; web pattern 07                                         |
  | Form dialog + unsaved-changes guard on a dialog (FR-050 D35)                | US-04-04-web | web patterns 03 / 10a                                                                      |
  | Filled `destructive` button variant (D-04-05)                               | US-04-08-web | web pattern 9a                                                                             |
  | One folder per component, index file = component (D-04-35)                  | US-00-27-web | web pattern 08; `apps/web/AGENTS.md` structure tree                                        |
  | The folder rule in `src/providers` (D-04-38)                                | US-00-32-web | web pattern 08; `providers/` line of the tree                                              |
  | Shared style `.ts` in `src/styles`, `fieldLabelId` in `lib/utils` (D-04-46) | US-00-33-web | web patterns 08, 09, 09a, 10a; `styles/` line and Styles paragraph of `apps/web/AGENTS.md` |

- **Reused, not reinvented:** ADR-011 helper and codes; ADR-012 `version` and the `stale_write`
  banner of Edit Goal (`use-stale-edit`); ADR-013 envelope, cursor codec and Load More (D-03-39,
  D-03-44); ADR-016 §5, §6; ADR-019 TanStack list with D-03-41, D-03-42; ADR-020 date, range,
  duration and plurals; the shared `Select` (D-03-46); the leave guard (D-02-23…25); error-only
  toasts (D-02-22); `projects` `lockOfChild` and `summariesOf`; the Goal lifecycle history.
- **Justified size exceptions** are stated in the Notes of US-00-25-web (one primitive and its two
  callers), US-00-26-web (one shared hook and its two callers), US-04-04-web (one dialog with all
  its states), US-04-11-web and US-04-12-web (the Goal Details page in `goals` composes a section
  of `contributions`), and the folder moves US-00-27-web, US-00-29…32-web and US-04-22-web (every file of one
  area moved with its import rewrites, no behaviour change; Git shows renames), and the file
  moves of US-00-33-web (four files and their importers, as those).

## Coverage

| Epic AC   | Covered by                                          | Note                                                                     |
| --------- | --------------------------------------------------- | ------------------------------------------------------------------------ |
| CON-AC-01 | US-04-04-api, US-04-04-web, US-04-12-web            |                                                                          |
| CON-AC-02 | US-04-04-api, US-04-04-web                          | shared vectors (ADR-004)                                                 |
| CON-AC-03 | US-04-04-web                                        | Hours/Minutes are UI; the api takes `durationMinutes` (epic §2)          |
| CON-AC-04 | US-04-04-api, US-04-07-api, US-04-04-web            | shared vectors                                                           |
| CON-AC-05 | US-04-04-api, US-04-07-api, US-04-04-web            | shared vectors                                                           |
| CON-AC-06 | US-04-02-api, US-04-20-web, US-04-04-web            | today from the server through the BFF (ADR-014 → Web)                    |
| CON-AC-07 | US-04-04-api, 07-api, US-04-20-web, US-04-04-web    | DatePicker has no day after today; the api refuses too                   |
| CON-AC-08 | US-04-04-api                                        |                                                                          |
| CON-AC-09 | US-04-06-api, US-04-10-web, US-04-18-web            | Add and Edit; Edit leaves the stored entry out of the day (D-04-13)      |
| CON-AC-10 | US-04-04-web                                        |                                                                          |
| CON-AC-11 | US-04-04-web, US-04-19-web, US-04-12-web            | no notification; inline status when outside the list (D-04-09)           |
| CON-AC-12 | US-04-01-api, US-04-04-api, US-04-04-web            | finalized weeks seeded until EPIC-08 (D-04-10)                           |
| CON-AC-13 | US-04-03-api, US-04-04-api                          |                                                                          |
| CON-AC-14 | US-04-03-api, US-04-04-api, US-04-04-web            | Goal history only (D23, Q-04-1)                                          |
| CON-AC-15 | US-04-03-api, US-04-04-api, US-04-11/12-web         | Goal Details: muted line, no Add                                         |
| CON-AC-16 | US-04-03-api, US-04-04-api, US-04-12-web            |                                                                          |
| CON-AC-17 | US-04-01-api, US-04-04-api, US-04-04-web            | seeded (D-04-10)                                                         |
| CON-AC-18 | US-04-05-api, 07-api, 08-api, 05-web, 07/08-web     | Finalized badge, no actions; the api refuses                             |
| CON-AC-19 | US-04-07-api, US-04-13-web                          | status line names both weeks (US-04-02-api)                              |
| CON-AC-20 | US-04-07-api, US-04-07-web                          | atomic: the whole edit refused                                           |
| CON-AC-21 | US-04-01-api                                        | second timezone entry written by the test (D-03-33, D-04-10)             |
| CON-AC-22 | US-04-01-api; **deferred** part                     | the change itself: EPIC-09 (D-04-10)                                     |
| CON-AC-23 | US-04-07-web                                        |                                                                          |
| CON-AC-24 | US-04-07-api, US-04-07-web                          |                                                                          |
| CON-AC-25 | US-04-07-api, US-04-07-web                          | Completed Goal allowed (D24, Q-04-2)                                     |
| CON-AC-26 | US-04-03-api, 07-api, 08-api, 07/08/14-web          |                                                                          |
| CON-AC-27 | US-04-14-web                                        | order enforced by the delivered Restore Goal (BR-011, EPIC-03)           |
| CON-AC-28 | US-04-07-api, US-04-14-web                          |                                                                          |
| CON-AC-29 | US-04-08-web                                        | copy names Progress (epic §6)                                            |
| CON-AC-30 | US-04-08-api, US-04-06-api, 06-web, 08-web          | totals computed on read                                                  |
| CON-AC-31 | US-04-17-api; **deferred** part                     | progress and Goal `version` unchanged here; Progress Events → EPIC-05    |
| CON-AC-32 | US-04-07-web, US-04-13-web, US-04-08-web            |                                                                          |
| CON-AC-33 | US-04-05-api, US-04-05-web, US-04-11-web            |                                                                          |
| CON-AC-34 | US-04-05-api, US-04-05-web                          | then ID descending (ADR-013)                                             |
| CON-AC-35 | US-04-05-api, US-04-06-api, US-04-09-web            |                                                                          |
| CON-AC-36 | US-04-09-web                                        |                                                                          |
| CON-AC-37 | US-04-09-web                                        |                                                                          |
| CON-AC-38 | US-04-09-web                                        | focus to the first filter (D-03-48)                                      |
| CON-AC-39 | US-04-05-web, US-04-09-web                          | TanStack list (ADR-019)                                                  |
| CON-AC-40 | every api story                                     |                                                                          |
| CON-AC-41 | US-04-01-api, US-04-04/07/08-api; **deferred** part | race proven with a concurrent lock; through Finalize → EPIC-08 (D-04-10) |
| CON-AC-42 | US-04-05-web, US-04-09-web                          |                                                                          |

Requirements outside §8 that need a home:

| Requirement                                                           | Covered by                                                   | Note                                |
| --------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------- |
| Epic §11 Week contract prerequisite (ADR-014)                         | US-04-01-api, US-04-02-api, US-04-20-web                     | D-03-03, D-04-08, D-04-16           |
| Epic §11 repeated save (`requestId`, NFR-003 D30)                     | US-04-16-api, US-04-04-web, US-04-12-web                     | ADR-016 §3, D-04-12                 |
| Epic §11 Goal lifecycle history from the Goals contract               | US-04-03-api                                                 | D-03-05                             |
| Epic §11 `version`, stale edit (ADR-012)                              | US-04-07-api, US-04-13-web                                   | D-04-03                             |
| BR-008 / EPIC-03 GOAL-AC-06 Deadline not before today                 | US-04-21-api, US-04-21-web                                   | owner change 2026-12-08, D-04-18    |
| Project select in Add; read-only Project in Edit and Goal Details Add | US-04-23-web, US-04-24-web, US-04-26-ops                     | owner, 2026-12-11, D-04-32, D-04-33 |
| Project filter preset from Goal Details                               | US-04-25-web, US-04-26-ops                                   | owner, 2026-12-11, D-04-34          |
| One folder per component in `apps/web`                                | US-00-27-web, US-04-22-web, US-00-29…32-web                  | owner, 2026-12-11, D-04-35          |
| The folder rule in `src/providers`                                    | US-00-32-web                                                 | owner, 2026-12-11, D-04-38          |
| Flat non-component files out of `components/ui`                       | US-00-33-web                                                 | owner, 2026-12-12, D-04-46          |
| Epic review F4 (one `isDateShape`)                                    | US-04-22-web                                                 | D-04-36                             |
| Epic §9 desktop states 1–16                                           | US-04-05, 09, 06, 04, 19, 10, 11, 12, 07, 13, 18, 08, 14-web | each story names its mockup states  |
| FR-050 dialog forms (D35), FR-051 Enter                               | US-04-04-web (first), 07-web, 12-web                         |                                     |
| FR-049 no success notification                                        | US-04-04, 19, 07, 08, 12, 14-web                             | D-02-22, D-04-09                    |
| NFR-005 tables, dialogs; keyboard pass                                | every web story; US-04-15-ops                                | D-04-11                             |
| NFR-006 / D33 Add Contribution at 320 px                              | US-04-04-web, US-04-12-web, US-04-15-ops                     | manual check at acceptance          |
| Localization gate (BR-032, FR-044)                                    | every web story                                              | `en` + `uk` in the same change      |

### Carried over

| Decision         | From    | What this backlog does                                                                                                                                               |
| ---------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-02-02          | EPIC-02 | archived Project blocks create/edit/delete → US-04-03-api, 04, 07, 08-api; the archive race (§13.7) is settled by US-04-03-api (Goal and Project locked for sharing) |
| D-02-04          | EPIC-02 | Project operations never change Contributions → US-04-17-api AC-3                                                                                                    |
| D-02-22          | EPIC-02 | no success toast on Contribution save, Restore → US-04-04, 07, 08, 12, 14-web                                                                                        |
| D-03-03          | EPIC-03 | week rows, finalized state, lock, other operations of ADR-014 → US-04-01-api, US-04-02-api                                                                           |
| D-03-05          | EPIC-03 | Contributions blocked for Completed/Archived Goal or Project and the eligibility contract → US-04-03-api, 04-api; GOAL-AC-36 → US-04-17-api AC-2                     |
| D-03-33          | EPIC-03 | instant at a timezone switch → US-04-01-api, US-04-02-api (inherited, tested with two entries)                                                                       |
| D-03-39          | EPIC-03 | Load More reused (25 rows) → US-04-05-web; shared hook → US-00-26-web (D-04-07)                                                                                      |
| D-03-41, D-03-42 | EPIC-03 | ended session in a `GET`, no retry, no focus refetch → US-00-26-web, US-04-05-web                                                                                    |
| D-03-48          | EPIC-03 | US-00-24-web; the Contributions filters follow it (US-04-09-web AC-4); runbook GL-6 → US-04-15-ops                                                                   |
| D-03-49          | EPIC-03 | US-00-23-api                                                                                                                                                         |
| D-03-50          | EPIC-03 | US-00-25-web (supersedes D-03-19); every Contributions date field uses it; Goal-form rows → US-04-15-ops                                                             |

Not received here: EPIC-01 hands nothing to EPIC-04. **Handed off by this backlog:** D-04-10 →
EPIC-05, EPIC-08, EPIC-09; D-04-14 → EPIC-09 (§10 item 6, the week boundary after a timezone
change); D-04-17 → EPIC-09 (a week before the first timezone entry takes the earliest entry's
timezone); D-04-11 → EPIC-11 (row CA-6, Ctrl+Enter in Firefox, with F-6 under D-03-47).

## Open questions

Nothing blocks slicing.

- **Project fields not in the epic or the mockups (D-04-32, D-04-34):** epic §6 Create and Edit
  dialog, CF-01, CF-02 and the design README → EPIC-04 → Form dialog and From Goal Details, with
  mockups 06, 07 and 10, have neither the Project select, the read-only Project nor the preset
  Project filter. Answered 2026-12-12: the design README → EPIC-04 states that D-04-32, D-04-33,
  D-04-34, D-04-41, D-04-42 and D-04-43 stand in for them until they are redrawn.
- **Placements of the v11 amendment:** D-04-33 (what the Project select offers) and D-04-36
  (one story per area, F4 in US-04-22-web, the keyboard re-run US-04-26-ops); the owner did not
  object and the stories are delivered.
- **ADR-021 (Proposed):** real-browser checks for web stories; its foundation ops story is not
  sliced until the owner accepts the ADR. The new web stories keep manual checks at acceptance.
- **Placements proposed at this gate:** D-04-07 (shared hook as a foundation story), D-04-08
  (`weeks` completion, today/week read, eligibility contract as separate api stories), D-04-11
  (one keyboard pass with the re-run of GL-6 and the Deadline rows); the owner did not object and
  they stay as proposed. The risk reading is settled by D-04-12.
- **Goal choices of the Add dialog:** read from the delivered Goals list (Active, not archived),
  leaving out Goals of an archived Project by the item's `project.archived`; no new endpoint is
  proposed. If SPECIFICATION finds that read insufficient, a backlog amend adds a `goals` api
  story.
- **Today for the Goal Deadline (D-04-18, confirmed by the owner on 2026-12-12):** BR-008 says "profile timezone";
  the stories read it as the api's today (US-04-02-api), the timezone of the current week, as
  Overdue (FR-021) already does and D-04-14 settled for BR-013, so the server check and the
  DatePicker's first day agree. The two differ only between a timezone change and the end of that
  week (BR-018). Does not block slicing.
- **PRD drift:** none found (PRD §7 CT-01…CT-11 and §15 Contributions match the BRD and the epic).
- Design README → EPIC-04 has the `**Reference: the HTML mockups**` line (approved 2026-12-07).

## Amendment (v13)

- **Added (`PROPOSED`, `risk: normal`):** US-00-33-web — `field-surface.ts`,
  `popover-surface.ts` and `button-variants.ts` move to `src/styles/`, `field-label-id.ts` to
  `src/lib/utils/`; `toast-pause-context.ts` stays flat in `components/ui`; no behaviour change.
  `depends_on` US-00-27-web, which placed these files (D-04-37).
- **Drop on approval:** none.
- **ID:** `US-00-33` is the next free foundation ID in every backlog and in Git history.
- **Decisions:** D-04-46 added (owner's words); D-04-37 gains an **Amended** line naming D-04-46
  and US-00-33-web; `decisions.md` v36.
- **Promotion wider than the comment names:** besides web patterns 08 and 09, the old paths are
  named in 09a (Button row), 10a (`fieldSurface`) and `apps/web/AGENTS.md` (`styles/` line, Styles
  paragraph); the promotion row lists them all, for the owner to confirm at HUMAN_ACCEPTANCE.
- **Unchanged:** every other story, its status and order; no api, ops or epic AC coverage change.

## Feedback addressed

| Point (owner, 2026-12-12, HUMAN_EPIC_ACCEPTANCE)                                   | What changed                                                                                                              |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| One foundation web story: move the flat non-component files out of `components/ui` | US-00-33-web added (`PROPOSED`), last in the order; coverage row and promotion row added                                  |
| (1) Styles to `src/styles/` as `.ts`, only import paths change                     | US-00-33-web AC-1, AC-4                                                                                                   |
| (2) `fieldLabelId` to `src/lib/utils/`                                             | US-00-33-web AC-2                                                                                                         |
| (3) `toast-pause-context.ts` stays flat (D-04-38)                                  | US-00-33-web AC-3                                                                                                         |
| No behaviour change                                                                | US-00-33-web AC-4; no keyboard re-run                                                                                     |
| Amends D-04-37 and the lines of web patterns 08, 09                                | D-04-46; D-04-37 **Amended** line; promotion row (with 09a, 10a, `apps/web/AGENTS.md`)                                    |
| F17 (backlog version not bumped)                                                   | Fixed: this file is `version: 13` with a new `updated_at`                                                                 |
| Inputs                                                                             | design README, `apps/web/AGENTS.md`, `web-patterns.md` re-pinned at their last commits (diffs read); other pins unchanged |
