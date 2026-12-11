---
artifact_type: specification_review
story: US-04-07-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-10T17:01:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-07-api/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-07-api/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
verdict: PASS
---

# US-04-07-api — Specification review

## Verdict

PASS. Spec v2 resolves both blocking findings of v1. The conditional write is now guarded by the date whose week was locked, and the generated client is committed by this story. No new blocking issue was found.

## Previous findings (v1)

| #   | Severity     | Status   | How v2 resolves it                                                                                                                                                        |
| --- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved | New section "Generated client (pattern 07)": the story runs `openapi:generate` and commits `openapi.json` and `src/generated`.                                            |
| F2  | blocking     | resolved | `update` matches `date = expectedDate` (the stored date whose week was locked). A miss takes the re-read path and answers `409 stale_write`. The paragraph was corrected. |
| F3  | non-blocking | resolved | Integration covers a concurrent date move, the made-up-version variant, and `update` with a wrong `expectedDate`.                                                         |
| F4  | non-blocking | resolved | e2e covers a cross-week edit with a finalized source week and one with a finalized destination week.                                                                      |
| F5  | non-blocking | resolved | AC-3 names the `400` cases for `version`, `date` and `:id`.                                                                                                               |
| F6  | non-blocking | resolved | Out of scope now says BR-018 is met through `WeekCalendar`, and that AC-4 covers BR-009 and BR-011.                                                                       |

## Findings

None.

## Checked

- **Coverage:** OK.
  - Story AC-1 to AC-5, both D-04-30 answers (Q1 and Q2) and every Spec-checklist item are in the spec: the route, the body, unknown keys giving `400`, `200` with `version` + 1, the error table in D-04-30 order, the gate with `existing` and both dates, the `'contribution'` resource type, the `toApiError` branch, the repository methods, no migration, and the test levels.
- **Testability:** OK.
  - Each refusal has its own code and AC.
  - The precedence pairs and both concurrency races (a concurrent finalize, and a concurrent delete or move) are planned at the right level, following pattern 03.
- **Context:** OK. I opened these sources and compared them with the packet:
  - BR-015 in the BRD;
  - EPIC-04 §3 Edit;
  - D-04-30 in `decisions.md`;
  - the ADR-012 Contribution `version` line.

  The quotes match their sources, and nothing next to them binds the story. D-04-30 is recorded in the clarification and quoted in the spec, which is acceptable. No `context_gap`.

- **Faithfulness:** OK. Checked against the code:
  - The `ContributionGate.run` order (future date → `assertOpen` → `lockForExisting`) gives D-04-30 and D-04-20 by construction.
  - `lockForExisting` skips the Completed check (BR-014 D24).
  - `date: string | null` reaches the historical check with the pre-creation waiver (R15).
  - Nothing is added beyond R1–R15 and D-04-30.
- **Boundaries:** OK.
  - `goals` and `weeks` are reached only through their contracts, via the gate.
  - No Prisma types appear in the DTOs.
  - The write is raw SQL, as patterns 06 and 01 require for the raw `date` column.
  - The lock order is weeks, then Project and Goal, then the Contribution row, as ADR-014 requires.
  - `updated_at = now()` follows the `prisma-goal-repository` precedent.
- **Security:** OK.
  - The endpoint requires `SessionGuard`.
  - ADR-011 load-then-check runs before any lock, so a foreign Contribution's week is never revealed, with one `warn` from the helper.
  - No Workspace ID is read from the request.
  - The write is scoped by `workspace_id`, `version` and `date`, so neither a finalize nor a concurrent move can make it land in an unlocked week (CON-AC-41).
- **Contract:** OK.
  - The spec reuses the `durationMinutes` and `note` vectors through the Edit DTO test.
  - `date` uses the shared `IsCalendarDate`, and `version` is an api token, so neither needs a new set.
- **Design (web) / Ops:** n/a.
- **Conventions:** OK. The spec uses ADR-005, 006, 008, 011, 012, 014 and 016 and pattern 01 for `version`, and invents no convention.
- **Size and quality:** OK.
  - The story is still small and reuses Create's gate and DTO through `PickType`.
  - There is no speculative option, and no rule text is copied.
- **Risk:** OK. `normal` matches the story and D-04-12, and no `high_when` trigger is newly met.
