---
artifact_type: specification_review
story: US-06-01-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-15T13:47:55Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-01-api/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-01-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-01-api — Specification review

## Verdict

PASS — spec v2 fixes F1–F3 and F7 without breaking the text around them; what is left is
non-blocking and goes to the human (F4, F5).

## Previous findings

- **F1 (blocking) — resolved.** AC-1 now says the read writes no `app.weeks` row, for past,
  current and future weeks. The int row checks `weekRowsOf` `[]` for all three, and every e2e
  `400` case and the `500` case assert `weekRowsOf` `[]`.
- **F2 (blocking) — resolved.** AC-6 states the `500` body `{ code: 'internal_error' }` and that
  no row is written. The e2e row uses `weekCaller(app, [])`, which the helper accepts. The body
  matches the `weeks-of` and `weeks-today` e2e tests. Errors cites AC-6, and the Open point is
  gone.
- **F3 (blocking) — resolved.** AC-2, the DTO row and the e2e row list every input with its exact
  `fieldErrors`. These are the same shapes as in `week-of.query.dto.spec.ts` (missing, array,
  number → `calendar_date`; unknown key → `whitelist_validation`).
- **F7 — resolved.** Out of scope now names BR-020 versions and `expectedCurrentVersion`.
- **F6, F8 — kept**, unchanged below.

## Findings

| #   | Severity     | Area        | Spec location              | Finding                                                                                                                                                                                                                                                                                        | Fix                                                                                                          |
| --- | ------------ | ----------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| F4  | non-blocking | Boundaries  | `weeks` contract additions | No ADR-014 Contract row covers Monday + N weeks (`weekAfter`). `positionOf` and `isMonday` do fit existing rows. D-06-08 (owner) settled "calendar operations, no ADR", and ADR-017 forbids `focus` from doing this itself, so this is not a `context_gap`. Open points hands it to the human. | Human: accept it under ADR-014 Ownership, or add a one-line note to ADR-014 at acceptance.                   |
| F5  | non-blocking | Conventions | `IsMonday` in `focus`      | ADR-014 gives Monday validation to `weeks`. A later `?week=` read (EPIC-08) would have to rebuild the decorator, which pattern 07 advises against.                                                                                                                                             | (a) keep it in `focus` until a second module uses it; (b) move it to `src/common/` or `weeks/contracts` now. |
| F6  | non-blocking | Coverage    | Tests int row              | Workspace isolation is tested at int level only (AC-4). Pattern 03 puts authorization at that level, so this is acceptable.                                                                                                                                                                    | None; the plan may note it.                                                                                  |
| F8  | non-blocking | Quality     | two `planning-range.ts`    | `focus/domain` and `focus/application` each have a `planning-range.ts`, which invites wrong imports.                                                                                                                                                                                           | Optional rename (e.g. `domain/plan-horizon.ts`).                                                             |

## Checked

- Coverage: story AC-1..AC-5, C1–C3, D-06-06, D-06-08, A1 and the Spec checklist are all covered; F6.
- Testability: every AC has its own test row, and so does each error case (`400`, `401`, `500`).
  The Monday vectors are correct (`2026-03-16` and `9999-12-20` are Mondays). OK.
- Context: the sources v1 checked are unchanged — BR-020 D40, epic §3 Week identification and
  §4.4, WF-AC-02/27/32, ADR-014 Ownership and Contract. No rule is missing. OK.
- Faithfulness: nothing beyond the story, C1–C3 and the rule IDs; AC-6 follows behaviour the
  sibling reads already test. OK.
- Boundaries: `focus` uses only the contracts of `weeks`, `workspaces` and `identity`; Temporal
  stays in `weeks/domain`; no Prisma; no `Clock` in `focus`; F4, F5.
- Security: `SessionGuard`, `CallerWorkspace` (ADR-011), no ID is accepted, `no-store`. OK.
- Contract: an api-only rule, so no ADR-004 set (C2); the OpenAPI drift test is listed. OK.
- Conventions: nothing invented; `monday` is snake_case (ADR-008); F5.
- Size and quality: still one small read; F8.
- Risk: `normal` in both the story and the spec. OK.
- Code claims verified: `weekCaller`, `getWith`, `insertWeek`, `weekRowsOf` and `FakeClock` exist.
  The pipe has `forbidNonWhitelisted` and `enableImplicitConversion: false`, and `IsCalendarDate`
  takes `max`.
