---
artifact_type: context
story: US-08-11-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-26T20:57:02Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-11-api/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: 05430b17797e }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: docs/architecture/module-map.md, commit: e93666ce97d8 }
---

# US-08-11-api — Context

## Story in one line

One e2e file proves over HTTP that a week finalized through Finalize refuses every change of its
Contributions, plan and Reflection, keeps its Progress Events, and reads as Finalized on the Dashboard.
Tests only: no endpoint, no rule, no production code.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-015

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-017

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

#### BR-020

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### D73

> - **Decision:** D73 — Each Goal of the Focus Goals section shows two durations in the format of D70: the time recorded on it in the selected week (the minutes its Actual share is calculated from) and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also when the selected week is the Previous Week or is finalized; it is a display value and changes no share, deviation or insight, and the Original/Current choice does not change it. Affects FR-036, EPIC-07 (§5, AD-AC-54).

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D10, D23, D27

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |

> | D23 | Repeated finalization requests are idempotent; no duplicate side effects. |

> | D27 | Finalized weeks cannot be reopened in the MVP. |

#### §7.1 — what is locked

> - Contributions for that week;

> - historical Progress Events / weekly Progress history as governed by EPIC-05;

> - Original and Current Weekly Plan versions;

> - Reflection answers.

#### §7.2

> - The check and state transition must be atomic relative to competing writes. All endpoints that mutate week-owned historical data must enforce the finalized state and coordinate with the finalization transaction; a UI-only lock is insufficient.

> - An idempotent repeat request must not create duplicate finalized records, notifications, or other side effects.

> - Finalized weeks cannot be reopened in MVP; all relevant historical records and answers remain read-only.

#### WR-AC-30, 34, 35, 39, 40

> | WR-AC-30 | Repeated finalization requests are idempotent. |

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-35 | Reopen Week is not supported in MVP. |

> | WR-AC-39 | Contributions belonging to a finalized week cannot be changed. |

> | WR-AC-40 | Historical Progress Events and Weekly Plan versions governed by the finalized week cannot be modified. |

#### §11 — cross-epic

> - Cross-week date edits must check **both affected weeks**; a finalized source or destination week prevents an invalid historical mutation.

> - Any operation that would alter historical events governed by a finalized week must be rejected.

> - Historical plans are already read-only for planning; Reflection does not permit retrospective plan creation or version changes.

> - A finalized week remains available for historical Dashboard viewing without permitting mutations.

#### §12 — finalized-state checks

> - **Finalized-state checks already exist when this epic starts.** Contributions (EPIC-04), Progress Events (EPIC-05) and Weekly Plans (EPIC-06) are delivered earlier and check "week finalized" through the `weeks` module introduced for EPIC-04 (ADR-014). This epic adds the Reflection, its Draft and the finalization workflow (`workflows/week-finalization/`: Reflection and week state in one Unit of Work); the draft `revision` is the `version` of ADR-012; it does not retrofit checks into the other modules. Its review verifies each of those mutations against a really finalized week (§7.2, WR-AC-39, WR-AC-40).

### docs/epics/EPIC-04_Contributions_Management.md

#### CON-AC-17, 18, 19, 20, 41

> - **CON-AC-17:** Creation in a finalized week is rejected.

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

> - **CON-AC-19:** Cross-week Date changes require both weeks to be unfinalized.

> - **CON-AC-20:** A finalized destination week causes an atomic rejection; original record is unchanged.

> - **CON-AC-41:** Concurrent finalization and Contribution mutations cannot alter finalized history.

### docs/epics/EPIC-05_Progress_Tracking.md

#### §2.3 — marker and defensive check

> 4. The current week can never be finalized (EPIC-08 D01); as a defensive measure the backend still rejects any Event whose server-timestamp week is finalized (C14).

> 7. Mark **only Events from finalized weeks** as `Finalized`; newer Events in open weeks are not marked finalized. Avoid an inaccurate global “Week finalized” label for a mixed history.

#### PRG-AC-30, 31, 33

> - **PRG-AC-30:** Finalized Progress Events remain immutable and viewable.

> - **PRG-AC-31:** A new update is allowed in an open current week even when previous weeks are finalized.

> - **PRG-AC-33:** Finalizing a week does not modify existing Progress Events.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-27, 28

> - **WF-AC-27:** Past weeks are read-only for planning, even when not finalized.

> - **WF-AC-28:** Finalized weeks and their versions remain permanently immutable.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §5 — Previous Week, finalized

> | Previous Week, finalized | Historical sum | Computed if eligible | Read-only | Past Week — Finalized; locked historical data |

#### AD-AC-32, 34, 54

> - **AD-AC-32:** Previous Week differentiates Not Finalized and Finalized statuses.

> - **AD-AC-34:** Finalized historical data and resulting analytics remain immutable.

> - **AD-AC-54:** Each Goal of the Focus Goals section shows, in the ADR-020 duration format, the time recorded on it in the selected week — the minutes its Actual share is calculated from, `0 min` when there are none — and the time recorded on it in all weeks. The all-time value is the sum of all Contributions of the Goal as it is now, also for the Previous Week and for a finalized week; it changes no share, deviation or insight, and the Original/Current choice does not change it (BRD D73).

### docs/adr/ADR-014-weeks-module.md

#### Decision → Finalized state and the lock

> - A mutation of week-owned data calls "assert open" for every week it touches (both weeks of a
>   cross-week Contribution edit) before changing anything. The call ensures the row exists and
>   takes a shared row lock on it; a finalized week raises the module's error, which the caller
>   maps to its own `409` code (EPIC-04 "Week finalized").

> - Finalization takes an exclusive lock on the same row, so it waits for running mutations and
>   later mutations see the finalized state. Neither side can slip between check and write.

### docs/adr/ADR-016-idempotent-mutations.md

#### 4. State transitions — the target state

> - A transition whose target state is already reached is a **success**: `200` with the current
>   resource, no change, no `version` increment, no outbox event or other side effect. This holds
>   for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

> - A transition that is not allowed from the current state (Complete an archived Goal, a mutation
>   in a finalized week) stays a `409` with the resource's own code.

> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
>   it carries is out of date; on a week that is still open, a stale confirmation is refused as
>   EPIC-08 describes (D32).

### docs/stories/epic-04/decisions.md

#### D-04-10

> - **Decision:** Nothing can finalize a week before EPIC-08 (ADR-014). The finalized-week rules
> (CON-AC-12, 17–20, 28, 41) are proven with a week whose `finalized_at` is set by the test or a
> seed, and the race with a running mutation with a concurrent lock in an integration test.
> EPIC-08 proves the same with its Finalize action and its workflow.

#### D-04-24

> - **Decision:** A Create Contribution whose `requestId` already created a Contribution in the
> caller's Workspace answers `200` with that stored Contribution before any of Create's refusals
> (D-04-23 order, D-04-20 codes): only `400 validation_failed` comes first. A repeat therefore
> never shows a refusal for an entry that was saved, whatever its own values and whatever changed
> since (week finalized, Goal archived or completed). The unique-index violation of ADR-016 §3
> stays as the path for two simultaneous first requests. Web stories treat `200` and `201` alike.

### docs/stories/epic-05/decisions.md

#### D-05-03

> PRG-AC-33 is proven here only as "setting a week finalized changes no
> Event"; EPIC-08 proves it with its Finalize workflow, and the race of a Finalize with a running
> progress update.

#### D-05-26

> - **Decision:** Edit and Delete Contribution answer `409 goal_completed` in the D-04-20 slot, as
> Create does. Edit: `400 validation_failed` → `404 contribution_not_found` / `403 forbidden` →
> `422 date_in_future` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
> `409 goal_completed` → `422 goal_not_active_on_date` → `409 stale_write`. Delete: `400` →
> `404` / `403` → `409 week_finalized` → `409 project_archived` → `409 goal_archived` →
> `409 goal_completed` → the conditional delete. It amends D-04-30 and D-04-31 for D-05-16.

### docs/stories/epic-06/decisions.md

#### D-06-02

> - **Hands off to:** EPIC-08 (WF-AC-31; plan versions of a really finalized week)

#### D-06-14

> - **Decision:** A plan write checks, in this order: `404`/`403` (ADR-011) → the D40 range, before
> any lock: `422 week_in_past` or `422 week_beyond_planning_range` → `assertOpen`:
> `409 week_finalized` (ADR-014) → under the `goals` lock, each Goal that must be eligible:
> `409 project_archived` → `409 goal_archived` → `409 goal_completed` → `409 stale_write`. An
> ineligible-Goal refusal names every ineligible Goal in `fieldErrors` `goals.<i>.goalId` with its
> own code; the status and top-level `code` follow the first in request order. A real finalized
> week is past, so it answers `week_in_past`; `week_finalized` is tested on a seeded week inside
> the range (D-06-02). The finalize race and the Goal-lifecycle race each get an integration race
> test.

### docs/stories/epic-07/decisions.md

#### D-07-02

> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
> Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
> EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
> and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
> really finalized week.

### docs/stories/epic-08/decisions.md

#### D-08-01

> 2. Finalizing is four api stories: the transaction with its eligibility (US-08-08-api), the refusal
>    of a changed week with the races (US-08-09-api), the review kept as it was (US-08-10-api), the
>    proof in the other modules (US-08-11-api). No web story calls the endpoint before the refusal
>    exists.

> 3. `risk: high` for every api story that spans more than one backend module or writes under the week
>    lock (the D-07-01 precedent), and for US-00-41-api, which writes the data of several modules
>    outside their use cases. `normal` for US-08-11-api (tests only), US-08-12-api (one fact in
>    `focus`) and every web story: none touches sessions, authorization or the BFF token boundary.

#### D-08-02

> - **Decision:** It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit,
> Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal; the page
> approved on 2026-12-25 says of a finalized week "The review of this week and your answers, as they
> were when it was finalized.", and its note "later changes of a Goal or its Project do not alter it
> (WR-AC-53)", which covers a new name of a Goal too. A pending week is read live. The Dashboard and
> Weekly Focus stay live. Finalizing therefore stores what the review shows and could still change;
> US-08-10-api does it.

#### D-08-06

> 2. D-04-10, D-05-03 (Finalize racing a Contribution change and a progress update, CON-AC-41,
>    PRG-AC-33): US-08-09-api; the locks after a real finalization: US-08-11-api.

> 4. D-06-02 (WF-AC-31): US-08-08-api; the plan versions of a really finalized week: US-08-11-api.

> 5. D-07-02 (Review Week, AD-AC-09, 53, AD-14, state 10): US-08-11-web; AD-AC-32, 34 on a really
>    finalized week: US-08-11-api, US-08-11-web.

#### D-08-14

> - **Decision:** The three answers of a past week and their `version` are read by
> `GET /reflections/weeks/{week}/answers`; the review read `GET /reflections/weeks/{week}`
> (D-08-11) does not carry them. A week with no saved draft answers `200` with three empty answers
> and `version: 0`, the value the first save sends. A reload after a conflict reads the answers
> only; what a confirmation covers (D-08-05) takes the draft `version` from this read.

#### D-08-15

> - **Decision:** The answers of a past week are one row per Workspace and week, written by
> US-08-06-api. The finalization does not copy them: the same row is the finalized Reflection's
> answers, read-only because its week is finalized (`WeekLock.assertOpen`). The state of the week
> is held by `weeks` only.

#### D-08-18

> - **Decision:** "`reflections` writes nothing" in D-08-16 means nothing to the answers. In the
> finalization transaction `reflections` stores, through its contract, the names and states of the
> Goals and Projects that were compared (D-08-02, D-08-17). The review of a finalized week reads only
> those kept values: a Goal of it without them is a broken invariant and answers
> `500 internal_error`, never the live name. Such a week exists only in local data finalized before
> US-08-10-api or by SQL; tests seed kept values or finalize through the application, and the manual
> pass finalizes its week on the page (step P-13 of `docs/runbooks/keyboard-verification.md`).

## Existing code

Paths are under `apps/api/`.

**What each request answers on a finalized past week, as delivered**

| Request | Answer | Where |
| --- | --- | --- |
| `POST /contributions` dated in the week | `409 week_finalized` | `ContributionGate` → `WeekLock.assertOpen` |
| `PATCH /contributions/{id}`: inside the week, out of it, into it | `409 week_finalized`; the gate locks the stored and the new date's week | `src/modules/contributions/application/update-contribution.ts` |
| `DELETE /contributions/{id}` | `409 week_finalized` | the same gate |
| `POST` and `PUT /focus/plans/{week}` | `422 week_in_past`, before the week check | `planningRefusalOf` (D-06-14); see R9 |
| `PATCH /goals/{id}/progress` in the current week | `200`, a new Event of the current week | `src/modules/goals/application/update-goal-progress.ts` |
| `PUT /reflections/weeks/{week}/answers` | `409 week_finalized`, also with a stale `version` | `src/modules/reflections/application/save-week-answers.ts` |
| `POST /reflections/weeks/{week}/finalize` again | `200` with the first `finalizedAt`, for any well-formed confirmation | `src/workflows/week-finalization/finalize-week.ts` |

**Reads to compare**

| Read | Note |
| --- | --- |
| `GET /goals/{id}/progress-events` | per Event `weekStart` and `finalized`; newest first, 10 per page |
| `GET /focus/plans/{week}`, `…/versions` | stored values with live names and states |
| `GET /analytics/dashboard?period=previous` | `finalization`: `not_finalized` or `finalized`; `trackedMinutes`; `original` and `current` with shares, deviations, insights. Live per Focus Goal: name, states, `priority`, `progress`, `allTimeMinutes` |
| `GET /reflections/weeks/{week}`, `…/answers`, `GET /reflections/weeks` | the review with `finalizedAt` and `reviewVersion`; the answers with `version`; the overview |

**Test support to reuse** (`test/support/`)

| Helper | File |
| --- | --- |
| `weekCaller`, `confirmationOf` (what Finalize takes), `confirmIn` (confirms a first plan with the clock in that week, then sets it back), `getWith` | `week-e2e.ts` |
| `accountRowsOf`: every row of every table with `workspace_id`, the Workspace `revision`, user and sessions | `account-rows.ts` |
| `planFullRowsOf`, `seedGoals`; `progressEventFullRowsOf`; `contributionFullRowsOf`; `answersRowsOf`; `weekTimesOf` | `weekly-plan-`, `goal-`, `contribution-`, `reflection-answers-`, `week-fixtures.ts` |
| `createE2eApp` with `FakeClock` and `FakePasswordHasher`; `cleanIdentity` | `e2e-app.ts`, `identity-fixtures.ts` |

Models: `test/focus-plan-independence.e2e-spec.ts` (US-06-12-api: operation table, new sign-in after the
clock moves a week, OpenAPI and `404 route_not_found` probes) and
`test/reflections-week-kept-review.e2e-spec.ts` (finalizes over HTTP).

**Already proven, not to be repeated**

| What | Where |
| --- | --- |
| The same refusals on a week with `finalized_at` set by SQL, with their precedence | `contributions-{create,update,delete}`, `focus-plans`, `focus-plan-save`, `focus-plan-independence`, `goals-progress-events`, `reflections-week-answers`, `analytics-dashboard` (all `.e2e-spec.ts`) |
| Finalize racing a Contribution change, a progress update, a save of the answers | `src/workflows/week-finalization/week-finalization.race.int-spec.ts` (US-08-09-api) |
| Finalize changes no row of the other modules; a repeat writes nothing | `reflections-week-finalize.e2e-spec.ts` (US-08-08-api) |
| Goal and Project operations, and a new progress, leave the finalized review and answers equal | `reflections-week-kept-review.e2e-spec.ts` (US-08-10-api) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | A test-only story has no red run. Is that allowed? | Yes, as US-06-12-api: the tests pass on their first run and `tests.md` says so; no stub is added to force a failure | US-06-12-api `tests.md` → Green on entry |
| R2 | What if a refusal is missing? | `BLOCKED`: a defect of a delivered story, not fixed here | story Notes |
| R3 | Is a repeated create, with the `requestId` of a stored Contribution of the week, a refusal? | No, `200` with the stored row and no change. AC-1 speaks of a new Contribution | D-04-24, NFR-003 |
| R4 | Can a request try to change a Progress Event? | No route edits or deletes one, and an update always takes the server's time, so it never falls in a past week. "Unchanged" is proven by comparing rows and the read | BR-017, EPIC-05 §2.3 |
| R5 | Can the defensive refusal of an Event in a finalized week be reached after a real Finalize? | No, the current week cannot be finalized | EPIC-05 §2.3 item 4 |
| R6 | Must the race tests be repeated? | No | D-08-06 item 2 |
| R7 | May the test set `finalized_at` by SQL? | No, it finalizes through the endpoint | story Notes, D-08-18 |
| R8 | Do the existing tests on seeded weeks stay? | Yes, unchanged: they hold the precedence of each endpoint | AGENTS.md §5.2, §6 |
| R9 | What refuses the plan writes of AC-3? | `422 week_in_past`: a really finalized week is always past and the range is checked first. This holds for `POST` and `PUT` on a week with a plan and for `POST` on one without. These cases would pass without the finalized check too; that check (`409 week_finalized`) is only reachable on a seeded week inside the range and is proven by the existing tests | D-06-14; `focus-plans.e2e-spec.ts`, `focus-plan-save.e2e-spec.ts` |

## Questions for the human

### Q1 [acceptance]

- **Question:** For AC-4, what is "the same attention as before", given that parts of the Dashboard are
  live by decision?
- **Why it matters:** a Goal's `progress`, `allTimeMinutes`, name and state follow the present also for a
  finalized week (D73, AD-AC-54, D-08-02). A comparison of the whole body after a change in the current
  week would fail, although nothing is wrong.
- **Recommended:** two comparisons. (1) The body before and right after Finalize is equal except
  `finalization`, which goes from `not_finalized` to `finalized`; it stays equal after the refused
  requests. (2) After a new Contribution and a progress update in the current week, only
  `allTimeMinutes` and `progress` of that Goal differ.

### Q2 [scope]

- **Question:** For AC-5, what does "other request" cover?
- **Why it matters:** no Reopen, edit or delete route exists, so without a list the AC cannot be tested.
- **Recommended:** (1) a save of the answers, with the current `version`, is refused; (2) Finalize again,
  with the first confirmation and with an outdated one, gives the first time; (3) the OpenAPI document
  offers under `/reflections` only the three `GET`, the `PUT` of the answers and the `POST` of
  Finalize, and `DELETE` of the week, of its answers and of `finalize` answers `404 route_not_found`, as
  US-06-12-api AC-5 did for plan versions; (4) after the requests of AC-1 to AC-3 the review, the answers
  and the time are equal. Goal and Project operations stay with US-08-10-api.

### Q3 [data]

- **Question:** How is the week built, and what does "nothing changes" compare?
- **Why it matters:** the story asks for a week finalized through the application; data written by SQL
  would weaken the proof, and a narrow comparison would miss a side effect.
- **Recommended:** Projects and Goals come from fixtures, as in US-06-12-api. The plan and its second
  version, the Contributions, the progress updates, the answers and Finalize go over HTTP, with the clock
  in the week and then in the next one. After each refused request every row of the account
  (`accountRowsOf`, the Workspace `revision` included) equals its snapshot. The accepted progress update
  of AC-2 compares the Events of the finalized week only.

## Needs an ADR

None.

## Drift

- EPIC-07 AD-AC-34 ("resulting analytics remain immutable") against BRD D73 and AD-AC-54: the BRD wins,
  the all-time minutes stay live; see Q1.
