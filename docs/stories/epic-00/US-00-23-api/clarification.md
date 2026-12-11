---
artifact_type: clarification
story: US-00-23-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-08T08:25:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-23-api/story.md, version: 2 }
---

# US-00-23-api — Clarification

## Questions

### Q1 [acceptance] — Force the overrunning plan in the AC-1 test

- **Status:** answered
- **Question:** The overrun depends on the plan PostgreSQL picks (D-03-49), so a plain test may
  pass with the old SQL too. Should AC-1 also be proven with the plan forced to the nested-loop
  shape that re-runs the subquery (e.g. `SET LOCAL enable_hashjoin = off`, `enable_mergejoin = off`
  inside the test transaction), so that the test fails on the old statement?
- **Why it matters:** without it, TEST_FIRST may not be able to show a failing test for AC-1, and
  the fix would be proven only by the statement shape and repeated runs.
- **Recommended:** yes, if TEST_FIRST can reproduce the overrun that way; if it cannot, keep the
  exact-count assertions and accept that the change is proven by review of the statement. AC-3 is
  tested as in context R6 either way.
- **Answer:** "Yes, if reproducible (Recommended)"
- **Decision:** AC-1 gets an extra int test that forces the nested-loop plan (`SET LOCAL
  enable_hashjoin = off`, `enable_mergejoin = off` in the test transaction) and must fail on the
  old statement; if TEST_FIRST cannot reproduce the overrun that way, it records so in `tests.md`
  and AC-1 rests on the exact-count tests plus review of the statement.

## Decisions

- C1 (Q1): forced-plan test for AC-1 when reproducible; otherwise exact counts + statement review.

## Assumptions

- None.

## Out of scope

- Port `AttemptCounterRepository`, `AttemptThrottle`, the fake, throttling curve (NFR-008),
  schema/migration, and the pattern 09 wording (a Promote at HUMAN_ACCEPTANCE, context R8).

## Needs an ADR

- None.

## Spec checklist

- The new `deleteExpired` statement: `WITH due AS MATERIALIZED (SELECT id … WHERE policy = $1
  AND expires_at <= $now ORDER BY expires_at LIMIT $n FOR UPDATE SKIP LOCKED) DELETE … USING due`
  (or equivalent), `now` and `limit` as parameters, return value = rows deleted.
- Unchanged port contract, caller, fake; no schema change.
- AC → int tests in the existing int-spec: exact count `n` then the remainder (AC-1), the
  forced-plan variant (C1), fewer-than-limit + boundary `expires_at = now` + live row kept +
  other policy untouched (AC-2), two concurrent cleanups via `holdTransaction` with no wait and
  summed counts (AC-3).
- Updated doc comment on the adapter method (why `MATERIALIZED`).

## Story changes

- Notes: append "AC-1 also has a test that forces the nested-loop plan (hash and merge joins off
  in the test transaction) so it fails on the old statement, if that reproduces the overrun;
  otherwise the exact counts and review of the statement prove it (C1)."
