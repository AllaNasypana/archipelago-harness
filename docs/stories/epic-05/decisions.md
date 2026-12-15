---
artifact_type: epic_decisions
epic: EPIC-05
version: 21
updated_at: 2026-12-15T10:05:16Z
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
- **Hands off to:** EPIC-09 (the account-deletion story chooses how it removes Progress Events
  past the triggers of D-05-09 and D-05-11, and amends D-05-09 then)

### D-05-11 — `TRUNCATE` of the Progress Events table is refused too

- **Status:** DECIDED
- **Decision:** The database also refuses `TRUNCATE app.goal_progress_events` with an error: a
  statement-level `BEFORE TRUNCATE` trigger added by US-05-08-api next to the row trigger of
  D-05-09. No test cleanup truncates the table; it removes only its own Workspaces' Events.
- **Source:** owner, 2026-12-12, US-05-08-api CLARIFICATION Q2: "Так, відмовляти (Recommended)"
- **Affects:** US-05-08-api; every later api story whose tests write Progress Events
  (US-05-03-api, US-05-04-api, US-05-05-api)

### D-05-12 — The slider's focus ring in Safari and one slider look are fixed in this epic

- **Status:** DECIDED
- **Decision:** Defect D-2 of the US-05-07-ops pass (PR-8, PR-9: no focus ring on the Update
  Progress slider in Safari with the Tab switch on and in default Safari; Cancel, Save Progress
  and X show theirs) and the owner's request for one slider look in Chrome, Firefox and Safari
  are delivered by one web story, US-05-09-web, then re-run in real browsers by US-05-10-ops
  (`track: manual`). Defect D-3 of the same pass (Firefox Ctrl+Enter) is not part of it: it is
  the known F-6 miss, handed to the EPIC-11 accessibility gate by D-03-47.
- **Source:** owner, 2026-12-12, backlog amend: "D-2 рамка фокуса слайдера в Safari + єдиний
  вигляд слайдера"; US-05-07-ops `implementation.md` → Not met list (D-2), Left for the human;
  `review.md` → For the human
- **Affects:** US-05-09-web, US-05-10-ops

### D-05-13 — Which one look the slider gets, and by which means

- **Status:** DECIDED
- **Question:** The approved mockup draws "a native range slider (accent color, no new
  dependency)" (design README → EPIC-05), which each browser draws in its own way. What does the
  one look show — the track, the filled part up to the value, the thumb, their sizes and colors,
  and the disabled look of the stale and locked dialog — and how is it built? (A, recommended)
  the same native range input with its track and thumb styled by the theme tokens: no new
  dependency, the approved line holds, keyboard behavior unchanged. (B) a slider component such
  as `@radix-ui/react-slider`: a new dependency and a change of the approved design line, so the
  mockup is changed first (design README → "A design change after approval is made in the mockup
  first").
- **Decision:** A. The slider stays the native `<input type="range">`, with its track and thumb
  drawn from the theme tokens in Chrome, Firefox and Safari; no new dependency. Track: a
  `--primary` (orange) filled part from 0 to the value, then a light grey `--pressed` rest; the
  fill is the existing `ProgressBar` (`.progress-bar`) as a decorative layer under a transparent
  slider track, with no `style={{}}` and no exception to web pattern 9. The filled part and the
  thumb are 3:1 on the white dialog; the rest is 1.24:1, accepted by the owner. Thumb:
  a `--primary` circle, the control at least 24 px tall. Focus: the `focus-ring` of web pattern
  9a on the input, whatever key moved the keyboard focus there (in default Safari on plain Tab
  as well as Option+Tab). Disabled (stale, locked): 60% opacity and the not-allowed cursor.
  This decision wins over the mockup's `accent-primary` slider: the spec is written from it.
  The owner updates `docs/design/` (README → EPIC-05 → Update Progress dialog, `progress.js`)
  to this look later, outside the workflow ("close without them, I'll update docs/design
  later").
  Amended 2026-12-13 at the owner's rejection of HUMAN_ACCEPTANCE ("слайдера (який показує
  прогрес) повинен бути помаранчевим"; "помаранчеве заповнення від 0 до поточного значення,
  далі — світло сіра смуга"): the Track sentences above replace "one uniform `--input` track
  (3:1 on the white dialog), with no filled part up to the value".
- **Source:** owner, 2026-12-13, US-05-09-web `clarification.md` Q1, Q2; amended by Q3, Q4, Q5
- **Affects:** US-05-09-web, US-05-10-ops; its Disabled sentence is reopened by D-05-14

### D-05-14 — How the disabled slider hides its fill under the thumb

- **Status:** DECIDED
- **Question:** D-05-13 Disabled gives the stale and locked slider 60% opacity. The fill is the
  `ProgressBar` under a transparent slider track, so at 60% the thumb lets the fill show through
  as a strip (defect D-5 of the US-05-10-ops pass: PR-17, PR-19, PR-24 (5), (6), Chrome, Firefox,
  Safari). Which disabled look replaces it? Candidates, for the clarification to put to the owner
  with their trade-offs: (A) the thumb stays fully opaque and the disabled state is carried by
  other means (muted token colors for thumb and fill, the not-allowed cursor, the dialog's
  warning); (B) the 60% opacity stays on the track and fill only, the thumb drawn solid over
  them; (C) another look the owner names. Every option keeps the not-allowed cursor and no
  keyboard focus (US-05-09-web AC-3) and stays within NFR-005 (state not by color alone) and
  NFR-007. The answer amends D-05-13's Disabled sentence; a look that departs from the approved
  mockup is drawn in `docs/design/` by the owner first (design README).
- **Decision:** A. The disabled (stale, locked) slider's thumb is fully opaque in the existing
  `--input` grey (the field border), the fill under it is dimmed to 60%, and the not-allowed
  cursor and no keyboard focus stay; no new token. This replaces D-05-13's Disabled sentence
  ("60% opacity and the not-allowed cursor"). The owner waives README "mockup first" for
  this look as for D-05-13 and updates `docs/design/` later, outside the workflow ("Waive, update
  later", CLARIFICATION Q2).
- **Source:** epic review EPIC-05 v1 F2 (2026-12-13); US-05-10-ops `implementation.md` → Re-run
  item 9; decided by the owner at US-05-11-web CLARIFICATION Q1 (2026-12-13)
- **Affects:** US-05-11-web, US-05-12-ops

### D-05-15 — What default Safari's plain Tab must reach in Update Progress

- **Status:** DECIDED
- **Question:** In default Safari (the "Press Tab to highlight each item" switch off), plain Tab
  goes from the field to the Note and stops; it reaches neither the slider nor the buttons.
  Option+Tab reaches every stop with the ring, and the slider has the ring when the dialog opens
  (US-05-10-ops Re-run item 5). D-05-13 Focus asks for the ring "whatever key moved the keyboard
  focus there", which is met. Choose: (a) treat it as Safari's own plain-Tab setting and say so
  in runbook §4 — PR-8 and PR-9 stay proven with Option+Tab and with the switch on; or (b) make
  the slider and the buttons reachable by plain Tab in default Safari as web work, a new web story
  by amend.
- **Decision:** (a). It is Safari's own plain-Tab setting: no web work and no new story. Runbook
  §4 says so; PR-8 and PR-9 stay proven with Option+Tab and with the "Press Tab to highlight each
  item" switch on. Decided by the owner at US-05-11-web CLARIFICATION Q6 (2026-12-13).
- **Source:** epic review EPIC-05 v1 F3 (2026-12-13); US-05-10-ops `review.md` F6; asked at
  US-05-11-web CLARIFICATION (or answered by the owner at HUMAN_BACKLOG_APPROVAL)
- **Affects:** US-05-12-ops (runbook §4); a new web story if (b)

### D-05-16 — A Contribution of a Completed Goal can be neither edited nor deleted

- **Status:** DECIDED
- **Decision:** A Contribution whose Goal is Completed can be neither edited nor deleted, on Goal
  Details and on the Contributions List alike. NestJS enforces it (authoritative); the web shows
  such rows read-only with a restriction reason, as a finalized week or an archived Goal or
  Project (EPIC-04 CON-AC-18, CON-AC-26…28). Reopen Goal lifts it; creating a Contribution keeps
  its own Completed refusal (CON-AC-15). It supersedes BRD BR-014 (cont., D24) "An existing
  Contribution of a Completed, non-archived Goal in an unfinalized week can still be edited and
  deleted" and EPIC-04 Q-04-2 "Allowed" and §13 item 6.
- **Owned by US-05-14-api** (Promote at its HUMAN_ACCEPTANCE, unless the owner makes it first;
  asked for before `/so:start US-05-14-api`): amend BRD BR-014
  (cont., D24), FR-024 and FR-025, and EPIC-04 (§3 Edit and Delete, CON-AC-26 or a new AC, Q-04-2,
  §13 item 6, revision log), where the Contribution edit and delete rules live. No stage may
  write `docs/product/` or `docs/epics/`; until the edit, a story's CONTEXT finds the BRD in
  conflict with this decision (BRD precedence, AGENTS.md §5.1).
- **Source:** owner, 2026-12-14 (backlog amend, D-A)
- **Affects:** US-05-14-api, US-05-17-web, US-05-18-web, US-05-19-web, US-05-20-ops

### D-05-17 — Goal Details' Contributions section gets Edit and Delete row actions

- **Status:** DECIDED
- **Decision:** The Contributions section of Goal Details (`/goals/[id]`) gets the row actions
  Edit and Delete for its entries, with the restrictions of the Contributions List: a row of a
  finalized week, of an archived Goal or Project, or of a Completed Goal (D-05-16) has none. The
  dialogs are the list's. It amends EPIC-04, which gives Actions to the list only (CON-AC-33),
  and the design README → EPIC-04 → From Goal Details ("with no row actions").
- **Owned by US-05-18-web** (Promote at its HUMAN_ACCEPTANCE, unless the owner makes it first):
  the README → EPIC-04 → From Goal Details line and a line in EPIC-04 for the section's row
  actions; the mockups are the owner's design update of D-05-21.
- **Source:** owner, 2026-12-14 (backlog amend, D-B)
- **Affects:** US-05-18-web, US-05-19-web, US-05-20-ops

### D-05-18 — Pages re-read their data on return to the tab and on a Workspace revision change

- **Status:** DECIDED
- **Decision:** Pages re-read their data so that a change made in another tab, browser or device
  becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
  `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
  cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
  re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
  server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
  **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
  listener in the (protected) layout".
- **Promote at US-05-15-web HUMAN_ACCEPTANCE:** web pattern 13 (and the D-03-42 rule where it is
  promoted) gets the rule.
- **Source:** owner, 2026-12-14 (backlog amend, D-C)
- **Affects:** US-05-15-web, US-05-16-web, US-05-20-ops; every later page under `(protected)`

### D-05-19 — A re-read's server refresh waits for unsaved input, open dialogs and pending work

- **Status:** DECIDED
- **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
  (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
  a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
  not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
  and remounts with the fresh values. Without the hold, Edit forms lose typed input
  (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).
- **Source:** owner, 2026-12-14 (backlog amend, D-D)
- **Affects:** US-05-15-web, US-05-16-web, US-05-20-ops

### D-05-20 — The Workspace revision is bumped by database triggers on every Workspace table

- **Status:** DECIDED
- **Decision:** The Workspace revision is a column on `app.workspaces`, bumped by a PostgreSQL
  trigger on every table of schema `app` that has `workspace_id` (ADR-011), in the writer's
  transaction. An integration test reads the catalog and fails when a table with `workspace_id`
  has no revision trigger. The revision is read through the `workspaces` module contract. The
  trigger writes into the `workspaces` module's table from other modules' tables; this decision
  allows exactly that. The migration touches existing tables: risk high.
- **Owned by US-05-13-api:** the ADR-011 Amendment (or a short ADR) that allows exactly this write,
  promoted at its HUMAN_ACCEPTANCE (AGENTS.md §8) unless the owner writes it first; this
  decision is the owner's approval (AGENTS.md §3.12). No stage writes `docs/adr/`.
- **Source:** owner, 2026-12-14 (backlog amend, D-E, approved)
- **Affects:** US-05-13-api, US-05-16-web
- **Hands off to:** EPIC-09 (account deletion deletes by `workspace_id` past the revision
  triggers, with D-05-10)

### D-05-21 — How the amendment of 2026-12-14 is cut

- **Status:** DECIDED
- **Decision:** Proposed placement, to be confirmed at HUMAN_BACKLOG_APPROVAL:
  1. The re-read (feedback story 3) is two web stories: the return to the tab with the hold rule
     (US-05-15-web) and the revision poll (US-05-16-web, after the api endpoint). The hold rides
     with the first re-read so that no story ships a refresh that loses typed input.
  2. The Contributions list row does not say whether its Goal is Completed (`ContributionGoalDto`
     has `id`, `name`, `archived`): the field joins the refusal in US-05-14-api (AC-5), so the
     web stories have their contract.
  3. US-05-14-api is proposed `risk: high`: it spans `goals` and `contributions`.
  4. **The design update (feedback story 7) is not a story.** No layer may write `docs/design/`
     (`stage-map.yaml` → `write_paths`; design README: "Stories never write `docs/design/`"), so an
     ops story would be blocked at IMPLEMENTATION. It is an owner action in an ordinary session,
     as "Preparing an epic's mockups": the mockups (`epic-04-contributions/01-contributions-list.html`,
     `07-goal-details.html` and/or `epic-05-progress/01-goal-details.html`) and the README →
     EPIC-04 corrections (From Goal Details, Restricted rows) for the section's Actions column and
     the read-only rows of a Completed Goal on both pages — before `/so:start US-05-17-web`. The
     owner may instead waive "mockup first", as for D-05-13 and D-05-14.
- **Source:** backlog-sync, 2026-12-14; owner feedback ("split or merge by the size limits")
- **Affects:** US-05-13-api…US-05-20-ops

### D-05-22 — Does a failed re-read after the tab's own mutation keep the data shown?

- **Status:** DECIDED
- **Question:** A failed background re-read keeps the data already shown instead of replacing it
  with the error block (`hooks/use-paged-list.ts`,
  `features/contributions/hooks/use-goal-contributions.ts`). Does that also apply to the re-read
  after the tab's own mutation (a save or delete in this tab), or does that one show the error
  block as today?
- **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
  data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
  error block as today, since the rows are known to be out of date. A failed background re-read
  shows no toast (FR-049).
- **Source:** owner, 2026-12-14 (backlog amend, story 3 question a); answered "b" at
  US-05-15-web CLARIFICATION (2026-12-14)
- **Affects:** US-05-15-web

### D-05-23 — Where the focus goes when a re-read remounts a clean Edit form

- **Status:** DECIDED
- **Question:** A clean Edit Goal or Edit Project form remounts with fresh values after a
  re-read (D-05-19). Where does the keyboard focus go? Proposal: the same field it was on.
- **Decision:** When the focus was inside the form before the refresh, it returns to the same
  field, found by its field name; focus outside the form (back link, sidebar) is left alone. No
  announcement and no new string: the form was clean, nothing typed is lost.
- **Source:** owner, 2026-12-14 (backlog amend, story 3 question b); answered "yes" to the
  recommendation at US-05-15-web CLARIFICATION (2026-12-14)
- **Affects:** US-05-15-web

### D-05-24 — The revision poll interval

- **Status:** DECIDED
- **Question:** How often is the Workspace revision polled? Proposal: 5 s, paused while the tab
  is hidden or offline.
- **Decision:** Every 5 seconds while the tab is visible and online; no poll while the tab is
  hidden or offline. On return to the tab no extra immediate poll: the return re-read
  (US-05-15-web) already runs, and the next poll follows 5 s later.
- **Source:** owner, 2026-12-14 (backlog amend, story 3 question c); answered "5 seconds
  (Recommended)" at US-05-16-web CLARIFICATION (2026-12-14)
- **Affects:** US-05-16-web, US-05-20-ops

### D-05-25 — What a Contribution row of a Completed Goal shows as its reason

- **Status:** DECIDED
- **Question:** D-05-16 asks for a restriction reason "the same way as a finalized week or an
  archived Goal/Project". A finalized row has the "Finalized" badge; an archived row has its
  badge and a Restore button. What does a Completed-Goal row show — a "Completed" badge only, or
  also a Reopen Goal action as archived rows have Restore — and in which order next to the other
  reasons? Answered by the design update of D-05-21, else at US-05-17-web CLARIFICATION.
- **Decision:** A Contribution row of a Completed Goal has no Edit and no Delete and shows the
  Goal status badge Completed (`badge-info` with the check icon, design README → Badges, Goal
  statuses) as its reason, with no action in the row: Reopen Goal keeps its confirmation and its
  flow on Goal Details, reached through the Goal name link. A row with several reasons shows one
  badge, the reason that must be lifted first, in the api's refusal order (D-05-26): Finalized >
  Project archived (or both archived) > Goal archived > Completed; an archived row keeps its
  Restore button (Project first, CON-AC-27), a finalized row has none (CON-AC-28). Completed shows
  only when no other reason applies.
- **Source:** backlog-sync, 2026-12-14 (D-05-16 leaves it open); owner, 2026-12-14 (US-05-17-web
  CLARIFICATION Q1, "Completed badge, no action (Recommended)"; Q2, "One badge, strongest
  (Recommended)")
- **Affects:** US-05-17-web, US-05-18-web, US-05-19-web

### D-05-26 — Where `goal_completed` sits in the Edit and Delete Contribution refusal orders

- **Status:** DECIDED
- **Decision:** Edit and Delete Contribution answer `409 goal_completed` in the D-04-20 slot, as
  Create does. Edit: `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` →
  `422 date_in_future` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
  `409 goal_completed` → `422 goal_not_active_on_date` → `409 stale_write`. Delete: `400` →
  `404` / `403` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
  `409 goal_completed` → the conditional delete. It amends D-04-30 and D-04-31 for D-05-16.
- **Source:** owner, 2026-12-14 (US-05-14-api CLARIFICATION Q1)
- **Affects:** US-05-14-api, US-05-17-web, US-05-18-web, US-05-19-web

### D-05-27 — The Contributions list row says whether its Goal is Completed with `completed: boolean`

- **Status:** DECIDED
- **Decision:** `ContributionGoalDto` gets a required `completed: boolean` next to `archived`
  (not a `status` enum); the regenerated client carries it. Web stories read
  `goal.completed`.
- **Source:** owner, 2026-12-14 (US-05-14-api CLARIFICATION Q2)
- **Affects:** US-05-14-api, US-05-17-web, US-05-18-web, US-05-19-web

### D-05-28 — A revision poll that meets an ended session does not redirect

- **Status:** DECIDED
- **Question:** When the background revision poll (D-05-18 (2)) answers `401 session_invalid |
session_expired | session_missing`, does the tab redirect through `/api/session/clear`
  (D-03-41) or is it a failed poll?
- **Decision:** A failed poll: no redirect, no toast, nothing on the page changes, polling goes on.
  The BFF route still answers `401 { code }` as D-03-41 prescribes; only the client reaction
  differs. The next user read or mutation meets the ended session and redirects as today. An
  exception to D-03-41's client reaction for this background read only, like D-04-28 (pattern 07):
  a background poll never drops typed input.
- **Source:** owner, 2026-12-14 (US-05-16-web CLARIFICATION Q2, "Failed poll, no redirect
  (Recommended)")
- **Affects:** US-05-16-web, US-05-20-ops

### D-05-29 — A read-only Contribution row on Goal Details shows its badge without Restore

- **Status:** DECIDED
- **Question:** The Contributions List gives a row of an archived Goal or Project a Restore Goal /
  Restore Project button (README → EPIC-04 → Restricted rows, D-05-25). What does a read-only row
  in the Contributions section of Goal Details show?
- **Decision:** The one badge of the list, in the D-05-25 order (Finalized > Project archived (or
  both) > Goal archived > Completed), with no Restore button and no other action in the row. The
  page's own header and the EPIC-03 banner own Restore (EPIC-05 §3.1, §6 correction). Goal Details
  mounts no `RestoreContribution` owner.
- **Source:** owner, 2026-12-14 (US-05-18-web CLARIFICATION Q2, "Badge only (Recommended)")
- **Affects:** US-05-18-web, US-05-19-web

### D-05-30 — The owner's choices on the two open points of US-05-20-ops

- **Status:** DECIDED
- **Question:** US-05-20-ops spec Open points: (F7) is the session-end half of the US-05-16-web
  AC-7 row covered by RR-8 (a sign-in in a second browser) instead of a "sign out in B" row;
  (F10) is Safari-default GD-1 `n/a` by the US-05-07-ops precedent instead of a run with
  Option+Tab?
- **Decision:** Both stand as recorded in the runbooks and in US-05-20-ops `implementation.md`:
  RR-8 covers the session-end half; Safari-default GD-1 is `n/a`.
- **Source:** owner, 2026-12-15. At HUMAN_ACCEPTANCE of US-05-20-ops the gate report said that an
  approval without a comment accepts both as recorded, and the owner approved without a comment.
  At HUMAN_EPIC_ACCEPTANCE, on epic-review F16 among the rest: "виправ усі docs-пункти зараз,
  F8, F15, F14 передай в EPIC-09". The owner gave no other wording for these two points.
- **Affects:** US-05-20-ops

### D-05-31 — One `isUuid` helper for `apps/api/src` waits for EPIC-09

- **Status:** DECIDED
- **Decision:** The `UUID` regex has six copies in `apps/api/src` (the goal, progress-event,
  contribution and project cursors, `jose-access-token-issuer.ts`, `outbox-event-rules.ts`;
  epic-review F8). One `isUuid` in `src/common/` replaces them in a later story, not in EPIC-05.
- **Source:** owner, 2026-12-15 (HUMAN_EPIC_ACCEPTANCE): "F8, F15, F14 передай в EPIC-09"
- **Hands off to:** EPIC-09

### D-05-32 — A timeout for the revision poll waits for EPIC-09

- **Status:** DECIDED
- **Decision:** The browser `fetch` of the revision poll
  (`components/layout/page-reread-listener/get-revision.ts`) has no timeout: a stalled poll keeps
  the in-flight guard set and polling stops until the page reloads, while the return re-read
  still works (epic-review F15). A web story adds `AbortSignal.timeout(REVISION_POLL_MS)` with an
  abort treated as no answer, not in EPIC-05.
- **Source:** owner, 2026-12-15 (HUMAN_EPIC_ACCEPTANCE): "F8, F15, F14 передай в EPIC-09"
- **Hands off to:** EPIC-09

### D-05-33 — The design update of D-05-21 item 4 waits for EPIC-09

- **Status:** DECIDED
- **Decision:** The design README → EPIC-04 → Restricted rows still has no Completed-Goal row
  (D-05-25), and the mockups `01-contributions-list.html` and `07-goal-details.html` draw no row
  actions on Goal Details and still say a Completed Goal's row keeps Edit and Delete (epic-review
  F14). The code and D-05-16, D-05-17, D-05-25, D-05-29 win until the README line and the
  mockups are updated.
- **Source:** owner, 2026-12-15 (HUMAN_EPIC_ACCEPTANCE): "F8, F15, F14 передай в EPIC-09"
- **Hands off to:** EPIC-09

### D-05-34 — The commits made outside a story are accepted as they are

- **Status:** DECIDED
- **Decision:** `c0bbf48 fix(web)` (the Update Progress form keeps still), `3a2a8e2
chore(harness)` (it also touches `infra/AGENTS.md` and `US-05-07-ops/story.md`) and `6c76755
fix(web)` (Goal Details re-reads its Contributions after a Goal transition) merge into `dev` as
  they are (epic-review F4; EPIC-01 F8 precedent). History is not rewritten. `6c76755` fixes a
  defect the owner found at HUMAN_EPIC_ACCEPTANCE and asked to fix there without a story; the
  owner confirmed the fix in Chrome, Firefox and Safari.
- **Source:** owner, 2026-12-15 (HUMAN_EPIC_ACCEPTANCE): "приймаю F4, виправ F17 і F18". On the
  defect: "Краще його рішити тут не створюючи нову сторі"; on the fix: "так зараз всі кнопки
  едіт, деліт зі списку контрибюшен ліст зникають після того як задача відміченна як комплітед у
  віз 3 браузерах".
- **Affects:** EPIC-05 (epic review)
