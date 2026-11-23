---
artifact_type: specification_review
story: US-01-16-api
layer: api
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-11-23T20:01:27Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-01/US-01-16-api/story.md, version: 2 }
  - { path: docs/stories/epic-01/US-01-16-api/clarification.md, version: 3 }
  - { path: docs/stories/epic-01/US-01-16-api/spec.md, version: 4 }
  - { path: docs/stories/epic-01/decisions.md, version: 29 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e7e72ecfe7d7 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-008-api-error-format.md, commit: 67528c7c4569 }
  - { path: docs/adr/ADR-010-session-generation.md, commit: 67528c7c4569 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/api/AGENTS.md, commit: 0fd0c70ac820 }
  - { path: apps/api/docs/api-patterns.md, commit: f595312fc8e5 }
---

# US-01-16-api — Spec review

## Verdict

PASS: spec v4 changes only the AC-5 success rule. A success is not counted: `clearAfterSuccess`
gives back the call's own client reservation and keeps earlier failures. This matches clarification
Q4's Decision, api-patterns §9 and `AttemptThrottle`, and it is applied the same way in every place
the spec states it. No blocking issue.

## Findings

Earlier blocking findings: spec-review v2 had none. v1's only blocking finding (F1, AC-4 race
invariant) is still resolved in v4, because AC-4 and its test row are unchanged. F2–F8 are also
unchanged and resolved as v2 recorded (F4 still partly).

| #   | Severity     | Area     | Status     | Evidence |
| --- | ------------ | -------- | ---------- | -------- |
| F9  | non-blocking | Coverage | still open | Clarification v3 still labels Q3/Q4 `open (blocking)` and Q5/Q6 `open`, even though each has a decision. This is outside the spec. |

New findings (spec v4):

| #   | Severity     | Area         | Spec location | Finding | Fix |
| --- | ------------ | ------------ | ------------- | ------- | --- |
| F10 | non-blocking | Faithfulness | AC-5; Feedback addressed T1 | Two inputs still say a success "clears" the counter: story AC-4 ("a success clears it") and four places in clarification v3 (Q4 Recommended, C4 "success clears", Spec checklist "clear on success", Story changes AC-4). Only the Q4 Decision text ("a success calls `clearAfterSuccess`") supports spec v4. The owner's 2026-11-23 answer ("Успіх не рахується") appears only in spec T1, not in the clarification, which is where owner answers are kept. The spec is correct; the risk is that a later stage or the web story reads "clears" as "resets". | No spec change. Before HUMAN_ACCEPTANCE, the story/clarification owners record the answer in Q4/C4 and change story AC-4 to "a success is not counted (earlier failures stay)". |

## AC-5 change: what was checked

- **Code.** `AttemptThrottle.clearAfterSuccess` (`apps/api/src/modules/identity/application/attempt-throttle.ts`)
  deletes only an `account` scope row. For `client` it calls `releaseScope`, which uses
  `release(current, reserved, previous)` from `domain/attempt-counter.ts`:
  - when nothing else wrote to the row, it restores `previous`;
  - otherwise it subtracts one failure.

  `google_sign_in` is client-only, so nothing is deleted or reset, earlier failures stay, and the
  success adds nothing. That is exactly what AC-5 says.
- **api-patterns §9.** AC-5 matches four rules there:
  - a failure keeps its reservation;
  - a success calls `clearAfterSuccess` inside the success transaction;
  - any other error before the commit calls `release`;
  - a client-only policy touches only declared scopes.

  This is the same behaviour as `sign_in`'s client scope (`sign-in.ts:96`) and registration
  (`account-registration.ts:108`). No new mechanism is added.
- **Internal consistency.** These parts of the spec now all agree:
  - AC-5;
  - Resolution step 6;
  - the Session sign-in bullet;
  - the throttle outcome table (Success row);
  - the `GoogleSignIn` table (`signInKnown`, `create`);
  - workflow step 4 (an error after the commit releases nothing, because the reservation was
    already given back in the transaction).

  No "clears", "deletes" or "resets" wording is left.
- **Testability.** The AC-5 test row has an observable check: failures, then a success, then more
  failures from one client are refused with `429` at the same point as without the success. It is
  deterministic for sequential calls, because the reservation is untouched and `release` restores
  `previous` exactly, including `waitUntil`.
- **Lock order.** Unchanged: `users` → client counter on sign-in. On create, the client counter is
  taken after the `users` insert. This is api-patterns §9 order.
- **Faithfulness.** GOOG-06 and GOOG-AC-09 only require that the callback is rate-limited, so the
  owner's rule does not conflict with BRD → epic → PRD.

## Checked

- Coverage: OK. Story AC-1…AC-5 map to spec AC-1, AC-2, AC-3, AC-5 and AC-6. C1–C6, Q7, A1–A3 and
  the Spec checklist are present. F9 and F10 are outside the spec.
- Testability: OK. AC-5 has unit rows (outcome table, `abandon`, no `release` after commit) and
  int/e2e rows (not counted, `429` + `Retry-After`).
- Faithfulness: OK. The AC-5 rule is backed by Q4's Decision and the owner's 2026-11-23 answer
  (F10 covers the wording left in the inputs). The rest is as in review v2.
- Boundaries: OK. Unchanged since spec v3: `workflows/registration` owns the
  cross-module path, `identity` is reached through `contracts/`, only the `app` schema changes,
  and the outbox event is enqueued in the transaction.
- Security: OK. The endpoint is public behind the BFF, `sub` alone identifies the account, nothing
  secret or personal is logged, and every cause gives one generic `401`.
- Contract: OK. No shared vectors are needed (ADR-004). The new `401` code fits ADR-008, and the
  OpenAPI regeneration and drift test are named.
- Design (web): n/a (api).
- Conventions: OK. It reuses `AttemptThrottle` with a new policy (api-patterns §9), with no new
  mechanism or invented convention.
- Size and quality: OK. The diff from v3 is limited to AC-5 and the places that restate it.
- Risk: OK. `risk: high` in both the story and the spec.
- Inputs: all project-document pins match the current last commit of each file. The workflow
  inputs are story v2, clarification v3 and decisions v29, so none is stale.
