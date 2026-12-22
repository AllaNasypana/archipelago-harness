---
artifact_type: clarification
story: US-06-07-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T20:12:41Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-07-api/story.md, version: 2 }
---

# US-06-07-api — Clarification

## Questions

### Q1 [concurrency] — Stale-write protection of an order-only save

- **Status:** answered
- **Question:** How is an order-only save protected against a stale write, when it creates no
  version (BR-020 D41, FR-030) while ADR-012 Write increments `version` on every write and ADR-012
  One name ties `version` to the latest confirmed version number?
- **Why it matters:** incrementing `weekly_plans.version` on a reorder would make the wire version
  name no stored version and break `findCurrent`; not checking lets two tabs reorder at the same
  `version`.
- **Recommended:** (a) require `version` = Current (else `409 stale_write`), no increment; two
  reorders at the same version: the later wins (order only; no version is overwritten). Keeps
  ADR-012 One name; no ADR needed.
- **Answer:** "yes, check version without incrementing it"; follow-up (a substantive save at the
  same version may also overwrite an order saved in another tab): "так, приймаю, допиши це в
  D-06-16"
- **Decision:** D-06-16 — an order-only save requires `version` = Current (else
  `409 stale_write`), rewrites positions only, leaves `version` unchanged; any later save at the
  same version, reorder or substantive, may overwrite the order (accepted risk).

### Q2 [rules] — Which Goals count as retained

- **Status:** answered
- **Question:** "Retained" = a Goal of the Current version? (i) a Goal of an older version,
  dropped, added again — newly added? (ii) a stale client keeps a Goal the newer Current dropped
  and that is now archived — `409 goal_archived` (D-06-14 order) or `409 stale_write`?
- **Why it matters:** fixes the set the eligibility check skips and the code a stale client sees.
- **Recommended:** Current version only; (i) newly added, refused if ineligible; (ii)
  `409 stale_write` first, as AC-3 says: an exception to the D-06-14 order for a save (revised;
  the first recommendation kept the D-06-14 order).
- **Answer:** "так"
- **Decision:** D-06-17 — retained = in the Current version; a re-added Goal is newly added; a
  save checks `version` before eligibility (`409 stale_write` first).

### Q3 [rules] — Allocation of a retained ineligible Goal

- **Status:** answered
- **Question:** May the Planned Attention of a retained, now ineligible Goal be changed in the new
  version, or only kept?
- **Why it matters:** decides whether the api refuses a changed allocation of such a Goal.
- **Recommended:** may be changed; BR-022 and epic §2.3 30 restrict only newly adding.
- **Answer:** "так"
- **Decision:** C1 — a retained ineligible Goal's Planned Attention may change in the new version
  (BR-019 bounds only); no refusal for it.

### Q4 [response] — Route and status

- **Status:** answered
- **Answer:** "Окремий PUT (Recommended)"
- **Decision:** D-06-18 — `PUT /focus/plans/{week}` (`saveWeeklyPlan`), `version` ≥ 1, `200`
  with the plan DTO; the confirm route and its tests are unchanged.
- **Question:** Route and status of the save (epic §12 leaves route naming open).
- **Why it matters:** a shared route changes the meaning of confirm tests pinning `version: 1 → 400`.
- **Recommended:** (a) `PUT /focus/plans/{week}` (`saveWeeklyPlan`), body = confirm shape with
  `version` ≥ 1, `200` for a new version, an order-only and an unchanged save.

### Q5 [response] — Unchanged save

- **Status:** answered
- **Question:** A save with no change and the same order: `200` with the unchanged plan, or a
  refusal (e.g. `422 plan_unchanged`)?
- **Why it matters:** BR-020 "unchanged save disabled" is a UI rule; the api must still store
  nothing.
- **Recommended:** `200` with the plan as it is, nothing written, after the same checks; the plan
  row locked by `SELECT … FOR UPDATE`, not an empty `UPDATE`, so the Workspace revision trigger
  does not fire.
- **Answer:** "так"
- **Decision:** C2 — an unchanged save answers `200` with the plan as it is, after the same checks
  (a stale `version` is still `409 stale_write`); nothing is written and the Workspace revision is
  not bumped.

### Q6 [data] — Positions of dropped Goals

- **Status:** answered
- **Question:** How are positions numbered when a new version drops Goals?
- **Why it matters:** the save must write a deterministic order (D-06-11).
- **Recommended:** current members 1..n in request order, then Goals not in the new version in
  their previous relative order (n+1…).
- **Answer:** "так"
- **Decision:** C3 — members of the new version get 1..n in request order; every other Goal of
  the plan follows (n+1…) in its previous relative order; a re-added Goal takes its request
  position.

### Q7 [concurrency] — ADR-012 and the order-only exception

- **Status:** answered
- **Answer:** "так"
- **Decision:** C4 — a dated note in ADR-012 → Write pointing to D-06-16, written at this
  story's HUMAN_ACCEPTANCE; the spec is not blocked.
- **Question:** ADR-012 Write says a plan save increments `version`; D-06-16 makes an order-only
  (and an unchanged) save an exception. Add a short dated note to ADR-012, or leave D-06-16 as the
  only record?
- **Why it matters:** a later reader of ADR-012 alone would expect every save to increment.
- **Recommended:** a one-paragraph owner-dated note in ADR-012 → Write pointing to D-06-16,
  written at this story's HUMAN_ACCEPTANCE (no stage writes `docs/adr/`); does not block the spec.

## Decisions

- D-06-16 (Q1): an order-only save checks `version` = Current without incrementing it; recorded
  in the epic's decisions.md.
- D-06-17 (Q2): retained = in the Current version; a stale `version` is refused before the
  eligibility check; recorded in the epic's decisions.md.
- C1 (Q3): a retained, now ineligible Goal may have its Planned Attention changed.
- D-06-18 (Q4): a later save is `PUT /focus/plans/{week}`, `200`; recorded in the epic's
  decisions.md.
- C2 (Q5): an unchanged save is `200` with the plan as it is; nothing written.
- C3 (Q6): positions — new members 1..n in request order, then the other Goals of the plan in
  their previous relative order.
- C4 (Q7): a dated note in ADR-012 → Write pointing to D-06-16, at HUMAN_ACCEPTANCE.

## Assumptions

- A1 (from D-06-16; corrects context.md R6): a repeat of an applied substantive save is
  `409 stale_write` (ADR-016 §1); a repeat of an applied order-only save is `200` with the same
  order, since its `version` did not change.
- A2 (from D-06-16, C2): the save locks the plan row (`SELECT … FOR UPDATE`) and compares
  `version` before it classifies the request as substantive, order-only or unchanged, so the
  classification is made against the Current version under the lock.

## Out of scope

- The Version History read and how dropped Goals are shown there (US-06-10-api).
- The web form, the stale-write conflict view and the warnings in Edit (US-06-07-web).
- Writing the ADR-012 note (C4) — done at HUMAN_ACCEPTANCE, not by a stage.

## Needs an ADR

- None (Q1 answered (a); the ADR-012 note of C4 does not block).

## Spec checklist

- `PUT /focus/plans/{week}` (`saveWeeklyPlan`): auth, request DTO (the confirm's `goals` shape,
  `version` `@IsInt @Min(1) @Max(2147483647)`), `200` with the D-06-13 plan DTO, OpenAPI.
- Check order: `401` → `400` → `404`/`403` → `422` range → `409 week_finalized` → plan row lock and
  `version` (`409 stale_write`, also for no plan) → eligibility of newly added Goals only
  (D-06-17) → write.
- Classification under the lock: substantive (Goals or Planned Attention differ from Current) →
  vN+1 snapshot, `confirmedAt` from `Clock`, `weekly_plans.version` + 1; order-only → positions
  rewritten, `version` unchanged; unchanged → nothing written, no revision bump (C2).
- Positions per C3; retained Goals per D-06-17 and C1; `lockForPlan` still locks every Goal.
- Accepted risk of D-06-16 stated; repeats per A1.
- Tests: unit (classification, positions), integration (vN+1 atomic, Original untouched, order-only,
  unchanged, stale, retained vs re-added ineligible, finalized seeded week), race (two saves at the
  same version: one `409`; save vs Goal archive), e2e of every status; the shared vectors reused.

## Story changes

- AC-2 → Given no change of Goals, allocations or order, when I save, then I get `200` with the
  plan as it is and nothing is written; given only a new order of the Goals and the Current
  `version`, then the plan keeps the new order, no version is stored and `version` is unchanged.
  _(WF-AC-15; BR-020 D41; D-06-16; C2)_
- AC-3 → Given an older `version` than the Current one (another tab saved first) or a week with
  no confirmed plan, when I save, then the save is refused `409 stale_write` before any Goal is
  checked for eligibility and nothing changes. _(NFR-003; ADR-012; D-06-17)_
- AC-4 → Given a Goal of the Current version that is now Completed, archived or of an archived
  Project, when I save, then it can stay in the new version and its allocation may change; a
  newly added ineligible Goal, including one re-added from an older version, is refused as in
  US-06-04-api. _(BR-022; epic §4.3; D-03-05; D-06-17; C1)_
- AC-5 → drop "or a week with no confirmed plan" (moved to AC-3).
- Notes → replace the Open-question sentence with: "Route `PUT /focus/plans/{week}`, `200`
  (D-06-18). An order-only save checks `version` without incrementing it; a later save at the same
  version may overwrite that order (D-06-16, accepted risk)."
