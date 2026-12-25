---
artifact_type: context
story: US-07-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T10:50:35Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/api/AGENTS.md, commit: cb8c0554cdef }
  - { path: apps/api/docs/api-patterns.md, commit: fa221db7ad01 }
  - { path: apps/api/docs/patterns/03-tests.md, commit: f50d890b4edd }
  - { path: apps/api/docs/patterns/07-http-errors.md, commit: fa221db7ad01 }
  - { path: docs/architecture/module-map.md, commit: d7043349c434 }
---

# US-07-03-api — Context

## Story in one line

The Dashboard read also gives, for each of the two plan versions, at most four insights: which kind
and with which values, by fixed rules and in a fixed order. They are derived from what the read
already holds: no write, no new route, parameter or query.

Not here: texts, rounding, links and the section itself (US-07-05-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary — Unplanned Attention, Unallocated, Deviation, No Actual Data

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | Unallocated (planned) | 100 − total Planned Attention of a version | Unplanned Attention | S7 §4 |

> | Deviation | Actual % − Planned %, in percentage points (pp) | Relative % change | S7 D8 |

> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-019 — total of a version

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

> - **Example:** 40+30+20 = 90 → Needs Review, 10% unallocated.

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### BR-027

> - **Rule:** Deviation = Actual − Planned (pp). Insights are deterministic, rule-based, max 4, ordered: Missing Activity → Underallocated Plan → Unplanned Attention → deviations with |Δ| ≥ 10.0 pp (unrounded) by descending absolute deviation, ties by Goal ID ascending (D55). No synthetic Alignment Score; no AI.
> - **Example:** Planned 50%, Actual 40% → −10.0 pp → qualifies.

#### FR-037

> - **Acceptance criteria:**
>   - Given a Goal with Planned 50% and Actual 40.0%, then a deviation insight "−10.0 pp" appears; at 9.99 pp it does not.
>   - Given more than four applicable insights, then only four are shown in the order Missing Activity → Underallocated → Unplanned → deviations.
>   - Given two deviation insights, then the one with the larger absolute deviation comes first, and of two equal ones the Goal with the smaller ID (D55).

#### NFR-002

> - **Requirement:** Every read and write is authorized server-side against the user's Workspace; guessing IDs grants nothing; UI visibility is not authorization.

#### D55

> - **Decision:** D55 — The insight tie-break is approved, no longer a recommendation: absolute deviation descending, then Goal ID ascending. Affects BR-027, FR-037, EPIC-07, PRD §10.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 10, 23, 25–27, 29, 31

> 10. Insights are deterministic, rule-based, and grounded in real data; no AI-generated insights in MVP.

> 23. Original/Current toggle changes the planned baseline; raw contribution minutes and Tracked Time do not change.

> 25. MVP insights cover Unplanned Attention, Underallocated Plan, Missing Activity, and largest Planned-vs-Actual deviations.

> 26. A deviation insight requires absolute deviation **≥ 10.0 percentage points**, calculated before display rounding.

> 27. With No Actual Data, suppress deviation insights; Missing Activity messaging remains possible.

> 29. Focus membership is **relative to the selected snapshot**. A Goal removed from Current but present in Original counts as Unplanned under Current and as Focus under Original. Reclassify its Contributions when toggling baselines.

> 31. Display **at most four insights** in this order: Missing Activity → Underallocated Plan → Unplanned Attention → largest absolute deviations.

#### §4 — snapshot-relative example

> **Snapshot-relative example:** Original contains Goal A and Goal B; Current contains Goal A only. Goal B's contributed minutes remain in Tracked Time. Under Original they contribute to Focus; under Current they contribute to Unplanned. Thus toggling snapshots may change **Focus Attention**, **Unplanned Attention**, and corresponding insights, but never the raw recorded time.

#### §4 — Underallocation

> **Underallocation:** `unallocatedPlannedPct = 100 - sum(plannedPct for goals in selected snapshot)`. A confirmed plan totaling <100% is allowed by EPIC-06 and marked **Needs Review** (a current or future plan with an inactive Goal is marked too, BRD BR-019; its unallocated share is not affected). This is distinct from Unplanned Attention, which is actual time outside selected Focus Goals. Never equate the two.

#### §5 — Insights Rules 1–7

> 1. **Missing Activity:** Show when a confirmed plan exists but total tracked time is zero; do **not** infer it from Actual < Planned. Do not label a Goal with positive actual minutes as having no activity merely because it underperformed its planned share.
> 2. **Underallocated Plan:** Show only when total Planned Attention of the selected confirmed snapshot is **<100%**. E.g., 40% + 30% + 20% = 90%, so 10% unallocated. A 100% plan must never show this insight.
> 3. **Unplanned Attention:** Show when a confirmed snapshot and positive tracked time exist and unplannedMinutes > 0; compute its share from exact minutes.
> 4. **Deviation Insights:** Only for Goals in selected snapshot with actual data and absolute unrounded deviation ≥10 pp. Rank by largest absolute deviation; display signed direction and both Actual and Planned.
> 5. **Ordering/cap:** Missing Activity, Underallocated Plan, Unplanned Attention, then deviations in descending absolute magnitude; show at most four messages.
> 6. **Tie-breaking:** Deterministic selection is required when equal absolute deviations occur. **Approved rule (BRD D55, BR-027; a recommendation until 2026-12-21):** order by absolute deviation descending, then Goal ID ascending as a stable final tie-breaker. Do not preferentially label a positive or negative deviation as uniquely largest when magnitudes tie without applying the documented rule.
> 7. With no confirmed plan, do not generate insights implying a Planned baseline. With No Actual Data, suppress actual deviation and unplanned-time insights.

#### AD-11

> **AD-11 — Review Insights.** Evaluate deterministic rules on selected week and snapshot → order by approved priority → show up to four valid insights.

#### AD-AC-35

> - **AD-AC-35:** Insights use deterministic rule-based logic without AI generation.

#### AD-AC-36

> - **AD-AC-36:** Unplanned Attention insight uses positive time outside selected Focus.

#### AD-AC-37

> - **AD-AC-37:** Underallocated Plan insight appears only when selected snapshot Planned total <100%.

#### AD-AC-38

> - **AD-AC-38:** Missing Activity requires a confirmed plan and zero total tracked time; it is not inferred from underperformance.

#### AD-AC-39

> - **AD-AC-39:** Deviation insights require absolute unrounded difference ≥10 pp.

#### AD-AC-40

> - **AD-AC-40:** No Actual Data suppresses actual deviation insights; Missing Activity may appear.

#### AD-AC-41

> - **AD-AC-41:** Insights use the selected Original/Current baseline and reclassification.

#### AD-AC-42

> - **AD-AC-42:** Insights update after relevant data changes.

#### AD-AC-43

> - **AD-AC-43:** Switching baseline reclassifies a Goal removed from Current but present in Original as Unplanned under Current and Focus under Original.

#### AD-AC-45

> - **AD-AC-45:** Display no more than four insights, ordered Missing Activity → Underallocated → Unplanned → descending absolute deviations.

#### AD-AC-46

> - **AD-AC-46:** Equal absolute deviations resolve through a documented deterministic tie-breaker: absolute deviation descending, then Goal ID ascending (BRD D55).

#### AD-AC-48

> - **AD-AC-48:** An underallocated sample/state must use mathematically consistent Planned values (e.g., 40% + 30% + 20% = 90%, unallocated 10%).

#### §10 cases 1, 2, 5, 6, 10–13

> 1. A Goal is in Original but removed from Current; verify that switching comparison changes Focus/Unplanned while total minutes remain constant.

> 2. A Goal was added only in Current; under Original its Contributions count as Unplanned, under Current as Focus.

> 5. No Contributions anywhere in selected week; do not divide by zero or display 0% Actual.

> 6. No confirmed plan but positive tracked time; never claim 100% Unplanned by default.

> 10. Planned totals of 90%, 100%, and (invalid) >100%; Underallocated insight only for valid <100% confirmed snapshots.

> 11. Deviation at exactly 10.0 pp qualifies; 9.99 pp does not, regardless of rounded presentation.

> 12. Equal +15 pp and −15 pp deviations; deterministic tie-breaker selects one consistently.

> 13. More than four valid insights; only first four by approved ordering are shown.

#### §11 — aggregation, tie-breaker, reuse

> - Aggregate minutes in the backend or a well-tested shared service; avoid client-only floating-point accumulation and avoid rounding intermediate ratios.

> - Implement the approved tie-breaker for equal deviations — absolute deviation descending, then Goal ID ascending (Insights rule 6, BRD D55) — with tests.

> - Reuse the attention calculation contract introduced with EPIC-06: `WeekAttention.of` of the `analytics` module (D-06-23, module map; EPIC-06 §8); the Dashboard read model adds summaries and insights on top of it and does not recompute the shares its own way.

### docs/stories/epic-06/decisions.md

#### D-06-23

> - **Decision:** A new module `analytics` (`apps/api/src/modules/analytics/`) owns the calculation
>   of Actual, Focus and Unplanned Attention and publishes it as one application contract, which
>   EPIC-07 and EPIC-08 reuse (epic §8 "One owner"). It depends on the contracts of `contributions`,
>   `focus`, `goals`, `weeks` and `workspaces`; none of them imports `analytics`. The owner's
>   approval replaces an ADR; the module map row is added at HUMAN_ACCEPTANCE of US-06-11-api.

### docs/stories/epic-07/decisions.md

#### D-07-01 — items 1, 2

>   1. The api comes first as one Dashboard read model of the `analytics` module, built in three
>      steps: the week, its status and both versions with deviations (US-07-01-api), the Goals'
>      details and recorded time (US-07-02-api), the insights (US-07-03-api). Shares come from
>      `WeekAttention.of` (D-06-23); deviations and insight rules are the api's, texts and rounding
>      the web's.
>   2. US-07-01-api and US-07-02-api are `risk: high` by the rule "spans more than one backend
>      module": the first adds a read to `weeks`, the second widens what the `goals` and
>      `contributions` contracts answer, and every other story and EPIC-08 rest on the first, as on
>      US-06-11-api. US-07-03-api stays inside `analytics` and is `normal`. The owner may lower the
>      second: it is a read and changes no rule of those modules.

## Existing code

Paths are under `apps/api/`.

| What | Where | Use |
| --- | --- | --- |
| `GET /analytics/dashboard` (`getDashboard`) | `src/modules/analytics/presentation/analytics.controller.ts` | The answer this story extends; parameter, errors and authorization stay as in the dependency's spec |
| `GetDashboard`, `DashboardVersionRead` | `src/modules/analytics/application/get-dashboard.ts` | Holds everything the rules need per version; `focusGoalsOf` builds each version |
| `deviationOf`, Dashboard types | `src/modules/analytics/domain/dashboard.ts` (+ `.spec.ts`) | Pure functions, no NestJS or Prisma; model for the insight rules |
| `weekAttentionOf`, `mostMinutesFirst` | `src/modules/analytics/domain/week-attention.ts` | Tracked, Focus and Unplanned minutes as integers; Goal ID compared with plain `<` |
| `DashboardVersionResponseDto`, `dashboardVersionOf` | `src/modules/analytics/presentation/dashboard.response.dto.ts` | Dashboard-only version: the place for the new field |
| `WeekAttention.of`, `VersionAttentionResponseDto` | `application/week-attention.ts`, `presentation/week-attention.response.dto.ts` of the same module | Shared with `GET /analytics/weeks/{week}/attention` and later EPIC-08: unchanged |
| `planTotalsOf` → `{ totalPlannedAttention, unallocated }` | `src/modules/focus/domain/weekly-plan.ts` | Not in `focus/contracts` and not importable; see the fact below |
| `analytics-dashboard.e2e-spec.ts`, `openapi.e2e-spec.ts` | `test/` | Extend; the drift check needs `openapi:generate` (pattern 07) |
| `insertContribution`, `insertPlanVersion`, `seedGoals`, `weekCaller` | `test/support/` | Fixtures: minutes, a second version |

Facts that are easy to miss:

- **Ordering by the float `deviation` breaks the tie-break.** With 30 tracked minutes, a Goal with
  5 minutes and Planned 30 and a Goal with 10 minutes and Planned 20 are both 13⅓ pp off, but the
  floats are 13.333333333333332 and 13.333333333333336, so the Goal ID never decides (D55). In
  integers the distance is `|100 · minutes − plannedAttention · trackedMinutes|`: equal for both. It
  qualifies when it is at least `10 · trackedMinutes` (the story's note: judged from minutes), and
  it can order the insights too, since every Goal of a version has the same `trackedMinutes`.
- **`plannedAttention` is an integer** 1–100 and the stored total never exceeds 100 (BR-019), so
  the unallocated share is an integer 0–99 and no case above 100% can occur.
- **The unallocated share is not in the attention figures.** It is 100 minus the sum of the
  version's `plannedAttention`; `analytics` can form it itself, without a change to `focus`
  (D-07-01 item 2: the story stays inside `analytics`).
- **Two exact-body cases of `analytics-dashboard.e2e-spec.ts` change** with a new field on a
  version: "compares the same Tracked Time …" (US-07-01-api AC-2) and "gives each Planned value and
  null shares …" (AC-3). The no-plan bodies stay if the insights sit inside the version.
- **No `oneOf` or discriminator exists** in the api's DTOs or in the OpenAPI test (Q1).
- The module map row of `analytics` says "US-07-03-api extends it"; it is rewritten at acceptance.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where do the insights sit? | One list per version, from that version's Goals and Planned values | AC-5; AD-AC-41; decision 23 |
| R2 | No confirmed plan, or a plan and nothing to say? | Without a plan the versions are `null`, so there is no list. With a plan and no valid insight the list is empty | AC-5; Insights Rule 7; dependency's endpoint |
| R3 | Does a Focus Goal with 0 minutes in a week with tracked time get a deviation insight? | Yes, when its Planned is at least 10: its Actual is 0, a real value. "With actual data" in Rule 4 is about the week, not the Goal | BR-025; decision 27; AC-3 |
| R4 | Can Missing Activity come with another insight? | With Underallocated Plan only; Unplanned Attention and deviations need tracked time | AC-1; Insights Rules 2, 7 |
| R5 | Is a 100% plan with an inactive Goal underallocated? | No. Needs Review has that second reason, this insight has not | AD-AC-37; epic §4 Underallocation |
| R6 | Do Completed or archived Focus Goals get deviation insights? | Yes, every Goal of the version is judged alike | Insights Rule 4 ("Goals in selected snapshot") |
| R7 | Does the period or the finalization change the rules? | No: the same rules for the current, an open and a finalized previous week | Insights Rules (no such condition); AD-11 |
| R8 | A deviation of 9.96 pp is displayed as 10.0 pp: is it an insight? | No, the unrounded value decides | BR-027; §10 case 11 |
| R9 | Who gives the Goal's name, the recorded time and the texts? | The same version already has `goals[].name`, `goals[].minutes` and `unplannedMinutes`; texts, rounding, "<0.1%" and links are the web's | D-07-01 item 1; story Notes; dependency's endpoint |
| R10 | How does "the next read has new ones" hold (AC-5)? | Nothing is stored; each read derives them, and the answer is `no-store` | `GetDashboard`; AD-AC-42 |
| R11 | New errors, `403` or `404`? | None: no ID is accepted, the Workspace comes from the principal | dependency's spec → Authorization |

## Questions for the human

### Q1 [response] — not blocking

- **Question:** The four kinds carry different values: Missing Activity none, Underallocated Plan
  the unallocated share, Unplanned Attention its share, a deviation the Goal, Planned, Actual and
  the signed deviation. Is an insight (a) one of four shapes told apart by its kind, each with only
  its own values, or (b) one shape with the kind and every value nullable?
- **Why it matters:** it is the contract US-07-05-web reads. With (b) the types allow combinations
  that cannot occur, such as a deviation without a Goal. With (a) the api describes a union in
  OpenAPI for the first time, and the generated client must keep it.
- **Recommended:** (a). It follows the choice made in Q1 of US-07-01-api, where one field was taken
  over flags that allow an impossible combination, and the web can choose the text by kind without
  null checks. Names are chosen in the spec.

## Needs an ADR

None.

## Drift

None.
