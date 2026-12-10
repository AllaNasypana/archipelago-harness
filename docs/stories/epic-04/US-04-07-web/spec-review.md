---
artifact_type: specification_review
story: US-04-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T18:01:49Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-04/US-04-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-07-web — Spec review

## Verdict

PASS. Every story AC and clarification decision (C1–C5, A1) is in the spec and can be tested.
Every api call, field and code exists in US-04-07-api and the generated client. The design
follows patterns 03, 05, 07, 08, 10a and 11. The findings below are for the plan and do not
block.

## Findings

| #   | Severity     | Area         | Spec location                       | Finding                                                                                                                 | Fix                                                                                                |
| --- | ------------ | ------------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Boundaries   | Components → `ContributionEditGate` | The gate awaits `requireToday` before it renders `ContributionList`, so the rows wait for the today read (a waterfall). | The plan makes the two reads overlap (`preloadToday()` in the layout, or a promise from the gate). |
| F2  | non-blocking | Testability  | AC-4 vs BFF and data `onSettled`    | AC-4 says "every failure invalidates", but `onSettled` skips an ended session.                                          | The session-ended test asserts no invalidation, as in Add.                                         |
| F3  | non-blocking | Testability  | AC-6                                | One AC covers FR-050 D35, Cancel, FR-051 (including D37) and C5 focus.                                                  | The plan gives each behaviour its own test row.                                                    |
| F4  | non-blocking | Coverage     | Out of scope → `project.id`         | The spec drops the checklist's `project.id` because no AC uses it (AGENTS.md §5). Justified.                            | None.                                                                                              |
| F5  | non-blocking | Context      | context.md → D-04-30                | The quote leaves out the edit-racing-a-delete sentence. Harmless here: `contribution_not_found` is the banner (C2).     | US-04-13-web quotes the whole decision.                                                            |
| F6  | non-blocking | Faithfulness | Pattern 07 `stale_write`            | No reload keyed by `version`. C2 and A1 defer it to US-04-13-web, and the spec names the deferral.                      | A test shows that a second Save sends the same `version` (A1).                                     |

## Checked

- Coverage: OK. Story AC-1…AC-5 map to spec AC-1…AC-7 (the story's AC-5 is split into spec AC-6 and AC-7, and session end is spec AC-5). C1–C5 and A1 are all present. F4 is a justified departure from a checklist item.
- Testability: OK. Each AC can be observed. Prefill vectors (150, 120, 5) and every code → message pair are stated. F2 and F3 are for the plan.
- Context: OK. Every Sources quote is met or named Out of scope (cross-week line, stale reload, "No longer editable", deleted-entry toast, day-total warning, Restore). F5.
- Faithfulness: OK. "No Edit when today is unreadable" follows from D-04-16 and the precedent of Add. The departures from the mockup (a `<button>` instead of `<a role="button">`, the `saveFailed` text) are backed by pattern 9a and C3. F6.
- Boundaries: OK. The BFF `PATCH` follows `app/api/goals/[id]/route.ts`: `withSameOrigin`, a rebuilt body, `sessionFailureResponse` and `getLiveAccessToken`. There is one mapping place in `lib/api`, no business rule in the web, a Zod mirror only, and the file roles of pattern 08. The second `FormDialog` owner renders as a sibling, so the list's Add triggers keep Add's context (pattern 03, C4). F1.
- Security: OK. No new cookie or session state. Same-origin applies to the mutating handler. The body is rebuilt, so `goalId` and `requestId` are never forwarded. No logging.
- Contract: OK. `PATCH /api/v1/contributions/:id` (`updateContribution`), the body `{date, durationMinutes, note, version}`, the `200` `ContributionResponseDto`, and the codes 400/401/403/404/409/422 all match US-04-07-api and `types.gen.ts`. `ContributionListItemDto` carries `version`, `goal.archived` and `project.archived`. No new vector set: the api spec adds none, and `contributionVectors` still applies.
- Design (web): OK. Mockup 10 states (Default, Completed goal, Finalized target week, Goal not active, Saving, Server error, Unsaved). The accessible name matches `contributions.js` (`{duration}, {date}, {goal}`). Form dialog, Edit, Refused dates and Foundations corrections are covered. Four new keys, each with `en` and `uk`.
- Conventions: OK. ADR-008/012/014/016/019/020 are used as decided. Nothing new is invented.
- Size and quality: OK. One layer and one dialog. The shared `FormDialog` change (an optional external state) is the minimum the C4 owner needs.
- Risk: OK. `normal`, the same as the story. No new session, cookie or authorization path.

Packet check (sources opened): BRD FR-024, epic CON-AC-18…26 and CON-AC-32, decisions D-04-27 and D-04-30, design README → EPIC-04 Edit, Form dialog and Refused dates. The quotes match their sources, and no adjacent rule binds the story beyond F5.
