---
artifact_type: epic_decisions
epic: EPIC-04
version: 36
updated_at: 2026-12-11T23:08:22Z
produced_by: backlog-sync
---

# EPIC-04 — Decisions

Seeded at BACKLOG_SYNC. D-04-01…05 record the owner's decisions passed with `/so:epic EPIC-04`
(2026-12-07); D-04-06 is the open product question the owner left for a story's clarification;
D-04-07…11 are placements by backlog-sync that the human confirms or changes at
HUMAN_BACKLOG_APPROVAL; D-04-12 and D-04-13 record the owner's feedback at that gate (2026-12-08, four
rounds); D-04-09 was rewritten at the fifth; D-04-14 records the sixth; D-04-15 records the owner's
answers at the clarification of US-00-24-web (2026-12-08); D-04-16 records the answer at the
clarification of US-00-25-web and the backlog amend that follows it (2026-12-08); D-04-17
records an answer at the clarification of US-04-01-api; D-04-18 records the owner's change of
BR-008 and the backlog amend that adds its stories (2026-12-08); D-04-19…31 record answers at
story clarifications (2026-12-08…10). D-04-11 and D-04-17 gained their EPIC-11 and EPIC-09
hand-off lines after the epic review (2026-12-11). D-04-32…36 record the owner's feedback at
HUMAN_EPIC_ACCEPTANCE (2026-12-11) and the backlog amend (v11) that slices it; D-04-33 and D-04-36
are placements by backlog-sync that the owner confirms or changes at HUMAN_BACKLOG_APPROVAL;
D-04-37 records an answer at the clarification of US-00-27-web; D-04-38 records the owner's
extension of the folder rule to `src/providers` and the backlog amend (v12) that slices it.
D-04-43 and D-04-44 were added after the epic review v5 (2026-12-12): the Goal option label the
owner set at the acceptance of US-04-23-web, and the review finding that waits for later work.
D-04-45 records the owner's answers to the epic review v6 (2026-12-12). D-04-46 records the
owner's feedback at HUMAN_EPIC_ACCEPTANCE (2026-12-12) and the backlog amend (v13) that slices it.

### D-04-01 — Foundation stories at the start of EPIC-04

- **Status:** DECIDED
- **Decision:** Before the Contributions screens, the work EPIC-03 handed off is delivered as
  `US-00` stories (folders under `epic-00/`, decisions in this file):
  1. **`deleteExpired` batch bound** (D-03-49): the batch is selected once (a `MATERIALIZED`
     CTE) → US-00-23-api.
  2. **Focus after Clear filters** (D-03-48): the focus moves to the first filter control of the
     bar → US-00-24-web, before the first filtered list of this epic (US-04-09-web), which
     follows the same rule.
  3. **Shared `DatePicker`** (D-03-50): `react-day-picker` in a `@radix-ui/react-popover` panel
     (both dependencies approved by the owner on 2026-12-07; versions pinned by the story), and
     the Deadline of Create Goal and Edit Goal reworked to it → US-00-25-web, before the
     Contributions forms and filters. D-03-19 is superseded. Rule: design README → Foundations →
     Dates; mockup `epic-03-goals/06-create-goal.html`, state Deadline calendar.
  4. **Shared paged-list hook** (D-03-39): considered here; placement in D-04-07.
- **Source:** owner, 2026-12-07 (feedback passed with `/so:epic EPIC-04`); D-03-39, D-03-48,
  D-03-49, D-03-50
- **Affects:** US-00-23-api, US-00-24-web, US-00-25-web, US-00-26-web, US-04-15-ops

### D-04-02 — `from` later than `to` is a validation error

- **Status:** DECIDED
- **Decision:** A From later than To is not applied: both date fields are marked, one message
  under them ("From can't be later than To."), the URL and the rows keep the last valid range and
  no request is sent; a URL opened with such a pair shows the same message and a block instead of
  rows. The api refuses the pair too. The rule is implemented on both sides, so it has shared
  validation vectors (ADR-004), written by US-04-05-api.
- **Source:** owner, 2026-12-07 (design session); EPIC-04 §13 question 2; design README → EPIC-04
  → Filters
- **Affects:** US-04-05-api, US-04-09-web

### D-04-03 — A Contribution has a `version`; Delete sends none

- **Status:** DECIDED
- **Decision:** Every Contribution response carries `version`. Edit sends the version it read; a
  stale edit is `409 stale_write`, after which the dialog stays open, reloads the saved values and
  shows the "changed somewhere else" banner of Edit Goal; nothing is retried. Delete sends no
  version.
- **Source:** owner, 2026-12-07; ADR-012 (amended 2026-12-07); EPIC-04 §11; design README →
  EPIC-04 → Edit
- **Affects:** US-04-04-api, US-04-05-api, US-04-07-api, US-04-08-api, US-04-13-web

### D-04-04 — The link from Goal Details opens the list up to today

- **Status:** DECIDED
- **Decision:** The Contributions section of Goal Details links to
  `/contributions?goalId=…&to=<today>` with no `from`. Only `to` means everything up to that day,
  so the list shows every Contribution of the Goal and the line under the filters says "Up to
  <date>". `to` alone (and `from` alone) is a valid filter on the api and in the web.
- **Source:** owner, 2026-12-07; design README → EPIC-04 → From Goal Details, Filters
- **Affects:** US-04-05-api, US-04-06-api, US-04-06-web, US-04-09-web, US-04-11-web

### D-04-05 — A filled `destructive` button and a form dialog

- **Status:** DECIDED
- **Decision:** The confirm button of an action that removes data is a new filled `destructive`
  button variant (white on `--destructive`) with the trash icon; first used by Delete
  Contribution (US-04-08-web); Archive keeps the primary button. A dialog that holds a form is
  `max-w-lg`, has a close control in the title row, opens with the focus on its first field that
  needs input, and has 16 px padding below 360 px; first used by Add Contribution
  (US-04-04-web).
- **Source:** owner, 2026-12-07; design README → Foundations → Actions, Dialogs
- **Affects:** US-04-04-web, US-04-07-web, US-04-08-web

### D-04-06 — A `goalId` that is not of the selected `projectId`

- **Status:** DECIDED
- **Question:** The list URL (or the filters) can carry a `goalId` whose Goal belongs to another
  Project than `projectId`. Is that an empty result, a validation error, or is the Goal filter
  cleared? EPIC-04 §13 question 2; design README → EPIC-04 → Filters "Open for the story".
- **Decision:** An empty result. `projectId` and `goalId` are a plain AND (CON-AC-35): a `goalId`
  whose Goal is in another Project than `projectId` answers `200` with an empty page
  (`items: []`, `nextCursor: null`), the same as a foreign or unknown `goalId`; it is not a
  validation error and the Goal filter is not cleared by the api.
- **Source:** owner, 2026-12-09, CLARIFICATION of US-04-05-api (Q1); CON-AC-35, ADR-011
- **Affects:** US-04-05-api, US-04-06-api, US-04-09-web

### D-04-07 — The shared paged-list hook is extracted before the Contributions List

- **Status:** DECIDED
- **Decision:** `useGoalList` and `useProjectList` are near copies (first rows, Load More,
  first-rows retry, ended session, focus after the last page); the Contributions List is the third
  paged list (D-03-39). A foundation story (US-00-26-web) moves the shared mechanic into one hook
  under `src/hooks/` with both lists on it and no visible change, before US-04-05-web, which then
  uses it. The alternative, extracting it inside the Contributions List story, makes that story
  touch three features.
- **Source:** backlog-sync, 2026-12-07 (owner item D-03-39 "consider the shared paged-list hook");
  apps/api/AGENTS.md "new shared abstractions require at least two concrete use cases"; to be
  confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-00-26-web, US-04-05-web

### D-04-08 — Where the week, "today" and the Goal eligibility come from

- **Status:** DECIDED
- **Decision:** The rest of ADR-014 — week rows, the finalized state, the shared lock that every
  Contribution mutation takes, the week of a local date — is the first api story
  (US-04-01-api), with no HTTP endpoint. The web never computes "today" or a week (ADR-014 →
  Web, ADR-017), so an api read returns today, the current week and the week of a given date
  (US-04-02-api); the Add dialog, the DatePicker limit, the default range line, the Goal Details
  link and the cross-week status line use it. The `goals` contract method that answers "can this
  Goal take a Contribution on this date" (current state, Project Active, Active and not archived
  during part of the date, the pre-creation exception) is its own story (US-04-03-api, D-03-05),
  so Create stays one module plus contract calls.
- **Source:** backlog-sync, 2026-12-07 (ADR-014 Consequences, D-03-03, D-03-05); to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-04-01-api, US-04-02-api, US-04-03-api, US-04-04-api, US-04-07-api,
  US-04-08-api, US-04-04-web, US-04-06-web, US-04-11-web, US-04-13-web

### D-04-09 — No success notification on Create; a status line when the entry is outside the list

- **Status:** DECIDED
- **Decision:** A successful Create shows no success notification (BRD FR-049, D31): the dialog
  closes, the page stays and its data refresh. On the Contributions List, when the Contribution
  just added is not in the list as shown (its date outside the dates, or its Goal or Project
  outside the filters), one inline status line under the filters says it was saved and links to
  its week ("Show that week"), with Close; it disappears on the next change of a filter. An entry
  that is in the list gets no line. The line is an inline status of the page, which FR-049 does
  not count as a notification. Built by US-04-19-web.
- **Source:** owner, 2026-12-08, HUMAN_BACKLOG_APPROVAL (rejection with feedback, fifth round);
  BRD FR-049, D31; EPIC-04 CON-AC-11, CF-05 step 4 (commit 4804bae); design README → EPIC-04 →
  Saved outside the list; mockup `01-contributions-list.html`, state Saved outside the list
- **Affects:** US-04-04-web, US-04-12-web, US-04-19-web

### D-04-10 — Finalized weeks are seeded until EPIC-08

- **Status:** DECIDED
- **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
  (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
  seed, and the race with a running mutation with a concurrent lock in an integration test.
  EPIC-08 proves the same with its Finalize action and its workflow. Likewise no Progress Event
  exists before EPIC-05: US-04-17-api proves that Create, Edit and Delete leave the Goal's
  progress and `version` untouched; EPIC-05 proves that Progress Events are untouched
  (CON-AC-31). A profile timezone change arrives with EPIC-09: CON-AC-21, 22 are proven with a
  second timezone-history entry written by the test (D-03-33).
- **Source:** backlog-sync, 2026-12-07 (EPIC-03 precedent: 100% from seeded data); ADR-014;
  D-03-33
- **Affects:** US-04-01-api, US-04-04-api, US-04-07-api, US-04-08-api, US-04-17-api
- **Hands off to:** EPIC-05 (CON-AC-31 with real Progress Events, after US-04-17-api), EPIC-08
  (finalization racing a Contribution mutation through the Finalize workflow), EPIC-09 (a profile
  timezone change never moves a Contribution to another week)

### D-04-11 — Keyboard pass of the Contributions screens and the re-run of changed rows

- **Status:** DECIDED
- **Decision:** As in EPIC-03 (D-03-02), one ops story after the last web story runs the keyboard
  checklist of `docs/runbooks/keyboard-verification.md` on the Contributions screens (list,
  filters, Add, Edit, Delete dialogs, Goal Details section) in Chrome, Firefox and Safari, and
  re-runs the rows the foundation stories change: GL-6 (now the focus lands on the first filter,
  D-03-48) and the Deadline rows of the Goal forms (GF-1, GF-2, GF-6; DatePicker, D-03-50). Web
  stories cannot write `docs/runbooks/`. A defect it finds becomes a web story.
- **Source:** backlog-sync, 2026-12-07 (D-03-02 precedent, BRD NFR-005 D39, infra/AGENTS.md →
  Manual verification); to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-04-15-ops
- **Hands off to:** EPIC-11 — row CA-6 (Firefox, Add Contribution, Ctrl+Enter), not met in the
  US-04-15-ops pass, is the known F-6 miss on a new form and goes with F-6 under D-03-47, not to
  a web story of this epic (EPIC_REVIEW F5, owner, 2026-12-11)

### D-04-12 — Risk of the Contribution mutations, redistributed

- **Status:** DECIDED
- **Decision:** The owner lowers the risk by moving work out of the mutation stories:
  1. **Create** (US-04-04-api) stays `risk: high`, without the repeat behaviour (item 7).
  2. **Repeated create** (the repeat of ADR-016 §3; the old AC-4 of Create) is its own api story,
     US-04-16-api, `risk: normal`, right after Create. The web stories that send `requestId`
     (US-04-04-web, US-04-12-web) depend on it. Create has no repeat behaviour until
     US-04-16-api is DONE; no consumer calls Create before then and the epic merges into `dev`
     only after it, so ADR-016 §3 holds when the epic merges.
  3. **One internal function** of `contributions`, added by Create: lock the weeks (one or more,
     ascending, ADR-014), check the Goal through the eligibility contract (US-04-03-api), run the
     caller's write, in one transaction. Edit and Delete reuse it.
  4. **Edit** (US-04-07-api) and **Delete** (US-04-08-api) are `risk: normal`: the cross-module
     transaction is built and reviewed once, in Create. This is the owner's reading of
     `story_rules.risk` for these stories; SPECIFICATION may still raise a risk.
  5. **Goal/Project lifecycle and Contributions leave each other unchanged** (the old AC-4 of
     Delete) is its own api story, US-04-17-api, `risk: normal`, after Delete.
  6. US-04-01-api stays `normal`. The placements D-04-07, D-04-08 and D-04-11 stay as proposed
     (no objection).
  7. **`requestId`:** Create (US-04-04-api) takes the required `requestId` and stores it; the
     column is `request_id uuid NOT NULL` with the unique index `(workspace_id, request_id)`,
     exactly as ADR-016 §3, created in the migration that creates the table. Create has no repeat
     behaviour. US-04-16-api adds only the repeat: on a violation of that index it returns the
     Contribution already created with `200`; it has no migration. (Third round: replaces "left
     empty" and closes the question about `NOT NULL`.)
- **Source:** owner, 2026-12-08, HUMAN_BACKLOG_APPROVAL (rejection with feedback; item 7: second
  rejection, rewritten at the third, same day)
- **Affects:** US-04-04-api, US-04-16-api, US-04-07-api, US-04-08-api, US-04-17-api,
  US-04-04-web, US-04-12-web

### D-04-13 — The daily-total warning in Edit Contribution

- **Status:** DECIDED
- **Decision:** The warning when a day's total exceeds 24 hours (CON-AC-09, BR-012) is shown in
  Edit Contribution too, not only in Add. In Edit the day's total counts the edited entry with its
  new values and not its stored ones, so the day's total read (US-04-06-api) can leave out one
  Contribution. The Edit dialog shows the warning in its own web story, US-04-18-web, which
  depends on that read and extends the Edit dialog (US-04-07-web) with the warning of Add
  (US-04-10-web). It never blocks the save.
- **Source:** owner, 2026-12-08, HUMAN_BACKLOG_APPROVAL (rejection with feedback, fourth round);
  EPIC-04 CON-AC-09 and revision log 2026-12-08
- **Affects:** US-04-06-api, US-04-10-web, US-04-18-web

### D-04-14 — "Today" is the date in the timezone of the current week

- **Status:** DECIDED
- **Decision:** BR-013 vs ADR-014 is settled by wording only: "Today" (the default Create date and
  the limit of "not in the future") and the current week are the date and the week in the
  timezone of the current week, as ADR-014 and the delivered US-03-11-api already do. It differs
  from the profile timezone only between a timezone change and the end of that week (BR-018).
  No behaviour, story scope, AC or risk changes; the stories already say so (US-04-02-api AC-1,
  US-04-04-api AC-3).
- **Source:** owner, 2026-12-08, HUMAN_BACKLOG_APPROVAL (rejection with feedback, sixth round);
  BRD BR-013 (v1.7), BR-018 D22; EPIC-04 §4, §5, §6, CON-AC-06 and revision log 2026-12-08;
  design README → Foundations → Dates (commit 35187d01d4cb); ADR-014
- **Affects:** US-04-02-api, US-04-04-api, US-04-07-api, US-04-04-web (wording only)
- **Hands off to:** EPIC-09 (§10 item 6: the week boundary after a timezone change — a gap after a
  move west, an overlap after a move east; suggested rule, to be confirmed and written into
  ADR-014 by the timezone story: the current week is the latest week that has started, and
  "today" is the date in its timezone, so the date never goes back)

### D-04-15 — Focus after Clear filters: both controls, fallback, scroll, and where the code lives

- **Status:** DECIDED
- **Decision:** Every Clear filters of a list moves the focus to the first filter control of the
  bar (D-03-48): the bar's control and the one in an empty block ("No archived goals", "No goals
  match these filters") alike. When the destination renders no filter bar (e.g. "No goals yet"),
  the focus lands on the page title (`focusPageTitle()`, web pattern 9a). The Clear link does not
  scroll the route (`scroll={false}`); the landing uses a plain `.focus()` so the control comes
  into view. The mechanism stays in `features/goals` in US-00-24-web; US-04-09-web, its second
  user, moves it to `src/hooks/` and applies the same rule to the Contributions filters.
- **Source:** owner, 2026-12-08, CLARIFICATION of US-00-24-web (Q1–Q4); D-03-48; D-04-01 item 2;
  NFR-005; `apps/web/AGENTS.md` (shared code after a second feature needs it)
- **Affects:** US-00-24-web, US-04-09-web

### D-04-16 — The DatePicker's "today" in the Goal forms comes from US-04-02-api

- **Status:** DECIDED
- **Decision:** The shared `DatePicker` marks today and opens an empty date on today's month only
  from the api's today (D-04-08), never the browser clock, including in Create Goal and Edit Goal.
  The BFF read of today is its own web story, US-04-20-web (`depends_on: US-04-02-api`); the
  Goal pages and every later Contributions story read today through that route and its server
  adapter. Backlog order: US-04-01-api, US-04-02-api, US-04-20-web, then US-00-25-web.
  US-00-25-web depends on US-04-20-web (a web story, by the owner's decision), not on
  US-04-02-api: its clarification's pending "Story changes" apply `depends_on: US-04-20-web`
  in place of the `US-04-02-api` listed there, and its spec only wires the Goal pages to that
  read (the "BFF read of today" item of its Spec checklist is US-04-20-web's).
- **Source:** owner, 2026-12-08, CLARIFICATION of US-00-25-web (Q1); owner, 2026-12-08, backlog
  amend (backlog v8); D-04-08; ADR-014 → Web; ADR-020; design README → Foundations → Dates
- **Affects:** US-00-25-web, US-04-01-api, US-04-02-api, US-04-20-web

### D-04-17 — A week before the Workspace's first timezone entry takes that entry's timezone

- **Status:** DECIDED
- **Decision:** When no timezone-history entry has `effective_from_week` ≤ the week's Monday (a
  date before the registration or backfilled first week), the week takes the timezone of the
  Workspace's earliest entry. "The week of a local date" therefore always answers for a Workspace
  with at least one entry; a Workspace with no entry remains an invariant breach (`500`, as
  `today`). Whether Create accepts a date before registration is not decided here (US-04-04-api).
- **Source:** owner, 2026-12-08, CLARIFICATION of US-04-01-api (Q1); BR-018 (D22); ADR-014 →
  Timezone per week; CON-AC-13
- **Affects:** US-04-01-api, US-04-02-api, US-04-04-api, US-04-05-api, EPIC-09
- **Hands off to:** EPIC-09 (its timezone change keeps this rule: a week before the first
  timezone entry takes the earliest entry's timezone)

### D-04-18 — A new or changed Goal Deadline is not before today

- **Status:** DECIDED
- **Decision:** A Goal Deadline that is set (Create Goal) or changed (Update Goal) is today or
  later; a date before today is refused. An unchanged Deadline that has since passed stays on
  edit, and clearing it is always allowed. Overdue (FR-021) is unchanged. The server refuses it
  in US-04-21-api; the Deadline DatePicker of Create and Edit Goal starts at today and the form
  shows the api's error in US-04-21-web (`depends_on: US-04-21-api`). The owner scoped the web
  side to the picker's first day and the api's error, so there is no Zod mirror and no vector set
  (ADR-004); a Zod mirror later takes a backlog amend. "Today" is read as the
  api's today (US-04-02-api), the same today Overdue uses (D-04-14 reading; placement by
  backlog-sync, confirmed by the owner on 2026-12-12 after EPIC_REVIEW v6 F7). Supersedes "past, today and future
  are all valid" of D-03-16 (its format rule and `deadlineVectors` stay) and "no limits for
  Deadline" of US-00-25-web AC-3.
- **Source:** owner, 2026-12-08 (backlog amend); BRD BR-008 and EPIC-03 §2.5, GOAL-AC-06 (commit
  20d137a)
- **Affects:** US-04-21-api, US-04-21-web, US-04-15-ops (Deadline rows re-run)

### D-04-19 — A paged list's view while rows are pending: one rule, loading

- **Status:** DECIDED
- **Decision:** The shared paged-list hook (D-04-07) has one rule for every paged list, the one
  the Projects List has today (D-03-45): a first page with no row shown only as placeholder data
  during a filter change is `loading` (skeleton rows), never Empty or nothing; after an ended
  session, a list with no row is `loading` until `/api/session/clear` replaces the page. The Goals
  List takes this rule: on a filter change away from a filter with no Goals it shows skeleton
  rows where it showed nothing, the one visible change of US-00-26-web. No per-list option.
- **Source:** owner, 2026-12-08 (US-00-26-web clarification, Q1)
- **Affects:** US-00-26-web, US-04-05-web (Contributions List)

### D-04-20 — Goal eligibility refusals: precedence and codes

- **Status:** DECIDED
- **Decision:** The `goals` eligibility contract (US-04-03-api) checks, in order: Project archived
  → Goal archived → Goal Completed (creating only, BR-014 D24) → Goal not active on the date
  (historical, on/after creation). It throws domain errors with codes that every caller (Create,
  Edit, Delete) maps the same way: `409 project_archived`, `409 goal_archived`,
  `409 goal_completed`, `422 goal_not_active_on_date`. Web stories show the matching messages.
- **Source:** owner, 2026-12-08, CLARIFICATION of US-04-03-api (Q3); BR-011, BR-014, CON-AC-27,
  epic §4 item 8, ADR-008
- **Affects:** US-04-03-api, US-04-04-api, US-04-07-api, US-04-08-api and their web stories

### D-04-21 — A Contribution date has no lower bound

- **Status:** DECIDED
- **Decision:** A Contribution's date (Create, and the new date of Edit) is any valid calendar
  date not after today; there is no lower bound, also before the Workspace's registration or
  first timezone entry (such a week takes the earliest entry's timezone, D-04-17). No extra
  refusal, code or vector. Answers the question D-04-17 left to US-04-04-api.
- **Source:** owner, 2026-12-08, CLARIFICATION of US-04-04-api (Q1); CON-AC-13, D-04-17
- **Affects:** US-04-04-api, US-04-07-api and their web stories

### D-04-22 — The Contribution Note follows the Description rules

- **Status:** DECIDED
- **Decision:** The Note (Create and Edit) follows the Description rules (PRJ-BR-010, D-02-07,
  D-02-12) with the bound 500: both ends trimmed, empty or blank after trim stored as `null`,
  `\p{Cc}` other than tab/LF/CR refused (`control_characters`), length in UTF-16 units counted
  after trim, no NFC; `null` or absent = no note. `contributionVectors.note` is a
  `NormalizedVectorSet` with `stored` entries (ADR-004), written by US-04-04-api.
- **Source:** owner, 2026-12-08, CLARIFICATION of US-04-04-api (Q2); BR-012, CON-AC-05
- **Affects:** US-04-04-api, US-04-07-api and their web stories

### D-04-23 — A future Contribution date: code and precedence

- **Status:** DECIDED
- **Decision:** A Contribution date after today (today in the timezone of the current week,
  D-04-14) is refused by the use case with `422 date_in_future` (no `fieldErrors`; "today" is per
  Workspace, so it is not a DTO bound). Refusals apply in this order: `400 validation_failed` →
  `422 date_in_future` (before any week lock, so no row is created for a future week) →
  `409 week_finalized` → `404 goal_not_found` / `403 forbidden` → the D-04-20 order. The week is
  the caller's own, so `409` before `403` reveals nothing about another Workspace. Web stories
  show "Future dates are not allowed" for `date_in_future`.
- **Source:** owner, 2026-12-08, CLARIFICATION of US-04-04-api (Q3); BR-013, CON-AC-07, ADR-008,
  ADR-014 (lock order)
- **Affects:** US-04-04-api, US-04-07-api and their web stories

### D-04-24 — A repeated create is found before Create's refusals

- **Status:** DECIDED
- **Decision:** A Create Contribution whose `requestId` already created a Contribution in the
  caller's Workspace answers `200` with that stored Contribution before any of Create's refusals
  (D-04-23 order, D-04-20 codes): only `400 validation_failed` comes first. A repeat therefore
  never shows a refusal for an entry that was saved, whatever its own values and whatever changed
  since (week finalized, Goal archived or completed). The unique-index violation of ADR-016 §3
  stays as the path for two simultaneous first requests. Web stories treat `200` and `201` alike.
- **Source:** owner, 2026-12-09, CLARIFICATION of US-04-16-api (Q1); NFR-003 D30, ADR-016 §3,
  epic §11
- **Affects:** US-04-16-api, US-04-04-web, US-04-12-web

### D-04-25 — Malformed list query values are refused by the api

- **Status:** DECIDED
- **Decision:** The api does not normalize or ignore a malformed query value of the Contributions
  list: a `from` / `to` that is not a calendar date, a `projectId` / `goalId` that is not a UUID,
  a `limit` outside 1–100 or an undecodable `cursor` is `400 validation_failed` with
  `fieldErrors` for that field, as the Goals list does (api pattern 07). "Handle invalid or
  inconsistent parameters gracefully" (epic §5) is done in the web: it parses the URL and never
  sends an invalid value. Closes the rest of EPIC-04 §13 question 2.
- **Source:** owner, 2026-12-09, CLARIFICATION of US-04-05-api (Q2); epic §5, §13 question 2
- **Affects:** US-04-05-api, US-04-06-api, US-04-09-web

### D-04-26 — Goal Details totals a Goal up to today

- **Status:** DECIDED
- **Decision:** The Contributions section of Goal Details asks for its total time and number of
  entries with `goalId` and `to=<today>` and no `from`, the same range as its link to the list
  (D-04-04), so the section and the list it links to agree. The total (US-04-06-api) has no "all
  dates" mode: with no date it is the current week, as the list.
- **Source:** owner, 2026-12-09, CLARIFICATION of US-04-06-api (Q4); design README → From Goal
  Details, D-04-04
- **Affects:** US-04-06-api, US-04-11-web

### D-04-27 — A failed save of a form dialog is shown inside the dialog

- **Status:** DECIDED
- **Decision:** A failed save of a form dialog (Add / Edit Contribution) that is not a field
  error — `5xx`, timeout, network, an unknown code — is shown inside the dialog as a banner above
  the actions ("Couldn't save the contribution. Try again."), with the values kept and the same
  `requestId` on the next save; no toast, which a modal dialog would hide. Field errors stay under
  their fields. Settles BRD FR-049 AC 1 (toast) against the design README → Form dialog and
  mockup 06 for dialogs, as for the confirmations of EPIC-02/03; promoted to web pattern 07 at
  the acceptance of US-04-04-web.
- **Source:** owner, 2026-12-09, CLARIFICATION of US-04-04-web (Q1); design README → EPIC-04 →
  Form dialog, Foundations → Messages
- **Affects:** US-04-04-web, US-04-07-web, US-04-12-web

### D-04-28 — How the daily-total warning of a form dialog behaves

- **Status:** DECIDED
- **Decision:** The warning that a day's total exceeds 24 hours (CON-AC-09) in a Contribution form
  dialog is a polite `role="status"` with one sentence and the warning icon, as mockup 06 draws it,
  not an alert. It counts the entered Duration only when it is valid (1–1440 minutes); an empty or
  invalid Duration shows no warning. Its day-total read never redirects: a session-ended answer is
  treated as an unreadable total (no warning), and the Save handles the ended session as built.
  When a save has failed (D-04-27), the warning and the failure banner are both shown above the
  actions, the warning first.
- **Source:** owner, 2026-12-10, CLARIFICATION of US-04-10-web (Q1–Q4)
- **Affects:** US-04-10-web, US-04-12-web, US-04-18-web

### D-04-29 — Goal Details takes the Contributions section as a slot

- **Status:** DECIDED
- **Decision:** `features/goals` never imports `features/contributions` (which already imports
  `@/features/goals`). The `app/` Goal Details page (or `GoalDetailsGate`) passes the
  Contributions section into `GoalDetails` as a slot prop, rendered after Progress only when the
  Goal loaded — the one-way direction `projects` → `goals` already has. Later Goal Details work
  (Add Contribution, US-04-12-web) goes through that slot.
- **Source:** owner, 2026-12-10, CLARIFICATION of US-04-11-web (Q1); AGENTS.md §6 (no cycles)
- **Affects:** US-04-11-web, US-04-12-web

### D-04-30 — Edit Contribution: precedence of refusals and an edit racing a delete

- **Status:** DECIDED
- **Decision:** Edit Contribution answers its refusals in this order: `400 validation_failed` →
  `404 contribution_not_found` / `403 forbidden` (the Contribution is loaded by ID and checked
  first, ADR-011; nothing is locked yet, so a foreign Contribution's week is never revealed) →
  `422 date_in_future` (the new date, before any week lock, D-04-23) → `409 week_finalized`
  (source or destination week) → the D-04-20 order (`409 project_archived` → `409 goal_archived`
  → `422 goal_not_active_on_date`) → `409 stale_write` last, from the conditional write (a
  blocking state wins over a stale version, as Update Goal). When the conditional write matches no
  row and the re-read in the same transaction finds the Contribution gone (a concurrent delete),
  the answer is `404 contribution_not_found`, as for a deleted ID and a repeated delete
  (ADR-016 §5); a row still present means `409 stale_write`. Web stories map both codes.
- **Source:** owner, 2026-12-10, CLARIFICATION of US-04-07-api (Q1, Q2); ADR-011, ADR-012,
  ADR-016 §5, D-04-20, D-04-23
- **Affects:** US-04-07-api, US-04-07-web, US-04-13-web

### D-04-31 — Delete Contribution: precedence of refusals and a delete racing an edit

- **Status:** DECIDED
- **Decision:** Delete Contribution answers its refusals in this order: `400 validation_failed`
  (non-UUID `id`) → `404 contribution_not_found` / `403 forbidden` (loaded by ID and checked
  first, ADR-011, before any lock) → `409 week_finalized` (the week of the stored date) →
  `409 project_archived` → `409 goal_archived` (D-04-20; a Completed Goal does not block,
  BR-014 D24) → the conditional delete. The delete is conditional on the stored date it read
  (`id`, Workspace and `date`; no `version`, D-04-03), so it never removes a row from a week it did
  not lock open. When it matches no row, a re-read in the same transaction decides: gone →
  `404 contribution_not_found` (a concurrent or repeated delete, ADR-016 §5); still present (an
  Edit moved its date) → `409 stale_write`. Nothing is retried. The web maps `404` as "already
  deleted" and `409 stale_write` by reloading the list.
- **Source:** owner, 2026-12-10, CLARIFICATION of US-04-08-api (Q1); ADR-011, ADR-014, ADR-016 §5,
  D-04-03, D-04-20, D-04-30
- **Affects:** US-04-08-api, US-04-08-web

### D-04-32 — A Project select narrows the Goals of Add Contribution

- **Status:** DECIDED
- **Decision:** The Add Contribution form gets a Project select:
  1. Choosing a Project narrows the Goal select to that Project's Goals.
  2. Choosing a Goal while no Project is chosen fills the Project with that Goal's Project.
  3. Changing the Project while a Goal is chosen keeps the Goal when it belongs to the new
     Project; otherwise the Goal is cleared and the list shows the new Project's Goals.
  4. Edit Contribution shows the Project read-only, like the Goal.
  5. Add Contribution opened from Goal Details shows the Project fixed, like the Goal there.
     A Contribution still stores only its Goal; the Project stays derived from it (epic §2), so the
     api contract does not change. Epic §6 Create dialog, CF-01, CF-02 and the design README →
     EPIC-04 → Form dialog / mockups 06, 07, 10 do not draw the field yet (backlog → Open
     questions).
- **Source:** owner, 2026-12-11, HUMAN_EPIC_ACCEPTANCE (rejection with feedback, item 1)
- **Affects:** US-04-23-web, US-04-24-web, US-04-26-ops

### D-04-33 — What the Project select of Add Contribution offers

- **Status:** DECIDED
- **Decision:** Placement by backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL. The Project
  select offers the Projects of the Goals the dialog already offers (Goals that can receive a
  Contribution, from the delivered full Goals read), so every Project in it has at least one Goal
  to choose; it is the shared `Select` (D-03-46) placed above Goal, and nothing is chosen when the
  dialog opens from the list. Its order and whether the dialog's first focus moves to it
  (D-04-05: "the first field that needs input") are left to the story's clarification.
- **Source:** backlog-sync, 2026-12-11 (D-04-32; design README → EPIC-04 → Form dialog "the Goals
  that can receive a Contribution, each with its Project")
- **Affects:** US-04-23-web

### D-04-34 — From Goal Details, the list opens with that Goal's Project chosen

- **Status:** DECIDED
- **Decision:** When the user goes from Goal Details to the Contributions List
  (`/contributions?goalId=…`, D-04-04), the Project filter is already set to that Goal's Project,
  with the Goal filter on the Goal and the Goal choices narrowed to that Project. The rows and the
  total do not change (a Goal is in its Project, D-04-06). Amends the link of D-04-04
  (`?goalId=…&to=<today>`, no `from`, stays); how the Project gets into the filter (a `projectId`
  in the link, or the list deriving it from `goalId`) is settled at the clarification of
  US-04-25-web, as the two differ under CON-AC-36 (the URL is the source of filter state).
- **Source:** owner, 2026-12-11, HUMAN_EPIC_ACCEPTANCE (rejection with feedback, item 2); D-04-04
- **Affects:** US-04-25-web, US-04-26-ops

### D-04-35 — One folder per component in `apps/web`

- **Status:** DECIDED
- **Decision:** Every component under `apps/web/src/components/ui`, `components/layout` and every
  `features/<feature>/components` has its own kebab-case folder named after it (e.g.
  `components/ui/date-picker/`): the main component in the folder's index file, the components
  that belong only to it and their tests in the same folder. Import paths of the main component
  stay as they are (`@/components/ui/date-picker` resolves to the folder). This supersedes, for
  component folders only, the line "No `index.ts` inside subfolders" of web pattern 08: a
  component folder's index file is the component, not a public API; the feature's `index.ts` /
  `server.ts` stay its only public entries and files inside a feature still import each other
  directly. No behaviour changes. Where a non-component file used by one component (a hook, a
  variants or surface file, a context) goes is settled at the clarification of US-00-27-web and
  promoted with the rule. Delivered area by area (D-04-36).
- **Source:** owner, 2026-12-11, HUMAN_EPIC_ACCEPTANCE (rejection with feedback, item 3: the
  `components/ui` example); owner, 2026-12-11, in chat (relayed by the orchestrator): the rule
  applies to feature components too
- **Affects:** US-00-27-web, US-04-22-web, US-00-28-web (dropped, replaced by US-00-32-web),
  US-00-32-web, US-00-29-web, US-00-30-web, US-00-31-web; promoted to web pattern 08 at the acceptance of US-00-27-web

### D-04-36 — Placement of the folder moves, F4 and the keyboard re-run

- **Status:** DECIDED
- **Decision:** Placement by backlog-sync, to be confirmed at HUMAN_BACKLOG_APPROVAL.
  1. One web story per area (`story_rules.small`: one feature folder), each a move with import
     rewrites and no visible change: `components/ui` first (US-00-27-web, it sets and promotes
     the rule), then `features/contributions` (US-04-22-web) before the Project stories so they
     are written in the new layout, then `components/layout` with `features/i18n`
     (US-00-28-web; i18n has three components; replaced by US-00-32-web, which adds
     `src/providers`, D-04-38), `features/auth` (US-00-29-web),
     `features/projects` (US-00-30-web), `features/goals` (US-00-31-web). Foundation IDs except
     `contributions`, which is this epic's feature.
  2. Epic review F4 (`DATE_SHAPE` written three times) is fixed in US-04-22-web: one
     `isDateShape` in `src/lib/utils/`, used by `lib/api/get-today.ts`, `lib/api/get-week-of.ts`,
     the Contributions feature and `app/api/weeks/of/route.ts`.
  3. As D-04-11, the keyboard pass is re-run for the rows the new Project fields change (Add,
     Edit, Add from Goal Details, the filters from Goal Details) by one ops story,
     US-04-26-ops, after the last web story.
- **Source:** backlog-sync, 2026-12-11 (D-04-35, D-04-11 precedent, EPIC_REVIEW F4)
- **Affects:** US-00-27-web, US-04-22-web, US-00-32-web, US-00-29-web, US-00-30-web,
  US-00-31-web, US-04-26-ops

### D-04-37 — Where a component's hooks, helpers and shared files live

- **Status:** DECIDED
- **Decision:** A non-component file (a hook, a helper, a variants or surface file, a context)
  used by one component only lives in that component's folder with its test (e.g.
  `components/ui/date-picker/use-date-picker.ts`, `calendar-date.ts`), also when it lives in
  `src/hooks` or `src/lib/utils` today. A non-component file shared by two or more components, or
  imported from outside the area, stays where it is with its path unchanged (in `components/ui`:
  `button-variants.ts`, `field-surface.ts`, `popover-surface.ts`, `field-label-id.ts`,
  `toast-pause-context.ts`, flat). This replaces, for single-owner files, the lines "Hooks used
  only by `components/layout` or `components/ui` live in `src/hooks`" and "A helper for
  `components/ui`, `components/layout` or `src/hooks` lives in `src/lib/utils/`" of web pattern 08;
  promoted with the rule of D-04-35 at US-00-27-web's HUMAN_ACCEPTANCE.
- **Amended:** by D-04-46 (owner, 2026-12-12): of the flat files listed above, only
  `toast-pause-context.ts` stays in `components/ui`; `button-variants.ts`, `field-surface.ts`
  and `popover-surface.ts` move to `src/styles/`, `field-label-id.ts` to `src/lib/utils/`
  (US-00-33-web).
- **Source:** owner, 2026-12-11, CLARIFICATION of US-00-27-web (Q1); D-04-35
- **Affects:** US-00-27-web, US-04-22-web, US-00-32-web, US-00-29-web, US-00-30-web,
  US-00-31-web, US-00-33-web

### D-04-38 — The folder rule covers `src/providers`

- **Status:** DECIDED
- **Decision:** D-04-35 applies to `apps/web/src/providers` too: `query-provider.tsx` and
  `leave-guard-provider.tsx` each get their own kebab-case folder with the provider in the index
  file and its test beside it; `@/providers/<name>` stays the import path. The non-component files
  there (`form-dialog-context.ts`, `leave-guard-context.ts`) follow D-04-37. Delivered with
  `components/layout` and `features/i18n` by US-00-32-web, which replaces US-00-28-web (`READY`,
  so not rewritten; dropped on approval). Promoted to web pattern 08 and the `providers/` line of
  the `apps/web/AGENTS.md` tree at the acceptance of US-00-32-web.
- **Source:** owner, 2026-12-11, backlog amend: "Розширити US-00-28-web: правило «папка на
  компонент» (D-04-35) поширюється також на src/providers (query-provider.tsx,
  leave-guard-provider.tsx)"
- **Affects:** US-00-28-web (dropped), US-00-32-web

### D-04-39 — A feature's single-owner hooks and utils stay in its role folders

- **Status:** DECIDED
- **Decision:** In `features/<feature>`, a hook or util used by one component only stays in the
  feature's `hooks/` or `utils/` (pattern 08's feature tree), with its spec beside it; it does not
  move into the component's folder. D-04-37's move of single-owner files concerns `src/hooks` and
  `src/lib/utils` (code of `components/ui`, `components/layout`, `src/providers`), not a feature's
  own role folders. The component folders of a feature hold components and their tests only.
- **Source:** owner, 2026-12-11, CLARIFICATION of US-04-22-web (Q1): "Stay (Recommended)"
- **Affects:** US-04-22-web, US-00-32-web (`features/i18n`), US-00-29-web, US-00-30-web,
  US-00-31-web

### D-04-40 — Parts of a component folder are flat; a shared component gets its own folder

- **Status:** DECIDED
- **Decision:** Under `features/<feature>/components`, a component whose only importers are in one
  component folder is a part of that folder and sits flat in it, also when it is a part of a
  part (`goal-contributions/` holds its gate, view and table side by side): no nested
  sub-folders. A component imported from two or more component folders gets its own top-level
  folder (the `dialog-overlay` precedent of US-00-27-web). Test harnesses in `src/test/` do not
  count as importers.
- **Source:** owner, 2026-12-11, CLARIFICATION of US-04-22-web (Q4): "Flat in top owner
  (Recommended)"
- **Affects:** US-04-22-web, US-00-32-web, US-00-29-web, US-00-30-web, US-00-31-web

### D-04-41 — Order, first focus and unsaved change of the Project select

- **Status:** DECIDED
- **Decision:** The Project select of a Contribution dialog lists its Projects in the API Project
  order (P1→P3, then name; ADR-018), restricted to the Projects it offers (D-04-33); the web does
  not sort them. Add Contribution opened from the Contributions List starts with the focus on
  Project, its first field (D-04-05). A chosen Project alone is a changed value: closing by Esc,
  an outside click or the close control asks Stay on Page / Discard Changes (FR-050, D35).
- **Source:** owner, 2026-12-11, CLARIFICATION of US-04-23-web (Q1–Q3): "API Project order
  (Recommended)", "Project (Recommended)", "Yes, ask (Recommended)"
- **Affects:** US-04-23-web, US-04-24-web, US-04-26-ops

### D-04-42 — The Goal Details link carries the Project

- **Status:** DECIDED
- **Decision:** The Project gets into the filter of D-04-34 through the link: Goal Details links to
  `/contributions?to=<today>&projectId=<the Goal's Project>&goalId=<the Goal>` (the filter bar's
  parameter order, no `from`). The list never derives a Project from `goalId` and never rewrites
  the URL: a URL with `goalId` alone keeps the Project filter on "All" (CON-AC-36).
- **Source:** owner, 2026-12-11, CLARIFICATION of US-04-25-web (Q1): "A: link carries projectId
  (Recommended)"; D-04-34
- **Affects:** US-04-25-web, US-04-26-ops

### D-04-43 — A Goal option is suffixed with its Project only when names collide

- **Status:** DECIDED
- **Decision:** In Add Contribution a Goal option is labelled by the Goal name; when another
  offered Goal has the same name (in another Project, BR-008), each Goal of that name is labelled
  "{goal} — {project}". Names are compared exactly, as stored (ADR-015: a case-only difference is
  not suffixed); only offered Goals are compared (a same-named Goal in an archived Project adds
  no suffix); the separator is an em dash. The label is fixed per dialog data, so it does not
  change when a Project is chosen. Edit and Add from Goal Details are not changed. Replaces
  "each with its Project" of the design README → EPIC-04 → Form dialog and of mockup 06; the
  README names D-04-32, D-04-33, D-04-34, D-04-41, D-04-42 and this entry as standing in for
  mockups 06, 07 and 10 and epic §6 until they are redrawn (EPIC_REVIEW F15).
- **Source:** owner, 2026-12-11, HUMAN_ACCEPTANCE of US-04-23-web (spec v3, O2; accepted with the
  review's three choices); recorded here on 2026-12-12 after EPIC_REVIEW v5 F15
- **Affects:** US-04-23-web

### D-04-44 — The duplicate `ProjectOption` type moves with EPIC-05

- **Status:** DECIDED
- **Decision:** `type ProjectOption = { id: string; name: string }` is declared in both
  `features/goals/types.ts` and `features/contributions/types.ts`, although a type of two
  features belongs in `src/types/` (web pattern 08). It is not fixed in this epic (EPIC_REVIEW
  F12): it moves to `src/types/project.ts`, next to `ProjectFilterOption`, in EPIC-05.
- **Source:** owner, 2026-12-12, after EPIC_REVIEW v5 (F12) and v6 (F16: a receiving epic named)
- **Affects:** `apps/web/src/types/project.ts`, `features/goals/types.ts`,
  `features/contributions/types.ts`
- **Hands off to:** EPIC-05 — its `backlog-sync` carries this over into a web story (a foundation
  story, or the first web story that touches either `types.ts`)

### D-04-45 — The owner's answers to the epic review v6

- **Status:** DECIDED
- **Decision:**
  1. F7: "today" of D-04-18 is the api's today, as the stories read it. The stale header and
     Open questions lines of `backlog.md` are corrected in place (41 `DONE`, 1 `DROPPED`), so
     nothing of F7 is handed off.
  2. F8: the owner ran the manual checks the review lists and all were fine: the 320 px list
     states, Edit, Delete, Restore wrap and the saved line; the `uk` range text and hydration in
     Chrome and Safari; the screen-reader announcement of the day-total warning; the long-name
     320 px checks of US-04-23-web AC-6 and US-04-24-web M-1.
  3. F14: the `ui/` and `layout/` lines of the `apps/web/AGENTS.md` tree name the folder rule
     (D-04-35), as the `providers/` line does.
  4. F16: D-04-44 names EPIC-05 as the receiving epic.
- **Source:** owner, 2026-12-12, at HUMAN_EPIC_ACCEPTANCE after EPIC_REVIEW v6: "F7 — confirm;
  F8 — the checks were done, all ok; F16 — make the fix; F14 — add the rule" (translated)
- **Affects:** `docs/stories/epic-04/backlog.md`, `apps/web/AGENTS.md`, D-04-18, D-04-44

### D-04-46 — Shared style files move to `src/styles`, the shared helper to `src/lib/utils`

- **Status:** DECIDED
- **Decision:** The flat non-component files leave `apps/web/src/components/ui`:
  1. Styles: `field-surface.ts` (`fieldSurface`), `popover-surface.ts` (`popoverSurface`,
     `popoverItem`) and `button-variants.ts` (`buttonVariants`, `cva`) move as they are to
     `apps/web/src/styles/`, as `.ts` files next to the CSS; only import paths change.
  2. Functions: `field-label-id.ts` (`fieldLabelId`) moves to `apps/web/src/lib/utils/`.
  3. `toast-pause-context.ts` stays flat in `components/ui`, as the contexts of `src/providers`
     do (D-04-38).
  4. No behaviour change. Delivered by US-00-33-web, a foundation web story.
- **Amends:** D-04-37 ("a shared non-component file stays flat in `components/ui`") and the lines
  of web patterns 08 and 09 that name these paths; the lines of 09a, 10a and `apps/web/AGENTS.md`
  that name them are promoted with them at US-00-33-web's HUMAN_ACCEPTANCE (its Notes; 09a,
  10a and `apps/web/AGENTS.md`: placement by backlog-sync, to be confirmed at
  HUMAN_BACKLOG_APPROVAL).
- **Source:** owner, 2026-12-12, HUMAN_EPIC_ACCEPTANCE (rejection with feedback): "one foundation
  web story to deliver in EPIC-04: move the flat non-component files out of
  apps/web/src/components/ui"
- **Affects:** US-00-33-web; D-04-37; web patterns 08, 09, 09a, 10a; `apps/web/AGENTS.md`
