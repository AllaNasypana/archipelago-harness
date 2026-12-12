---
artifact_type: epic_decisions
epic: EPIC-05
version: 7
updated_at: 2026-12-12T13:16:06Z
produced_by: backlog-sync
---

# EPIC-05 — Decisions

Seeded at BACKLOG_SYNC (2026-12-12). D-05-01…04 and D-05-06 are placements by backlog-sync that
the owner confirms or changes at HUMAN_BACKLOG_APPROVAL; D-05-05 is a product question the epic
leaves open, asked at the clarification of the story it names.

### D-05-01 — How the Progress work is cut and where the risk sits

- **Status:** DECIDED
- **Decision:** Proposed placement, after the EPIC-04 precedent D-04-12 (one high-risk write, the
  rest normal):
  1. `weeks` first gives the week of an instant, with its timezone (US-05-01-api): ADR-014 lists
     "the week containing an instant" for a Progress Event, and `WeekCalendar` has only the week
     of a local date. Both the write and the history use it.
  2. **Update a Goal's progress** (US-05-02-api, `risk: high`) adds the Progress Event table and
     the one transaction: the `weeks` lock on the week of the Event's server timestamp, the
     `projects` `lockOfChild`, the Goal's conditional write on `version` and the Event insert
     (epic §8, PRG-AC-35, ADR-012, ADR-014). It writes the shared vectors (ADR-004).
  3. The refusals — Completed, Archived Goal, Archived Project, a finalized week (C14), their
     order and the archive race of EPIC-02 §13.7 (D-02-02) — are their own story, risk
     `normal` (US-05-03-api), on the locks the write already takes.
  4. The history read (US-05-04-api) and the independence checks (US-05-05-api, after
     US-04-17-api) are separate, `normal`.
  5. Web: the history section (US-05-04-web), the dialog and its save (US-05-02-web), its
     validation (US-05-06-web), its conflict and refused states (US-05-03-web).
  6. The duplicate `ProjectOption` (D-04-44) moves in a foundation story of its own
     (US-00-34-web), before the first web story of this epic.
- **Source:** backlog-sync, 2026-12-12; `stage-map.yaml` story_rules (small, risk); D-04-12;
  to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** every story of this backlog

### D-05-02 — Weekly starting progress is delivered with its first reader (EPIC-08)

- **Status:** DECIDED
- **Decision:** Proposed placement. PRG-AC-32 (the starting progress of a week is the last value
  recorded before the week begins, else 0%) has no reader in EPIC-05: no screen of §6 shows it.
  Its readers are the Progress Review of EPIC-08 (BR-030, FR-041) and, maybe, EPIC-06/07
  analytics. The `goals` contract method that answers it is added by the first story that reads
  it, as EPIC-02 published no contract without a consumer (D-02-02) and EPIC-04 added the Goal
  lifecycle read when it needed it (D-03-05). EPIC-05 keeps what makes it computable: every
  Event stores its previous and new value and a server timestamp, and Events are never changed
  (US-05-02-api, US-05-05-api). Alternative for the owner: a small `goals` contract story in
  this epic, tested without a caller.
- **Source:** backlog-sync, 2026-12-12; EPIC-05 §2.3.5, PRG-AC-32; BRD BR-030, FR-041; to be
  confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-05-02-api, US-05-05-api; EPIC-08 backlog
- **Hands off to:** EPIC-08 (PRG-AC-32: the weekly starting and ending progress of BR-030, read
  from Progress Events, never from the current Goal progress)

### D-05-03 — Finalized weeks are seeded until EPIC-08; a timezone change is written by the test until EPIC-09

- **Status:** DECIDED
- **Decision:** Proposed placement, as D-04-10. Nothing can finalize a week before EPIC-08 and
  nothing changes the profile timezone before EPIC-09. PRG-AC-30, PRG-AC-31, the defensive
  refusal of C14 (§2.3.4) and the Finalized marker are proven with a week whose `finalized_at`
  is set by the test or a seed; PRG-AC-29 and §2.3.6 with a second timezone-history entry written
  by the test (D-03-33). PRG-AC-33 is proven here only as "setting a week finalized changes no
  Event"; EPIC-08 proves it with its Finalize workflow, and the race of a Finalize with a running
  progress update.
- **Source:** backlog-sync, 2026-12-12; D-04-10 precedent; ADR-014; EPIC-05 C14; to be confirmed
  at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-05-01-api, US-05-03-api, US-05-04-api, US-05-05-api, US-05-04-web
- **Hands off to:** EPIC-08 (PRG-AC-33 through the Finalize action; Finalize racing a progress
  update), EPIC-09 (a profile timezone change never moves a Progress Event to another week)

### D-05-04 — Weekly Focus plans untouched by progress is proven in EPIC-06

- **Status:** DECIDED
- **Decision:** Proposed placement. PRG-AC-34 has two parts. "Progress updates do not alter
  Contributions" is proven here (US-05-05-api). "Progress updates do not alter Weekly Focus plans"
  (and EPIC-05 §7: no change of focus selection, Expected Attention or saved plan versions) needs
  plans, which EPIC-06 creates; its backlog proves it.
- **Source:** backlog-sync, 2026-12-12; EPIC-05 §7, PRG-AC-34; D-02-03 precedent; to be confirmed
  at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-05-05-api; EPIC-06 backlog
- **Hands off to:** EPIC-06 (a progress update never changes a plan, its focus Goals, Expected
  Attention or a saved version)

### D-05-05 — How the Progress Note is stored

- **Status:** DECIDED
- **Question:** The epic and BRD BR-017 say only "optional, maximum 500 characters". Is the Note
  stored as typed, or normalized like the Contribution Note (D-04-22: trimmed at the ends only,
  inner text and line breaks kept, no NFC, empty after trim = no Note, 500 UTF-16 units counted
  after trim)? Recommended: the D-04-22 rules, so both 500-character notes behave alike.
- **Decision:** The Progress Note follows the Contribution Note rules as coded (D-04-22): trimmed
  at the ends only, inner text and line breaks kept, no NFC, empty after trim = no Note, at most
  500 UTF-16 units counted after trim, any `\p{Cc}` except tab, LF and CR refused
  (`control_characters`). Its vectors are a new progress set (percentage + `note`, naming
  BR-016/BR-017) whose `note` entries equal `contributionVectors.note`.
- **Source:** owner, US-05-02-api CLARIFICATION Q1, 2026-12-12: "As Contribution (Recommended)"
- **Affects:** US-05-02-api (its CLARIFICATION; it writes the vectors), US-05-06-web

### D-05-06 — One keyboard pass of the Progress screens at the end of the epic

- **Status:** DECIDED
- **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
  (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
  in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
  their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.
- **Source:** backlog-sync, 2026-12-12; D-04-11 precedent; `infra/AGENTS.md` → Manual
  verification; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-05-07-ops

### D-05-07 — The week and timezone of an instant in the gap after a westward timezone change

- **Status:** DECIDED
- **Decision:** "The week containing an instant" returns the local Monday of the instant in the
  timezone of the entry that owns it (D-03-33), and that owning timezone. For a history of Kyiv
  from 2026-10-26 and New York from 2026-11-02, `2026-11-02T02:00Z` is week 2026-11-02 with
  `Europe/Kyiv`: the same week as `currentWeek` at that instant. The returned timezone differs
  from the week's fixed timezone (ADR-014 "greatest ≤ W") only inside that gap; everywhere else
  they are equal. US-05-02-api locks the returned week; US-05-04-api shows the Event in the
  returned timezone.
- **Source:** owner, US-05-01-api CLARIFICATION Q1, 2026-12-12: "B: week 11-02, Kyiv
  (Recommended)"
- **Affects:** US-05-01-api, US-05-02-api, US-05-04-api; EPIC-08 (week boundaries as instants,
  BR-030), EPIC-09 (writes the second entry)

### D-05-08 — A timezone change saved after the new timezone's Monday has started must not move recorded Events

- **Status:** DECIDED
- **Decision:** Under D-03-33 an entry owns every instant from its `effective_from_week` Monday
  00:00 in its **own** timezone. After a move east that start comes earlier than the old
  timezone's Monday, so an entry saved after its own start has passed would take over instants
  that already belonged to the previous week and move Progress Events recorded there to another
  week, which BR-018 and §2.3 rule 6 forbid. It is not fixed in this epic (SPEC_REVIEW F4 of
  US-05-01-api): nothing writes a second entry before EPIC-09, and `weeks` only reads the history.
  The story that writes the entry must never write one whose start has already passed.
- **Source:** owner, 2026-12-12, at HUMAN_SPEC_APPROVAL of US-05-01-api (SPEC_REVIEW v1 F4; spec
  v2 → Open points)
- **Affects:** `weeks` (the write of a timezone-history entry), Progress Events and their week
  (US-05-02-api, US-05-04-api)
- **Hands off to:** EPIC-09 — its timezone-change story chooses the entry's `effective_from_week`
  so that its start in the new timezone is still ahead, and proves that no recorded Event changes
  its week (with D-04-14 and D-05-07)

### D-05-09 — Progress Events are unchangeable in the database too

- **Status:** DECIDED
- **Decision:** Besides the port without an update or delete method (US-05-02-api), the database
  refuses every `UPDATE` and `DELETE` of a row of `app.goal_progress_events` with an error: a
  `BEFORE UPDATE OR DELETE` trigger added by US-05-08-api. Test cleanup gets past it only in test
  support, never in `apps/api/src`; the mechanism is chosen at that story's SPECIFICATION. This
  supersedes the US-05-02-api `spec.md` Out of scope line "A database rule against UPDATE/DELETE
  of Events"; that DONE story is not edited.
- **Source:** owner, 2026-12-12, backlog amend: "Додати api-сторі: тригер BEFORE UPDATE OR DELETE
  на app.goal_progress_events, що кидає помилку (BR-017, незмінність подій на рівні БД); описати,
  як тести очищають цю таблицю"
- **Affects:** US-05-08-api; every later api story whose tests write Progress Events
  (US-05-03-api, US-05-04-api, US-05-05-api)

### D-05-10 — Account deletion (EPIC-09) chooses its own way past the Event trigger

- **Status:** DECIDED
- **Decision:** The trigger of US-05-08-api is absolute: it refuses every `UPDATE` and `DELETE` of
  a Progress Event and has no bypass for `apps/api/src`. Self-service account deletion (FR-046,
  BR-029, epic §2.3 rule 2) is the one product exception to immutability; the EPIC-09
  account-deletion story chooses how it removes Events and amends D-05-09 ("never in
  `apps/api/src`") then. EPIC-05 builds no bypass for it.
- **Source:** owner, 2026-12-12, US-05-08-api CLARIFICATION Q1: "Absolute now, hand off
  (Recommended)"
- **Affects:** US-05-08-api; EPIC-09 account deletion (hand-off at `/so:epic EPIC-09`)

### D-05-11 — `TRUNCATE` of the Progress Events table is refused too

- **Status:** DECIDED
- **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error: a
  statement-level `BEFORE TRUNCATE` trigger added by US-05-08-api next to the row trigger of
  D-05-09. No test cleanup truncates the table; it removes only its own Workspaces' Events.
- **Source:** owner, 2026-12-12, US-05-08-api CLARIFICATION Q2: "Так, відмовляти (Recommended)"
- **Affects:** US-05-08-api; every later api story whose tests write Progress Events
  (US-05-03-api, US-05-04-api, US-05-05-api)
