---
artifact_type: specification_review
story: US-06-18-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-16T12:27:41Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-18-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-18-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-18-api — Spec review

## Verdict

PASS — every story AC, C1 and the clarification's Spec checklist are covered by testable ACs and
named tests; the design keeps date arithmetic in `weeks` and the read otherwise unchanged. Two
non-blocking points for the human.

## Findings

| #   | Severity     | Area       | Spec location                     | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Fix                                                                                                                  |
| --- | ------------ | ---------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Contract   | Tests → `openapi.e2e-spec.ts` row | The row calls only `lastPlannableWeekEnd` "required" and the neighbours "nullable date strings". The DTO section (`@ApiProperty`, not `ApiPropertyOptional`) and AC-4 ("exactly eleven fields") imply all eleven are in `required`, so the generated type is `previousWeekStart: string \| null` (always present). The existing test asserts the exact sorted `required` list, so a wrong extension would fail against the code, but US-06-19-web pins this shape. | Optionally state in the row that `required` lists all eleven names and the two neighbours carry `nullable: true`.    |
| F2  | non-blocking | Boundaries | Domain rules → `weeks` / `focus`  | `FIRST_WEEK_START` is placed in `weeks/presentation/monday.validator.ts`, which never uses it (the lower bound comes from `isCalendarDate`, years 0001–9999); and the null-at-the-bound rule is a `focus/domain` function fed with `weeks` constants. Both work and follow the `LAST_WEEK_START` precedent; an alternative is one `weeks` contract operation that returns a neighbour or `null`.                                                                   | Human's choice: keep as specified (smaller change), or move the bound check into `weeks`. No change needed for PASS. |

## Checked

- Coverage: OK — story AC-1 → spec AC-1/AC-2; AC-2 → AC-3; AC-3 → AC-4; C1 (nullable, null only at `0001-01-01` / `9999-12-20`) → AC-2; every Spec-checklist line (edge weeks and the Mondays just inside, `FakeClock` move, exact keys extended, OpenAPI + client) is in an AC or the Tests table.
- Testability: OK — each AC names concrete values; edges have their own AC (AC-2) and unit + e2e cases; R3 extension of the eight-key tests is explicit (unit line 38, e2e `KEYS` line 12, openapi `required` list confirmed in code).
- Context: OK — every quote met or named Out of scope (BR-018, epic §3/§4.4/§7/§8, ADR-008, ADR-011 by AC-4). Verified against sources: D-06-24 (`decisions.md:325`), D-06-08 (`decisions.md:129`), BR-020 D40 (BRD:246, D40 at :1210), ADR-014 → Web (ADR-014:97) — quotes match, nothing next to them binds the story further.
- Faithfulness: OK — three fields as named by the owner (D-06-24); nothing beyond story ACs and C1.
- Boundaries: OK (F2 non-blocking) — `focus` gets dates only from `WeekCalendar.weekAfter` (exists, `week-calendar.ts`) and a new `WeekCalendar.weekEndOf` delegating to domain `weekEndOf` (exists, throws `RangeError` on a non-Monday as stated); `Temporal` stays in `weeks/domain` (ADR-017); `focus/domain` imports no `weeks` file; within ADR-014 Ownership per D-06-08. `weekAfter('0001-01-01', -1)` gives `0000-12-25` (Temporal range), so the string compare is sound.
- Security: OK — `SessionGuard`, Workspace from session only (ADR-011), no new error, no log line.
- Contract: OK (F1) — no request field, no shared vectors (ADR-004); OpenAPI and generated client regenerated via `openapi:generate` (script exists).
- Conventions: OK — no new project-wide convention; ADR-006 calendar-date strings.
- Size and quality: OK — one read extended, one calendar operation, one constant; no copied rule text or code.
- Risk: OK — `normal`, as story and the dependency read.
