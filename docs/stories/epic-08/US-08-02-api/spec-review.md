---
artifact_type: specification_review
story: US-08-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-25T20:59:35Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-02-api/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-02-api/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-02-api — Specification review

## Verdict

PASS — both findings of version 1 are resolved in spec v2, and the revision opened no new one.

## Findings

None open. Findings of version 1:

| # | Severity | Area | Spec location | Finding | State |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking | Tests | Errors, precedence; Tests, row E4 | No row could observe that the guard answers before the DTO | resolved: row "E4: before E1" sends no token and an invalid token, each with `week` = `tomorrow`, and expects `401 session_invalid`, not `400` |
| F2 | non-blocking | Design | Response DTO, `unplannedGoals` | The tie rule was missing | resolved: "ties by Goal ID", as `mostMinutesFirst` in `analytics/domain/week-attention.ts` orders both lists |

## Checked

- **Coverage:** OK. Every story AC, D-08-11, D-08-12 and every Spec-checklist item is in the spec.
- **Testability:** OK. Each AC is observable alone; refusals and missing data have their own AC.
- **Tests:** OK. The guard-before-DTO half of the precedence is observed by row E4; the DTO-before-use-case half is observed by the exact `fieldErrors` of the E1–E3
  wiring row. The named tests in `session-guard.e2e-spec.ts`, `get-dashboard.spec.ts` and
  `dashboard.spec.ts` exist and assert what the rows say.
- **Context:** OK. Compared with their sources: BR-018, BR-024, BR-025, BR-027, BR-028, FR-040,
  FR-041, D60, D61, EPIC-08 §4, §5.1, §11, §12, WR-AC-47, WR-AC-48, ADR-014 and D-08-02, 05, 10, 11,
  12. The quotes are faithful, and the text next to them binds other stories only (D76:
  US-08-04-api; progress boundaries: US-08-03-api).
- **Faithfulness:** OK. Nothing added without a source, no rule contradicted.
- **Boundaries:** OK. Exporting `deviationOf` and the response parts through `analytics/contracts`
  follows `weeks/contracts` and `projects/contracts`; `AnalyticsModule` already exports
  `WeekAttention`; `reflections` → `analytics` makes no cycle.
- **Reviewable week, read against `pastWeeksOf`:** OK. The comparison of `weekStart` is right for the
  first week, the latest past week, the current and a future week, a week before the first,
  `0001-01-01` and `9999-12-20`. `IsMonday` with `IsCalendarDate` gives one code per malformed value.
- **Data access:** OK. A fixed number of reads, no lock or write, status before minutes.
- **Security:** OK. Session guard, Workspace from the principal, isolation tested, nothing logged.
- **Contract:** OK. No web form mirrors a rule, so no shared vectors.
- **Design (web), Ops:** not applicable.
- **Conventions:** OK. ADR-006, 008, 011, 014 and 017 followed; none invented.
- **Size and quality:** OK. One read, no speculative option or layer.
- **Risk:** OK. `high`, as D-08-01 item 3 requires for a story over several modules.
