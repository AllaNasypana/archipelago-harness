---
artifact_type: epic_decisions
epic: EPIC-03
version: 2
updated_at: 2026-11-30T12:25:00Z
produced_by: backlog-sync
---

# EPIC-03 — Decisions

Seeded at BACKLOG_SYNC. D-03-01 records the owner's decisions passed with `/so:epic EPIC-03`;
D-03-02…05 are placements by backlog-sync that the human confirms or changes at
HUMAN_BACKLOG_APPROVAL; D-03-06 and D-03-07 are open product questions.

### D-03-01 — Foundation stories at the start of EPIC-03

- **Status:** DECIDED
- **Decision:** Before any Goal screen, seven foundation items are delivered as `US-00` stories:
  1. **Header menus** (FR-045, D34, D38): one menu-button primitive on
     `@radix-ui/react-dropdown-menu` (dependency approved by the owner on 2026-11-29); the
     delivered profile menu moves to it and the languages menu of 320–359 px is built on it, in
     the same story, with arrow-key navigation; the same story fixes the built header gap at
     360–374 px (the Menu button shrinks to 22 px) → US-00-13-web.
  2. **320 px pass** over the pages delivered by EPIC-01 and EPIC-02 (NFR-006, D33): no horizontal
     page scroll at 320 px → US-00-16-web.
  3. **Enter in create and edit forms** (FR-051, D36, D37): one shared behaviour, applied to the
     delivered Create and Edit Project forms and reused by the Goal forms; sign in, registration
     and password forms are not changed → US-00-14-web.
  4. **Semantic table** (NFR-005, D39): the Projects table gets a name and row headers; the Goals
     table follows the same rule → US-00-15-web.
  5. **Dialog focus rules** (NFR-005, D39): covered by tests for Archive Project and Unsaved
     Changes; folded into item 4's story, as the owner allowed; they apply to the Goal dialogs →
     US-00-15-web.
  6. **Keyboard-only pass** in Chrome, Safari and Firefox (NFR-005, D39), an `ops` recorded manual
     verification of the EPIC-02 screens and the header menus; Safari with "Press Tab to
     highlight each item on a webpage" off and on; the Goal screens are added before the epic
     review (D-03-02). Automated browser tests (Playwright) are **not** approved; they are
     considered at EPIC-11.
  7. **Web integration test on a mocked fetch** (EPIC-02 epic-review F3):
     `apps/web/src/app/api/projects/[id]/route.int-spec.ts` stops calling a live NestJS →
     US-00-17-web.

  The keyboard changes to the EPIC-01 authentication screens are not part of this epic (EPIC-10
  HARD-11, HARD-09 item 7). The rules settled by items 1, 3, 4 and 5 are promoted to
  `apps/web/docs/patterns/09a-interactive-elements.md` and `10a-form-primitives.md` at their
  acceptance (epic → Carried over: keyboard accessibility).

- **Source:** owner, 2026-11-28 and 2026-11-29 (feedback to `/so:epic EPIC-03`); BRD 1.6 D33–D39;
  EPIC-03 → Carried over: keyboard accessibility; design README → App shell, Foundations
- **Affects:** US-00-13-web, US-00-14-web, US-00-15-web, US-00-16-web, US-00-17-web, US-00-18-ops,
  US-03-13-ops; every Goal web story (forms, table, dialogs)

### D-03-02 — The keyboard pass as two ops stories

- **Status:** DECIDED
- **Decision:** A story cannot change once it leaves `PROPOSED`, and the foundation stories come
  first, so "the Goal screens are added to it before the epic review" is delivered as two `ops`
  stories with one shared checklist: US-00-18-ops (EPIC-02 screens and header menus, right after
  the foundation web stories, so a defect is fixed before the Goal screens copy it) and
  US-03-13-ops (the Goal screens, last in the backlog, before `EPIC_REVIEW`). The alternative,
  one `ops` story at the end, finds foundation defects only after every Goal screen is built.
  A defect either pass finds becomes a web story (infra/AGENTS.md → Manual verification).
- **Source:** backlog-sync, 2026-11-29 (D-03-01 item 6, stage-map `ops_depends_on`); to be
  confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-00-18-ops, US-03-13-ops

### D-03-03 — Overdue after a first slice of the `weeks` module in this epic

- **Status:** DECIDED
- **Decision:** FR-021 (Phase EPIC-03) needs "today" in the profile timezone, which only the
  `weeks` contract may compute (ADR-014, ADR-017, epic §7). ADR-014 leaves the choice to the
  backlog. This epic slices the first part of `weeks` (US-03-11-api): the timezone history per
  Workspace, its first entry at registration, the backfill for existing Workspaces from the
  account timezone, and the "today" contract; then Overdue (US-03-12-api, US-03-12-web). Week rows,
  the finalized state, the lock and the other contract operations stay with EPIC-04's first
  story. The core Goal stories do not wait for it. The alternative was to order Overdue after
  EPIC-04's `weeks` story and leave FR-021 (a Could) to EPIC-04's backlog.
- **Source:** backlog-sync, 2026-11-29 (ADR-014 Consequences, epic §7, BRD FR-021); to be confirmed
  at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-03-11-api, US-03-12-api, US-03-12-web
- **Hands off to:** EPIC-04 (the `weeks` module, its timezone history and "today" exist; the
  backfill is done; EPIC-04 adds week rows, the finalized state, the lock and the other
  operations of ADR-014)

### D-03-04 — Where the Projects pages read their Goals

- **Status:** DECIDED
- **Decision:** `goals` depends on `projects`, never the reverse (module map), so the Projects
  pages get their Goal data from the `goals` module: the Projects List shows a per-Project count
  from a `goals` read (US-03-09-api), Project Details lists the Project's Goals through the Goals
  list read with that Project and every archive view (US-03-04-api). The web composes both on the
  server (ADR-019 gate); the `projects` endpoints stay as they are. Endpoint and read-model shape
  are settled at the stories' SPECIFICATION.
- **Source:** D-02-01 ("where the combined read lives … is settled in that epic"); backlog-sync,
  2026-11-29; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-03-04-api, US-03-09-api, US-03-09-web, US-03-10-web

### D-03-05 — What Goal states do to data of later epics

- **Status:** DECIDED
- **Decision:** EPIC-03 delivers the Goal's own record and its lifecycle history, and tests that
  Create, Edit, Archive, Restore, Complete and Reopen change only them. The rest is delivered and
  tested by the epics that own that data, once it exists:
  - Contributions blocked for a Completed or Archived Goal and for a Goal of an Archived Project
    (GOAL-AC-25, 29, BR-014) → EPIC-04; the Goal lifecycle history starts recording with
    US-03-07-api (Archive, Restore) and US-03-08-api (Complete, Reopen); the contract method that
    answers "was the Goal Active and not archived during part of this date" is added by the
    EPIC-04 story that needs it (epic §7).
  - Progress updates blocked for a Completed or Archived Goal, 100% never completing, Reopen
    creating no Progress Event (GOAL-AC-22, 25, 26, 29) → EPIC-05.
  - Weekly Focus keeps Archived and Completed Goals with a warning (GOAL-AC-31, 32) → EPIC-06.
  - Lifecycle actions never rewrite finalized Contributions, Progress Events, plan versions or
    Reflections (GOAL-AC-36) → EPIC-04, 05, 06, 08.
- **Source:** EPIC-03 §1.2, §2.4, §7; D-02-02, D-02-04 precedent; backlog-sync, 2026-11-29; to be
  confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-03-07-api, US-03-08-api; EPIC-04, EPIC-05, EPIC-06, EPIC-08 backlogs
- **Hands off to:** EPIC-04, EPIC-05, EPIC-06, EPIC-08

### D-03-06 — Goal Description normalization

- **Status:** OPEN
- **Question:** BR-008 says only "Description ≤1,000". The Project Description rule is D-02-07
  (trim both ends only, empty → `NULL`, ≤1,000 UTF-16 units after trim) and D-02-12 (control
  characters other than tab, line feed and carriage return rejected). Does the Goal Description
  follow the same rules?
  - (a) **Recommended:** yes, the same rules and the shared `descriptionVectors` set; Goals and
    Projects behave alike.
  - (b) Another rule for Goals (name it).
- **Decision:**
- **Source:** BRD BR-008, EPIC-03 §2.1; D-02-07, D-02-12; backlog-sync, 2026-11-29
- **Affects:** US-03-01-api, US-03-06-api, US-03-01-web, US-03-06-web

### D-03-07 — Archiving a Goal whose Project is archived

- **Status:** OPEN
- **Question:** BR-011 and epic §2.4 list what an archived Project blocks for its Goals — edit,
  complete, reopen, restore, progress, Contributions — and do not list Archive. The approved
  mockup shows no actions on a Goal of an archived Project (design README → EPIC-03 "Archived
  parent"). May the api archive such a Goal?
  - (a) **Recommended:** no: `409 project_archived`, like every other change of a Goal under an
    archived Project; the UI and the api agree.
  - (b) Yes: archiving is allowed (the rules do not forbid it); only the UI offers no action.
- **Decision:**
- **Source:** BRD BR-011, EPIC-03 §2.3–2.4; design README → EPIC-03; backlog-sync, 2026-11-29
- **Affects:** US-03-07-api, US-03-07-web

### D-03-08 — Table name and the "inert" page behind a dialog

- **Status:** DECIDED
- **Decision:** (1) A data table is named with `aria-labelledby` pointing at the heading of the
  page or section that shows it, not a hidden caption; no new strings. (2) The Radix modal
  behaviour — content outside the dialog `aria-hidden`, focus trapped and looping, pointer
  events blocked — satisfies "the page behind is inert" (README → Dialogs) and "cannot be
  reached" (NFR-005); no HTML `inert` attribute is added. Tests assert that behaviour.
- **Source:** owner, US-00-15-web CLARIFICATION Q1 and Q2, 2026-11-30; BRD NFR-005, D39; design
  README → Foundations "Tables", "Dialogs"
- **Affects:** US-00-15-web, US-03-04-web, US-03-07-web, US-03-08-web, US-03-10-web
