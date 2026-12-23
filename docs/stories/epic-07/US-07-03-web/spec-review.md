---
artifact_type: specification_review
story: US-07-03-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-23T16:56:45Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-web — Specification review

## Verdict

PASS — no blocking finding is left: the missing Tests row (F5) is in v3 and can observe its state. F2 and
F3 stay as optional choices for the human.

## Previous findings

| # | State | Evidence |
| --- | --- | --- |
| F5 (blocking) | resolved | Tests has a component row for "Plan, page read again": Original chosen, a re-read with another Progress, state, week time and all-time value, the four new values shown and no old one. `dashboard-sections.spec.tsx` already re-reads through `DashboardGate` with changed versions, so the level can observe it. The row of existing re-read tests now claims the version choice only |

F1 and F4 were resolved in v2 and v3 does not change their text.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Design | Components, note on `PlanGoalCell` | A hand-written row header repeats the `th`, name link and state badge of `PlanGoalCell` for the same Goals | Choice: (a) as specified, three delivered tables stay untouched; (b) `PlanGoalCell` takes its line under the name from the caller. The spec keeps (a), which is acceptable |
| F3 | non-blocking | Design | Design → "Time lines" | `.data-table-figures` with `group-hover:text-foreground` stands in `actual-cell` and in the Dashboard `comparison-table.tsx`; this story adds two more. `.data-table-meta` holds the same rule in the class (§9) | Choice: keep the modifier, as the spec does, or move it into the class, which also touches `contributions` and `focus` tables |

## Checked

- **Coverage:** OK. Story AC-1…AC-5 are spec AC-1…AC-5; C1, C2 and every Spec-checklist item have a
  place. AC-6 comes from that checklist and D-07-06.
- **Testability:** OK. Each AC is observable; no time, the Previous Week, no plan, loading and the
  failed read are stated.
- **Tests:** OK. Every stated case has a row whose level can observe it. The Tab order without time
  needs no browser row of its own: the rows on section order and on the only link of a row cover it. The browser row reads visible
  values at 320, 640, 768, 1024 and 1280 px and checks the card, which hides its overflow. The existing
  tests cited were found and assert what the rows say: `plan-goal-state.spec.ts`,
  `dashboard-sections.spec.tsx` (three), `dashboard-gate/index.spec.tsx` (two),
  `dashboard-load-error.spec.tsx`, `require-dashboard.spec.ts`, `dashboard.browser-spec.ts`,
  `no-horizontal-scroll.browser-spec.ts` (three; their page check does not see a cut-off column, the new
  row does). The 320 px Load error points to the row deferred in `US-07-01-web/tests.md`. The Previous
  Week with a plan has component tests only, for the reason accepted in US-07-02-web (BR-020).
- **Context:** OK, no gap. Opened again for v3: BRD FR-036, NFR-006, D73, D74; epic §3 (Progress),
  AD-AC-21, 22, 54. Opened for v2: BRD BR-010, BR-011, BR-016, FR-034,
  FR-035, FR-036, NFR-005, NFR-006, NFR-007, D73, D74; epic §3 (Progress), AD-05, AD-12, AD-AC-04, 05,
  07, 18, 21, 22, 54; design README Tables, Badges, Mobile; D-07-06, D-07-08. The quotes match. Epic §2
  and §5 (layout), the other AD-AC and README EPIC-07 were opened for version 1; the packet has not
  changed. BR-010 also has a paragraph on confirmations (D45) that the packet leaves out; it does not
  bind a read-only list.
- **Faithfulness:** OK. AD-05 still lists Planned and Actual; FR-036 and D74 win, and the spec says so.
  The departures from the mockup rest on C1, C2 and R5, or on the delivered comparison (card, paddings).
- **Boundaries:** OK. The web computes no share, sum or week and does not sort. File roles follow §8:
  the section is UI only and sits in the folder of its one importer.
- **Security:** OK. No new route, request, cookie or log; the read stays server-side and `no-store`,
  and only listed fields are returned.
- **Contract:** OK. `priority`, `progress` and `allTimeMinutes` are in the dependency spec and in
  `DashboardFocusGoalResponseDto`, required and never `null`, on Focus rows only. `minutes` is the
  week's time. No mirrored validation, so no vector set. The api refuses an empty plan on confirm and on
  save (`WeeklyPlanGoalsRequestDto`), so the missing empty state is right.
- **Design (web):** F2, F3. Mockups, strings and reused keys were read for version 1; v2 and v3 do not
  change them. The mockup panels and README corrections are used; each value has a place at
  every width; each new key has `en` and `uk`; the reused keys exist with the mockup's words.
- **Ops:** n/a.
- **Conventions:** OK. Durations, percentages and integers go through `features/i18n` (ADR-020); no new
  ADR needed.
- **Size and quality:** OK. One section, three fields on an existing read, no new dependency or token.
- **Risk:** OK. `normal`: web only, no session, authorization or migration change.
