---
artifact_type: backlog
epic: EPIC-03
version: 9
status: APPROVED
updated_at: 2026-12-07T15:52:49Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 4acc679544fe }
  - { path: docs/product/archipelago-business-requirements.md, commit: 93566ea252bc }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: 5055a55519c8 }
  - { path: docs/design/README.md, commit: 2c0112f21d41 }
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
  - { path: docs/adr/ADR-012-optimistic-concurrency.md, commit: 9fd29f1103f7 }
  - { path: docs/adr/ADR-013-pagination.md, commit: 4acc679544fe }
  - { path: docs/adr/ADR-014-weeks-module.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-015-unique-name-comparison.md, commit: 96d4ee834c4d }
  - { path: docs/adr/ADR-016-idempotent-mutations.md, commit: 9fd29f1103f7 }
  - { path: docs/adr/ADR-017-date-library.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-018-name-ordering.md, commit: 17d13e09a788 }
  - { path: docs/adr/ADR-019-list-reads.md, commit: 4acc679544fe }
  - { path: docs/adr/ADR-020-locale-aware-formatting.md, commit: d9920eda5a3f }
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/api/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/api/docs/api-patterns.md, commit: 63841d71728f }
  - { path: docs/architecture/module-map.md, commit: 03e7e57b7fca }
  - { path: apps/web/AGENTS.md, commit: 6713c3d23d6b }
  - { path: apps/web/docs/web-patterns.md, commit: 8bf84095236b }
  - { path: infra/AGENTS.md, commit: ab7923dc1e19 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
  - { path: docs/stories/epic-02/decisions.md, version: 24 }
  - { path: docs/stories/epic-02/backlog.md, version: 7 }
  - { path: docs/stories/epic-02/epic-review.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/review.md, version: 7 }
  - { path: docs/stories/epic-00/US-00-18-ops/implementation.md, version: 11 }
feedback:
  - {
      at: 2026-11-29T19:14:56Z,
      from: owner,
      comment: 'Owner decisions of 2026-11-28 and 2026-11-29, sliced as US-00 foundation stories at the start of the epic: (1) header menus on one @radix-ui/react-dropdown-menu primitive, profile menu moved, languages menu 320–359 px, arrow keys, plus the 360–374 px header gap; (2) 320 px pass over the EPIC-01/02 pages; (3) Enter in create and edit forms, applied to the Project forms; (4) semantic Projects table; (5) dialog focus tests for Archive Project and Unsaved Changes (may be folded); (6) ops keyboard-only pass in Chrome, Safari, Firefox, Goal screens added before the epic review, no Playwright; (7) Edit Project BFF int spec on mocked fetch (EPIC-02 epic-review F3). EPIC-01 auth keyboard changes stay in EPIC-10.',
    }
  - {
      at: 2026-12-02T09:17:28Z,
      from: owner,
      comment: 'Amend: add one web foundation story before US-00-18-ops — soften the focus ring of clickable elements: ring 2px, offset 1px (was 2px), --ring #cf6a36 muted orange (was #c2410c); only the focus-ring utility for buttons and links, the field-focus border of inputs stays; keep 3:1 contrast of the ring on every surface (09a, theme.spec.ts); update 09a and the mockups shared copy of the class strings. US-00-18-ops (READY, story.md v4, not rewritten except depends_on) depends on the new story so the keyboard pass checks the final ring.',
    }
  - {
      at: 2026-12-02T09:43:03Z,
      from: HUMAN_BACKLOG_APPROVAL,
      key: STALE_INPUT,
      comment: 'docs/design/README.md, docs/architecture/module-map.md, apps/web/docs/web-patterns.md changed since the pinned commits; re-read and re-pin every input.',
    }
  - {
      at: 2026-12-02T20:35:53Z,
      from: owner,
      comment: 'Amend: add one web foundation story: after a locale switch the focus returns to the languages menu button (M-4, M-5), stays on the chosen EN / УКР toggle option (M-9) and on the toggle after Discard (D-7c), D-03-10; first step is to find the cause (likely use-locale-toggle.ts, not established). Promote P3 (D-03-10 to 09a-interactive-elements.md and the design README) at its acceptance. Source: US-00-18-ops review.md R1, implementation.md Not met.',
    }
  - {
      at: 2026-12-05T20:14:25Z,
      from: owner,
      comment: 'Add two web stories. (1) Create Goal with a Project in the URL: when Create Goal is opened with ?projectId= (from the Project Details button or by loading goals/create?projectId= directly), the Project is preselected and locked: it is shown as text, the same way Edit Goal shows the Project, and cannot be changed. This replaces "preselected and changeable" (GOAL-AC-10; runbook rows GF-1 and GP-2 change and are re-run). (2) Select keyboard behaviour: correct the keyboard behaviour of the selects in general (the Project select in Create Goal and the Status, Project and Priority filters on the Goals List). Today Enter on the Project select submits the Create Goal form in Chrome, Firefox and Safari, and the selects open only with Arrow Up / Arrow Down and Space. Enter on a closed select opens its list and never submits the form. This changes the README Forms rule that leaves Enter on a select to the browser, and runbook row GF-7 goes back to "does not submit" and is re-run.',
    }
  - {
      at: 2026-12-05T20:34:46Z,
      from: owner,
      comment: "Add a separate story for Load More. Scope: both the Projects List and the Goals List. Page size: 50 rows, then a Load More control. This follows ADR-013 (Unpaged lists: 'If a Workspace outgrows this, the list gets a page size in its epic; the API does not change') and ADR-019 (Outgrowing a gate: the list moves to TanStack Query in that story). No virtualization and no infinite scroll.",
    }
  - {
      at: 2026-12-05T20:43:11Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Split US-03-16-web into two stories: the first delivers Load More (50 rows) and the whole TanStack list mechanic on the Goals List (the first TanStack list: ADR-019 open details settled at its clarification); the second repeats it on the Projects List and depends on the first. Risk high is confirmed for the first.',
    }
  - {
      at: 2026-12-05T20:49:59Z,
      from: HUMAN_BACKLOG_APPROVAL,
      comment: 'Docs and mockups updated: cite PRJ-BR-026, PRJ-AC-046, GOAL-AC-45, the ADR-013/019 amendments and the Load More states of mockups 01 and 17',
    }
  - { at: 2026-12-07T15:49:55Z, from: EPIC_REVIEW, key: backlog_gap }
---

# EPIC-03 Goals Management — Backlog

36 stories: 9 foundation (`US-00`, folder `epic-00/`) and 27 epic stories; 9 `api`, 23 `web`,
4 `ops`. 3 `risk: high` (US-03-01-api Create a Goal: new module plus a `projects` contract
method; US-03-11-api first slice of `weeks`: registration workflow, data backfill, new
dependency; US-03-16-web first TanStack list, which settles how a BFF `GET` reports an ended
session, confirmed by the owner), 33 `normal`. Two stories are `PROPOSED` by this amend
(EPIC_REVIEW F1, D-03-40): a non-native select that opens on Enter in every browser
(US-03-18-web), then the keyboard re-run of the rows it changes (US-03-19-ops); see Amendment
below. The other 34 are `DONE`. The foundation stories came first (owner, D-03-01), so every
Goal screen is built on the menus, the Enter behaviour, the semantic table and the dialog rules.
Deferred: what Goal states do to Contributions, Progress updates, Weekly Focus and finalized
history (D-03-05, owned by EPIC-04, 05, 06, 08). No product question is `OPEN`.

## Stories

| ID                                               | Layer | Title                                                        | Depends on   | Risk   | BRD refs                         | Epic refs                                                         | ACs | Status   |
| ------------------------------------------------ | ----- | ------------------------------------------------------------ | ------------ | ------ | -------------------------------- | ----------------------------------------------------------------- | --- | -------- |
| [US-00-13-web](../epic-00/US-00-13-web/story.md) | web   | Build the header menus on one menu-button primitive          | —            | normal | FR-045, FR-050, NFR-005, NFR-006 | D-03-01                                                           | 5   | DONE     |
| [US-00-14-web](../epic-00/US-00-14-web/story.md) | web   | Move the focus with Enter in create and edit forms           | —            | normal | FR-051, NFR-005                  | D-03-01                                                           | 5   | DONE     |
| [US-00-15-web](../epic-00/US-00-15-web/story.md) | web   | Make the Projects table semantic and test the dialog focus   | —            | normal | NFR-005                          | D-03-01                                                           | 5   | DONE     |
| [US-00-16-web](../epic-00/US-00-16-web/story.md) | web   | Fit the delivered pages at 320 px                            | —            | normal | NFR-006, FR-044                  | D-03-01                                                           | 5   | DONE     |
| [US-00-17-web](../epic-00/US-00-17-web/story.md) | web   | Run the Edit Project BFF integration test on a mocked fetch  | —            | normal | FR-014                           | D-03-01, EPIC-02 epic-review F3                                   | 3   | DONE     |
| [US-00-19-web](../epic-00/US-00-19-web/story.md) | web   | Soften the focus ring of buttons and links                   | —            | normal | NFR-005, NFR-007                 | D-03-01, D-03-11                                                  | 5   | DONE     |
| [US-00-18-ops](../epic-00/US-00-18-ops/story.md) | ops   | Verify the EPIC-02 screens and header menus by keyboard      | US-00-19-web | normal | NFR-005                          | D-03-01, D-03-02                                                  | 5   | DONE     |
| [US-00-20-web](../epic-00/US-00-20-web/story.md) | web   | Keep the focus on the language control after a locale switch | —            | normal | NFR-005, FR-045, FR-050          | D-03-01, D-03-10                                                  | 5   | DONE     |
| [US-03-01-api](US-03-01-api/story.md)            | api   | Create a Goal                                                | —            | high   | FR-016, BR-008, NFR-002, NFR-003 | GOAL-AC-01…07, 09, 11, 39…41, 44                                  | 5   | DONE     |
| [US-03-02-api](US-03-02-api/story.md)            | api   | Get a Goal by ID                                             | —            | normal | FR-016, BR-010, BR-011, NFR-002  | GOAL-AC-22, 37, 39                                                | 4   | DONE     |
| [US-03-02-web](US-03-02-web/story.md)            | web   | Goal Details page                                            | US-03-02-api | normal | FR-016, BR-011, NFR-005, NFR-006 | GOAL-AC-22, 29, 37, 39, 42                                        | 5   | DONE     |
| [US-03-01-web](US-03-01-web/story.md)            | web   | Create Goal page                                             | US-03-01-api | normal | FR-016, FR-050, FR-051, BR-008   | GOAL-AC-02…08, 10, 11, 41, 42, D-01-09                            | 5   | DONE     |
| [US-03-03-web](US-03-03-web/story.md)            | web   | Preselect the Project on Create Goal                         | US-03-01-api | normal | FR-016, BR-011, NFR-002          | GOAL-AC-10, 42, 44                                                | 5   | DONE     |
| [US-03-04-api](US-03-04-api/story.md)            | api   | List Goals with filters                                      | —            | high   | FR-017, NFR-002                  | GOAL-AC-12…15, 18, 39                                             | 5   | DONE     |
| [US-03-04-web](US-03-04-web/story.md)            | web   | Goals List page                                              | US-03-04-api | normal | FR-017, NFR-005, NFR-006         | GOAL-AC-12, 13, 19, 42                                            | 5   | DONE     |
| [US-03-05-web](US-03-05-web/story.md)            | web   | Filter the Goals List through the URL                        | US-03-04-api | normal | FR-017, NFR-005, NFR-006         | GOAL-AC-14…19, 42                                                 | 5   | DONE     |
| [US-03-06-api](US-03-06-api/story.md)            | api   | Edit a Goal                                                  | —            | normal | FR-018, BR-008, BR-011, NFR-003  | GOAL-AC-09, 20, 21, 29, 39…41                                     | 5   | DONE     |
| [US-03-06-web](US-03-06-web/story.md)            | web   | Edit Goal page                                               | US-03-06-api | normal | FR-018, FR-050, FR-051, NFR-003  | GOAL-AC-11, 20, 21, 29, 42                                        | 5   | DONE     |
| [US-03-07-api](US-03-07-api/story.md)            | api   | Archive and restore a Goal                                   | —            | normal | FR-020, BR-011, NFR-003          | GOAL-AC-27, 30, 33…37, 39…41                                      | 5   | DONE     |
| [US-03-07-web](US-03-07-web/story.md)            | web   | Archive and restore on Goal Details                          | US-03-07-api | normal | FR-020, FR-049, NFR-005          | GOAL-AC-27, 28, 33, 34, 42, 43                                    | 5   | DONE     |
| [US-03-08-api](US-03-08-api/story.md)            | api   | Complete and reopen a Goal                                   | —            | normal | FR-019, BR-010, BR-011, NFR-003  | GOAL-AC-22, 23, 25, 26, 36, 39…41                                 | 5   | DONE     |
| [US-03-08-web](US-03-08-web/story.md)            | web   | Complete and reopen on Goal Details                          | US-03-08-api | normal | FR-019, FR-049, NFR-005          | GOAL-AC-23…26, 42, 43                                             | 5   | DONE     |
| [US-03-09-api](US-03-09-api/story.md)            | api   | Count the Goals of each Project                              | —            | normal | FR-013, NFR-002                  | EPIC-02 PRJ-AC-012, D-02-01, D-03-04                              | 3   | DONE     |
| [US-03-09-web](US-03-09-web/story.md)            | web   | Show the real Goals count in the Projects List               | US-03-09-api | normal | FR-013, NFR-006, BR-032          | EPIC-02 PRJ-AC-009, 012, D-02-01, D-03-04                         | 4   | DONE     |
| [US-03-10-web](US-03-10-web/story.md)            | web   | List a Project's Goals on Project Details                    | US-03-04-api | normal | FR-013, FR-016, NFR-005          | EPIC-02 PRJ-AC-013, 014, 029, GOAL-AC-10, D-02-01                 | 5   | DONE     |
| [US-03-11-api](US-03-11-api/story.md)            | api   | Start the weeks module with the timezone of each week        | —            | high   | BR-018, FR-021                   | epic §7, D-03-03                                                  | 5   | DONE     |
| [US-03-12-api](US-03-12-api/story.md)            | api   | Report a Goal as Overdue                                     | —            | normal | FR-021                           | GOAL-AC-38, D-03-03                                               | 4   | DONE     |
| [US-03-12-web](US-03-12-web/story.md)            | web   | Show Overdue on Goal Details                                 | US-03-12-api | normal | FR-021, NFR-005                  | GOAL-AC-38                                                        | 3   | DONE     |
| [US-03-13-ops](US-03-13-ops/story.md)            | ops   | Verify the Goal screens by keyboard                          | US-03-12-web | normal | NFR-005                          | D-03-01, D-03-02                                                  | 4   | DONE     |
| [US-03-14-web](US-03-14-web/story.md)            | web   | Lock the Project on Create Goal from a Project               | —            | normal | FR-016, FR-050, BR-009, NFR-002  | GOAL-AC-10, 40, 42, 44, D-03-36, D-03-38                          | 5   | DONE     |
| [US-00-21-web](../epic-00/US-00-21-web/story.md) | web   | Open a select with Enter                                     | —            | normal | FR-051, NFR-005, FR-017          | D-03-01, D-03-37, GOAL-AC-16                                      | 4   | DONE     |
| [US-03-15-ops](US-03-15-ops/story.md)            | ops   | Re-verify the locked Project and the select keys by keyboard | US-00-21-web | normal | NFR-005, FR-051                  | D-03-02, D-03-09, D-03-36, D-03-37                                | 4   | DONE     |
| [US-03-16-web](US-03-16-web/story.md)            | web   | Load the Goals List 50 rows at a time                        | —            | high   | FR-017, NFR-005, NFR-006         | GOAL-AC-12…14, 19, 42, 45, D-03-39                                | 5   | DONE     |
| [US-03-17-web](US-03-17-web/story.md)            | web   | Load the Projects List 50 rows at a time                     | US-03-16-web | normal | FR-013, NFR-005, NFR-006         | EPIC-02 PRJ-BR-026, PRJ-AC-046, 009…011, 015, GOAL-AC-42, D-03-39 | 5   | DONE     |
| [US-03-18-web](US-03-18-web/story.md)            | web   | Open every select with Enter in all three browsers           | —            | normal | FR-051, NFR-005, NFR-006, FR-017 | D-03-37, D-03-40, GOAL-AC-10, 16, 42                              | 5   | DONE     |
| [US-03-19-ops](US-03-19-ops/story.md)            | ops   | Re-verify the select keys by keyboard in all three browsers  | US-03-18-web | normal | NFR-005, FR-051                  | D-03-02, D-03-09, D-03-37, D-03-40                                | 4   | DONE     |

- **Order.** Foundation first (D-03-01): the header menus (US-00-13-web) before the 320 px pass
  (US-00-16-web), which then checks the header as built and does not change it; Enter
  (US-00-14-web) and the table/dialog story (US-00-15-web) before any Goal form, table or dialog;
  the keyboard pass (US-00-18-ops) after all of them, so it checks what the Goal screens inherit.
  US-00-17-web touches only one test and may go anywhere before US-00-18-ops. The softer focus
  ring (US-00-19-web, D-03-11) comes right before the keyboard pass, which depends on it so it
  checks the final ring. The locale-switch focus fix (US-00-20-web, D-03-10) comes from that
  pass's Not met list and goes before the Goal web stories, which inherit the header; US-03-13-ops
  re-checks it through the shared runbook. None of the seven foundation web stories calls a new
  endpoint (`depends_on: null`); this note carries the order.
- **Goals.** Create and Get api first; Goal Details before Create Goal (Create lands on Details);
  the Project preselection after the plain Create page; then the list and its filters; Edit; the
  two transition pairs (Archive/Restore first: it starts the lifecycle history, D-03-05); the
  Projects pages (D-02-01, D-03-04); then the `weeks` slice and Overdue (D-03-03); the keyboard
  pass of the Goal screens last, before `EPIC_REVIEW` (D-03-02).
- **Amend of 2026-12-05.** US-00-21-web (Enter on a select, D-03-37) and US-03-14-web (locked
  Project, D-03-36) are independent and need no new endpoint (`depends_on: null`); both fix
  delivered screens, so their order is free. US-03-14-web goes first; US-00-21-web second (its
  Safari limitation, D-03-40, is lifted by US-03-18-web). US-03-15-ops re-runs the runbook rows both
  change; its `depends_on` names US-00-21-web and this order carries US-03-14-web. All three come
  before `EPIC_REVIEW`.
- **Load More (owner, 2026-12-05, D-03-39, split at the gate; epic §3.1 and GOAL-AC-45, EPIC-02
  PRJ-BR-026 and PRJ-AC-046, ADR-013 and ADR-019 amended).** Neither story needs a new endpoint
  (`limit` and `cursor` exist). US-03-16-web (Goals List, `depends_on: null`) builds the
  whole TanStack list mechanic and settles ADR-019's two open details; US-03-17-web (Projects
  List) repeats it and, by the owner's word, `depends_on` US-03-16-web (a web story: the
  dependency is the mechanic and its spec, not an api contract). Both come last, after
  US-03-15-ops, so they do not delay the re-run of the other amend; that re-run does not cover
  them (Open questions).
- **Amend of 2026-12-07 (EPIC_REVIEW F1, D-03-40).** US-03-18-web replaces the native select so
  that Enter opens it in Safari too; it needs no endpoint (`depends_on: null`) and changes the
  shared `Select` and its two callers. US-03-19-ops re-runs the runbook rows it changes and
  `depends_on` it. Both come last, before the next `EPIC_REVIEW`.
- **Row and page actions arrive with their stories.** Goal Details (US-03-02-web) and the Goals
  List (US-03-04-web) start without Edit; US-03-06-web adds the Edit action on both. Archive,
  Restore, Mark as Completed and Reopen are added by US-03-07-web and US-03-08-web.
- **`depends_on`** names the api story whose contract the web story consumes. Create Goal also
  reads the delivered Projects list (status `active`); Project Details' Goals section reads the
  Goals list endpoint (US-03-04-api).
- **First implementations** (each later story reuses them):

  | Rule                                               | First story                        | Promotes at its HUMAN_ACCEPTANCE                        |
  | -------------------------------------------------- | ---------------------------------- | ------------------------------------------------------- |
  | Header menu primitive (FR-045, D38)                | US-00-13-web                       | `09a-interactive-elements.md` (epic: Carried over)      |
  | Enter in create and edit forms (FR-051)            | US-00-14-web                       | `10a-form-primitives.md` (epic: Carried over)           |
  | Semantic table, dialog focus (NFR-005)             | US-00-15-web                       | `09a-interactive-elements.md`                           |
  | Web int specs mock `fetch` (EPIC-02 F3)            | US-00-17-web                       | `12-tests.md`                                           |
  | Softer focus ring, `--ring` apart from `--primary` | US-00-19-web                       | in-story `09a`, `09-styles.md`; `mockup.js` (D-03-11)   |
  | Keyboard pass checklist (NFR-005)                  | US-00-18-ops                       | `infra/AGENTS.md` → Manual verification, if it settles  |
  | Focus after a locale switch (D-03-10)              | US-00-20-web                       | `09a` → Keyboard; design README → Header menus          |
  | Enter on a closed select opens it (D-03-37)        | US-00-21-web                       | `10a` Enter rule, `Select`; design README → Forms       |
  | Non-native `Select`, Enter opens it (D-03-40)      | US-03-18-web                       | `10a` `Select`, Enter rule; README Forms, Filters       |
  | Locked Project on Create from a Project (D-03-36)  | US-03-14-web                       | design README → EPIC-03; mockup 06 From Project         |
  | First TanStack list: Load More, ADR-019 details    | US-03-16-web (US-03-17-web reuses) | web patterns §4, §6, §7 or §11; design README (D-03-39) |
  | ADR-020 dates and percentages, the `Intl` scan     | US-03-02-web (Deadline, Progress)  | web-patterns §10                                        |
  | ADR-020 plurals (`formatPlural`)                   | US-03-09-web                       | web-patterns §10                                        |
  | `projects` contract for the parent state (D-02-02) | US-03-01-api                       | module map                                              |
  | Goal lifecycle history (epic §7)                   | US-03-07-api                       | module map                                              |
  | `weeks` module, ADR-014 "today", ADR-017           | US-03-11-api                       | api-patterns §4, module map                             |

- **Reused, not reinvented:** ADR-011 helper and codes, ADR-012 `version`, ADR-013 envelope
  (default 100, the web follows `nextCursor`; `limit` 50 and Load More from US-03-16-web and US-03-17-web, D-03-39), ADR-015 `normalizeName` / `nameKey` and
  `storedNameVectors`, ADR-016 target-state success, ADR-018 `uk-x-icu`, ADR-019 server gate for
  the Goals List and the Projects pages (the two lists move to TanStack Query in US-03-16-web
  and US-03-17-web), the FR-050 leave guard (D-02-23…25), Access Denied for
  `403` (D-02-18), error-only toasts (D-02-22), D-02-06 priority values, D-02-08 control
  characters in names.
- **Justified size exceptions** are stated in the Notes of US-00-13-web (three folders: one
  primitive and its two menus), US-00-15-web (two owner items folded, D-03-01), US-00-16-web
  (one pass over many pages), US-03-01-api (`goals` plus one `projects` contract method) and
  US-03-11-api (new module plus one call in the registration workflow).

## Coverage

| Epic AC    | Covered by                                       | Note                                                                             |
| ---------- | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| GOAL-AC-01 | US-03-01-api, US-03-01-web                       | Workspace from the session; Project eligibility server-side                      |
| GOAL-AC-02 | US-03-01-api, US-03-06-api, US-03-01-web, 06-web | `storedNameVectors` (ADR-015, D-02-08, D-02-09)                                  |
| GOAL-AC-03 | US-03-01-api, US-03-06-api, US-03-01-web         | unique index decides; archived names reserved (D10)                              |
| GOAL-AC-04 | US-03-01-api, US-03-06-api, US-03-01-web         | normalization: D-03-06 (same rules as the Project Description)                   |
| GOAL-AC-05 | US-03-01-api, US-03-01-web                       | no preselection (§6.1 correction 2)                                              |
| GOAL-AC-06 | US-03-01-api, US-03-01-web                       | calendar date (ADR-006)                                                          |
| GOAL-AC-07 | US-03-01-api, US-03-01-web                       | read-only Progress 0% on the form (GF-01 step 3)                                 |
| GOAL-AC-08 | US-03-01-web                                     |                                                                                  |
| GOAL-AC-09 | US-03-01-api, US-03-06-api                       | no field changes the Project                                                     |
| GOAL-AC-10 | US-03-01-web, US-03-03-web, US-03-10-web, 14-web | list: manual (select: 18-web); `?projectId` locked as text (D-03-36)             |
| GOAL-AC-11 | US-03-01-api, US-03-01-web, US-03-06-web         | shared vectors (ADR-004)                                                         |
| GOAL-AC-12 | US-03-04-api, US-03-04-web, US-03-16-web         | narrow layout per design README → EPIC-03 List                                   |
| GOAL-AC-13 | US-03-04-api, US-03-04-web, US-03-16-web         | ADR-018; the web never sorts                                                     |
| GOAL-AC-14 | US-03-04-api, US-03-05-web, US-03-16-web         |                                                                                  |
| GOAL-AC-15 | US-03-04-api, US-03-05-web                       |                                                                                  |
| GOAL-AC-16 | US-03-05-web, US-00-21-web, US-03-18-web         | `Link` navigation (ADR-019, web-patterns §4); filter selects open on Enter       |
| GOAL-AC-17 | US-03-05-web                                     |                                                                                  |
| GOAL-AC-18 | US-03-04-api, US-03-05-web                       | invalid-value policy settled at US-03-04-api CLARIFICATION (epic §3.1)           |
| GOAL-AC-19 | US-03-04-web, US-03-05-web, US-03-16-web         | gate read per request; from US-03-16-web the TanStack key holds the filters      |
| GOAL-AC-20 | US-03-06-api, US-03-06-web                       |                                                                                  |
| GOAL-AC-21 | US-03-06-api, US-03-06-web                       |                                                                                  |
| GOAL-AC-22 | US-03-02-api, US-03-02-web, US-03-08-api         | no progress update exists yet; EPIC-05 proves it on update (D-03-05)             |
| GOAL-AC-23 | US-03-08-api, US-03-08-web                       | 100% only from seeded data until EPIC-05 (Open questions)                        |
| GOAL-AC-24 | US-03-08-web                                     |                                                                                  |
| GOAL-AC-25 | US-03-02-web, US-03-08-api; **deferred** part    | locked hint here; blocking progress → EPIC-05, Contributions → EPIC-04 (D-03-05) |
| GOAL-AC-26 | US-03-08-api, US-03-08-web                       | no Progress Event exists yet; EPIC-05 keeps "creates none" (D-03-05)             |
| GOAL-AC-27 | US-03-07-api, US-03-07-web                       |                                                                                  |
| GOAL-AC-28 | US-03-07-web                                     |                                                                                  |
| GOAL-AC-29 | US-03-06-api, US-03-02-web; **deferred** part    | metadata here; Contributions → EPIC-04, progress → EPIC-05 (D-03-05)             |
| GOAL-AC-30 | US-03-07-api                                     |                                                                                  |
| GOAL-AC-31 | **deferred**                                     | EPIC-06: no Weekly Focus exists (D-03-05)                                        |
| GOAL-AC-32 | **deferred**                                     | EPIC-06 (D-03-05)                                                                |
| GOAL-AC-33 | US-03-07-api, US-03-07-web                       | no success toast (FR-049, D-02-22)                                               |
| GOAL-AC-34 | US-03-07-api, US-03-07-web                       |                                                                                  |
| GOAL-AC-35 | US-03-07-api                                     |                                                                                  |
| GOAL-AC-36 | US-03-07-api, US-03-08-api; **deferred** part    | only the Goal and its history change here; cross-epic proofs → EPIC-04/05/06/08  |
| GOAL-AC-37 | US-03-02-api, US-03-02-web, US-03-07-web         | no delete operation, no Delete action, Archive never looks like Delete           |
| GOAL-AC-38 | US-03-12-api, US-03-12-web                       | after the `weeks` slice (D-03-03)                                                |
| GOAL-AC-39 | every api story                                  | lists filter; by ID `404` / `403` (ADR-011); web shows Access Denied (D-02-18)   |
| GOAL-AC-40 | US-03-01-api, US-03-06…08-api, US-03-14-web      | web: a locked Project archived meanwhile unlocks to a select (D-03-38 (a))       |
| GOAL-AC-41 | US-03-01-api, US-03-06…08-api, US-03-01-web      | unique index, `version`, target state (ADR-016); no auto-retry in the web        |
| GOAL-AC-42 | every web story                                  | states per the mockup inventory                                                  |
| GOAL-AC-43 | US-03-07-web, US-03-08-web                       |                                                                                  |
| GOAL-AC-44 | US-03-01-api, US-03-03-web, US-03-14-web         | US-03-14-web keeps the unusable-`projectId` banner                               |
| GOAL-AC-45 | US-03-16-web                                     | 50 rows, then Load More (§3.1, D-03-39, ADR-013); mockup 01 Load More states     |

Requirements outside §5 that need a home:

| Requirement                                                           | Covered by                                                                                 | Note                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| Carried over: keyboard accessibility (epic section; NFR-005, D37–D39) | US-00-13…16-web, US-00-19…21-web, US-03-18-web, US-00-18-ops, US-03-13-ops, 15-ops, 19-ops | Goal forms, table and dialogs follow them (each Goal web story) |
| US-00-18-ops Not met: M-4, M-5, M-9, D-7c (D-03-10)                   | US-00-20-web                                                                               | review R1; F-6, T-1, V-1 (Firefox): Open questions              |
| FR-045 header menus, D34 languages menu, header gap 360–374 px        | US-00-13-web                                                                               | design README → App shell                                       |
| FR-051 Enter in forms (Goal forms, Project forms)                     | US-00-14-web, US-00-21-web, US-03-18-web (select); US-03-01-web, 06-web                    | Enter on a closed select opens it (D-03-37; Safari: D-03-40)    |
| FR-050 unsaved changes (Goal forms)                                   | US-03-01-web, US-03-06-web                                                                 | the delivered guard (D-02-23…25)                                |
| FR-049 no success notification                                        | US-03-01-web, 06-web, 07-web, 08-web                                                       | D-02-22                                                         |
| NFR-006 / D33 mobile gate at 320 px                                   | US-00-16-web (EPIC-01/02 pages); every Goal web story                                      | manual check at acceptance; widths 320, 360, 640, 1024, 1440    |
| Localization gate (BR-032, FR-044)                                    | every web story                                                                            | `en` + `uk` in the same change (web-patterns §10)               |
| Epic §7 Goal lifecycle history (contract for EPIC-04)                 | US-03-07-api (starts), US-03-08-api                                                        | the eligibility query is added by EPIC-04 (D-03-05)             |
| Epic §7 Overdue and "today" from `weeks`                              | US-03-11-api, US-03-12-api                                                                 | D-03-03                                                         |
| EPIC-02 F3 web int spec on a live NestJS                              | US-00-17-web                                                                               | D-03-01 item 7                                                  |
| Design README → EPIC-03 mockups 17, 18 (Projects pages)               | US-03-09-web, US-03-10-web                                                                 | D-02-01, D-03-04                                                |
| EPIC-02 PRJ-BR-026, PRJ-AC-046: Projects List 50 rows, Load More      | US-03-17-web                                                                               | EPIC-02 revision 2026-12-05: delivered in EPIC-03 (D-03-39)     |

### Carried over

| Decision        | From    | What this backlog does                                                                                                                                                                                             |
| --------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D-01-09         | EPIC-01 | US-03-01-web AC-5: the Create Goal form hands the created Goal to its caller; the wizard (EPIC-06) reuses it                                                                                                       |
| D-02-01         | EPIC-02 | PRJ-AC-012 → US-03-09-api, US-03-09-web; PRJ-AC-013, 014, 029 (Goal parts) → US-03-10-web; read model D-03-04                                                                                                      |
| D-02-02         | EPIC-02 | `projects` contract → US-03-01-api; Goal parts of PRJ-AC-026, 033, 037 → US-03-01, 06, 07, 08-api; PRJ-AC-025, 032 (Goal states kept) → US-03-07-api AC-3; Contribution and Progress parts → EPIC-04, 05 (D-03-05) |
| D-02-06, 08, 09 | EPIC-02 | US-03-01-api, US-03-06-api: Priority `"P1"…"P3"`, control characters in names, `storedNameVectors`                                                                                                                 |
| D-02-18         | EPIC-02 | US-03-02-web, US-03-06-web: `403` → Access Denied                                                                                                                                                                  |
| D-02-20         | EPIC-02 | US-03-06-web: Edit returns to where it was opened (design README → EPIC-03 Edit)                                                                                                                                   |
| D-02-22         | EPIC-02 | US-03-07-web, US-03-08-web: no toast on Restore or Reopen; failures still show theirs                                                                                                                              |
| D-02-23, 24, 25 | EPIC-02 | US-03-01-web, US-03-06-web: the guard, its dialog copy and focus, an application exit closes the dialog                                                                                                            |
| D-02-26         | EPIC-02 | US-03-06-web Notes: the same accepted gap (Back during the `stale_write` re-read); no fix                                                                                                                          |

Not received here: D-02-03 (EPIC-06), D-02-04 (EPIC-04…08); D-01-01, 02, 35, 36, 37 (other epics or
already delivered by EPIC-02). `epic-00` has no `decisions.md`; the foundation stories' decisions
are in this epic's [decisions.md](decisions.md).

**Handed off by this backlog:** D-03-03 → EPIC-04; D-03-05 → EPIC-04, 05, 06, 08; D-03-13, D-03-35 →
EPIC-11; D-03-33 → EPIC-04, EPIC-09; D-03-39, D-03-41, D-03-42 → EPIC-04, EPIC-05 (each with its
`Hands off to` line in decisions.md v42).

## Amendment (EPIC_REVIEW 2026-12-07, F1: the non-native select of D-03-40)

- **Added (`PROPOSED`):** US-03-18-web, a non-native select that opens its list on Enter in
  Chrome, Firefox and Safari, for the Create Goal Project select and the three Goals List
  filters; US-03-19-ops, the keyboard re-run of GF-7, GL-4, GL-5 and every other row the new
  select changes, `depends_on` US-03-18-web. Both last in the order.
- **Unchanged:** every `DONE` story, including US-00-21-web (its `showPicker()` mechanism is
  superseded by US-03-18-web, not edited) and US-03-15-ops.
- **decisions.md v42:** D-03-40 names both stories under Affects and gets the Promote for
  US-03-18-web's HUMAN_ACCEPTANCE; `Hands off to` lines added to D-03-13, D-03-33, D-03-35,
  D-03-39, D-03-41 and D-03-42 (F7).
- **Drop on approval:** none.

### Feedback addressed (EPIC_REVIEW, 2026-12-07, `backlog_gap`)

- **F1** (D-03-40's story never added) → US-03-18-web and US-03-19-ops added (Stories, Order,
  First implementations, Coverage GOAL-AC-10 and 16, FR-051 and keyboard rows). The owner
  recorded no hand-off to a later epic, so D-03-40 is followed as written.
- **F2** (design promotions of D-03-36, D-03-37/40, D-03-44 not applied) → no backlog change: a
  human or orchestrator action, since stories never write `docs/design/`. Ordering note under Open
  questions.
- **F5** (stale lines) → header rewritten (no `OPEN` decision, the two new `PROPOSED` stories);
  Coverage GOAL-AC-04 and GOAL-AC-40 now cite D-03-06 and D-03-38 as decided; the settled Open
  questions (D-03-38, US-00-21-web feasibility, Load More PROPOSAL, the v5 and v8 gate
  placements) removed.
- **F7** (hand-offs only under Affects) → `Hands off to` lines in decisions.md v42 and the
  "Handed off by this backlog" line; F-6 and GL-6 are left to the owner (Open questions).
- Pins: design README → `2c0112f21d41`, module map → `03e7e57b7fca`; every other input matches
  its pin.

## Open questions

Nothing blocks slicing.

- **Story ID of the non-native select (for the human at this gate):** US-03-18-web, an EPIC-03
  story as D-03-40 words it. US-00-21-web put the same shared `Select` under a foundation ID; if
  the owner prefers that placement, the story becomes US-00-22-web under `epic-00/` with the
  same content.
- **New dependency, US-03-18-web:** a non-native listbox likely adds a library; the owner
  approves it (and the closed-select focus look, Arrow keys on a closed select, typeahead, touch
  at 320 px) at that story's CLARIFICATION, before PLANNING (story Notes).
- **F2 before US-03-18-web's CONTEXT:** apply the D-03-36, D-03-37 (with D-03-40) and D-03-44
  Promote texts to the design README, mockup 06 and `goals.js` first, so the context packet
  quotes the current README; US-03-18-web's own Promote (D-03-40) then rewrites README → Forms
  "A choice from a list is a native `select`" and → EPIC-03 → Filters at its acceptance.
- **Not sliced, for the owner (EPIC_REVIEW F7, F8):** F-6 (Firefox Ctrl+Enter; owner: "leave as
  is, no new story") and GL-6 (no focus target after Clear filters): hand off to EPIC-11 or not.
  T-1 and V-1 Firefox (US-00-18-ops review R2) wait for the owner's call as before.
  The Load More keyboard, throttled and 320 px checks without evidence (F8) are the human's
  before merging; adding them to US-03-19-ops instead needs the owner's word.
- **Mark as Completed before Update Progress exists.** Progress can be set only from EPIC-05, so
  every Goal is at 0% in EPIC-03: "Active at 100%", Mark as Completed and Reopen at 100% are
  tested with seeded data, and their acceptance needs a Goal set to 100% in the database by the
  human. Not a defect; the epic gives the update to EPIC-05.
- **Needs an ADR:** none. Every convention the stories need is Accepted (ADR-005…020).
- **Design reference:** the EPIC-03 section has its `**Reference: the HTML mockups**` line
  (approved 2026-11-28); the open select list of US-03-18-web has no mockup.
- **PRD drift: PRD §6.2 "Reopening does not automatically restore weekly focus membership" vs
  EPIC-03 §2.4, GOAL-AC-32.** Completion never removes a Goal from Weekly Focus, so there is
  nothing to restore; the PRD line implies otherwise. Not sliced; the owner may reword the PRD.
- **PRD drift check, keyboard rules:** PRD §13 says only "keyboard navigation"; BRD FR-045,
  FR-051 and NFR-005 (D37–D39) win. No PRD line contradicts them.
- **PRD scope check:** no story slices a PRD §4 Excluded / Later item; no Delete Goal, no move
  between Projects, no Activity feed (§6.1 correction 8, A7).
