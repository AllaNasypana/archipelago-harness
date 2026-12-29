---
artifact_type: specification_review
story: US-08-11-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T10:52:26Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-11-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-11-web — Specification review

## Verdict

PASS — F1 is resolved in `spec.md` v2, and no blocking finding is left. F2 and F3 are for the human to decide.

## Previous blocking findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | Tests, "AC-3: read-only time" now names `gives the row of %s neither Edit nor Delete, only its badge (AC-1)`, row `a finalized week`. The test exists in `goal-contribution-table.spec.tsx`, renders the table with both the Edit and the Delete owner on, and expects no button and one badge |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Design | Design → Link, Wrapper | From `sm` the two links stand side by side and do not wrap, so they take the width of the title. Measured in Chromium on the approved mockup, whose header classes the spec takes over: in `uk` at 768 px with the sidebar open, 102 px are left and the title breaks inside its words ("Дашбор / д / узгодже / ності"). In `en` at 768 px 191 px are left and it breaks between words. At 640 px (no sidebar) and from 900 px `uk` has at least 230 px. There is no horizontal scroll, so no planned check shows it. The classes come from R1, which the owner confirmed (C2), so the spec writer cannot change them alone. | For the human: (a) accept it, as drawn in the mockup; or (b) keep the two links one under the other up to a wider breakpoint (e.g. `lg`), with a browser check in `uk` at 768 px. |
| F3 | non-blocking | Faithfulness | AC-3; UI states, "Offline" | AC-3 adds "the browser is online", which story AC-3 and C1 do not say. When the answer of the finalization arrives offline, Back may show Not finalized with Review Week until the connection returns. The code bears this out (`useFinalizeWeek` skips the refresh offline; `usePageReread` refreshes on `online`), and it follows the binding rule of web-patterns §13 (D-06-40). The old link does no harm, as in Q1. | For the human: (a) accept this second exception beside the one of Q1; or (b) ask for a correct Dashboard in this case too, which needs a change outside `analytics` and so reopens C1. |

## Checked

- **Coverage:** OK. Story AC-1…AC-3, C1, C2 and every Spec-checklist item are present; AC-4 comes from R7.
- **Testability:** OK. The UI states table covers each status with and without a plan, and both kinds of failed read.
- **Tests:** OK. Every AC and state has a row at a level that can observe it. The existing tests named
  exist and assert what the rows say: `goal-contribution-table.spec.tsx`, `page.spec.tsx`, `use-page-reread.spec.tsx`, `week-snapshot.spec.ts`,
  `week-tab-gate/index.spec.tsx`, `no-horizontal-scroll.browser-spec.ts`, `messages.spec.ts`. No BFF route returns
  `reviewVersion`, as Open points says. The state of Q1 is not tested, as the clarification says.
- **Context:** OK. Opened at the source: FR-034, FR-038, FR-040, BR-020, BR-028, D69; EPIC-07 §5, decision 28, AD-14,
  AD-AC-09, 32, 34, 53; EPIC-08 §4, §11, §12, WR-AC-06, 34, 39, 40; D-07-02, D-08-03, D-08-06, D-08-10; ADR-021;
  README → EPIC-07 plan link, EPIC-08 links. The quotes match, and no binding rule is missing.
- **Faithfulness:** F3. Nothing is added without a source.
- **Boundaries:** OK. The gate reads through the one `requireDashboard` of the render; `reflectionWeekHref` is reused
  through `index.ts`; no feature that `reflections` imports reaches `analytics`, so there is no cycle. File roles (§8)
  and the `PeriodBoundary` around both gates (§6) hold.
- **Security:** OK. No new read, route, cookie or log; NestJS stays the authority for the locks.
- **Contract:** OK. `weekStart` and the three values of `finalization` are in the delivered read. No form, no vectors.
- **Design (web):** F2. Place, icon, variant and both texts match `dashboard.js`. `empty:hidden` on the only child of the
  header's action slot removes its gap, as in `goal-details.tsx`. The width classes
  shared with View Plan are three layout utilities, below the four that `pattern-check.mjs` counts as a set (§9).
- **Ops:** not applicable.
- **Conventions:** OK. None invented.
- **Size and quality:** OK. One new component and one export; no speculative option.
- **Risk:** OK. `normal`, as D-08-01 item 3 sets for web stories.
