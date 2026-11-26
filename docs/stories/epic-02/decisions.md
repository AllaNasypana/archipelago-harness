---
artifact_type: epic_decisions
epic: EPIC-02
version: 2
updated_at: 2026-11-26T11:50:00Z
produced_by: backlog-sync
---

# EPIC-02 — Decisions

Seeded at BACKLOG_SYNC. D-02-02…04 record where the epic's cross-epic contracts (§7) are
delivered; they were placed by backlog-sync and are confirmed or changed by the human at
HUMAN_BACKLOG_APPROVAL.

### D-02-01 — Goals Count and the Goals section before Goals exist

- **Status:** OPEN
- **Question:** PRJ-BR-002 / PRJ-AC-009 put a Goals Count column in the Projects List, and
  PRJ-BR-005 / PRJ-AC-013 a list of associated Goals on Project Details (mockup panels 1, 3, 6).
  Goals do not exist until EPIC-03 (module map: `goals` planned in EPIC-03), and `goals` depends
  on `projects`, so the EPIC-02 `projects` endpoints cannot count or list Goals without a cycle.
  What do the List and Details pages show in EPIC-02?
  - (a) **Recommended:** nothing Goal-related yet. The List has Name, Priority, Actions; Details
    has the Project information only. EPIC-03 adds the Goals Count column and the Goals section
    with real data (PRJ-AC-012, PRJ-AC-013/014/029 Goal parts move there).
  - (b) A Goals column and an empty Goals section ("No goals yet") now, with no data source;
    EPIC-03 replaces them with real data. Shows the final layout earlier, but the column shows a
    value the system does not compute.
  - (c) Another option.
- **Decision:**
- **Source:** backlog-sync, 2026-11-26 (epic §2, §6.2 vs module map dependency direction)
- **Affects:** US-02-02-web, US-02-03-web; EPIC-03 backlog (the api stories return no Goal data
  under either option)
- **Hands off to:** EPIC-03 (Goals Count incl. archived Goals, PRJ-AC-012; Goals on Details with
  their own statuses, PRJ-AC-013/014/029; where the combined read lives given `goals` →
  `projects` is settled in that epic)

### D-02-02 — Archived Project restrictions on Goals, Contributions and Progress

- **Status:** DECIDED
- **Decision:** EPIC-02 delivers the Project's archived state and refuses edits of an Archived
  Project (US-02-04-api). The restrictions that act on other data — no new Goal, no Goal
  edit/complete/reopen/restore, no new/edited/deleted Contribution, no Progress change while the
  parent Project is Archived (PRJ-BR-014, PRJ-AC-026, PRJ-AC-033 Goal part, PRJ-AC-037 Goal part,
  BR-009, BR-011, C10), and the proof that Archive/Restore keep each Goal's own status and
  archive flag (PRJ-AC-025, PRJ-AC-032) — are delivered by the epics that own that data. They
  read the Project's state through the `projects` contract (ADR-011 references); the first
  EPIC-03 story adds that contract method. EPIC-02 publishes none (no consumer yet). Epic §13.7
  (archive racing an in-flight Contribution/Progress request) is settled in the EPIC-04 and
  EPIC-05 specifications.
- **Source:** EPIC-02 §3, §7 (cross-epic compatibility contracts); placement proposed by backlog-sync, 2026-11-26; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-02-04-api, US-02-05-api; EPIC-03, EPIC-04, EPIC-05 backlogs
- **Hands off to:** EPIC-03, EPIC-04, EPIC-05

### D-02-03 — Weekly Focus effects of Archive, Restore and Priority changes

- **Status:** DECIDED
- **Decision:** In EPIC-02, Archive, Restore and Edit change only the Project's own record. The
  Weekly Focus behavior — Goals of an Archived Project stay in the current Weekly Focus marked
  Archived with a warning, Restore rebuilds nothing, a Priority change updates current
  recommendations but never a saved plan version (PRJ-BR-017, PRJ-BR-019, PRJ-AC-021,
  PRJ-AC-027, epic §7 EPIC-06, §13.5) — is delivered and tested by EPIC-06.
- **Source:** EPIC-02 §7; placement proposed by backlog-sync, 2026-11-26; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-02-04-api, US-02-05-api; EPIC-06 backlog
- **Hands off to:** EPIC-06

### D-02-04 — Historical records untouched by Project operations

- **Status:** DECIDED
- **Decision:** EPIC-02 tests that Archive, Restore and Edit change only the Project's own record.
  The cross-epic tests the epic's Definition of Done asks for — Project operations never delete or
  rewrite Contributions, Progress Events, saved Weekly Plan versions or finalized Reflections
  (PRJ-BR-020, PRJ-AC-028, PRJ-AC-034, PRJ-AC-041) — are written by the epics that own that data,
  once it exists.
- **Source:** EPIC-02 §7, §12; placement proposed by backlog-sync, 2026-11-26; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-02-04-api, US-02-05-api; EPIC-04, EPIC-05, EPIC-06, EPIC-08 backlogs
- **Hands off to:** EPIC-04, EPIC-05, EPIC-06, EPIC-08

### D-02-05 — Session read on protected pages (Suspense rule)

- **Status:** DECIDED
- **Decision:** Every NestJS read of a page under `(protected)` or `(onboarding)` runs inside a
  `<Suspense>` boundary; a `session_*` failure takes the same redirect as `requireAccount`
  (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25); no page awaits
  the session before its frame; no page under those groups exports `instant = false`. On a first
  document load an ended session may briefly paint the shell and the page's static frame before
  the streamed redirect, as long as no account or page data reaches the browser. The session read
  stays in React `cache`, never `'use cache'` / `'use cache: private'`. Written into web-patterns
  §6 and §11 by US-00-07-web.
- **Source:** D-01-37; human, US-00-07-web CLARIFICATION Q1, Q3, Q6, 2026-11-26
- **Affects:** US-00-07-web; every EPIC-02 web story that adds a protected page
