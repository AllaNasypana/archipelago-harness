---
artifact_type: epic_decisions
epic: EPIC-07
version: 8
updated_at: 2026-12-25T12:07:00Z
produced_by: backlog-sync
---

# EPIC-07 — Decisions

Seeded at BACKLOG_SYNC (2026-12-23). D-07-01…03 are placements by backlog-sync, in force since the
owner approved the backlog; the others are product questions the epic left open and answers of the
owner. None is `OPEN`.

### D-07-01 — How the Dashboard work is cut and where the risk sits

- **Status:** DECIDED
- **Decision:**
  1. The api comes first as one Dashboard read model of the `analytics` module, built in three
     steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
     details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
     `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
     the web's.
  2. US-07-01-api and US-07-02-api are `risk: high` by the rule "spans more than one backend
     module": the first adds a read to `weeks`, the second widens what the `goals` and
     `contributions` contracts answer, and every other story and EPIC-08 rest on the first, as on
     US-06-11-api. US-07-03-api stays inside `analytics` and is `normal`. The owner may lower the
     second: it is a read and changes no rule of those modules.
  3. Web: the page with its period and cards, then one story per section in page order. The version
     choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
     Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
     stories that use the link. Then the states without a plan, the Previous Week, the Updated
     notice.
  4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
     the pass in real Safari is the last story (US-07-01-ops, `track: manual`).
- **Source:** backlog-sync, 2026-12-23; `stage-map.yaml` story_rules; D-06-01 precedent; ADR-021;
  to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** every story of this backlog

### D-07-02 — Review Week comes with EPIC-08; finalized weeks are seeded until then

- **Status:** DECIDED
- **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
  Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
  EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
  and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
  really finalized week.
- **Source:** EPIC-07 §11 "Delivery order with EPIC-08"; EPIC-08 §12; D-06-02 precedent;
  backlog-sync, 2026-12-23; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-07-01-api, US-07-07-web, US-07-01-ops
- **Hands off to:** EPIC-08 (AD-AC-09 and AD-14: Review Week with the week's context, not offered
  before the first week of use; state 10, AD-AC-32 and AD-AC-34 on a really finalized week)

### D-07-03 — What the Workspace can start with is read from existing endpoints

- **Status:** DECIDED
- **Decision:** The empty states need to know whether there is a Project, its name when there is
  one, whether there is a Goal and whether one is eligible. The delivered reads of active
  Projects, Goal counts (archived Goals included) and eligible Goals answer this, so no api story
  is cut for it. The page reads them only where a state needs them: a current week without a plan,
  and the Missing Activity link. An eligible Goal is the same for a plan and for a new
  Contribution: Active, not archived, in an Active Project (BR-014, BR-022).
- **Source:** backlog-sync, 2026-12-23; `GET /projects`, `GET /goals/counts`,
  `GET /focus/eligible-goals`; AGENTS.md §5.2 Simplicity; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-07-05-web, US-07-06-web

### D-07-04 — Empty Dashboard when every Project is archived

- **Status:** DECIDED
- **Decision:** In a Current Week without a plan and without Contributions, a Workspace that has
  Projects of which none is Active gets one Empty Dashboard block that links to Projects, where a
  Project can be restored or created. The block stands whether or not Goals exist: with every
  Project archived no Goal can be created, reopened or restored (BR-009, BR-011), so neither
  Create First Goal (D58) nor the link to Goals is offered. The block that links to Goals when no
  Goal is eligible covers only a Workspace with an Active Project. Option (b) of the question,
  chosen by the owner at the clarification of US-07-06-web (Q1, 2026-12-23).
- **Affects:** US-07-06-web

### D-07-05 — Does a save in another tab of the browser show the Updated notice?

- **Status:** DECIDED
- **Decision:** No. Updated is shown only after a save made in this same tab; a save in another tab
  of the browser does not count, although the figures are re-read either way (D-05-18). This is how
  "in the same browser session" of D56 and AD-AC-47 is read. Option (a) of the question.
- **Source:** owner, 2026-12-23 (backlog amend, item 1)
- **Affects:** US-07-08-web

### D-07-06 — The Dashboard skeleton grows with its sections

- **Status:** DECIDED
- **Decision:** The loading state of the Dashboard shows a skeleton only for the sections that are
  delivered. US-07-01-web draws the skeleton of the three Summary Cards; each later story adds the
  skeleton of the section it delivers, together with that section. No skeleton stands for a section
  that does not exist yet.
- **Source:** owner, clarification of US-07-01-web Q3, 2026-12-23: "Cards only (Recommended)";
  mockup `01-dashboard.html`, Loading
- **Affects:** US-07-01-web, US-07-02-web, US-07-03-web, US-07-05-web

### D-07-07 — The "Current week" badge comes with the first Dashboard story

- **Status:** DECIDED
- **Decision:** US-07-01-web shows the "Current week" badge beside the title on the Current Week,
  in the look of the Weekly Focus badge. The Previous Week has no badge until US-07-07-web, which
  adds the badges of a past week and leaves the current one as delivered.
- **Source:** owner, clarification of US-07-01-web Q4, 2026-12-23: "Yes, current week only
  (Recommended)"; mockup `01-dashboard.html`, Default
- **Affects:** US-07-01-web, US-07-07-web

### D-07-08 — Needs Review on the Dashboard follows the Planned total only

- **Status:** DECIDED
- **Decision:** On the Dashboard the Needs Review badge stands in the Total row of the Attention
  Comparison and is shown only while the Planned total of the chosen version is below 100%. The
  second reason of BR-019 (D44), an inactive Goal in the Current Plan of the current or a future
  week, is not shown as Needs Review on the Dashboard: the inactive Goals carry their own badges in
  the rows, and the full mark with its reasons stays on Weekly Focus. The Dashboard answer needs no
  flag for it and the web makes no second request.
- **Source:** owner, clarification of US-07-02-web Q1, 2026-12-23: "(a) Лише сума (рекомендую)";
  BRD BR-019 (D44); epic §4, Underallocation; mockup `01-dashboard.html`, Underallocated Plan
- **Affects:** US-07-02-web, US-07-03-web, US-07-05-web

### D-07-09 — When "the values were recalculated" for the Updated notice

- **Status:** DECIDED
- **Decision:** Updated is shown only when the data of the shown week after the re-read really
  differ from those shown before the save. A save that changed nothing in the shown week gives no
  notice. This is how "the values were recalculated" of D56 and AD-AC-47 is read; it applies
  together with D-07-05. Option (b) of the question.
- **Source:** owner, 2026-12-23 (backlog amend, item 2); BRD D56, FR-039; AD-AC-47
- **Affects:** US-07-08-web

### D-07-10 — Does a change only in a Goal's time in all weeks show the Updated notice?

- **Status:** DECIDED
- **Question:** Focus Goals also shows each Goal's time in all weeks (D73, AD-AC-54). A Contribution
  saved for another week changes that figure on the page, while the time, plan and attention of the
  shown week stay the same. Is that a change of "the data of the shown week" (D-07-09)?
- **Decision:** Yes. "The data of the shown week" of D-07-09 are everything the Dashboard shows for
  that week: its time, plan and attention, and also each Goal's time in all weeks, its progress,
  name, state and the order of the rows. After a save in this tab (D-07-05) any difference in them
  gives the notice. Option (a) of the question.
- **Source:** owner, clarification of US-07-08-web Q1, 2026-12-23: "a"; BRD D56, D73; AD-AC-18,
  AD-AC-54
- **Affects:** US-07-08-web

### D-07-11 — Findings of the epic review that wait for a later epic

- **Status:** DECIDED
- **Decision:** The epic was accepted with these findings of `epic-review.md` v1 left as they are.
  Each goes to the epic named; its `backlog-sync` places it or the owner drops it there.
  1. **EPIC-08, before its first web story:** the browser helper `signUp` (`apps/web/e2e/sign-up.ts`)
     failed now and then in three story reviews, cause not established: a small maintenance story
     (F5).
  2. **EPIC-08, with its change of the Updated notice:** the two Dashboard stores live as long as
     the tab and may survive a change of account that does not load a new page (a server gate
     `redirect()`, `router.replace` of sign-in); the next user's first open could then show a
     false Updated line. Read from the code, not reproduced; no value of the first user can
     appear. Check it, and clear both stores when the account changes if it is confirmed (F6).
  3. **EPIC-08:** decide whether a change only in finalization shows the Updated line (now it does
     not); `WeekAttention.of` takes a resolved `WeekRef`, not a `weekStart`; a save that settles
     between a link click and the Dashboard's first frame can miss the Updated line and the new
     values until the next re-read (US-07-08-web review).
  4. **EPIC-11, the accessibility gate:** in Safari no focus was visible after Enter on several
     links, after Back and after a reload (US-07-01-ops: DB-1, 4 to 7, 14, 21, OB-9); a press on
     About rounding that ends without a click can make its text close at once on the next
     keyboard focus (US-07-02-web review F3); both version pills and the long names at 320 px
     were not seen in real Safari on a past week.
  5. **EPIC-11, performance:** the all-time minutes per Goal read the Workspace's whole
     Contribution history on each Dashboard read with a plan (about 6 ms at 5,200 rows in the plan
     of US-07-02-api); an index on `(workspace_id, goal_id)` can be added without a code change.
  6. **Not handed off:** Weekly Focus keeps the old week on screen until the new one is ready,
     while the Dashboard shows a skeleton (US-07-01-web); it stays as it is unless the owner asks.
- **Source:** `epic-review.md` v1 (2026-12-25), F5, F6 and "For the human"; owner, 2026-12-25,
  after the acceptance: record what is still open
- **Affects:** no story of this epic
- **Hands off to:** EPIC-08 (items 1 to 3), EPIC-11 (items 4 and 5)
