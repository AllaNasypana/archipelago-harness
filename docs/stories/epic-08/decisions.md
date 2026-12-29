---
artifact_type: epic_decisions
epic: EPIC-08
version: 18
updated_at: 2026-12-29T22:45:38Z
produced_by: backlog-sync
---

# EPIC-08 — Decisions

Seeded at BACKLOG_SYNC (2026-12-25). D-08-01 and D-08-04…06 are placements by backlog-sync; D-08-02
and D-08-03 are answers read from the BRD, the epic and the approved mockups. The owner approved them
with the backlog on 2026-12-25. D-08-07 comes from the owner's amend of the same day,
D-08-22 from the amend of 2026-12-28. None is `OPEN`.

### D-08-01 — How the Reflection work is cut and where the risk sits

- **Status:** DECIDED
- **Decision:**
  1. The review is read in three steps, each followed by its section of the week page: the attention
     (US-08-02), the Goals' progress (US-08-03), the time by Goal and day (US-08-04, US-08-05-web).
     Then the answers (US-08-06, US-08-07-web), the finalization (US-08-08-api to US-08-10-web), the
     links from the earlier pages, the Updated notice, the manual pass.
  2. Finalizing is four api stories: the transaction with its eligibility (US-08-08-api), the refusal
     of a changed week with the races (US-08-09-api), the review kept as it was (US-08-10-api), the
     proof in the other modules (US-08-11-api). No web story calls the endpoint before the refusal
     exists.
  3. `risk: high` for every api story that spans more than one backend module or writes under the week
     lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
     outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
     `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.
  4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
     pass in real Safari is the last story (US-08-01-ops, `track: manual`).
- **Source:** backlog-sync, 2026-12-25; `stage-map.yaml` story_rules; D-07-01 precedent; ADR-014,
  ADR-021; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** every story of this backlog

### D-08-02 — A finalized review keeps the names and states of its Goals and Projects

- **Status:** DECIDED
- **Question:** The Dashboard and Weekly Focus read Goal and Project names and states live
  (D-06-03). Does the review of a finalized week do the same, or does it keep them as they were when
  it was finalized?
- **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
  Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
  approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
  were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
  (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
  Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
  US-08-10-api does it. If the owner wants live names here as well, the gate is the place to say so:
  US-08-10-api then shrinks to tests.
- **Source:** EPIC-08 WR-AC-53, §11;
  `docs/design/mockups/epic-08-weekly-reflection/10-reflection-finalize.html` (Finalized read-only)
  and `reflection.js`, approved by the owner on 2026-12-25; backlog-sync, 2026-12-25; to be
  confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-08-02-api, US-08-03-api, US-08-04-api, US-08-10-api, US-08-09-web

### D-08-03 — Finalizing a week does not show Updated on the Dashboard

- **Status:** DECIDED
- **Question:** D-07-11 item 3: does a change only in the finalization of the week show the Updated
  line?
- **Decision:** No, as delivered. FR-039 ties the notice to a saved Contribution, plan or progress,
  and D75 lists the data whose difference counts: time, plan and attention, each Goal's time in all
  weeks, progress, name, state and row order. The status of the week is in neither. The Dashboard
  shows the new status without the notice.
- **Source:** BRD FR-039, D56, D75; backlog-sync, 2026-12-25; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-08-13-web

### D-08-04 — Test accounts get past weeks from a local command

- **Status:** DECIDED
- **Decision:** Proposed placement. The browser checks and the manual pass need an account with past
  weeks that hold a plan, Contributions and progress. The application cannot make one: a new account
  starts in the current week (A2, D61), a plan is never made for a past week (BR-020) and a progress
  update is never backdated (BR-017). US-00-41-api adds a command that moves an account's data back
  by whole weeks, on a local database only, never as an endpoint and never in the production build.
  `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4). The runbook
  uses it for past weeks, where earlier passes made their data through the application only
  (US-07-01-ops AC-4) or by the owner's own SQL; the data are still made through the application
  first and only then moved. The owner approves that departure with this decision.
- **Source:** ADR-021 Decision 4; US-00-38-ops Notes ("an api story … to add by a backlog amend");
  backlog-sync, 2026-12-25; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-00-41-api, every web story of this backlog, US-08-01-ops

### D-08-05 — What a confirmation covers

- **Status:** DECIDED
- **Decision:** The user confirms the week as the page shows it. The version the finalization is
  checked against covers all of it, whichever read brought it: the attention of both plan versions,
  the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
  new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
  epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
  carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.
- **Source:** BRD BR-029; EPIC-08 D32, §7.2, WR-AC-44; backlog-sync, 2026-12-25; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-08-02-api, US-08-03-api, US-08-04-api, US-08-06-api, US-08-09-api, US-08-09-web,
  US-08-10-web

### D-08-06 — Where the hand-offs of the earlier epics are placed

- **Status:** DECIDED
- **Decision:**
  1. D-05-02 (the weekly start and end of progress, PRG-AC-32): US-08-03-api.
  2. D-04-10, D-05-03 (Finalize racing a Contribution change and a progress update, CON-AC-41,
     PRG-AC-33): US-08-09-api; the locks after a real finalization: US-08-11-api.
  3. D-02-04, D-03-05 (PRJ-BR-020, PRJ-AC-028, 034, 041, GOAL-AC-36): US-08-10-api.
  4. D-06-02 (WF-AC-31): US-08-08-api; the plan versions of a really finalized week: US-08-11-api.
  5. D-07-02 (Review Week, AD-AC-09, 53, AD-14, state 10): US-08-11-web; AD-AC-32, 34 on a really
     finalized week: US-08-11-api, US-08-11-web.
  6. The link of the past-week banner of Weekly Focus (epic §11): US-08-12-web. The banner must not
     offer it before the first week of use (D61) and the planning state does not tell such a week,
     so US-08-12-api adds the fact.
  7. D-07-11: item 1 US-00-40-web; items 2 and 3 US-08-13-web and D-08-03. That `WeekAttention.of`
     takes a `WeekRef` is a note of US-08-02-api.
- **Source:** the decisions named; EPIC-08 §11, §12; backlog-sync, 2026-12-25; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** the stories named

### D-08-07 — The registration throttle is repaired before the sign-up helper

- **Status:** DECIDED
- **Decision:** US-00-40-web found that a registration within the free attempts can get
  `429 rate_limited` when another one from the same client runs at the same moment: the throttle reads
  the time before it locks the counter. A new api story, US-00-42-api, `risk: high` (it touches
  authentication), repairs it. It is the first story of the backlog and US-00-40-web depends on it;
  the limits themselves do not change. This adds to D-08-01 item 3.
- **Source:** owner, 2026-12-25, backlog amend; US-00-40-web `implementation.md` (Cause found) and
  its C3
- **Affects:** US-00-42-api, US-00-40-web

### D-08-08 — The local command may move Progress Events past the append-only trigger

- **Status:** DECIDED
- **Decision:** The command of US-00-41-api (D-08-04) may change `occurred_at` of stored Progress
  Events, on a local database only. This extends D-05-09, which allowed a way past the trigger for
  test cleanup only, to this one command. Its limits: the code is never in `apps/api/src`; only the
  row trigger is switched off, the `TRUNCATE` trigger of D-05-11 stays on; it goes off and on again
  inside the one transaction of the move, so a failure leaves the trigger on and nothing moved; only
  Events of the named account are updated; a `lock_timeout` is set. D-05-10 is unchanged: `src` has
  no bypass.
- **Source:** owner, 2026-12-25, US-00-41-api CLARIFICATION Q2
- **Affects:** US-00-41-api

### D-08-09 — A story that adds a table with a week decides whether the local command moves it

- **Status:** DECIDED
- **Decision:** US-00-41-api adds a test that reads the catalog and fails for an `app` table with
  `workspace_id` that the command of D-08-04 neither moves nor lists as having no week. A later
  story that adds such a table (Reflection drafts, US-08-06-api; the kept review, US-08-10-api)
  makes that test pass in its own scope: it adds the table to the move or to the list.
- **Source:** owner, 2026-12-25, US-00-41-api CLARIFICATION Q9
- **Affects:** US-00-41-api, US-08-06-api, US-08-10-api

### D-08-10 — The reflection status of a past week is `pending` or `finalized`

- **Status:** DECIDED
- **Decision:** The Reflection read models name the status of a past week `pending` (Pending
  Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
  `not_finalized` / `finalized` / `outside_reflection`.
- **Source:** owner, 2026-12-25, US-08-01-api CLARIFICATION Q2
- **Affects:** US-08-01-api, US-08-01-web, US-08-02-api, US-08-02-web

### D-08-11 — The review of a past week is one read that later stories extend

- **Status:** DECIDED
- **Decision:** The review of a past week is one read, `GET /reflections/weeks/{week}`. US-08-02-api
  gives it with the attention; US-08-03-api (the Goals' progress) and US-08-04-api (the time by day)
  extend that read and add no read of their own. The week is checked once, and a confirmation
  (D-08-05) covers one response. The answers of US-08-06-api may stay a separate read.
- **Source:** owner, 2026-12-25, US-08-02-api CLARIFICATION Q1
- **Affects:** US-08-02-api, US-08-02-web, US-08-03-api, US-08-04-api, US-08-09-api

### D-08-12 — One code for a Monday that Reflection does not review

- **Status:** DECIDED
- **Decision:** A `week` that is a Monday but is the current week, a future week or a week before
  the first week of use is answered `400 validation_failed` with `fieldErrors.week` =
  `week_not_reviewable`, one code for the three cases. `calendar_date` and `monday` stay for a
  value that is not a date or not a Monday. Every Reflection endpoint that takes a week refuses
  these weeks the same way.
- **Source:** owner, 2026-12-25, US-08-02-api CLARIFICATION Q2
- **Affects:** US-08-02-api, US-08-02-web, US-08-06-api, US-08-08-api

### D-08-13 — Weekly Attention orders the Goals outside the plan by their minutes

- **Status:** DECIDED
- **Decision:** In the Weekly Attention of a past week the Goals of the Current Plan come first, in
  plan order; the Goals outside it follow, most minutes in the week first, ties by Goal ID, as the
  Dashboard's Unplanned Attention orders them. A week without a confirmed plan orders all its Goals
  that way. The api gives the list in this order; the web keeps it, so the first eight Goals of the
  list are the ones with a colour of their own.
- **Amended:** 2026-12-28 by D-08-22: how many Goals have a colour of their own. The order stays.
- **Source:** owner, 2026-12-26, US-08-04-api CLARIFICATION Q1
- **Affects:** US-08-04-api, US-08-04-web, US-08-05-web, US-08-10-api

### D-08-14 — The answers of a past week are a read of their own

- **Status:** DECIDED
- **Decision:** The three answers of a past week and their `version` are read by
  `GET /reflections/weeks/{week}/answers`; the review read `GET /reflections/weeks/{week}`
  (D-08-11) does not carry them. A week with no saved draft answers `200` with three empty answers
  and `version: 0`, the value the first save sends. A reload after a conflict reads the answers
  only; what a confirmation covers (D-08-05) takes the draft `version` from this read.
- **Source:** owner, 2026-12-26, US-08-06-api CLARIFICATION Q3
- **Affects:** US-08-06-api, US-08-06-web, US-08-07-web, US-08-08-api, US-08-09-api

### D-08-15 — The answers of a week stay one row after the finalization

- **Status:** DECIDED
- **Decision:** The answers of a past week are one row per Workspace and week, written by
  US-08-06-api. The finalization does not copy them: the same row is the finalized Reflection's
  answers, read-only because its week is finalized (`WeekLock.assertOpen`). The state of the week
  is held by `weeks` only. US-08-08-api adds no second table of answers and settles how the
  finalization reads this row through the `reflections` contract (ADR-014).
- **Source:** owner, 2026-12-26, US-08-06-api CLARIFICATION Q6
- **Affects:** US-08-06-api, US-08-08-api, US-08-10-api

### D-08-16 — The finalization writes nothing to the answers

- **Status:** DECIDED
- **Decision:** In the finalization transaction `reflections` writes nothing. The saved answers row,
  untouched, is the stored Reflection once its week is finalized (D-08-15). A week with no answers
  row gets none: its answers read keeps giving three empty answers at `version: 0` (D-08-14). The
  one write of US-08-08-api is the mark on the week row; "stores the Reflection" (epic D21, ADR-014)
  means this.
- **Source:** owner, 2026-12-26, US-08-08-api CLARIFICATION Q1
- **Affects:** US-08-08-api, US-08-09-api, US-08-10-api, US-08-09-web

### D-08-17 — A confirmation covers the week as the page shows it, names and states included

- **Status:** DECIDED
- **Decision:** The finalization compares the confirmation with the review as the page shows it, not
  with every change of the records behind it: a change the review does not show (a Contribution's
  note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
  of the answers counts, through their `version`. A new name or state (completed, archived) of a
  Goal or Project in the review, made after the user read it, counts as a change and refuses the
  finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
  states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.
- **Source:** owner, 2026-12-26, US-08-09-api CLARIFICATION Q1, Q2
- **Affects:** US-08-09-api, US-08-10-api, US-08-09-web, US-08-10-web

### D-08-18 — The kept review of a finalized week is stored by `reflections`, with no live fallback

- **Status:** DECIDED
- **Decision:** "`reflections` writes nothing" in D-08-16 means nothing to the answers. In the
  finalization transaction `reflections` stores, through its contract, the names and states of the
  Goals and Projects that were compared (D-08-02, D-08-17). The review of a finalized week reads only
  those kept values: a Goal of it without them is a broken invariant and answers
  `500 internal_error`, never the live name. Such a week exists only in local data finalized before
  US-08-10-api or by SQL; tests seed kept values or finalize through the application, and the manual
  pass finalizes its week on the page (step P-13 of `docs/runbooks/keyboard-verification.md`). The
  module map rows `reflections` and `week-finalization` are corrected at the acceptance of
  US-08-10-api.
- **Source:** owner, 2026-12-26, US-08-10-api CLARIFICATION Q1, Q2
- **Affects:** US-08-10-api, US-08-01-ops

### D-08-19 — Weekly Attention tells Goals of one name apart by their Project, and groups Other goals everywhere

- **Status:** DECIDED
- **Decision:** In Weekly Attention a Goal whose name occurs more than once among the Goals of the
  week shows the name of its Project after its own, wherever the Goal is named (the legend, the
  tooltip of a day, and the chips and the By goal grid of US-08-05-web); every other Goal shows its
  name alone. The ninth and further Goals are one item Other goals / «Інші цілі» in every place too:
  one segment, one legend entry, one tooltip row with their sum, in the grey `#868e96`, a chart
  token of its own.
- **Amended:** 2026-12-28 by D-08-22: which Goals are Other goals, and in the legend the Project
  stands under a repeated name, not after it. The rest stays.
- **Source:** owner, 2026-12-27, US-08-04-web CLARIFICATION Q2, Q3, Q4, Q5
- **Affects:** US-08-04-web, US-08-05-web

### D-08-20 — After a refused or failed finalization the focus goes to the page title

- **Status:** DECIDED
- **Decision:** When the Finalize Week dialog closes on a refusal or a failure, and after a failed
  Retry Finalization, the focus goes to the page title, directly above the banner; the page scrolls
  there and the banner is announced. This is an exception to BRD NFR-005 (the focus returns to the
  control that opened the dialog) for this one dialog, because the review has to be read again. A
  dialog that is cancelled returns the focus to Finalize Week as the rule says.
- **Source:** owner, 2026-12-28, US-08-10-web CLARIFICATION Q5
- **Affects:** US-08-10-web, US-08-01-ops

### D-08-21 — A sign-in through the form opens the next page as a new document

- **Status:** DECIDED
- **Decision:** After a successful sign-in or registration through the form, the next page is opened
  as a new document, not by a client navigation; the destinations stay (FR-001, FR-034). Nothing the
  tab kept for the previous account survives it: the two Dashboard stores, and the kept lists and
  pages. This is how item 2 of D-07-11 is repaired, instead of clearing the two stores. A sign-in is
  therefore a first open for whoever signs in, the same user after an ended session included: no
  Updated notice for a save not yet seen on the Dashboard.
- **Source:** owner, 2026-12-28, US-08-13-web CLARIFICATION Q1, Q2
- **Affects:** US-08-13-web, US-08-01-ops

### D-08-22 — Weekly Attention after BRD D77, and how it is delivered

- **Status:** DECIDED
- **Decision:**
  1. The rules are BRD D77 and EPIC-08 §5.2, §5.3. They replace the eight Goals of D-08-13 and D-08-19:
     every Goal with recorded time is named up to 11; from 12 on ten and Other goals, never a Goal of
     the Current Plan among them, also when they are more than ten (US-08-15-web).
  2. The progress review covers the Goals of the Current Plan and those with a Contribution or a
     Progress Event in the week (US-08-14-api). It is the third view of Weekly Attention, Goal
     progress, and the table is removed (US-08-14-web). A week with no recorded time shows neither.
  3. The filter chips are not shown with Goal progress. The owner asked for the simpler
     implementation: the chips are built from the Goals with time and from Other goals, and this view
     has other Goals and no Other goals.
  4. In the legend a name stays on one line, cut with an ellipsis, and a repeated name has its Project
     under it. The owner spoke of the legend; whether the tooltip and the By goal grid change too is
     asked at the CLARIFICATION of US-08-15-web, with the colours beyond the eight.
  5. The manual pass stays US-08-01-ops and now follows US-08-15-web. Besides the rows its AC-1 names it
     has rows for the Goal progress view, and the weeks of its AC-2 have at least 12 Goals with
     recorded time, long and repeated names among them, instead of nine: nine no longer make Other
     goals.
- **Source:** owner, 2026-12-28, backlog amend; BRD D77; design README → EPIC-08 → Weekly Attention,
  corrections of 2026-12-28; the cut into stories: backlog-sync, 2026-12-28, to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-08-14-api, US-08-14-web, US-08-15-web, US-08-01-ops

### D-08-23 — Two duties of EPIC-09 found by the epic review

- **Status:** DECIDED
- **Decision:** EPIC-09 receives two duties that stood only in story reviews:
  1. The story that writes a second timezone entry decides what `move-test-account-back` does with
     it (review of US-00-41-api).
  2. Account deletion removes `reflection_goals` before `goals` and `workspaces`: the foreign keys
     are `RESTRICT`, and EPIC-09 states only the general order, children before parents (review of
     US-08-10-api).
- **Source:** `epic-review.md` v1 (2026-12-29), F2; owner, 2026-12-30, HUMAN_EPIC_ACCEPTANCE:
  "record first"
- **Affects:** no story of this epic
- **Hands off to:** EPIC-09 (items 1 and 2)

### D-08-24 — The owner's confirmation at the epic acceptance

- **Status:** DECIDED
- **Decision:** The commit `5fbfdf15`, a `fix(web)` outside a story with the trailers
  `Story: US-00-40-web` and `Defect: escaped`, rides with the merge of this epic. The owner:
  "I confirm 5fbfdf15".
- **Source:** `epic-review.md` v1 (2026-12-29), F3; owner, 2026-12-30, HUMAN_EPIC_ACCEPTANCE
- **Affects:** no story of this epic
