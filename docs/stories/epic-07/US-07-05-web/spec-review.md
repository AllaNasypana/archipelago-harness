---
artifact_type: specification_review
story: US-07-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:47:30Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
---

# US-07-05-web — Specification review

## Verdict

PASS — every story AC, clarification decision and checklist item is specified and has a test that can
observe it; two points are left to the owner's judgement.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Performance | BFF and data → Eligible Goals | `DashboardGate` awaits the eligible Goals read before it renders anything. In a current week without time the cards, the comparison and Focus Goals stay a skeleton for an optional link, and `listEligibleGoals` follows every page (up to 5 s each) to answer one yes/no. The spec states the reason (the link never appears late) and D-07-03 names this read, so this is a choice, not a defect | Options: (a) keep it, the simplest, few Goals per user today; (b) a nested `<Suspense>` around the link or the section, so that only this part waits (pattern 06), the link then appearing later |
| F2 | non-blocking | Tests | Tests, text under the table | ADR-021 decision 2 asks for the 320 px check in each UI state the spec lists. Missing Activity without its link is waived as "the measured state minus the link", although a browser check could make it (complete the Goal after planning). The risk is very low: the same text in the same item is measured. The waivers for the Previous Week with a plan and for the Load error hold: neither can be made in a browser check | Accept the waiver, or PLANNING adds the state to the 320 px row |

## Checked

- **Coverage:** OK. Story AC-1…AC-4 are spec AC-1…AC-4; AC-5 (no eligible Goal, failed read) and AC-6
  (skeleton) come from R2–R4 and D-07-06. C1, C2, A1 and all Spec checklist items are present.
- **Testability:** OK. The failure, empty and past-week cases have their own AC or clause.
- **Tests:** F2. The two existing tests cited exist and assert what their rows say
  (`require-eligible-goals.spec.ts`, session redirect; `no-horizontal-scroll.browser-spec.ts`, Dashboard
  loading). The sample data of `dashboardData` gives the insights the 320 px row expects (Original
  −10 and +10; Current Unplanned 50% and −50); the plan under 100% needs the option named in Open
  points. The deferred Load error row is in `US-07-01-web/tests.md`.
- **Context:** OK. Compared with their sources: BR-024…BR-027, BR-032, FR-034, FR-037, FR-038, epic §2,
  §5 (states, CTA correction, Insights Rules), AD-AC-04…51, D-07-01, 03, 06, 08, ADR-021 decision,
  design README → EPIC-07. The quotes match. README's "Δ is coloured by its sign" is not in the
  packet; it does not bind here: the approved mockup prints the insight's deviation as plain text in
  the muted sentence, as the spec does.
- **Faithfulness:** OK. The web applies no threshold, order or cap; texts, icons and tones are those of
  `dashboard.js` → `insights`, the past-week texts those of C1. Departures from the mockup are listed
  with their rule.
- **Boundaries:** OK. Server Components, mapping in `utils/`, the shape check in `lib/api`, other
  features through their `index.ts`; neither `focus` nor `contributions` imports `analytics`.
- **Security:** OK. No new route, cookie or mutation; both reads are server-side with the session's
  token; an ended session redirects through the existing helper; nothing is logged.
- **Contract:** OK. The four kinds and their fields equal the dependency's Response DTO and the four
  generated types, as does the display order. No input, so no vector set.
- **Design (web):** OK. All UI states, Tab order, 320 px, `en` and `uk` for every key; the reused labels
  exist. `.icon-circle` follows pattern 09 (second use of a set inline in `summary-card.tsx`).
- **Conventions:** OK. No project-wide convention is invented; ADR-019 and ADR-020 are followed.
- **Size and quality:** OK. One section on one page; no speculative option. F1 is the one trade-off.
- **Risk:** OK. `normal`: no session or token change, no migration, no authorization rule.

## For the human

- F1 and F2 need no change to pass; name them at the approval if you want (b) or the extra check.
- With an underallocated plan the page shows two Edit Plan links to the same place, in the header and
  in the insight; this follows from AC-4 and C2.
