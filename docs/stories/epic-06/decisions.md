---
artifact_type: epic_decisions
epic: EPIC-06
version: 33
updated_at: 2026-12-22T15:41:47Z
produced_by: backlog-sync
---

# EPIC-06 — Decisions

Seeded at BACKLOG_SYNC (2026-12-15). D-06-01…04 and D-06-07 are placements by backlog-sync that
the owner confirms or changes at HUMAN_BACKLOG_APPROVAL; D-06-05 and D-06-06 are product
questions the epic leaves open, asked at the clarification of the first story they name.

### D-06-01 — How the Weekly Focus work is cut and where the risk sits

- **Status:** DECIDED
- **Decision:** Proposed placement, after the precedents D-04-12 and D-05-01:
  1. The planning state of a week comes first — kind and finalized state from `weeks`, the
     plannable range of D40 from the module its SPECIFICATION names (`focus` or `weeks`; a change
     of what `weeks` owns needs an ADR) (US-06-01-api); the page and every write use it.
  2. The two writes run one transaction across `weeks` (assert-open lock), `goals` (with its
     `projects` lock) and `focus`, so they are `risk: high`: confirm the first plan
     (US-06-02-api, the new tables, the shared vectors) and save a new version (US-06-07-api,
     ADR-012 `version`, D41 order-only save). Their refusals for ineligible Goals and closed weeks
     are one `normal` story (US-06-04-api), as US-05-03-api was.
  3. Reads are `normal`: the plan (US-06-03-api), Expected (US-06-05-api), Carry Forward
     (US-06-09-api), History (US-06-10-api). The independence checks are one `normal` story
     (US-06-12-api), as US-05-05-api was.
  4. The attention calculation (US-06-11-api) reads four modules' contracts and is the one
     contract EPIC-07 and EPIC-08 reuse (epic §8): `risk: high`; the owner may lower it.
  5. Web: the page frame first (US-06-01-web, replaced by US-06-19-web, D-06-24), then the read
     view (US-06-03-web), the form (US-06-02-web) and what it gains — checks, Expected, reorder,
     edit, leave guard, Carry Forward — then History and Comparison; the onboarding wizard after
     the form it reuses (D-06-04); the keyboard and 320 px pass last (US-06-16-ops,
     `track: manual`).
- **Source:** backlog-sync, 2026-12-15; `stage-map.yaml` story_rules (small, risk); D-04-12,
  D-05-01 precedents; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** every story of this backlog

### D-06-02 — Finalized weeks are seeded until EPIC-08; a timezone change is written by the test until EPIC-09

- **Status:** DECIDED
- **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
  finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
  whose `finalized_at` the test sets. Nothing changes a profile timezone before EPIC-09, so
  WF-AC-32 is tested with a second timezone entry written by the test. WF-AC-31 (Reflection may
  finalize a past week without a confirmed plan) is an EPIC-08 behaviour: nothing in this epic
  blocks it, and it is delivered and tested there.
- **Source:** backlog-sync, 2026-12-15; D-05-03, D-04-10 precedents; ADR-014; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-06-01-api, US-06-04-api, US-06-07-api, US-06-12-api, US-06-01-web,
  US-06-19-web (D-06-24)
- **Hands off to:** EPIC-08 (WF-AC-31; plan versions of a really finalized week), EPIC-09 (a real
  timezone change never moves a week's boundaries, WF-AC-32)

### D-06-03 — Weekly Focus effects of Project, Goal and progress changes are proven here

- **Status:** DECIDED
- **Decision:** Proposed placement of the carry-overs D-02-03, D-02-04, D-03-05 and D-05-04. The
  warnings for a Focus Goal that is Completed, archived or of an archived Project are read live
  by the plan read (US-06-03-api) and shown on the read view (US-06-03-web) and in Edit
  (US-06-07-api, US-06-07-web); a priority change moves Expected only (US-06-05-api). That
  Project, Goal, progress and Contribution operations never rewrite a stored version is proven by
  one cross-module test story (US-06-12-api). A version stores Goal IDs and allocations, no
  priority, which answers EPIC-02 §13.5.
- **Source:** backlog-sync, 2026-12-15; D-02-03, D-02-04, D-03-05, D-05-04; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-06-03-api, US-06-05-api, US-06-07-api, US-06-10-api, US-06-12-api,
  US-06-03-web, US-06-07-web

### D-06-04 — How the onboarding wizard is cut

- **Status:** DECIDED
- **Decision:** Proposed placement of D-01-01, D-01-09 and BRD D42. One web story per step
  (US-06-13-web, US-06-14-web, US-06-15-web), after the plan form and its checks. The Welcome
  Create First Project button and the wizard frame (progress indicator, Skip Setup) come with
  step 1. Back to a saved step (D42) belongs to the story of the step after it, which is the
  first that can reach it: the reopened Project with step 2, the reopened Goal with step 3. Back
  and Skip Setup with a changed form ask Unsaved Changes (README → EPIC-06 → Onboarding wizard;
  D-02-23). ONB-AC-25…28 stay with EPIC-07 (D-01-02).
- **Source:** backlog-sync, 2026-12-15; D-01-01, D-01-09, BRD FR-007 (Q43/D42); design README →
  EPIC-06; to be confirmed at HUMAN_BACKLOG_APPROVAL
- **Affects:** US-06-13-web, US-06-14-web, US-06-15-web

### D-06-05 — A wizard step opened outside a fresh registration

- **Status:** DECIDED
- **Question:** The approved mockup note says "A step opened outside a fresh registration
  redirects to the Dashboard (ONB-07)". D-01-23 stores no onboarding state: Welcome is offered
  only by the redirect after registration, and a direct visit still renders it. How does a step
  know the registration is fresh? Options: (a) a short-lived marker kept on the server (BFF
  session) from registration until Skip Setup or Finish — it touches the session, so the wizard
  stories become `risk: high`; (b) as D-01-23: no state; only the Welcome button and the wizard's
  own links lead to the steps, and a direct visit renders the step (the README note is then
  changed by the owner); (c) a step without the ids of the earlier saved records in its URL
  redirects to the Dashboard, step 1 renders.
- **Decision:** Option (c). No onboarding state is stored (as D-01-23). Step 1
  (`/onboarding/project`) renders on any visit by a signed-in user; steps 2 and 3 redirect to
  the Dashboard when the id of the earlier saved record is missing from their URL. The README
  note "A step opened outside a fresh registration redirects to the Dashboard (ONB-07)" is
  corrected by the owner to this rule.
- **Source:** owner, 2026-12-20, US-06-13-web clarification Q1: "(c) No state, ids required (Recommended)"
- **Affects:** US-06-13-web, US-06-14-web, US-06-15-web

### D-06-06 — A `?week=` that is not a Monday

- **Status:** DECIDED
- **Question:** The api validates that `week` is a Monday (epic §3). What does `/weekly-focus`
  show for a date that is not a Monday, or for a value that is not a date? Options: (a) the week
  that contains that date, with the URL corrected to its Monday; (b) the current week, with the
  URL corrected; (c) the Not Found page.
- **Decision:** (a). A valid date that is not a Monday opens the week that contains it, and the
  URL is corrected to that week's Monday; the web gets the Monday from the existing
  `GET /weeks/of` and never computes it. A value that is not a date opens the current week (URL
  corrected). The planning-state read of US-06-01-api accepts only a Monday and refuses anything
  else with `400`.
- **Source:** owner, US-06-01-api CLARIFICATION Q1, 2026-12-15
- **Affects:** US-06-01-api, US-06-01-web, US-06-19-web (D-06-24)

### D-06-07 — Expected Attention of a draft comes from the api

- **Status:** DECIDED
- **Decision:** Proposed placement. Expected (BR-023) is a business rule, so only the api
  computes it (root AGENTS.md §3.2; apps/web AGENTS → Web code principles). The web asks the api
  for the Goals of the current draft in their order whenever the selection or the order changes,
  and shows the answer; it never computes, rounds or caches its own result. The exact read is
  settled at the SPECIFICATION of US-06-05-api.
- **Source:** backlog-sync, 2026-12-15; BRD BR-023, FR-031; to be confirmed at
  HUMAN_BACKLOG_APPROVAL
- **Affects:** US-06-05-api, US-06-05-web, US-06-06-web

### D-06-08 — The plannable range of D40 is owned by `focus`

- **Status:** DECIDED
- **Decision:** `focus` owns the BR-020 D40 rule (the current week and the 4 weeks after it) and
  answers "open for planning" and the last plannable Monday; every plan write of this epic checks
  the range in `focus`. The planning state of a week is a new read in `focus/presentation`.
  `weeks` only adds calendar operations to its contract within ADR-014 Ownership (the status of a
  week; the Monday N weeks after a Monday, ADR-017); `GET /weeks/today` and `GET /weeks/of` stay
  unchanged. No ADR is needed. Settles the module named in D-06-01 item 1.
- **Source:** owner, US-06-01-api CLARIFICATION Q2, 2026-12-15
- **Affects:** US-06-01-api and every later story of EPIC-06 that creates or changes a plan

### D-06-09 — A plan write carries `version`; the first confirm sends `0`

- **Status:** DECIDED
- **Decision:** The confirm of a week's first plan and every later save use one request shape with
  `version` (ADR-012 One name): the plan's latest confirmed version number, `0` when none exists.
  The first confirm accepts only `0`; if the week already has a plan the answer is
  `409 stale_write`, and the unique `(workspace_id, week_start)` index of the plan decides a race
  with the same `409`. A save of a later version carries the `version` it read (≥ 1).
- **Source:** owner, US-06-02-api CLARIFICATION Q1, 2026-12-15
- **Affects:** US-06-02-api, US-06-07-api, the web stories that confirm or save a plan

### D-06-10 — Every plan-shape rule is `400 validation_failed`

- **Status:** DECIDED
- **Decision:** The BR-019 shape rules of a plan write (1–5 Goals, no Goal twice, each Planned
  Attention an integer 1–100, total ≤ 100) are request validation: `400 validation_failed` with
  `fieldErrors` on `goals` (a repeated Goal, a total above 100, the count) and on
  `goals.<i>.plannedAttention` / `goals.<i>.goalId`; exact codes are set by the spec. Lifecycle
  refusals (week, eligibility) are not covered here (US-06-04-api).
- **Source:** owner, US-06-02-api CLARIFICATION Q3, 2026-12-15
- **Affects:** US-06-02-api, US-06-07-api, the web stories that mirror the rules (ADR-004)

### D-06-11 — The order of Focus Goals lives in plan-level rows

- **Status:** DECIDED
- **Decision:** BR-020 D41: the plan holds one row per Goal ever in it, with its `position`,
  separate from the version rows `(version, goal, planned attention)`. A new order alone rewrites
  positions only, with no new version. A Goal a later version drops keeps a position after the
  current members; how History shows it is settled by US-06-10-api.
- **Source:** owner, US-06-02-api CLARIFICATION Q7, 2026-12-15
- **Affects:** US-06-02-api (creates the rows), US-06-07-api, US-06-03-api, US-06-10-api

### D-06-12 — The confirm answers with the plan as it is read

- **Status:** DECIDED
- **Decision:** A successful first confirm is `201` with the plan in the shape US-06-03-api reads
  it: `weekStart`, `version`, `originalVersion`, `confirmedAt` (ISO UTC), the Goals in plan order
  (`goalId`, `plannedAttention`), `totalPlannedAttention`, `unallocated`, `needsReview`.
  US-06-03-api reuses that response DTO and may extend it.
- **Source:** owner, US-06-02-api CLARIFICATION Q6, 2026-12-15
- **Affects:** US-06-02-api, US-06-03-api, US-06-07-api, the web stories that confirm or read a plan

### D-06-13 — One plan shape for the read and every plan write

- **Status:** DECIDED
- **Decision:** `GET /focus/plans/{week}` answers `200` for any valid Monday; a week with No
  Confirmed Plan is `plan: null`, never `404` (BRD Glossary, WF-12). The confirm
  (`POST /focus/plans/{week}`) and later plan writes answer with the same DTO the read returns,
  the plan present, so the web shows the confirmed view without a second read. Refines D-06-12:
  US-06-03-api changes the confirm's response and its e2e accordingly.
- **Source:** owner, US-06-03-api CLARIFICATION Q1, Q2, 2026-12-15
- **Affects:** US-06-02-api (response changed by US-06-03-api), US-06-03-api, US-06-07-api, the
  web stories that confirm or read a plan

### D-06-14 — The refusals of a plan write: order and codes

- **Status:** DECIDED
- **Decision:** A plan write checks, in this order: `404`/`403` (ADR-011) → the D40 range, before
  any lock: `422 week_in_past` or `422 week_beyond_planning_range` → `assertOpen`:
  `409 week_finalized` (ADR-014) → under the `goals` lock, each Goal that must be eligible:
  `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write`. An
  ineligible-Goal refusal names every ineligible Goal in `fieldErrors` `goals.<i>.goalId` with its
  own code; the status and top-level `code` follow the first in request order. A real finalized
  week is past, so it answers `week_in_past`; `week_finalized` is tested on a seeded week inside
  the range (D-06-02). The finalize race and the Goal-lifecycle race each get an integration race
  test.
- **Source:** owner, US-06-04-api CLARIFICATION Q1–Q4, 2026-12-15
- **Affects:** US-06-04-api, US-06-07-api (the same refusals; retained Goals exempt), the web
  stories that map these codes

### D-06-15 — The Expected read: every selected Goal, its shape and refusals

- **Status:** DECIDED
- **Decision:** Expected (BR-023) is read by `GET /focus/expected-attention?goalId=<a>&goalId=<b>…`
  with 1–5 Goal IDs in the plan's order, answering `200 { items: [{ goalId, expectedAttention }] }`
  in request order, `Cache-Control: no-store`. It counts every selected Goal of the caller's
  Workspace whatever its state (Completed, archived, of an archived Project), with its current
  priorities; the read refuses no Goal for its lifecycle. 0 Goals, more than 5, a repeated Goal
  (compared lower-cased) or a malformed ID answer `400 validation_failed` with the `fieldErrors`
  codes of the confirm DTO (D-06-10); an unknown or foreign Goal `404 goal_not_found` /
  `403 forbidden` (ADR-011). This settles the read D-06-07 left to US-06-05-api.
- **Source:** owner, US-06-05-api CLARIFICATION Q1–Q3, 2026-12-15
- **Affects:** US-06-05-api, the web stories that show Expected in the plan form

### D-06-16 — An order-only save checks `version` without incrementing it

- **Status:** DECIDED
- **Decision:** A save whose only change is the order of the Focus Goals (BR-020 D41) carries the
  `version` it read and is refused `409 stale_write` unless it equals the plan's Current version;
  it rewrites positions only and leaves `version` unchanged, so `version` keeps naming the latest
  stored version (ADR-012 One name). No second concurrency field; no ADR-012 amendment.
  Accepted risk: any later save at the same version, a reorder or a substantive save, may
  overwrite an order another tab saved at that version, with no `409`. Only the order is lost;
  versions, Goals and Planned Attention never are.
- **Source:** owner, US-06-07-api CLARIFICATION Q1 and its follow-up, 2026-12-15
- **Affects:** US-06-07-api, US-06-07-web (the stale-write answer to a reorder)

### D-06-17 — A save: retained Goals and a stale `version` first

- **Status:** DECIDED
- **Decision:** A Goal is retained (exempt from the BR-022 eligibility refusal) only if it is in
  the plan's Current version, read in the save's transaction. A Goal of an older version that was
  dropped and is added again is newly added and refused if ineligible. A save checks `version`
  against the Current version before the eligibility of its Goals: a stale `version` is
  `409 stale_write` even when a Goal of the request is ineligible (story AC-3). This is the one
  exception to the D-06-14 order, for a save of a later version only; the first confirm keeps
  D-06-14 as decided.
- **Source:** owner, US-06-07-api CLARIFICATION Q2, 2026-12-15
- **Affects:** US-06-07-api, US-06-07-web (the code a stale client sees)

### D-06-18 — A later save is `PUT /focus/plans/{week}`

- **Status:** DECIDED
- **Decision:** A save of a confirmed plan is its own operation, `PUT /focus/plans/{week}`
  (`saveWeeklyPlan`), with the confirm's body shape (D-06-09) and `version` ≥ 1. It answers `200`
  with the plan DTO (D-06-13) for a new version and for an order-only save. The first confirm
  stays `POST /focus/plans/{week}` with `version` 0 and `201`, its tests unchanged.
- **Source:** owner, US-06-07-api CLARIFICATION Q4, 2026-12-15
- **Affects:** US-06-07-api, US-06-07-web (the BFF route it calls)

### D-06-19 — Carry Forward is its own read, scoped by the api

- **Status:** DECIDED
- **Decision:** Carry Forward is `GET /focus/plans/{week}/carry-forward` (`getCarryForward`),
  answering `200` with the plan DTO (D-06-13) of the immediately preceding week: `weekStart` =
  that Monday, its `timeZone`, `plan` = its Current version or `null`. The api applies the BR-021
  scope: `plan` is `null` unless the asked week has no confirmed plan and is plannable (the
  current week … current + 4, D40); never a refusal for a valid Monday.
- **Source:** owner, US-06-09-api CLARIFICATION Q1, Q2, 2026-12-15
- **Affects:** US-06-09-api, US-06-09-web (the BFF route it calls)

### D-06-20 — Version History is one week-keyed read with whole snapshots

- **Status:** DECIDED
- **Decision:** Version History is `GET /focus/plans/{week}/versions` (`listWeeklyPlanVersions`),
  answering `200` for any valid Monday with `{ weekStart, timeZone, version, items }`, not paged:
  `version` is the Current number (`0` without a plan, `items` empty). Each item, newest first, is
  a whole snapshot: `number`, `confirmedAt`, `original`, `current`, `goals` (the plan read's Goal
  row), `totalPlannedAttention`, `unallocated`, `needsReview`. No per-version read. A Goal a later
  version dropped is listed after the plan's current Goals (settles the D-06-11 hand-off).
- **Source:** owner, US-06-10-api CLARIFICATION Q1, Q2, 2026-12-16
- **Affects:** US-06-10-api, US-06-10-web (the BFF route it calls)

### D-06-21 — Redirects of the sign-in and session-clear handlers use the application origin

- **Status:** DECIDED
- **Decision:** One web foundation story, US-00-35-web, listed in this backlog: the BFF handlers
  of the Google callback, the Google start failure branch and the session clear build their
  redirects on the application origin (`APP_ORIGIN`), not on the origin of the request URL, which
  `next start` behind the reverse proxy reports as its own host and port (a code review finding,
  read in the Next.js source, not reproduced behind Caddy). `risk: high` (sessions and sign-in,
  `story_rules.risk`). It depends on no story, no EPIC-06 story depends on it, and it is delivered
  before the first production deployment. The `proxy.ts` redirects are out of its scope.
- **Source:** owner, 2026-12-16 ("так, додай web-сторі на виправлення редиректів"), on the
  orchestrator's proposal
- **Affects:** US-00-35-web

### D-06-22 — A `goals` item that is an array is refused as invalid

- **Status:** DECIDED
- **Decision:** One api story, US-06-17-api: the confirm (`POST /focus/plans/{week}`) and the save
  (`PUT /focus/plans/{week}`) refuse a `goals` item that is itself an array (`[[{…}]]`, `[[]]`)
  with `400 validation_failed` and `fieldErrors` (BR-019, D-06-10). Today the shared
  `WeeklyPlanGoalsRequestDto` lets it through and its `goalId` is `undefined`. The cases are added
  to the tests of both DTOs; the behaviour of valid requests does not change. Found by a code
  review on 2026-12-16 at the DTO level only (no HTTP request sent); the code came from
  US-06-02-api and US-06-07-api, both DONE.
- **Source:** owner, 2026-12-16 ("Нова api-сторі: POST і PUT /focus/plans/:week мають відхиляти
      елементи goals, які є масивами ([[{…}]], [[]]), з 400 validation_failed і fieldErrors"), on the
      orchestrator's proposal
- **Affects:** US-06-17-api

### D-06-23 — The `analytics` module owns the attention calculation

- **Status:** DECIDED
- **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
  of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
  EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
  `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
  approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.
- **Source:** owner, 2026-12-16 ("New analytics module (Recommended)"), clarification of
  US-06-11-api Q1
- **Affects:** US-06-11-api, US-06-11-web, EPIC-07, EPIC-08

### D-06-24 — The planning state names the neighbouring Mondays and the last plannable Sunday

- **Status:** DECIDED
- **Decision:** Contract gap: `GET /focus/planning-state` (US-06-01-api) gives `weekStart`,
  `weekEnd`, `currentWeekStart` and `lastPlannableWeekStart`, but the week control needs the
  previous and next Mondays and the calendar needs the Sunday of the last plannable week, and the
  web computes no week boundary (ADR-014 → Web, ADR-017). A new api story, US-06-18-api, adds
  `previousWeekStart`, `nextWeekStart` and `lastPlannableWeekEnd` to that read, from the `weeks`
  calendar operations; the rest of the read is unchanged. US-06-01-web is dropped and replaced by
  US-06-19-web (same ACs, `depends_on: US-06-18-api`), which only renders these dates.
- **Source:** owner, 2026-12-16 ("Small api story (Recommended)"), US-06-01-web CLARIFICATION
  Q1 (C1); backlog amend feedback of the same day
- **Affects:** US-06-18-api, US-06-19-web

### D-06-25 — After a confirm the Plan tab re-reads the plan from the server

- **Status:** DECIDED
- **Decision:** After a successful `POST /focus/plans/{week}` the Weekly Focus page runs
  `router.refresh()` in a transition and the server gate renders the confirmed view; the form stays
  in Saving until the refresh lands. Amends D-06-13 ("without a second read") for this page only:
  the response DTO is unchanged.
- **Source:** owner, 2026-12-16 ("Refresh from server (Recommended)"), clarification of
  US-06-02-web Q1
- **Extended:** the same holds after a successful `PUT /focus/plans/{week}` (Save Changes). Owner,
  2026-12-16 ("Re-read, as Confirm (Recommended)"), clarification of US-06-07-web Q2
- **Affects:** US-06-02-web, US-06-07-web

### D-06-26 — A save made offline fails at once and is never sent later

- **Status:** DECIDED
- **Decision:** A mutation started while the browser has no connection is not paused: it fails at
  once like a network error, the form or dialog shows its own failure toast or message, keeps the
  entered values (the draft stays), and nothing is sent when the connection returns; the user
  repeats it (NFR-003 cont., ADR-016 §6). It holds for every `useMutation` of the web app, through
  the shared query client defaults (`QUERY_DEFAULTS`). No offline-specific text. Reads are
  unchanged (D-03-42).
- **Source:** owner, 2026-12-17, backlog amend feedback ("Додати web-сторі: Save без інтернету …
  запит одразу завершується помилкою, форма показує свій тост про невдале збереження, чернетка
  лишається, нічого не надсилається повторно. Стосується всіх форм з useMutation")
- **Affects:** US-00-36-web

### D-06-27 — When the Goals of an already archived Project count as archived

- **Status:** DECIDED
- **Question:** The migration of US-06-22-api archives the Goals that are not archived under
  Projects archived before BRD D43 "as if together with their Project". Which time does their
  lifecycle history record: the Project's archive time (recommended: D43 says "as if together" and
  "the Goal is archived for that period in the historical check of BR-014"), or the time of the
  migration (BR-014 then keeps those past days open for Contributions)?
- **Decision:** The archive time of the Project. The migration records each such Goal as archived at
  the time its Project was archived, so BR-014 refuses Contribution dates wholly inside that period
  after Restore, as for a Goal archived with its Project from now on.
- **Source:** owner, 2026-12-17 ("приймаю твої поради - додай їх"), on the recommended
  option, before US-06-22-api CLARIFICATION; BRD D43 (Q44)
- **Affects:** US-06-22-api

### D-06-28 — The refusal a Goal archived with its Project gets

- **Status:** DECIDED
- **Question:** Until D43 a Goal under an archived Project was not archived itself, and editing it,
  completing or reopening it, its progress and its Contributions were refused with
  `409 project_archived`. Now such a Goal is archived too. Does a refusal keep
  `project_archived` (recommended: the delivered web messages and restore hints key on it, and
  Restore Project is the way back), or answer `goal_archived`?
- **Decision:** The refusal stays `409 project_archived` for a Goal of an archived Project, whether it
  was archived together with the Project or before it. `409 goal_archived` stays the refusal for an
  archived Goal of an Active Project.
- **Source:** owner, 2026-12-17 ("приймаю твої поради - додай їх"), on the recommended
  option, before US-06-22-api CLARIFICATION; BRD D43, BR-011; EPIC-03 §2.4 (D-03-07)
- **Affects:** US-06-22-api (and, if the code changes, the delivered web stories that read it)

### D-06-29 — Archive a Project with its Goals; review plans with inactive Goals (amendment v6)

- **Status:** DECIDED
- **Decision:** The owner's rule of 2026-12-17, written as BRD v1.10 D43–D45 (Q44–Q46): archiving a
  Project archives its Goals that are not archived yet and Restore Project brings back exactly
  those; the Current Plan of the current or a future week with an inactive Goal is marked Needs
  Review, except a Goal completed during that week; the existing confirmations of Archive Project,
  Archive Goal and Mark as Completed name the Goals and the weeks. Placement in this backlog:
  US-06-20-api (the Needs Review rule, one function), US-06-21-api (the read of what an action
  affects, on the `focus` side), US-06-22-api (the cascade in the workflow `project-archiving`,
  `risk: high`, with the migration), US-06-23-api (a Goal archived with its Project is told
  apart); US-06-20-web (`focus`), US-06-21-web and US-06-23-web (`goals`), US-06-22-web
  (`projects`); US-06-24-ops corrects the runbook rows P-7, P-9 and those using G-Gamma.
  Partly supersedes, for this epic, D-02-03 ("Restore rebuilds nothing" now restores the Goals
  archived with the Project; plans are still not rebuilt) and the EPIC-03 statement that a Goal's
  own archive flag is unchanged by its Project.
- **Source:** owner, 2026-12-17, backlog amend feedback (translated: archive every Goal of an
  archived Project that is not archived yet, warn first about the Goals and their future plans,
  archive only after the confirmation) and the answers of the same conversation (restore exactly those Goals; current and future weeks, a Goal
  completed in its own week excluded; one dialog); BRD v1.10 commit `2e2d008`
- **Affects:** US-06-20-api…23-api, US-06-20-web…23-web, US-06-24-ops

### D-06-30 — Reopening a Goal ends its own-week exception

- **Status:** DECIDED
- **Decision:** The exception of BR-019 (D44) for a Goal completed during the plan's own week holds
  only while that completion stands. A Goal completed in the week, then reopened and afterwards
  archived (itself or with its Project), is an archived Goal and marks the plan Needs Review. A Goal
  archived without being reopened keeps the exception.
- **Source:** owner, 2026-12-17, US-06-20-api clarification Q1: "Yes, mark it (Recommended)"
- **Affects:** US-06-20-api, US-06-21-api, US-06-20-web, US-06-21-web, US-06-22-web

### D-06-31 — A confirmation names every week that will need a review for the Goal

- **Status:** DECIDED
- **Decision:** The confirmations of Archive Project, Archive Goal and Mark as Completed name every
  current or future week whose Current Plan has an affected Goal as a cause of Needs Review after the
  action, also when the Goal already was a cause before it (a Goal completed before the week, then
  archived). The words "because of the action" (BR-010 cont., D45) do not narrow the list to the
  newly marked weeks.
- **Source:** owner, 2026-12-17, US-06-21-api clarification Q2: "All after the action (Recommended)"
- **Affects:** US-06-21-api, US-06-21-web, US-06-22-web


### D-06-32 — The untouched carried draft is tested by Carry Forward

- **Status:** DECIDED
- **Decision:** US-06-08-web measures a changed plan form against the rows the form opened with
  (Create: none; Edit: the opened version) and adds no input for pre-filled rows. US-06-09-web
  (Carry Forward) passes the carried rows as that opening and delivers and tests that an untouched
  carried draft asks nothing on leaving (FR-050; README → Carry Forward).
- **Source:** owner, 2026-12-19, US-06-08-web clarification Q2: "yes, leave it to US-06-09-web"
- **Affects:** US-06-08-web, US-06-09-web

### D-06-33 — The page re-read leaves the impact of an open confirmation

- **Status:** DECIDED
- **Decision:** A confirmation that names the weeks whose plans will need a review (Archive
  Project, Archive Goal, Mark as Completed) reads its impact when the dialog opens and on Try
  again only. The page re-read (focus, visibilitychange, online, pageshow, a Workspace revision
  change) leaves its lines and its confirm button as they are (BRD D45: the list is information).
  US-06-22-web delivers it in the shared read, so the Goal dialogs of US-06-21-web change the same
  way.
- **Source:** owner, 2026-12-20, US-06-22-web clarification Q3: "так, підтверджую Q3 як правило епіку D-06-33"
- **Affects:** US-06-22-web, US-06-21-web

### D-06-34 — The plan limits of BR-019 have one home in `focus/domain`

- **Status:** DECIDED
- **Decision:** One api story, US-06-25-api: the limits of a plan (1–5 Goals, total Planned
  Attention ≤ 100; BR-019) are checked by one function in `focus/domain`, called by
  `ConfirmFirstPlan` and `SavePlanChanges`. The request DTO checks stay the first line
  (D-06-10, D-06-22); the API behaviour and its error texts do not change. Follows
  `apps/api/AGENTS.md` → Data access and concurrency ("An invariant has one home in `domain/`").
- **Source:** owner, 2026-12-20 ("Додати api-сторі: BR-019 — ліміти плану (1–5 цілей, сума Planned
  Attention не більше 100) мають перевірятися в focus/domain однією функцією, яку викликають
  ConfirmFirstPlan і SavePlanChanges. Перевірки в DTO лишаються першою лінією; поведінка API і
  тексти помилок не змінюються")
- **Affects:** US-06-25-api

### D-06-35 — A wizard step that saves replaces its history entry before it moves on

- **Status:** DECIDED
- **Decision:** When a step of the onboarding wizard saves its record, it replaces its own history
  entry with the URL that carries the saved id (step 1: `/onboarding/project?project=<id>`), then
  pushes the next step. Browser Back from the next step therefore opens the reopened step with
  the saved record, never an empty create form (FR-007 D42). The same holds for step 2 → step 3
  with `goal=`.
- **Source:** owner, 2026-12-20, clarification of US-06-14-web Q1 ("(a) Replace, then push
  (Recommended)")
- **Affects:** US-06-14-web, US-06-15-web

### D-06-36 — An id in a wizard URL that cannot be used redirects to the Dashboard

- **Status:** DECIDED
- **Decision:** Extends D-06-05 (c) from a missing id to one that cannot be used: a wizard step
  whose `project` (or `goal`) id is unknown, belongs to another Workspace, is malformed or names
  an archived record redirects to the Dashboard. A read that fails (5xx, network) keeps the Load
  error with Try again.
- **Source:** owner, 2026-12-20, clarification of US-06-14-web Q3 ("(a) Redirect to Dashboard
  (Recommended)")
- **Affects:** US-06-14-web, US-06-15-web

### D-06-37 — A plan has at least 1 Goal and at most 100, by its total

- **Status:** DECIDED
- **Decision:** BR-019 as changed by BRD D46 (v1.11, Q47): a weekly plan has at least 1 distinct
  Focus Goal; the limit of 5 is removed and the upper limit follows from the total ≤ 100 with at
  least 1 per Goal: at most 100. The server keeps checking it; the shared vectors have a sharp
  bound (100 accepted, 101 refused). Delivered by US-06-26-api (domain constant, the plan-write
  and Expected Attention DTOs, OpenAPI, vectors) and US-06-26-web (plan form limit and hint, BFF
  Expected Attention query, `en`/`uk` texts); no `DONE` story is reopened, US-06-16-ops verifies
  the rule in real browsers. D46 replaces the "1–5" of D-06-34; its one-function rule stands.
- **Source:** owner, 2026-12-20 ("щонайменше 1 унікальна Focus Goal; верхня межа випливає з
  суми ≤100, тобто не більше 100"; "серверна перевірка лишається, вектори мають чітку межу")
- **Affects:** US-06-26-api, US-06-26-web, US-06-16-ops

### D-06-38 — The hints under the Goal Select do not name the upper limit

- **Status:** DECIDED
- **Decision:** The information lines under the Select that adds a Goal to the plan form do not
  state the upper limit of Goals: no "of 5", "of 100" or "at most 100". This covers the counter
  line (`form.addGoalHint`) and the hint that replaces the Select when no further Goal can be
  added (`form.maxGoals`). The server limit of D-06-37 is unchanged. It replaces "the hint shown
  at the limit names 100" of US-06-26-web AC-4 and the limit texts of the mockup script; the exact
  `en`/`uk` wording is settled at the CLARIFICATION of US-06-26-web.
- **Source:** owner, US-06-26-api CLARIFICATION, 2026-12-20 ("заміни інформаційні бокси під
  селектом для вибору цілец так щоб там не був вказаний верхній ліміт")
- **Affects:** US-06-26-web, US-06-16-ops

### D-06-39 — The ADR-021 browser check tool is built in this epic, before US-00-37-web

- **Status:** DECIDED
- **Decision:** The foundation story ADR-021 Decision 4 asks the next `BACKLOG_SYNC` to propose
  is sliced in EPIC-06, not EPIC-07: US-00-38-ops (Playwright in Chromium, Firefox and WebKit,
  `test:browser`, the sign-in helper, one sample check; D65). It comes before US-00-37-web, which
  names it in `depends_on` and may state its offline checks as browser checks (Decision 3).
- **Source:** owner, 2026-12-21, `HUMAN_BACKLOG_APPROVAL` of backlog v11 ("давай всі питання
  вирішуємо в даному епіку, додавй нові сторі"), answering the gate's "Reject with 'add it here'
  to slice it before US-00-37-web"
- **Affects:** US-00-38-ops, US-00-37-web, US-06-27-ops

### D-06-40 — US-00-37-web may change the shared page re-read listener

- **Status:** DECIDED
- **Decision:** If SPECIFICATION of US-00-37-web finds that the offline page load after Restore
  Goal, Restore Project or Log out comes from the shared page re-read (`use-page-reread.ts`,
  D-05-18, D-05-19) and not from the two hooks, the story may change that listener, only as far
  as its AC-1…AC-3 need. The behaviour of D-05-18 and D-05-19 with a connection is unchanged.
  **Amends D-05-18 / D-05-19** (EPIC-05, not edited here) by whatever offline rule the spec of
  US-00-37-web states.
- **Source:** owner, 2026-12-21, `CLARIFICATION` of US-00-37-web, Q1 ("(a) Так, може
  (рекомендую)")
- **Affects:** US-00-37-web, US-06-27-ops

### D-06-41 — Tab order inside a stacked plan form row

- **Status:** DECIDED
- **Decision:** Below 400 px, where a plan form row stacks (design README → Plan form), the Tab
  order inside the row stays handle, Planned, Remove, the same as at every other width, although
  Remove is drawn on the first line and the Planned field under the Goal. This order is `met` for
  NFR-005 "the Tab order follows the visual order" in this row; no web story reorders it. It
  qualifies that line of NFR-005 for this row only.
- **Source:** owner, 2026-12-22, `CLARIFICATION` of US-06-30-ops, Q1 ("Accept today's order
  (Recommended)")
- **Affects:** US-06-30-ops
