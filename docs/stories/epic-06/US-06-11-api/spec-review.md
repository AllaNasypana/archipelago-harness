---
artifact_type: specification_review
story: US-06-11-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-16T10:39:21Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-11-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-11-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-11-api/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-11-api — Specification review

## Verdict

PASS — spec v2 fixes the four blocking findings of v1 (F1–F4) without breaking the text next to
them; two non-blocking points remain for the human.

## Previous findings

| #   | Status   | Evidence in spec v2                                                                                                                                                                                                                                                       |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | AC-1 states live name and state on every Goal row kind; int `get-week-attention` case: archived planned, Completed unplanned, archived-Project and renamed Goals with minutes → counted, each row kind asserted. The cited fixtures exist (`list-weekly-plan-versions.int-spec.ts` lines 239, 303). |
| F2  | resolved | AC-2 fixes position order (dropped Goal after members) and `current.version` unchanged by an order-only save; int case adds the order-only `SavePlanChanges` after v2 and asserts both. `findVersions` orders by `pos.position` (`prisma-weekly-plan-repository.ts` l.34), so the claim holds. |
| F3  | resolved | AC-4: minutes `0`; `focus`, `unplanned`, every `actual` `null`, never `0`.                                                                                                                                                                                       |
| F4  | resolved | Top-level `goals` order stated once in AC-1 for every case; int no-plan case asserts it with a tie on minutes; `unplannedGoals` order in AC-2.                                                                                                                         |
| F5  | open, non-blocking | Kept; candidate pattern line under Open points.                                                                                                                                                                                                                    |
| F6  | closed   | Not taken; the zone of a past week is covered by `weeks/infrastructure/week-of.int-spec.ts` l.46 (BR-018), and the read takes it from `weekOf`. Accepted.                                                                                                                 |

## Findings

| #   | Severity     | Area       | Spec location                    | Finding                                                                                                                                                         | Fix                                                                                                                |
| --- | ------------ | ---------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| F5  | non-blocking | Boundaries | New contracts, `weeks` row; Open points | `IsMonday` / `LAST_WEEK_START` move to `weeks/contracts`; two `focus` DTO imports change. Sound (ADR-014 contract row), but EPIC-07/08 week reads will follow it. | Owner decides at HUMAN_ACCEPTANCE whether to promote the pattern 07 line ("a week path param uses `IsMonday` from `weeks/contracts`"). |

## Checked

- Coverage: story AC-1…5 → spec AC-1…7; Q1–Q5, C1–C4, A1 and every Spec-checklist item present, now each with a test (F1, F2, F4 resolved).
- Testability: every AC observable and testable alone; error and edge cases (`400`, `401`, tracked 0, no plan, one version, Original only, order-only save, tie on minutes) each have a case.
- Context: every Sources quote met or named Out of scope. Re-verified at source: BR-024, BR-025 (BRD l.264, l.268), WF-AC-36, WF-AC-39 (EPIC-06 l.249, l.252) — exact; v1 also checked BR-026, FR-033, EPIC-07 decisions 16–19. No context gap.
- Faithfulness: v2 additions (row-kind live state, order in every case) rest on C1, R8, A1, D-06-11, D-06-16, D-06-20; nothing contradicts BR-024…026.
- Boundaries: `analytics` reads only other modules' `contracts/`; new contracts are application services; no cycle; no Prisma type in DTOs; no write; `app` schema — F5.
- Security: `SessionGuard`, `CallerWorkspace.of`, every read by `workspace_id`; another Workspace is "no data" (ADR-011) with int and e2e cases; no logging.
- Contract: no web form mirrors a rule, no vectors (ADR-004); OpenAPI nullable `allOf` form and drift check listed.
- Conventions: none invented; module per D-06-23; ADR-006, 008, 011, 014, 017 followed.
- Size and quality: one read, one contract, two small contracts; nothing speculative.
- Risk: `high` in story and spec, as D-06-01 item 4.
