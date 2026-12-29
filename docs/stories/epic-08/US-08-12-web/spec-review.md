---
artifact_type: specification_review
story: US-08-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T13:21:23Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-12-web/story.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-web/spec.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-12-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-12-web — Specification review

## Verdict

PASS — the spec covers the story and C1, takes the one new fact from the delivered api field, and its
claims about the code hold; no blocking finding.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Design | Design, Look; Accessibility | The `link` utility at `text-sm` gives a line about 20 px high; web-patterns §9a asks for targets of at least 24×24 px. The spec does not mention it. The delivered text links have the same height (the `icon-link` of `goal-banner.tsx`, "Go to the current week"), and no other target is next to this one, so the spacing exception of WCAG 2.5.8 appears to apply | A choice, not a defect of this story alone: keep the shared look (recommended), or raise the height of text links for the whole product in a separate story |
| F2 | non-blocking | Coverage | UI states, last row | Back before the server answered the finalization may show the old banner with its link. The spec takes this as accepted from US-08-11-web C1, where the human was asked about the Dashboard only; this story's clarification does not decide it (`context.md` R11 carries it over) | The human confirms it at `HUMAN_SPEC_APPROVAL`. Recommended: accept; the mechanism is the same and the old link opens the week, shown as finalized |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK. Story AC-1 → AC-1; AC-2 → AC-2; C1 → AC-2, UI states, Strings; every Spec-checklist item (R1–R10) is placed; R11 is F2 |
| Testability | OK. The malformed answer has its own AC-3. AC-2 is bound to a read of the week, so it does not contradict the stale Back of F2 |
| Tests | OK. Each AC and stated state has a row or a named existing test. All named tests exist and assert what the spec says (`week-banner-gate`, `week-tab-gate`, `week-badge-gate`, `require-week-view`, `weekly-focus/page`, `reflection-week-href`). Back before the server answered is a tolerated race ("may show"), not a required behaviour, so it needs no row. The 320 px row covers the three past-week banners; current, loading and failed states show no banner and this story does not change them |
| Context | OK. Opened in the sources: BR-028, FR-032, FR-040, D61, D69, WR-AC-06, WR-AC-48, EPIC-08 §4 and §11 EPIC-06, WF-09, WF-AC-27, WF-AC-31, EPIC-06 §7 screen 14, README Messages, Past weeks and Links from the earlier epics, D-08-06 item 6. The quotes match, and no binding rule beside them is missing. Every quote is met or named Out of scope |
| Faithfulness | OK. The condition is `past`, `reviewable`, not `finalized`; nothing is added beyond the story |
| Boundaries | OK. The web derives no week and no first week of use (ADR-014). `reflectionWeekHref` is exported by `reflections/index.ts`; no import from `reflections`, `contributions`, `auth`, `i18n` or `goals` leads to `focus`, so there is no cycle. File roles follow §8 |
| Security | OK. No new request, BFF route, cookie or log line; authorization stays in the api |
| Contract | OK. `reviewable` is a required boolean in US-08-12-api and in the generated client; no input rule, so no vector set |
| Design | OK except F1. Label and place match `weekly-focus.js`; the "Go to Reflection" of the mockup note is resolved. Both locales are given. Contrast recalculated: 4.69:1 and 8.49:1; neither pair is in `theme.spec.ts` yet. The keyboard path matches the order of `PageHeader`, the banner and `WeekTabs` |
| Conventions | OK. None invented |
| Size and quality | OK. Four files besides tests, one string, no new component |
| Risk | OK. `normal`: no session, authorization, migration or cross-module change |

Not run: the behaviour of Back after a finalization was judged from the code and the delivered Dashboard
check of US-08-11-web (same `router.refresh()`); the spec's own browser check has to prove it here.
