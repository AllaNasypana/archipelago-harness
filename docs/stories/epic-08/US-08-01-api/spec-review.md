---
artifact_type: specification_review
story: US-08-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-25T19:43:13Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-08/US-08-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-01-api — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved, and version 2 of the spec raises no new
one. Two non-blocking findings stay for the owner and for PLANNING.

## Previous blocking findings

| # | State | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | Tests, "Persistence: fixed number of reads": the Workspace, the history, the `Clock` and the week rows once each for a page of several weeks; no week-row read for an empty page. The real `WeekCalendar` and `WeekStatus` run over counting fakes, so a page built with one `relativeWeek` call per week fails. `test/support/week-use-case-fakes.ts` already builds the real calendar this way |
| F2 | resolved | Tests, "AC-1: `limit` reaches the use case" (e2e): `limit=2` gives exactly two weeks and a cursor, and the cursor gives the next ones. A controller that always passes 25 fails |
| F3 | resolved | Tests, the AC-6 query DTO row: the cursors of `0001-01-01` and `9999-12-27` pass. A parser bounded by `LAST_WEEK_START` fails |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Conventions | Open points, "At acceptance" | Pattern 01 says a read that shows whether a week is finalized calls `WeekStatus.finalizedOf`; this story adds `finalizedAtOf` for the reads that also need the time. The spec now leaves the text to the owner | For the owner at acceptance: extend the pattern 01 line, or leave it because only `reflections` needs the time |
| F5 | non-blocking | Size and quality | Contracts and modules; Open points | The new repository read has the filter of `finalizedAmong` and returns one more column (AGENTS.md §5.2, no second copy of a helper). The spec now hands the choice to PLANNING | For PLANNING: one repository read that returns the time, with `finalizedOf` answering from it and its contract unchanged; or two reads, with the reason |

## Checked

- **Coverage:** OK. Story AC-1…AC-5, C1, C2, D-08-10 and every Spec-checklist item are in the spec.
- **Testability:** OK. Each AC is observable; the empty list, the exact fit, the end of the first week
  and the cursors outside the range are stated.
- **Tests:** OK. Every AC and Errors row has a row whose level can observe it, and a case listed at two
  levels has a different guarantee at each. The `session_expired` test the spec names exists in
  `test/session-guard.e2e-spec.ts` and asserts that code.
- **Context:** OK, no `context_gap`. All 120 quoted lines were compared again with their files by
  script, whitespace aside: none differs. Read again at the source: BR-028, FR-040, D-08-10, the
  Decisions of ADR-011 and ADR-013. The third criterion of FR-040 (an invalid `week`, D60) is not
  quoted, but it binds US-08-02-api, and the spec names it Out of scope.
- **Faithfulness:** OK. `firstWeekEnd` beside the ADR-013 envelope is C1, the page of 25 is the design
  README's; nothing else is added.
- **Boundaries:** OK. `reflections` crosses only `contracts/`; `weeks` keeps the calendar and the
  finalized state; no `Temporal` or Prisma type leaves its layer.
- **Security:** OK. `SessionGuard`, the Workspace from the principal, no ID accepted, a
  second-Workspace test, no log call. The reason why the ADR-011 "empty list" and `403` tests do not
  apply holds: every Workspace has its own calendar weeks and nothing is read by ID.
- **Contract:** OK. No web form mirrors a rule of this story, so no shared vectors; the OpenAPI
  document and the regenerated client are covered.
- **Design (web), Ops:** not applicable.
- **Conventions:** OK. Errors, dates, cursor and `limit` follow ADR-006, ADR-008, ADR-013 and patterns
  07 and 10; no new project-wide convention. F4 is a follow-up.
- **Size and quality:** OK. One endpoint, no table, no speculative layer; F5 is an option.
- **Risk:** OK. `high`: the story spans `reflections` and `weeks` (D-08-01 item 3).
