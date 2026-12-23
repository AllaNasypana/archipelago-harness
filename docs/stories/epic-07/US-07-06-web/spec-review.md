---
artifact_type: specification_review
story: US-07-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T19:39:02Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-06-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-05-web/spec.md, version: 1 }
---

# US-07-06-web — Specification review

## Verdict

PASS — F3, the one blocking finding, is resolved in spec v2 and its fix broke nothing next to it. F1
and F2 are non-blocking and unchanged: the human chooses.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Performance | The next step; AC-6 | Without time and without an eligible Goal the reads run one after another: Dashboard, eligible Goals, Projects, "any Goal". A new user with a Project and no Goal waits for all four before the skeleton ends. The number is fixed and follows R6, so no rule is broken | Options: (a) keep it, the fewest requests in every state; (b) start the Projects and "any Goal" reads together at 0 min, one step shorter for that user, one needless request when there is no Active Project. (b) changes AC-6 and its Tests row. Recommended: (a) |
| F2 | non-blocking | Strings | `empty.noActiveGoals.text`, uk | «Створіть ціль, відкрийте її знову або відновіть» reads as if the Goal just created is the one to reopen; the `en` text means another, existing Goal. The text is the approved mockup's | Options: (a) keep the mockup's text; (b) word it as the delivered `contributions.list.noGoal.text` does: «Створіть ціль або відкрийте чи відновіть наявну, щоб спланувати тиждень.» Recommended: (b) |
| F3 | resolved (was blocking) | Design | Design, actions of the comparison block | The repeated flex set is gone: the step's link, then a `p` with `mt-4` that holds the Contributions link, as in the mockup (`dashboard.js` → `comparison`). `StateBlock` centres its action through `.state-block`, and `icon-link` is the shared class, so "no new class" is correct | — |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK. Story AC-1…5; D-07-04, C1…C4, A1, A2; every Spec-checklist item. C1 has its own AC-6 |
| Testability | OK. Each state of the UI table has one block and named links; failures have their own AC |
| Tests | OK. Every next-step row, UI state, failure and "no read" case has a row that can observe it. The existing tests named exist and assert what the rows say (`gate/index.spec.tsx`, the three `require-…` specs) |
| Context | OK. Compared with their sources: BR-009, BR-011, BR-014, BR-022, BR-025, FR-007, FR-038, NFR-007, D57, D58; EPIC-07 decisions 11, 17, 20, §5 states and CTA correction, AD-07, AD-AC-05, 24…29, 49…52, §11; EPIC-01 ONB-06, ONB-07, ONB-AC-25…28, UI-18; D-01-02, D-07-03, D-07-04, D-07-06; README → EPIC-07. No quote misstates its source; no missing binding rule found beside them |
| Faithfulness | OK. Create Weekly Plan only with an eligible Goal follows the CTA correction over the §5 table (context → Drift). `requireHasAnyGoal` in place of the Goal counts gives the answer D-07-03 asks for |
| Boundaries | OK. Server-only reads through `index.ts`; no import cycle: `goals` and `projects` do not import `analytics`. File roles follow §8; eligibility stays with the api |
| Security | OK. No new route, cookie or log; each helper redirects an ended session itself |
| Contract | OK. All reads, helpers and labels exist with the shapes stated; the four new exports exist in their features and are not exported today |
| Design (web) | OK. All six mockup states, plus the undrawn ones named as such; `en` and `uk` for every key; plural categories match ADR-020; `withoutTime` has no other use; the block tone is the mockup's default. F3 resolved; F2 |
| Conventions | None invented. §9: F3 resolved; the Empty Dashboard's action set has no twin in `src/` |
| Size and quality | OK. One feature, no speculative option. F1 |
| Risk | OK. `normal`: no migration, session or authorization change |
