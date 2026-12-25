---
artifact_type: specification_review
story: US-00-42-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-25T16:10:11Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-42-api/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-42-api/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-42-api/spec.md, version: 2 }
verdict: PASS
---

# US-00-42-api — Specification review

## Verdict

PASS — F1, F2 and F3 of the first review are resolved in spec version 2, the changes broke nothing next
to them, and there is no new finding.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Tests | T2; Tests, row "AC-2: T2, the limit in inverted order" | The refusal at the limit in inverted order had no test | T2 now says that a started wait also refuses an earlier reading. The guard row asserts the refusal, count 11, the unchanged wait and `Retry-After` 30 or 31; a fix that disregards a counter written later than the attempt's own reading fails it. Today's code gives exactly this (31), so "guard" is right |
| F2 | blocking, **resolved** | Testability | AC-3, T4 | AC-3 contradicted T4 for sign-in | AC-3 covers only counters where a success gives back its own reservation, and names the clearing of the `sign_in` account counter as the unchanged exception, as in `clearAfterSuccess` and `clearCounter`. The two tests cited for it exist and assert that the row, which holds the wait, is deleted |
| F3 | non-blocking, **resolved** | Tests | Tests, row "AC-5: one account, reset in inverted order" | `Retry-After` was not asserted | The row asserts 60 or 61; the cooldown rule gives 61 for the earlier reading and 60 for the later one |

## Checked

- **Coverage:** OK. Story AC-1 to AC-3, C1, C2, A1 and the Spec checklist are in the spec. The list of
  tests whose construction changes is left to PLANNING, with a reason.
- **Testability:** OK. AC-3 speaks of a wait started by a **failed** attempt, so it does not meet the
  case of T4 where the attempt that started the wait succeeds.
- **Tests:** OK. Every AC and T1 to T4 have a row that can observe them; T5 is unchanged behaviour. The
  existing tests named by title exist in the named files.
- **Claims about the code:** borne out. At this review the real `AttemptThrottle` was run on an
  in-memory repository, client scope only, with B's reservation still held: T1 and the red T2 case are
  refused today with `Retry-After` 1; the T2 guard case gives 31 and count 11; the Same millisecond
  example ends at count 9 and admits the next attempt; the AC-3 guard refuses 1 ms before the end of
  the wait and admits at its end. Not run, only read in the code: the account lock, B's reservation
  given back, the resend and reset use cases. PostgreSQL and the test suites were not run.
- **Context:** OK. The packet's quotes of NFR-008, D-01-16, D-01-33, D-08-07 and US-01-12-api C3 were
  compared with their sources again and match; the other quotes were compared for version 1, and
  `context.md` has not changed since. D-01-34 (a reset clears the `sign_in` account counter) is not in
  the packet, but pattern 09, an input, states it, and AC-3 and T4 agree with it.
- **Faithfulness:** OK. T3 goes beyond the cause named in the story, but C2 supports it. The exception
  in AC-3 follows US-01-12-api C3 and story AC-3 ("as before").
- **Boundaries:** OK. The rule stays in `identity` `domain/` and `application/`; no contract, workflow
  or schema change.
- **Security:** OK. Authorization, client key, log line and enumeration behaviour are unchanged, and
  the abuse limit is guarded in both orders.
- **Contract:** OK. No endpoint, DTO, error code or vector set changes.
- **Design (web), Ops:** not applicable.
- **Conventions:** OK. The time stays with `Clock` (ADR-006); a changed signature updates pattern 09 at
  acceptance.
- **Size and quality:** OK. The choice between the two fixes is left to PLANNING, as clarified.
- **Risk:** OK. `high`: it touches authentication (D-08-07).
