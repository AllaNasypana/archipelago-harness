---
artifact_type: backlog
epic: EPIC-02
version: 1
status: APPROVED
updated_at: 2026-11-26T10:00:43Z
produced_by: backlog-sync
inputs:
  - { path: docs/epics/EPIC-02_Projects_Management.md, commit: 9fd29f1103f7 }
  - { path: docs/product/archipelago-business-requirements.md, commit: 9fd29f1103f7 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: d20b2d6c45c0 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-009-password-hashing.md, commit: d62ca60c074a }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-011-workspace-scoping.md, commit: d20b2d6c45c0 }
  - { path: docs/adr/ADR-012-optimistic-concurrency.md, commit: 9fd29f1103f7 }
  - { path: docs/adr/ADR-013-pagination.md, commit: d20b2d6c45c0 }
  - { path: docs/adr/ADR-014-weeks-module.md, commit: 77e8a60a7236 }
  - { path: docs/adr/ADR-015-unique-name-comparison.md, commit: 96d4ee834c4d }
  - { path: docs/adr/ADR-016-idempotent-mutations.md, commit: 9fd29f1103f7 }
  - { path: docs/adr/ADR-017-date-library.md, commit: 77e8a60a7236 }
  - { path: AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/AGENTS.md, commit: 876a4643c716 }
  - { path: apps/api/docs/api-patterns.md, commit: 876a4643c716 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/AGENTS.md, commit: 59e668675e37 }
  - { path: apps/web/docs/web-patterns.md, commit: 59e668675e37 }
  - { path: infra/AGENTS.md, commit: d20b2d6c45c0 }
  - { path: docs/stories/epic-01/decisions.md, version: 30 }
---

# EPIC-02 Projects Management — Backlog

12 stories: 2 foundation (`US-00`, folder `epic-00/`) and 10 epic stories; 5 `api`, 7 `web`, no
`ops`; 4 proposed `risk: high` (both foundation stories, Create, Get), 8 `normal`. Everything that
needs Goals, Contributions, Weekly Focus or finalized weeks is delivered by the epics that own
that data (D-02-01…04). The Goals Count column and the Goals section of Details wait for EPIC-03
unless D-02-01 (`OPEN`) decides otherwise.

## Stories

| ID                                               | Layer | Title                                               | Depends on   | Risk   | BRD refs                        | Epic refs                                   | ACs | Status   |
| ------------------------------------------------ | ----- | --------------------------------------------------- | ------------ | ------ | ------------------------------- | ------------------------------------------- | --- | -------- |
| [US-00-06-web](../epic-00/US-00-06-web/story.md) | web   | Server-only auth entry for proxy and route handlers | —            | high   | NFR-001                         | D-01-35                                     | 3   | DONE     |
| [US-00-07-web](../epic-00/US-00-07-web/story.md) | web   | Read the session inside Suspense on protected pages | —            | high   | FR-003, NFR-001, NFR-002        | D-01-37, D-01-25                            | 4   | DONE     |
| [US-02-01-api](US-02-01-api/story.md)            | api   | Create a Project                                    | —            | high   | FR-012, BR-007, NFR-002, 003    | PRJ-AC-001…005, 007, 035, 036, 038          | 5   | DONE     |
| [US-02-02-api](US-02-02-api/story.md)            | api   | List Projects with a status filter                  | —            | normal | FR-013, NFR-002                 | PRJ-AC-009…011, 035, 036                    | 5   | READY    |
| [US-02-03-api](US-02-03-api/story.md)            | api   | Get a Project by ID                                 | —            | high   | FR-012, FR-013, NFR-002         | PRJ-AC-013, 014, 035, 036, 039              | 5   | READY    |
| [US-02-03-web](US-02-03-web/story.md)            | web   | Project Details page                                | US-02-03-api | normal | FR-012, FR-013, NFR-005, 006    | PRJ-AC-013…015, 029, 039                    | 5   | READY    |
| [US-02-01-web](US-02-01-web/story.md)            | web   | Create Project page                                 | US-02-01-api | normal | FR-012, BR-007, NFR-003, 005    | PRJ-AC-002…008, 040, D-01-09                | 5   | READY    |
| [US-02-02-web](US-02-02-web/story.md)            | web   | Projects List page with filters                     | US-02-02-api | normal | FR-013, NFR-005, NFR-006        | PRJ-AC-009…011, 015                         | 5   | READY    |
| [US-02-04-api](US-02-04-api/story.md)            | api   | Edit a Project                                      | —            | normal | FR-014, BR-007, BR-009, NFR-003 | PRJ-AC-016…018, 020, 021, 035…038, 040, 041 | 5   | READY    |
| [US-02-04-web](US-02-04-web/story.md)            | web   | Edit Project page                                   | US-02-04-api | normal | FR-014, BR-007, NFR-003, 005    | PRJ-AC-016, 017, 019, 020, 040              | 5   | READY    |
| [US-02-05-api](US-02-05-api/story.md)            | api   | Archive and restore a Project                       | —            | normal | FR-015, BR-007, BR-009, NFR-003 | PRJ-AC-022, 025, 028, 030…036, 041          | 5   | READY    |
| [US-02-05-web](US-02-05-web/story.md)            | web   | Archive and restore from Project Details            | US-02-05-api | normal | FR-015, BR-009, NFR-003, 005    | PRJ-AC-022…024, 029…031, 040                | 5   | READY    |

- **Order.** The two carry-overs come first: every Projects page is written against the
  server-only auth entry (US-00-06-web) and the Suspense session read of the rewritten
  web-patterns §6 (US-00-07-web), so none needs migrating later. Then the three read/create api
  stories, then Details before Create (Create lands on Details) and Create before the List (the
  List links to both), then Edit, then Archive/Restore.
- **`depends_on`** names the api story whose contract the web story consumes. Edit and
  Archive/Restore web stories also need the Details page (US-02-03-web), which is earlier in the
  order.
- **First implementations of Accepted ADRs** (each later story reuses them):

  | ADR                            | First story                                                       | Promotes at its HUMAN_ACCEPTANCE |
  | ------------------------------ | ----------------------------------------------------------------- | -------------------------------- |
  | ADR-011 Workspace scoping      | US-02-01-api (resolution), US-02-03-api (helper)                  | api-patterns §4 → topic section  |
  | ADR-012 Optimistic concurrency | US-02-01-api (column), US-02-04-api (`stale_write`), US-02-04-web | api-patterns §4; web-patterns §7 |
  | ADR-013 Pagination             | US-02-02-api (`Page<T>`, cursor), US-02-02-web                    | api-patterns §4; web-patterns §4 |
  | ADR-015 Unique names           | US-02-01-api                                                      | api-patterns §4                  |
  | ADR-016 Repeated mutations     | US-02-05-api (target state), US-02-01-web (no auto-retry)         | api-patterns §4; web-patterns §7 |

- **Validation vectors (ADR-004).** US-02-01-api writes the stored-name set (ADR-015 rule, reused
  by EPIC-03 Goal names) and the Description ≤1,000 set; US-02-01-web and US-02-04-web import them.
- **Justified size exception:** US-02-01-api touches `projects` and one `workspaces` contract
  method, because ADR-011 puts Workspace resolution in `workspaces`.
- **Not in this epic:** the `projects` contract method that Goals use to check the parent's state
  (D-02-02: added by the first EPIC-03 story that needs it), the Details "Create Goal" button
  (EPIC-03, FR-016).

## Coverage

| Epic AC        | Covered by                                             | Note                                                                          |
| -------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| PRJ-AC-001     | US-02-01-api                                           | Workspace from the session (ADR-011)                                          |
| PRJ-AC-002     | US-02-01-api, US-02-01-web                             | api authoritative, owns the vectors; web mirrors                              |
| PRJ-AC-003     | US-02-01-api, US-02-01-web                             |                                                                               |
| PRJ-AC-004…005 | US-02-01-api, US-02-01-web                             |                                                                               |
| PRJ-AC-006     | US-02-01-web, US-02-04-web                             | server authority: US-02-01-api, US-02-04-api                                  |
| PRJ-AC-007     | US-02-01-api, US-02-01-web                             |                                                                               |
| PRJ-AC-008     | US-02-01-web                                           |                                                                               |
| PRJ-AC-009     | US-02-02-api, US-02-02-web                             | Goals Count column: D-02-01 (EPIC-03 unless decided otherwise)                |
| PRJ-AC-010     | US-02-02-api, US-02-02-web                             | Name order needs the ADR under Open questions                                 |
| PRJ-AC-011     | US-02-02-api, US-02-02-web, US-02-05-web               |                                                                               |
| PRJ-AC-012     | **deferred**                                           | EPIC-03 (D-02-01): no Goals exist in EPIC-02                                  |
| PRJ-AC-013     | US-02-03-api, US-02-03-web                             | associated Goals: EPIC-03 (D-02-01)                                           |
| PRJ-AC-014     | US-02-03-api, US-02-03-web                             | Goal list part: EPIC-03 (D-02-01)                                             |
| PRJ-AC-015     | US-02-02-web, US-02-03-web                             |                                                                               |
| PRJ-AC-016     | US-02-04-api, US-02-04-web                             |                                                                               |
| PRJ-AC-017     | US-02-04-api, US-02-04-web                             |                                                                               |
| PRJ-AC-018     | US-02-04-api                                           | Goal associations: none exist yet; the ID never changes                       |
| PRJ-AC-019     | US-02-04-web                                           |                                                                               |
| PRJ-AC-020     | US-02-04-api, US-02-04-web                             |                                                                               |
| PRJ-AC-021     | US-02-04-api; **deferred** part                        | EPIC-02: only the Project record changes; recommendations → EPIC-06 (D-02-03) |
| PRJ-AC-022     | US-02-05-api, US-02-05-web                             | repeat = success (ADR-016 §4); web offers Archive only when Active            |
| PRJ-AC-023…024 | US-02-05-web                                           |                                                                               |
| PRJ-AC-025     | US-02-05-api; **deferred** part                        | EPIC-02: no Goal record touched; proof with real Goals → EPIC-03 (D-02-02)    |
| PRJ-AC-026     | **deferred**                                           | EPIC-03, EPIC-04, EPIC-05 (D-02-02)                                           |
| PRJ-AC-027     | **deferred**                                           | EPIC-06 (D-02-03)                                                             |
| PRJ-AC-028     | US-02-05-api; **deferred** part                        | cross-epic tests → EPIC-04/05/06/08 (D-02-04)                                 |
| PRJ-AC-029     | US-02-03-web, US-02-05-web                             |                                                                               |
| PRJ-AC-030…031 | US-02-05-api, US-02-05-web                             |                                                                               |
| PRJ-AC-032     | US-02-05-api; **deferred** part                        | Goal states → EPIC-03 (D-02-02); Weekly Focus → EPIC-06 (D-02-03)             |
| PRJ-AC-033     | US-02-05-api; **deferred** part                        | edit after restore here; Goal operations → EPIC-03 (D-02-02)                  |
| PRJ-AC-034     | US-02-05-api; **deferred** part                        | D-02-04                                                                       |
| PRJ-AC-035     | US-02-01…05-api                                        | `401` on every operation; web pages follow US-00-07-web                       |
| PRJ-AC-036     | US-02-01…05-api, US-02-03-web                          | lists filter; by ID `404` / `403` (ADR-011)                                   |
| PRJ-AC-037     | US-02-04-api; **deferred** part                        | Goal/Contribution/Progress restrictions → D-02-02                             |
| PRJ-AC-038     | US-02-01-api, US-02-04-api                             | unique index decides (ADR-015)                                                |
| PRJ-AC-039     | US-02-03-api, US-02-03-web                             | no delete operation; no Delete action                                         |
| PRJ-AC-040     | US-02-01-web, US-02-04-web, US-02-05-web, US-02-04-api | no auto-retry (ADR-016 §6); stale write changes nothing                       |
| PRJ-AC-041     | US-02-04-api, US-02-05-api; **deferred** part          | D-02-04                                                                       |

Requirements outside §6 that need a home:

| Requirement                                           | Covered by                                        | Note                                                     |
| ----------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| UF-01 step 1 "arrives from first-time onboarding"     | US-02-01-web (D-01-09)                            | the step itself is EPIC-06 (D-01-01)                     |
| §8 "Invalidate client queries after mutations"        | US-02-01-web, US-02-04-web, US-02-05-web          |                                                          |
| §9 CSRF protection of BFF mutations                   | US-02-01-web, US-02-04-web, US-02-05-web          | `withSameOrigin` (web-patterns §11)                      |
| §12 / epic §13.3 OpenAPI contracts, endpoint names    | US-02-01…05-api                                   | settled at each SPECIFICATION                            |
| Mobile gate NFR-006 (360 px, no horizontal scroll)    | US-02-02-web, US-02-03-web; all EPIC-02 web pages | AC in List and Details; same check in Create/Edit review |
| Localization gate (BR-032, FR-044)                    | every web story                                   | `en` + `uk` keys in the same change (web-patterns §10)   |
| §13.5 historical Priority snapshots                   | **deferred**                                      | EPIC-06 (D-02-03)                                        |
| §13.7 archive racing in-flight Contributions/Progress | **deferred**                                      | EPIC-04, EPIC-05 (D-02-02)                               |

### Carried over

| Decision | From    | What this backlog does                                                                             |
| -------- | ------- | -------------------------------------------------------------------------------------------------- |
| D-01-09  | EPIC-01 | US-02-01-web AC-3: the form hands the created Project to its caller; the onboarding step reuses it |
| D-01-35  | EPIC-01 | US-00-06-web: server-only auth entry; no `BroadcastChannel` Edge warnings in `next build`          |
| D-01-37  | EPIC-01 | US-00-07-web: protected pages read the session in `<Suspense>`; web-patterns §6 rewritten          |

Not received here: D-01-01 (EPIC-06), D-01-02 (EPIC-07), D-01-36 (deployment work, no epic named).
`epic-00` has no `decisions.md`.

**Handed off by this backlog** (in [decisions.md](decisions.md)): D-02-01 → EPIC-03; D-02-02 →
EPIC-03, 04, 05; D-02-03 → EPIC-06; D-02-04 → EPIC-04, 05, 06, 08.

## Open questions

Nothing blocks slicing. Each item below blocks the named story at the stage given.

- **OPEN product decision D-02-01** (Goals Count and Goals section before EPIC-03) — blocks
  US-02-02-web and US-02-03-web at CLARIFICATION. Recommended: (a) show nothing Goal-related
  until EPIC-03.
- **Needs an ADR: ordering by Name ("Name A–Z").** Letter case, Ukrainian vs Latin letters and the
  collation PostgreSQL and the cursor use are not defined; Projects and Goals both sort by Name,
  so it is a project-wide convention (AGENTS.md §5). First needed by US-02-02-api (`BLOCKED` at
  SPECIFICATION until accepted); later the EPIC-03 Goals list.
- **Accepted ADRs, first implemented here:** ADR-011, 012, 013, 015, 016 (table under Stories).
  No other convention is open (api-patterns §4).
- **D-02-02…04** are placed by backlog-sync from epic §7; the human confirms or changes them at
  this gate.
- **PRD drift: PRD §6.1 "Priority changes are recorded" vs PRJ-BR-019 / epic §13.5.** No BRD or
  epic rule asks for a Priority history; the epic only forbids rewriting saved plan versions and
  leaves the snapshot approach to implementation. Not sliced; the owner may reword the PRD.
- **PRD scope check:** no story slices a PRD §4 Excluded / Later item, and no Delete (PRJ-BR-006).
- **Mockup items that are not requirements** (design README: written documents win): filter-chip
  counts and the "3 projects" footer, the sort dropdown, the Activity tab, "Create Goal" and
  "Last updated" on Details, the restore toast on the List (epic §4 puts it on Details), and the
  old app shell in every panel.
