---
artifact_type: specification_review
story: US-04-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T11:44:35Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-06-web — Spec review

## Verdict

PASS — every story AC, clarification decision C1–C6 and Spec-checklist item is in the spec as a
testable AC, the BFF call matches US-04-06-api and the generated client, and the range vectors are
correct; two non-blocking points.

## Findings

| #   | Severity     | Area        | Spec location       | Finding                                                                                                                                                                                                                                                                                                                                              | Fix                                                                                                                                                                        |
| --- | ------------ | ----------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | UI states 1–4, AC-5 | A refetch that ends `session_ended` while an earlier total is shown: query status is `error` with `kind: 'session_ended'`, which rule 1 excludes ("a `failed` read") and rule 2 does not reach (data exists), so rule 4 shows the old total. That meets AC-5 ("no Total unavailable") but the order does not say it, so a test writer must infer it. | Plan/tests: state that a `session_ended` error with data falls through to the old total (not busy, not "unavailable") and cover it in `contribution-range-total.spec.tsx`. |
| F2  | non-blocking | Coverage    | Acceptance criteria | Spec AC numbers differ from the story's (story AC-3 → spec AC-4; story AC-4 → spec AC-5, AC-6, AC-7; story AC-2's reversed pair → spec AC-3), with no mapping. Traceability at REVIEW is by content only.                                                                                                                                            | Plan's AC → test matrix: name the story AC next to each spec AC.                                                                                                           |

## Checked

- Coverage: OK. Story AC-1 → spec AC-1 (C3, C4); AC-2 → AC-2 + AC-3 (C2, C5); AC-3 → AC-4 (Edit/Delete out of scope per clarification → Out of scope, R3); AC-4 → AC-5, AC-6, AC-7 (C1, C6). Every Spec-checklist item (route, query key/`enabled`/`keepPreviousData`/`useSessionClearRedirect`, placement and 320 px, nine states, range style with same-month/cross-month/cross-year vectors, five keys, AC-3 test, test mapping) is present. F2.
- Testability: OK. Each state has its own AC or UI-states rule; error, session, first load, refetch, `count: 0`, reversed pair are separate. F1.
- Context: OK. Opened README → EPIC-04 Range and total, decisions D-04-04 and D-04-26, ADR-020 Named styles, epic CON-AC-30/35: quotes match their sources and nothing next to them binds the story beyond the packet. Every Sources quote is met or named Out of scope (FR-049 toast/success, §6 retry, CON-AC-42, ADR-011, D-04-14/BR-018 via the api's week).
- Faithfulness: OK. "Total:" / "Разом:" matches the mockup (`contributions.js` line 266: `t('Total','Разом')}:`); "From <date>" is C2; nothing added beyond story, rules and C1–C6. Placing the line in `(list)/layout.tsx` instead of the filter gate is justified (keeps the observer mounted for `keepPreviousData`, layout.md → Query params, verified) and keeps C3's rules: range from URL or the api's week, route returns only the total, no week → no line.
- Boundaries: OK. Server Component gate + one Client Component + hook/util/request/constants per §8; `lib/api` adapter with `server-only`, `getLiveAccessToken`, timeout, `apiFailure`, never throws (pattern 07); GET returns `bffErrorResponse`, never `sessionFailureResponse`, no `withSameOrigin` (patterns 07, 11); BFF parses with `contributionFiltersSchema` and forwards four keys; no business rule or week computed in web (ADR-014, ADR-017).
- Security: OK. No token to the client; same-origin BFF only; `no-store`; nothing logged.
- Contract: OK. `GET /api/v1/contributions/total`, `GetContributionTotalData`, `ContributionTotalResponseDto` (`from`/`to` nullable, `totalMinutes`, `count`) exist in `packages/api-client`; `limit`/`cursor`/`excludeId` not sent (US-04-06-api AC-5); session codes per AC-6. No new mirrored validation, so no vector set needed.
- Design (web): OK. Mockup states Default, Filtered, Only To, Range error, Empty, Loading mapped; corrections none; markup and `numeric` class exist; dim is a token swap (≥ 4.5:1); `en` + `uk` for all five keys; range vectors re-run on Node 24.22.1 ICU: all 10 outputs equal the spec table.
- Conventions: OK. New `formatCalendarRange` is the ADR-020 named-style extension with fixed vectors; query key per ADR-019/CON-AC-39; no new convention. The pattern 04 "feature prefix" wording is correctly left as a Promote candidate.
- Size and quality: OK. One line, one route, one adapter; no speculative options. The shared reversed-pair `400` helper (Open points) is a minimal touch of the existing route, left to the plan.
- Risk: OK. `normal` in story and spec.

## For the plan

- F1, F2 above.
- Open points to settle: reversed-pair `400` helper home (`features/contributions/server.ts`); the double `200` shape check follows `get-contribution-list-page.ts`.
- Manual check (320 px, `en`/`uk`, Default and Only To, dimmed total on filter change) goes into the matrix and `tests.md` per stage-contract → Manual checks.
