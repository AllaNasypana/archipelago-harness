---
artifact_type: specification_review
story: US-05-04-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-12T14:52:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-04-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-04-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-04-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-04-api — Spec review

## Verdict

PASS — spec v3 applies the owner's comment from `HUMAN_SPEC_APPROVAL` ("read the page and
totalCount in one consistent snapshot"): page and count now come from one SQL statement. Nothing
next to that change broke.

## Previous findings

| # | Status | Check |
| --- | --- | --- |
| F1 (blocking, v1) | resolved | The e2e test "a save between two pages" is unchanged in v3. |
| F2 (non-blocking) | resolved by the owner | The owner rejected the two-statement read. AC-1 now says "read in the same snapshot". The port has one method, `progressEventPageOf`, which runs one CTE + `LEFT JOIN LATERAL` statement. One statement sees one snapshot under `READ COMMITTED`, so pattern 01 is kept (no stricter isolation). The Open point that accepted the drift is gone. The use case (step 2) and the unit test ("`totalCount` passed through") match. |
| F3 (non-blocking) | resolved | The D-05-07 gap Event in the int AC-3 test is unchanged. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Conventions | Port → SQL | The keyset uses a row comparison, `(occurred_at, id) < ($3, $4)`. Both keys are DESC and non-null, so it is correct. However, the sibling keyset in `prisma-contribution-repository.ts` (`date`, `id` DESC) uses the expanded `OR` form. Pattern 10 requires the `OR` form only for name order, so neither form breaks a rule. | Owner's choice: keep the row comparison, or use the expanded `OR` form to match Contributions. Either way, the int keyset test with equal `occurred_at` proves it. |
| F5 | non-blocking | Testability | Tests → int | Nothing tests that page and count come from one snapshot ("No race test … by construction"). The structure covers it: one port method, one statement, and a unit test that has no second count call. | None needed. If the owner wants proof, an int test could check that the adapter issues exactly one query. |

## Checked

- **Coverage:** story AC-1–AC-4, C1–C3 and every Spec-checklist item are in the spec, including
  "one short `UnitOfWork.run`" and empty history `totalCount: 0`: OK.
- **Testability:** each AC and edge case has a named test: an empty page with count > 0 (cursor
  past the end), an empty Goal, ties, a save between pages, mixed finalized/open weeks, mixed
  timezones, lifecycle states, and 400/401/403/404. F5.
- **Context:** I opened the sources. D-05-07 (decisions.md §D-05-07), ADR-013 Response/`totalCount`
  (lines 32–41), and EPIC-05 PRG-AC-29, PRG-AC-39 and the §8 order line all match the packet.
  Nothing next to them binds the story beyond the packet. C3 settles the PRG-AC-29 vs D-05-07
  drift: OK.
- **Faithfulness:** the single snapshot comes from the owner's comment. Nothing else was added,
  and the signed change is excluded (C2): OK.
- **Boundaries:** module `goals`. `WeekCalendar` and `WeekStatus` come from
  `weeks/contracts/index.ts` (`WeekStatus` is exported and provided by `WeeksModule`). There is no
  timezone arithmetic in `goals` (ADR-017). Raw SQL stays in the adapter, uses the `app` schema
  only, and is read only. `count(*)::int` avoids a `BigInt` on the wire: OK.
- **Security:** `SessionGuard`. The load-then-check (ADR-011) runs before any Event is read, and
  both parts of the statement filter by `workspace_id`. The Note is not logged: OK.
- **Contract:** no vector set is needed. The table and index of US-05-02-api are used.
  `openapi:generate` and `openapi.e2e-spec.ts` are named: OK.
- **Conventions:** ADR-005/006/008/011/013/014/017/020 and patterns 01, 08 and 10 are followed;
  no new convention. F4.
- **Size and quality:** one endpoint, one read method on the port, no speculative options: OK.
- **Risk:** `normal` matches the story and D-05-01 item 4: OK.
