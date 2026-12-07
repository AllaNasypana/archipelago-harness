---
artifact_type: epic_decisions
epic: EPIC-03
version: 45
updated_at: 2026-12-07T23:55:00Z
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

- **Status:** DECIDED
- **Question:** BR-008 says only "Description ≤1,000". The Project Description rule is D-02-07
  (trim both ends only, empty → `NULL`, ≤1,000 UTF-16 units after trim) and D-02-12 (control
  characters other than tab, line feed and carriage return rejected). Does the Goal Description
  follow the same rules?
  - (a) **Recommended:** yes, the same rules and the shared `descriptionVectors` set; Goals and
    Projects behave alike.
  - (b) Another rule for Goals (name it).
- **Decision:** (a). The Goal Description follows D-02-07 and D-02-12: trimmed at both ends
  only; empty or whitespace-only after trim, `null` and absent are stored as `NULL`; ≤1,000
  UTF-16 units on the trimmed text; a `\p{Cc}` character other than tab, LF or CR is
  `400 validation_failed`, code `control_characters` on `description`. The api and the web reuse
  the shared `descriptionVectors` set; no Goal-specific set.
- **Source:** BRD BR-008, EPIC-03 §2.1; D-02-07, D-02-12; backlog-sync, 2026-11-29; owner,
  2026-12-02 (US-03-01-api CLARIFICATION Q1: "Same as Project")
- **Affects:** US-03-01-api, US-03-06-api, US-03-01-web, US-03-06-web

### D-03-07 — Archiving a Goal whose Project is archived

- **Status:** DECIDED
- **Question:** BR-011 and epic §2.4 list what an archived Project blocks for its Goals — edit,
  complete, reopen, restore, progress, Contributions — and do not list Archive. The approved
  mockup shows no actions on a Goal of an archived Project (design README → EPIC-03 "Archived
  parent"). May the api archive such a Goal?
  - (a) **Recommended:** no: `409 project_archived`, like every other change of a Goal under an
    archived Project; the UI and the api agree.
  - (b) Yes: archiving is allowed (the rules do not forbid it); only the UI offers no action.
- **Decision:** (a) No. Archive Goal under an archived Project is `409 project_archived`, like
  every other change of a Goal under an archived Project; it joins the D-03-25 refusal order
  (`project_archived` first).
- **Source:** BRD BR-011, EPIC-03 §2.3–2.4; design README → EPIC-03; backlog-sync, 2026-11-29;
  owner, 2026-12-03 (US-03-07-api CLARIFICATION Q1: "No — 409 (Recommended)")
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

### D-03-09 — How the keyboard pass is run and recorded

- **Status:** DECIDED
- **Decision:** (1) The implementor writes the runbook checklist and an empty results template;
  the owner runs the pass before REVIEW on the dev server over HTTPS (README); a Next.js
  dev-tools Tab stop is ignored and noted once. (2) Chrome, Firefox and Safari with "Press Tab to
  highlight each item on a webpage" on run the full checklist. Default Safari (the setting off)
  runs six smoke rows with Option+Tab for links and buttons: reach a link, a button and a menu
  button, the Tab order of a form, the focus loop of a dialog, Escape returns the focus. Its
  other cells are `n/a`. A plain-Tab skip of a link or button there is browser behaviour; a
  control Option+Tab does not reach is a defect. (3) The results header has the check date, the
  role "owner", the exact versions of the three browsers and dev-tools Tab stop yes / no; no
  macOS version or Keyboard navigation state. (4) Results are recorded by exception, not per
  cell: one line per checklist group and column with the result and what was observed; every
  `not met` (defect, owning layer) and `not run` (reason, who can run it) on its own line; the
  rows that ask for an observation answered in words. No screenshots. A group line without an
  observation is not evidence. (5) `n/a` joins the vocabulary: the row does not apply to the
  build or the column, with the reason in the runbook row (F-7). (6) Every row is marked
  `browser-only` (visible focus, real Tab order, browser Back, key repeat, typeahead, the
  accessibility panel) or `covered` (a spec proves the logic). `browser-only` rows run in every
  full column; a `covered` row runs in at least one and may be `n/a` in the others. (7) The
  checklist adds: the focused control is not hidden behind the sticky header (09a, WCAG 2.4.11);
  Shift+Tab through a form reverses the order; Cmd+R and Cmd+W on a changed form show the
  browser's own confirmation (FR-050).
- **Promote at US-00-18-ops HUMAN_ACCEPTANCE** (text prepared with the owner, 2026-12-02):
  - `infra/AGENTS.md` → Manual verification: "**Recorded pass** (a checklist a human runs in real
    browsers): the runbook holds steps and expected results only; the implementor writes an empty
    results template into `implementation.md`, the owner runs the pass before `REVIEW` and enters
    the results. Results are recorded by exception: a header (date, role, exact browser
    versions), one line per checklist group and column with what was observed, and every
    `not met` / `not run` on its own line; `n/a` marks a row that does not apply, with the reason
    in the runbook. A group line without an observation is not evidence. A keyboard pass runs the
    full checklist in Chrome, Firefox and Safari with "Press Tab to highlight each item on a
    webpage" on; default Safari runs the smoke rows with Option+Tab."
  - `apps/web/docs/patterns/12-tests.md`: "Keyboard rules: a jsdom spec proves the logic (key
    handling, focus moves, the focus trap). Only the keyboard pass
    (`docs/runbooks/keyboard-verification.md`) proves the visible ring, the real Tab order,
    browser Back and Safari; the epic's keyboard-pass story checks every new focusable control."
- **Source:** owner, US-00-18-ops CLARIFICATION Q1–Q4, Q7, 2026-11-30; revised by the owner after
  US-00-18-ops REVIEW, 2026-11-30; revised again by the owner, 2026-12-02 (smoke rows for default
  Safari, evidence by group, exact versions, `n/a`, three added rows); BRD NFR-005, D39
- **Affects:** US-00-18-ops, US-03-13-ops

### D-03-10 — Where the focus is after a locale switch

- **Status:** DECIDED
- **Decision:** After the language is changed from the header, the focus stays on the language
  control: the chosen option of the EN / УКР toggle from 360 px, the menu button at 320–359 px.
  It does not move to the page title. A landing elsewhere is a defect of the `web` layer. The
  keyboard pass checks it as an expected result (rows M-4, M-5, M-9), no longer as an
  observation. The pass found the build breaks it (M-4, M-5, M-9, D-7c in every full column);
  US-00-20-web fixes it.
- **Promote at US-00-20-web HUMAN_ACCEPTANCE** (moved from US-00-18-ops by the owner, 2026-12-02,
  so the rule and the behaviour land together): `apps/web/docs/patterns/09a-interactive-elements.md`
  → Keyboard: "After a locale switch the focus stays on the language control (D-03-10). Default
  Safari skips links and buttons on Tab (Option+Tab reaches them): never add `tabindex` to make
  up for it."; the same sentence about the locale switch in design README → App shell, Header
  menus.
- **Source:** owner, 2026-12-02; spec of US-00-18-ops, R14 (no rule named the landing); Promote
  moved by the owner, 2026-12-02 (US-00-18-ops review "For the human" item 1, R1)
- **Affects:** US-00-18-ops, US-00-20-web, US-03-13-ops; every later page with the header

### D-03-11 — A softer focus ring for buttons and links

- **Status:** DECIDED
- **Decision:** The focus ring of buttons and links (the `focus-ring` utility) stays 2px, its
  offset becomes 1px (was 2px), and `--ring` becomes `#cf6a36`, a muted orange (was `#c2410c`);
  `--ring` no longer follows `--primary`, which stays `#c2410c`. The `field-focus` border of
  inputs is unchanged. The ring keeps 3:1 on every surface a button or link sits on. Delivered by
  US-00-19-web, before the keyboard pass (US-00-18-ops depends on it). Supersedes the ring color
  of D-01-22 ("one 2px focus ring in `#c2410c`"); EPIC-01's file is not edited.
- **Open for US-00-19-web CLARIFICATION:** the Priority option card has its own ring
  (`ring-offset-2`); it takes the new color with the token; does its offset become 1px too?
- **Promote at US-00-19-web HUMAN_ACCEPTANCE:** `docs/design/mockups/_shared/mockup.js` — the
  `focus-ring` copy (`ring-offset-1`) and the `--ring` value wherever the mockups set it; the
  Priority card strings in `epic-02-projects/projects.js` and `epic-03-goals/goals.js` only if
  CLARIFICATION changes their offset (design README → "Preparing an epic's mockups", step 1;
  stories never write `docs/design/`).
- **Source:** owner, 2026-12-02 (feedback to `/so:epic EPIC-03`); BRD NFR-005, NFR-007; 09a
  Focus and Contrast
- **Affects:** US-00-19-web, US-00-18-ops, US-03-13-ops; every Goal web story (buttons and links)

### D-03-12 — The Priority option card takes the 1px ring offset

- **Status:** DECIDED
- **Decision:** The focus ring of the Priority option card (`priority-field.tsx`) gets a 1px
  offset (was 2px), the same as `focus-ring`; it takes the new `--ring` color through the token.
  The card keeps its own `has-focus-visible:` ring classes on the label, with `ring-offset-1`, and
  does not take the `focus-ring` utility.
  Delivered by US-00-19-web. Resolves the item D-03-11 left open for CLARIFICATION; the Promote of
  D-03-11 therefore includes the Priority card strings in `epic-02-projects/projects.js` and
  `epic-03-goals/goals.js`.
- **Source:** owner, 2026-12-02 (US-00-19-web CLARIFICATION Q1: "Yes, 1px (Recommended)")
- **Affects:** US-00-19-web, US-00-18-ops, US-03-13-ops; every Goal web story with an option card

### D-03-13 — What the keyboard pass records about the focus ring

- **Status:** DECIDED
- **Decision:** The keyboard pass checks only what a keyboard shows. Its visible-focus rows expect
  the ring of D-03-11 / D-03-12 (2px, `#cf6a36`, 1px offset) on buttons, links, pills, the toggle,
  menu items and the Priority option card, and the `field-focus` border (no ring) on text fields;
  the rows that land the focus on a page title record in words what the title shows. "No ring on
  a mouse click" and forced colors, handed over by US-00-19-web, are not rows of the pass: they
  are considered at EPIC-11 (the accessibility gate, D39).
- **Source:** owner, 2026-12-02 (US-00-18-ops CLARIFICATION Q11: "(a) + (d) (Recommended)")
- **Affects:** US-00-18-ops, US-03-13-ops; EPIC-11
- **Hands off to:** EPIC-11 (no ring on a mouse click, forced colors)

### D-03-14 — Creating under a Project that is being archived

- **Status:** DECIDED
- **Decision:** The `projects` contract method that `goals` uses to resolve the parent Project
  reads the Project row `FOR SHARE` inside the caller's Unit of Work. A concurrent Archive
  Project then either waits for the Goal to commit, or the create waits for the archive and
  answers `409 project_archived`; a Goal is never committed under a Project archived before it
  (BR-009, GOAL-AC-40, NFR-003). An integration test proves the order. Whether the later Goal
  mutations that depend on the Project's state (BR-011) use the same locking read is asked at
  their own CLARIFICATION.
- **Source:** owner, 2026-12-02 (US-03-01-api CLARIFICATION Q2: "Lock the Project row")
- **Affects:** US-03-01-api; later `goals` stories that read the Project's state

### D-03-15 — Goal response shape

- **Status:** DECIDED
- **Decision:** A Goal in an API response is `{ id, projectId, name (stored form), description:
string | null, priority: "P1"|"P2"|"P3", status: "active"|"completed", archived: boolean,
progress: integer 0–100, deadline: "YYYY-MM-DD" | null, version, createdAt }`. `status` and
  `archived` are separate fields (epic §2.1); `name_key` is never returned; the shape carries no
  Project name or Project state, and a read story adds what its screen needs. Create answers
  `201` with it and no `Location` header (D-02-10 precedent).
- **Source:** owner, 2026-12-02 (US-03-01-api CLARIFICATION Q4: "This shape"); D-02-10, ADR-012,
  ADR-006
- **Affects:** every `api` and `web` story of EPIC-03 that returns or reads a Goal

### D-03-16 — Goal Deadline format and vectors

- **Status:** DECIDED
- **Decision:** The Deadline is absent or `null` (no deadline), or a `YYYY-MM-DD` string that is
  a real Gregorian date with year `0001`–`9999`; past, today and future are all valid. Anything
  else (`2026-02-30`, `2026-1-1`, a time part, `""`, `0000-01-01`) is `400 validation_failed` on
  `deadline`. The rule has a shared vector set `deadlineVectors` (ADR-004): US-03-01-api writes
  it, the web stories import it.
- **Source:** owner, 2026-12-02 (US-03-01-api CLARIFICATION Q6: "Rule + shared vectors");
  GOAL-AC-06, GOAL-AC-11, ADR-006
- **Affects:** US-03-01-api, US-03-06-api, US-03-01-web, US-03-06-web

### D-03-17 — Goal details shape and which endpoints return it

- **Status:** DECIDED
- **Decision:** The Goal details shape is the D-03-15 shape unchanged (`projectId` kept) plus
  `project: { id, name (stored form), archived: boolean }`, read through the `projects` contract.
  `GET /goals/:id` and every later single-Goal endpoint (Edit, Archive, Restore, Complete,
  Reopen) return it; Create keeps the base D-03-15 shape as delivered by US-03-01-api. Amends
  D-03-15's "a read story adds what its screen needs".
- **Source:** owner, 2026-12-03 (US-03-02-api CLARIFICATION Q1: "Nested object", Q2: "Read +
  later single-Goal"); D-03-15, D-02-10, BR-011, epic §6 item 6
- **Affects:** US-03-02-api, every later single-Goal api story of EPIC-03 and the web stories
  that read them

### D-03-18 — How Goal progress is drawn

- **Status:** DECIDED
- **Decision:** Goal progress is shown as the formatted percentage text (ADR-020) plus a
  decorative native `<progress max="100" value={n}>` marked `aria-hidden`, styled once as a shared
  primitive (no inline `style`, pattern 09). The text carries the value for assistive
  technology; every Goal view that draws progress (Details, Goals List) reuses the primitive.
- **Source:** owner, 2026-12-03 (US-03-02-web CLARIFICATION Q2: "<progress> (Recommended)");
  mockup 09, design README → Details, pattern 09
- **Affects:** US-03-02-web, US-03-04-web

### D-03-19 — An empty or partly typed Deadline in the Goal forms

- **Status:** DECIDED — superseded by D-03-50 (2026-12-07) once its `US-00` web story is accepted
- **Decision:** In the Create and Edit Goal forms, an empty native date input is no deadline
  (`null`); an input that reports `validity.badInput` (a date only partly typed) is the
  `calendar_date` error under Deadline, "Enter a complete date." / "Введіть повну дату.", and the
  form is not sent. The decision is a pure function of `{ value, badInput }`; the real-browser
  behaviour is a manual check. The BFF request schema mirrors the api (D-03-16, `""` rejected).
- **Source:** owner, 2026-12-03 (US-03-01-web CLARIFICATION Q1: "Error if partly typed
  (Recommended)"); D-03-16
- **Affects:** US-03-01-web, US-03-06-web

### D-03-20 — Invalid Goals list filter values

- **Status:** DECIDED
- **Decision:** The Goals list read answers an invalid filter value (unknown archive view or
  `status`, a `priority` outside the allowed set, a non-UUID `projectId`) with
  `400 validation_failed` and `fieldErrors.<param>` (`is_in`, `is_uuid`), as D-02-15 does for
  Projects. The web normalizes the page URL, always sends a known value and shows the default for
  an unknown one (epic §3.1, GOAL-AC-18 "handled gracefully" stays on the page).
- **Source:** owner, 2026-12-03 (US-03-04-api CLARIFICATION Q1: "400 validation_failed
  (Recommended)"); D-02-15, epic §3.1, GOAL-AC-18
- **Affects:** US-03-04-api, US-03-05-web, US-03-10-web

### D-03-21 — The Goals archive view filters only the Goal's own flag

- **Status:** DECIDED
- **Decision:** The archive view of the Goals list read (`active` default, `archived`, `all`)
  filters only the Goal's own archive flag. A non-archived Goal of an archived Project is listed
  in `active` (and `all`), not in `archived`; its item carries `project.archived: true` so the UI
  can mark it. Project Details of an archived Project lists its Goals by their own flags.
- **Source:** owner, 2026-12-03 (US-03-04-api CLARIFICATION Q3: "Yes, Goal's own flag only
  (Recommended)"); epic §3.1 `view`, §2.4, BR-009
- **Affects:** US-03-04-api, US-03-04-web, US-03-05-web, US-03-10-web

### D-03-22 — Goals list item shape

- **Status:** DECIDED
- **Decision:** An item of the Goals list read is the D-03-17 Goal details shape (D-03-15 plus
  `project: { id, name, archived }`), the same DTO as `GET /goals/:id`.
- **Source:** owner, 2026-12-03 (US-03-04-api CLARIFICATION Q4: "D-03-17 details shape
  (Recommended)"); D-03-15, D-03-17
- **Affects:** US-03-04-api, US-03-04-web, US-03-05-web, US-03-10-web, US-03-12-api

### D-03-23 — Empty default Goals list read

- **Status:** DECIDED
- **Decision:** The Goals List page shows "No goals yet" with Create Goal for any empty default
  (`view=active`, no filter) read, including a Workspace whose Goals are all archived; it makes no
  second read. US-03-05-web, which brings the filters and their empty states, may refine that case
  (e.g. the filtered-empty block with a second read).
- **Source:** owner, 2026-12-03 (US-03-04-web CLARIFICATION Q1: "No goals yet (Recommended)");
  `ProjectListEmpty`, design README → Empty states
- **Affects:** US-03-04-web, US-03-05-web

### D-03-24 — Empty default Goals list read with archived Goals (refines D-03-23)

- **Status:** DECIDED
- **Decision:** When the default Goals list read (`view=active`, no filter) is empty, the page
  reads `view=all` once (one item is enough). No Goal in the Workspace → "No goals yet" with
  Create Goal and no filter row (D-03-23 unchanged for that case). Some Goal exists (all
  archived) → the filter row, "No goals match these filters" without Clear filters (no parameter
  to clear), and Create Goal in the header. No second read when the default read has rows.
- **Source:** owner, 2026-12-03 (US-03-05-web CLARIFICATION Q2: "Second read when empty
  (Recommended)"); D-03-23, design README → EPIC-03 Empty states
- **Affects:** US-03-05-web

### D-03-25 — Which refusal wins on a Goal mutation

- **Status:** DECIDED
- **Decision:** A Goal mutation that BR-011 forbids under an archived Project (Edit, Complete,
  Reopen, Restore Goal) and that several refusals apply to answers, in this order:
  `409 project_archived` → the Goal's own state code (`409 goal_archived` for Edit) →
  `409 stale_write`. Both archived codes are answered whatever the `version` (D-02-17 precedent).
  The Project's code comes first because recovery is "Restore Project, then Restore Goal" (BR-011).
- **Source:** owner, 2026-12-03 (US-03-06-api CLARIFICATION Q1: "project_archived first
  (Recommended)"); BR-011, D-02-17
- **Affects:** US-03-06-api, US-03-06-web, the later Goal lifecycle api stories (Complete, Reopen,
  Restore) and their web stories

### D-03-26 — Where a successful Edit Goal returns

- **Status:** DECIDED
- **Decision:** Save, Cancel and the back link of the Edit Goal page return to the page Edit was
  started from, as D-02-20 does for Edit Project. Edit on a Goals List row → the Goals List in the
  filters it showed (`view`, `status`, `projectId`, `priority`), back link "Goals". Edit on Goal
  Details, an edit URL opened directly, or an unknown or tampered origin → Goal Details.
  `409 goal_archived` / `project_archived` and the archived-gate redirect always go to Goal
  Details. Overrides epic §3.2 "Successful Edit Goal → `/goals/[id]`" and GF-04 step 5 for the
  list origin only.
- **Source:** owner, 2026-12-03 (US-03-06-web CLARIFICATION Q1: "Return to origin
  (Recommended)"); D-02-20, story AC-2
- **Affects:** US-03-06-web

### D-03-27 — A target-state repeat under an archived Project (refines D-03-25)

- **Status:** DECIDED
- **Decision:** A Goal transition whose target state is already reached answers `200` with the
  current Goal and no effect (no change, no `version` increment, no history entry) even when its
  Project is archived: Archive of an archived Goal, Restore of a non-archived Goal, and likewise
  Complete of a Completed and Reopen of an Active Goal. The D-03-25 order (`project_archived`
  first) applies only to a transition that would change the Goal (NFR-003 D30, ADR-016 §4; BRD
  wins over an epic decision).
- **Source:** owner, 2026-12-03 (US-03-07-api CLARIFICATION Q2: "200, no effect (Recommended)");
  NFR-003 D30, ADR-016 §4, D-03-25
- **Affects:** US-03-07-api, US-03-07-web, US-03-08-api, US-03-08-web

### D-03-28 — A Goal transition refused with `409 project_archived` on Goal Details

- **Status:** DECIDED
- **Decision:** When a Goal transition on Goal Details (Archive, Restore Goal, and likewise Mark as
  Completed and Reopen) answers `409 project_archived` because the Project was archived after the
  page loaded, the web tells it apart from other failures: the page is re-read, a `warning` toast
  says the Project was archived so the Goal was not changed (wording as Edit's
  `projectArchivedNotSaved`), and no "try again" is shown. A confirmation dialog closes and the
  focus goes to the page title; an immediate action keeps the focus on its (now disabled) control,
  or the page title when the control is gone. The re-read page's banner says what to do next.
  The BFF adapter lists `[409, 'project_archived']` as expected (pattern 07).
- **Source:** owner, 2026-12-03 (US-03-07-web CLARIFICATION Q1: "Specific warning toast
  (Recommended)"); D-03-07, D-03-25, FR-049
- **Affects:** US-03-07-web, US-03-08-web

### D-03-29 — A target-state repeat on an archived Goal (refines D-03-27)

- **Status:** DECIDED
- **Decision:** Complete of a Goal that is already Completed and Reopen of a Goal that is already
  Active answer `200` with the current Goal and no effect (no change, no `version` increment, no
  history entry) also when the Goal itself is archived, and whether or not its Project is
  archived. `409 goal_archived` (and `409 project_archived` before it, D-03-25) applies only to a
  Complete or Reopen that would change the Goal. Same rule as Archive and Restore (D-03-27).
- **Source:** owner, 2026-12-03 (US-03-08-api CLARIFICATION Q1: "200, no effect (Recommended)");
  NFR-003 D30, ADR-016 §4, D-03-27
- **Affects:** US-03-08-api, US-03-08-web

### D-03-30 — A Goal transition refused by the Goal's own state on Goal Details (extends D-03-28)

- **Status:** DECIDED
- **Decision:** When Mark as Completed or Reopen on Goal Details answers a `409` with the Goal's
  own state code because the Goal changed after the page loaded — `goal_archived` (Complete,
  Reopen) or `goal_progress_below_100` (Complete) — the web handles it like D-03-28: the BFF
  adapter lists those codes as expected (pattern 07), the page is re-read, a confirmation dialog
  closes with the focus on the page title, an immediate action keeps the D-03-28 focus rule, and
  one `warning` toast says the Goal changed elsewhere so it was not changed, with no "try again".
  The re-read page shows what can be done now.
- **Source:** owner, 2026-12-03 (US-03-08-web CLARIFICATION Q1: "Like D-03-28 (Recommended)");
  D-03-28, ADR-016 §6, FR-049
- **Affects:** US-03-08-web

### D-03-31 — The `formatPlural` signature

- **Status:** DECIDED
- **Decision:** The plural formatter of ADR-020 is `formatPlural(locale, messages, count)`, locale
  first like the other `features/i18n` formatters (`formatCalendarDate(locale, iso)`,
  `formatPercent(locale, value)`). ADR-020 marks the signature as a detail, so the ADR is not
  changed; every later count message calls it this way.
- **Source:** owner, 2026-12-04 (US-03-09-web CLARIFICATION Q2: "Locale first (Recommended)");
  ADR-020 Plurals
- **Affects:** US-03-09-web and every later story with a count message

### D-03-32 — The `weeks` timezone-history backfill is a one-off SQL migration (exception to ADR-017)

- **Status:** DECIDED
- **Decision:** Every Workspace that exists before US-03-11-api gets one timezone-history entry
  through a one-off SQL data migration in `migration.sql` (pattern 06):
  `effective_from_week = date_trunc('week', users.created_at AT TIME ZONE users.time_zone)::date`
  with `time_zone = users.time_zone`, for the Workspace's OWNER account. This SQL timezone
  arithmetic is an accepted one-time exception to ADR-017 (Option D rejected it for the rule);
  it applies to this backfill only, and every runtime week calculation stays in
  `modules/weeks/domain/`. An integration test runs the committed SQL and compares its result
  with the domain function on DST-edge instants; a timezone name PostgreSQL does not know fails
  the migration loudly. ADR-017 is not changed.
- **Source:** owner, 2026-12-04 (US-03-11-api CLARIFICATION Q1: "SQL migration (Recommended)",
  "users.created_at (Recommended)"); ADR-014, ADR-017, D-03-03
- **Affects:** US-03-11-api

### D-03-33 — Which timezone-history entry owns an instant at a timezone switch

- **Status:** DECIDED
- **Decision:** For an instant, the Workspace's timezone is that of the entry whose
  `effective_from_week` Monday 00:00, taken in the entry's **own** timezone, is the latest
  instant ≤ the given instant. Moving east (overlap) the new entry takes over at its own Monday
  00:00; moving west (gap) the old entry keeps the instant until the new entry's Monday 00:00.
  `weeks` implements it in US-03-11-api and unit-tests it with two entries both ways; EPIC-04
  and EPIC-09 (which writes the second entry) inherit it.
- **Source:** owner, 2026-12-04 (US-03-11-api CLARIFICATION Q3: "Settle now (Recommended)");
  BR-018, ADR-014 → Timezone per week
- **Affects:** US-03-11-api, EPIC-04, EPIC-09
- **Hands off to:** EPIC-04, EPIC-09

### D-03-34 — The Overdue flag is on the Goal by ID read only (amends D-03-17, D-03-22)

- **Status:** DECIDED
- **Decision:** Only `GET /goals/:id` reports Overdue: its response is the D-03-17 Goal details
  shape plus `overdue`, a separate response DTO that extends the details shape. The single-Goal
  mutations (Edit, Archive, Restore, Complete, Reopen) keep the D-03-17 shape, and the Goals list
  items keep the D-03-22 shape, without `overdue`. D-03-17 and D-03-22 otherwise stand.
- **Source:** owner, 2026-12-04 (US-03-12-api CLARIFICATION Q1: "Only GET /goals/:id
  (Recommended)"); FR-021, D13, design README → EPIC-03 "Overdue" (Goal Details only)
- **Affects:** US-03-12-api, US-03-12-web

### D-03-35 — Warning badges get their own text color

- **Status:** DECIDED
- **Decision:** The text of `.badge-warning` uses a badge-only text token that reaches 4.5:1 on
  `--warning-soft` (WCAG 1.4.3), and `theme.spec.ts` asserts that pair. `--warning` itself is not
  changed, so warning banners, toasts and state icons keep their look. The change shows on the
  Overdue badge and on the P2 Priority badge (Projects and Goals pages). The same gap of
  `.badge-success` is not fixed here: it goes to the EPIC-11 accessibility gate. The mockup
  copies follow at the next mockup sync.
- **Source:** owner, 2026-12-04 (US-03-12-web CLARIFICATION Q1: "Окремий токен для бейджів
  (Recommended)"); NFR-005, web pattern 9a (contrast)
- **Affects:** US-03-12-web
- **Hands off to:** EPIC-11 (`.badge-success` contrast)

### D-03-36 — Create Goal from a Project locks the Project

- **Status:** DECIDED
- **Decision:** When Create Goal is opened with a usable `?projectId=` (from the Create Goal button
  of Project Details or by loading `goals/create?projectId=` directly), that Project is
  preselected and locked: it is shown as text, the same way Edit Goal shows the Project, and
  cannot be changed. Replaces "preselected and changeable" (US-03-03-web AC-1, design README →
  EPIC-03 "Create from a Project", runbook GF-1 and GP-2). An unusable `projectId` and "No active
  project" stay as delivered (US-03-03-web AC-2, AC-3). GOAL-AC-10 ("preselects") is met either
  way; the epic is not changed.
- **Promote at US-03-14-web HUMAN_ACCEPTANCE:** design README → EPIC-03 "Create from a Project":
  "The Project is preselected and shown as text that cannot be changed, as on Edit Goal"; mockup
  `06-create-goal.html` From Project state shows the Project as text (design README → "Preparing
  an epic's mockups"; stories never write `docs/design/`).
- **Source:** owner, 2026-12-05 (amend feedback to the EPIC-03 backlog); GOAL-AC-10, GF-02
- **Affects:** US-03-14-web, US-03-15-ops

### D-03-37 — Enter on a closed select opens its list

- **Status:** DECIDED
- **Decision:** Enter on a closed select opens its list and never submits the form, in Chrome,
  Firefox and Safari, for every select (today the Project select of Create Goal and the Status,
  Project and Priority filters of the Goals List). Arrow Up, Arrow Down and Space keep working.
  Observed before the change: Enter on the Project select submits Create Goal in all three
  browsers, and the selects open only with Arrow Up / Arrow Down and Space. Supersedes design
  README → Foundations → Forms "Enter is left alone on … a native `select`" (for the select) and
  pattern 10a "A textarea, `select`, … keep Enter"; runbook GF-7 goes back to "does not submit".
- **Promote at US-00-21-web HUMAN_ACCEPTANCE:** design README → Foundations → Forms: "Enter on a
  closed select opens its list and does not submit (D-03-37)", and "a native `select`" removed
  from the list that keeps Enter; `apps/web/docs/patterns/10a-form-primitives.md` → the Enter
  rule and the `Select` line, with the mechanism the story settles.
- **Source:** owner, 2026-12-05 (amend feedback to the EPIC-03 backlog); FR-051, NFR-005 D39
- **Affects:** US-00-21-web, US-03-15-ops; every later form or filter with a select
- **Amended by:** D-03-40 (Safari).

### D-03-38 — A locked Project archived while Create Goal is open

- **Status:** DECIDED
- **Question:** With the Project locked (D-03-36), what does Create Goal offer when the submit is
  refused with `409 project_archived` because that Project was archived after the form opened?
  US-03-03-web AC-4 shows the error under the Project select and no longer offers that Project,
  which a locked Project cannot do.
  - (a) **Recommended:** the error is shown at the Project, the values are kept and the Project
    field becomes the select of the remaining Active Projects (none selected), as delivered for
    the open-select case; with none left, the select is empty and the error stays. The user keeps
    the typed Goal and may create it elsewhere.
  - (b) The Project stays locked text with the error; the only way on is the back link or Cancel
    to the (now archived) Project; the typed values are lost on leaving.
- **Decision:** (a). When the submit is refused with `409 project_archived`, the error is shown at
  the Project, the other values are kept and the Project field becomes the select of the
  remaining Active Projects with none selected; with none left the select is empty and the error
  stays.
- **Source:** backlog-sync, 2026-12-05 (D-03-36 vs US-03-03-web AC-4); BR-009, GOAL-AC-40; owner,
  2026-12-05 (US-03-14-web CLARIFICATION Q1: "(a) Unlock to a select (Recommended)")
- **Affects:** US-03-14-web (its CLARIFICATION)

### D-03-39 — The Projects and Goals Lists load 50 rows, then Load More

- **Status:** DECIDED
- **Decision:** The Projects List and the Goals List show their first 50 rows, then a Load More
  control that adds the next 50; no virtualization and no infinite scroll. The API does not
  change (ADR-013 → Unpaged lists: `limit` 50 within 1–100, `cursor`); both lists move from the
  server gate to TanStack Query (ADR-019 → Outgrowing a gate). Other readers of the same
  endpoints stay unpaged: the Create Goal Project select, the Goals List Project filter options,
  the Goals section of Project Details, `hasAnyGoal` and the Projects List Goals counts.
- **Follow-ups done (owner, 2026-12-05, commit 4acc679):** EPIC-02 PRJ-BR-026 and PRJ-AC-046
  (Projects List); EPIC-03 §3.1 and GOAL-AC-45 (Goals List); ADR-013 → Unpaged lists and → Web
  amended; ADR-019 → Amendment (2026-12-05); design README → EPIC-03 → Load More and the Load More
  states of mockups 01 and 17.
- **Promote at US-03-16-web HUMAN_ACCEPTANCE:** the two ADR-019 details settled at its
  CLARIFICATION (ended session in a BFF `GET` read, read-query retry) → web patterns §4, §6, §7 or
  §11; the Load More control: the settled label, pending label, failure copy and focus after
  loading replace the **PROPOSAL** of design README → EPIC-03 → Load More and the notes of mockups
  01 and 17 (stories never write `docs/design/`), and pattern 9a if another list must follow it.
- **Source:** owner, 2026-12-05 (amend feedback to the EPIC-03 backlog); ADR-013, ADR-019;
  FR-013, FR-017; EPIC-02 PRJ-BR-026, PRJ-AC-046; GOAL-AC-45
- **Split (owner, 2026-12-05, HUMAN_BACKLOG_APPROVAL):** US-03-16-web builds Load More and the
  whole TanStack list mechanic on the Goals List (risk `high`, confirmed) and settles the two
  ADR-019 details; US-03-17-web repeats it on the Projects List and depends on US-03-16-web.
- **Affects:** US-03-16-web, US-03-17-web; later lists (EPIC-04 Contributions, EPIC-05 Progress
  History) reuse the TanStack read of US-03-16-web
- **Hands off to:** EPIC-04, EPIC-05

### D-03-40 — Safari: Enter on a closed select does not open it

- **Status:** DECIDED
- **Decision:** Amends D-03-37 for Safari. Safari does not open a native `select` by script
  (`showPicker()`), so there Enter, Shift+Enter and Alt+Enter on a closed select are prevented —
  the form is not submitted and the focus does not move — but the list stays closed; Space and
  Arrow Up / Arrow Down open it. Chrome and Firefox open the list on Enter as D-03-37 says.
  US-00-21-web is accepted with this limitation. A new EPIC-03 web story replaces the native
  `select` with a non-native listbox so that Enter opens the list in every browser; it changes
  design README → Foundations → Forms "A choice from a list is a native `select`" and is added
  by a backlog amend after US-00-21-web is accepted. The D-03-37 Promote text for pattern 10a and
  design README → Forms names the Safari limitation.
- **Source:** owner, 2026-12-06 (US-00-21-web HUMAN_ACCEPTANCE manual check and CLARIFICATION
  Q4: "погоджуюсь, приймаємо з обмеженням Safari і нова історія"); FR-051, NFR-005
- **Sliced (backlog v9, 2026-12-07, EPIC_REVIEW F1):** US-03-18-web (the non-native `Select`)
  and US-03-19-ops (re-run of GF-7, GL-4, GL-5 and every other row it changes).
- **Promote at US-03-18-web HUMAN_ACCEPTANCE:** design README → Foundations → Forms: "A choice
  from a list is a native `select`" replaced by the settled `Select`, and the Safari limitation
  of D-03-37 / D-03-40 removed; design README → EPIC-03 → Filters "three native selects" → three
  selects; `apps/web/docs/patterns/10a-form-primitives.md` → the `Select` line and the Enter rule
  with the mechanism the story settles (stories never write `docs/design/`).
- **Affects:** US-00-21-web, US-03-15-ops (GF-7, GL-4 expect the Safari limitation),
  US-03-18-web, US-03-19-ops

### D-03-41 — An ended session in a BFF `GET` read

- **Status:** DECIDED
- **Decision:** Settles the first ADR-019 open detail. A BFF `GET` read route that meets
  `session_invalid`, `session_expired` or `session_missing` answers `401 { code }` and changes no
  session state (pattern 11 unchanged: no new `GET` exception). The client query replaces the page
  with `/api/session/clear?locale=<locale>&returnTo=<current internal path>`, which probes the
  session, ends it only when NestJS or the session row says so, and redirects (Login, Session
  Expired or back). `useSessionEndedRedirect` stays for mutations, whose routes already ended the
  session.
- **Source:** owner, 2026-12-07 (US-03-16-web CLARIFICATION Q1, option "GET returns 401");
  ADR-019 → Amendment (2026-12-05); web patterns 02, 07, 11
- **Promote at US-03-16-web HUMAN_ACCEPTANCE:** web pattern 07 or 11 (D-03-39).
- **Affects:** US-03-16-web, US-03-17-web, every later TanStack list (EPIC-04, EPIC-05)
- **Hands off to:** EPIC-04, EPIC-05

### D-03-42 — Read queries are not retried and not refetched on focus

- **Status:** DECIDED
- **Decision:** Settles the second ADR-019 open detail. The web `QueryClient` defaults queries to
  `retry: false` and `refetchOnWindowFocus: false`; refetch on invalidation and on mount stay as
  TanStack has them. A failed read shows its failure at once and the user repeats it with Try
  again. Mutations are unchanged (ADR-016 §6).
- **Source:** owner, 2026-12-07 (US-03-16-web CLARIFICATION Q2, option "No retry, no focus
  refetch"); ADR-019 → Amendment (2026-12-05); ADR-016 §6
- **Promote at US-03-16-web HUMAN_ACCEPTANCE:** web pattern 05 or 06 (D-03-39).
- **Affects:** US-03-16-web, US-03-17-web, every later TanStack query (EPIC-04, EPIC-05)
- **Hands off to:** EPIC-04, EPIC-05

### D-03-43 — "No goals yet" is decided by one `hasAnyGoal` read (amends D-03-24)

- **Status:** DECIDED
- **Decision:** Amends D-03-24 for the TanStack Goals List (ADR-019 "One list, one place"). The
  server no longer reads the default list for the header. When the URL has no filter, the page
  reads `hasAnyGoal()` (`view=all&limit=1`) once on the server, even when the list has rows. That
  one read decides both the header Create Goal (hidden when there is no Goal) and which empty
  state the client list shows ("No goals yet" without a filter row vs "No goals match these
  filters" without Clear filters). With a filter in the URL, nothing extra is read. The visible
  outcomes of D-03-23 and D-03-24 do not change; only the reads do. D-03-24 "No second read when
  the default read has rows" is replaced.
- **Source:** owner, 2026-12-07 (US-03-16-web CLARIFICATION Q3, option "Server hasAnyGoal");
  ADR-019 → One list, one place; D-03-23, D-03-24
- **Affects:** US-03-16-web; US-03-17-web where the Projects List has the same kind of read

### D-03-44 — The Load More control: copy, pending state and focus

- **Status:** DECIDED
- **Decision:** Settles the PROPOSAL of design README → EPIC-03 → Load More. Label "Load more" /
  "Завантажити ще". While the next rows load, the button uses pattern 9a `Button isLoading` with
  `keepFocus`: a spinner, the label stays, a hidden "Loading…" for screen readers, and the focus
  is not lost; the mockup's swap of the label to "Loading…" is not used. On a failure, one line
  "Couldn't load more goals." / "Не вдалося завантажити більше цілей." appears under the table and
  the button becomes "Try again" / "Спробувати ще раз". After a page loads, the focus stays on the
  button while it remains. When the button goes away after the last page, the focus moves to the
  name link of the first new row. There is no "N more loaded" announcement. The Projects List
  uses the same control with its own noun in the failure line.
- **Source:** owner, 2026-12-07 (US-03-16-web CLARIFICATION Q5: "Spinner, label stays",
  "Accept as proposed"); design README → EPIC-03 → Load More; web pattern 9a
- **Promote at US-03-16-web HUMAN_ACCEPTANCE:** per D-03-39 (design README PROPOSAL, mockups 01
  and 17 notes, pattern 9a).
- **Affects:** US-03-16-web, US-03-17-web

### D-03-45 — The paged Projects List reads its counts in the BFF and decides Create from its own query (amends D-03-04 for the list)

- **Status:** DECIDED
- **Decision:** For the TanStack Projects List (D-03-39), the BFF `GET /api/projects` reads one
  Projects page and `GET /goals/counts` and returns each item with its Goals count; the counts
  refresh with every page and every refetch, a failed counts read fails the page like a failed
  Projects read, and Create Goal invalidates the Projects list query too. This replaces "the web
  composes both on the server (ADR-019 gate)" of D-03-04 for the Projects List only; Project
  Details is unchanged. The header Create Project is a client action that observes the list query
  of the URL's `status` (no second read, no server read, unlike D-03-43): hidden while the first
  page loads, hidden when the first page of Active or All is empty, shown otherwise. Visible
  outcomes do not change; the api does not change.
- **Source:** owner, 2026-12-07 (US-03-17-web CLARIFICATION Q1 "BFF merges counts", Q2 "Client,
  watches list"); ADR-019 → One list, one place, Amendment (2026-12-05); D-03-04, D-03-43
- **Affects:** US-03-17-web

### D-03-46 — The shared `Select` is built on `@radix-ui/react-select`

- **Status:** DECIDED
- **Decision:** The owner approves `@radix-ui/react-select` as a new `apps/web` dependency, pinned
  exactly, for the shared `Select` primitive (`components/ui/select.tsx`) that replaces the native
  `select` (D-03-40). Every select of this and later epics uses that primitive. If the package
  rejects `""` as an item value, the empty choice ("All …", an unselected Project) is mapped to a
  sentinel inside the primitive or at the caller; the form and URL values stay `""`.
- **Source:** owner, 2026-12-07 (US-03-18-web CLARIFICATION Q1 "@radix-ui/react-select");
  AGENTS.md §5; D-03-40
- **Affects:** US-03-18-web, US-03-19-ops, every later select

### D-03-47 — Firefox Ctrl+Enter (F-6) goes to the EPIC-11 accessibility gate

- **Status:** DECIDED
- **Decision:** The known miss F-6 (Firefox on macOS: Ctrl+Enter does not submit a create or edit
  form; Cmd+Enter does, and Chrome and Safari submit on both; runbook rows F-6, GF-7 run 3 and
  GF-8) is not fixed in EPIC-03. EPIC-11 checks Ctrl+Enter in Firefox on Windows, which no pass
  has run: if it submits there, F-6 is closed as a macOS particularity with no change; if it does
  not, that is a breach of FR-051 and becomes a web story.
- **Source:** owner, 2026-12-07 (EPIC_REVIEW F7 at HUMAN_EPIC_ACCEPTANCE); BRD FR-051;
  US-03-15-ops and US-03-19-ops results
- **Affects:** EPIC-11
- **Hands off to:** EPIC-11

### D-03-48 — After Clear filters the focus moves to the first filter

- **Status:** DECIDED
- **Decision:** Clear filters removes itself, and today no element holds the focus afterwards
  (runbook GL-6; WCAG 2.4.3). After Clear filters the focus moves to the first filter control of
  the bar (Status on the Goals List). Delivered by a `US-00` web story at the start of EPIC-04,
  before its first filtered list, which follows the same rule; runbook GL-6 then expects that
  landing.
- **Source:** owner, 2026-12-07 (EPIC_REVIEW F7 at HUMAN_EPIC_ACCEPTANCE: "фокус на перший
  фільтр"); BRD NFR-005; US-03-13-ops review finding 4
- **Affects:** EPIC-04 (a `US-00` web story), every later list with Clear filters
- **Hands off to:** EPIC-04

### D-03-49 — `deleteExpired` over its batch limit is fixed at the start of EPIC-04

- **Status:** DECIDED
- **Decision:** `PrismaAttemptCounterRepository.deleteExpired` (EPIC-01) can delete more rows than
  its `limit`: `DELETE … WHERE id IN (SELECT … LIMIT n FOR UPDATE SKIP LOCKED)` lets PostgreSQL
  run the subquery more than once under some plans (3 rows for a limit of 2 and 150 for 100 in one
  `test:int` run of EPIC_REVIEW v3). Only expired rows are deleted, so no data is lost; the batch
  bound and the test's stability are. Fixed by a `US-00` api story at the start of EPIC-04 that
  selects the batch once (a `MATERIALIZED` CTE); not fixed in EPIC-03.
- **Source:** owner, 2026-12-07 (EPIC_REVIEW F10 at HUMAN_EPIC_ACCEPTANCE)
- **Affects:** EPIC-04 (a `US-00` api story)
- **Hands off to:** EPIC-04

### D-03-50 — The Goal forms move to the shared DatePicker at the start of EPIC-04

- **Status:** DECIDED
- **Decision:** Every date field of the product is the shared `DatePicker`: a button with the
  field surface that opens our calendar, built on `react-day-picker` in a
  `@radix-ui/react-popover` panel (both dependencies approved; versions pinned by the story).
  The native date input is no longer used, because its format and calendar differ by browser and
  system. The Deadline of Create Goal and Edit Goal is reworked to it by a `US-00` web story at
  the start of EPIC-04, before the Contributions forms and filters, which use the same
  component: the date is chosen in the calendar and not typed, the caption has a month and a
  year Select, and Clear removes the optional date. D-03-19 (a partly typed date,
  `validity.badInput`) is superseded: its error text and its check are removed with the native
  input. The rule is in `docs/design/README.md` → Foundations → Dates; the mockup is
  `docs/design/mockups/epic-03-goals/06-create-goal.html`, state Deadline calendar.
- **Source:** owner, 2026-12-07 (design session for the EPIC-04 mockups: "підтверджую варіант C
  і залежності"; "потрібно додати сторю на переробку форм по створенню та редагуванню цілей")
- **Affects:** EPIC-04 (a `US-00` web story; every date field of EPIC-04 and later epics);
  supersedes D-03-19
- **Hands off to:** EPIC-04
