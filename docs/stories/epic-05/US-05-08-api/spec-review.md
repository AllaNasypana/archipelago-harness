---
artifact_type: specification_review
story: US-05-08-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-12T13:41:37Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-08-api/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-08-api/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-08-api/spec.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-05-08-api — Spec review

## Verdict

PASS. Spec v3 addresses all four notes from the HUMAN_SPEC_APPROVAL rejection. The new lock and
skip behaviour holds up under PostgreSQL lock semantics, and no new blocking finding was found.

## Previous findings

| #     | Prior severity | Status   | Evidence in spec v3 |
| ----- | -------------- | -------- | ------------------- |
| F1    | blocking (v1)  | resolved | Bypass checks 1 and 2 are unchanged. I re-ran both on the working tree and both print nothing. |
| F7    | non-blocking   | accepted | The owner accepted it. It is recorded under Security points ("Text matching"). |
| Note 1 | human         | resolved | Helper steps 1 and 4 return before any `ALTER` when there are no IDs or no Events. The AC-4 "skip" test proves this. |
| Note 2 | human         | resolved | Step 3 sets `SET LOCAL lock_timeout = '1s'`. That is below vitest's default `testTimeout` 5 s and `hookTimeout` 10 s, and neither config overrides them. The "stuck lock" and "failure after the disable" tests cover both failure points. |
| Note 3 | human         | resolved | Bypass check 2 now states its rule for every scanned file, test support and comments included. |
| Note 4 | human         | resolved | F7 is accepted and recorded, and the checks are unchanged. |

## Findings

| #   | Severity     | Area        | Spec location | Finding | Fix |
| --- | ------------ | ----------- | ------------- | ------- | --- |
| F8  | non-blocking | Testability | Tests → AC-4 skip; TEST_FIRST paragraph | The "skip" test already passes at TEST_FIRST because the trigger does not exist yet, so there is no `ALTER` to wait on. It only proves the skip once the migration exists. The spec says so ("pass through the guard"), and REVIEW runs it against the final tree. | None needed. Noted so REVIEW does not read the early pass as proof. |

## Checked

- **Coverage:**
  - Story AC-1 to AC-5 map to spec AC-1 to AC-5.
  - D-05-09, D-05-10, D-05-11 and C1 are covered.
  - Every item of the clarification's Spec checklist is present:
    - the migration and trigger names
    - `23001` and the three exact messages
    - the semantics of a same-value update, of a cascade, and of INSERT
    - the cleanup on one client in one transaction, scoped, with the triggers back on after a failure
    - the security points
    - the promotion candidates
- **Testability:** I checked each new test against the PostgreSQL lock table.
  - **Stuck lock:** `ROW EXCLUSIVE` conflicts with the `SHARE ROW EXCLUSIVE` that `ALTER TABLE … DISABLE TRIGGER` takes. The `EXISTS` check (`ACCESS SHARE`) does not conflict, so the helper reaches the `ALTER` and fails with `55P03`.
  - **Failure after the disable:** `FOR UPDATE` takes `ROW SHARE`, which does not conflict with the disable. The `DELETE` then waits on the row lock, and `lock_timeout` covers row locks, so it fails with `55P03` and the rollback undoes the disable.
  - **Trigger state:** the `tgenabled = 'O'` check after the rollback would catch a disable that was committed by mistake.
  - **TEST_FIRST failures:** the reasons given for each failing test are right.
- **Context:** I opened the sources and compared them with the packet's quotes.
  - BR-017 (BRD line 230) matches.
  - PRG-AC-16, PRG-AC-17 and PRG-AC-30 (epic lines 186, 187, 204) match.
  - D-05-09, D-05-10 and D-05-11 in `decisions.md` match.
  - No binding rule is missing: no `context_gap`.
- **Faithfulness:**
  - The spec adds nothing beyond the story, BR-017, D-05-09/10/11, C1 and the owner's four notes.
  - `lock_timeout` and the skip come from Notes 1 and 2.
- **Boundaries:**
  - Module `goals`, `app` schema only.
  - No change to the port, DTO, OpenAPI or `schema.prisma`.
  - The helper is in `test/support/identity-fixtures.ts`. It replaces the Event delete in `cleanIdentity()` and keeps the `tableExists` guard (the current code at lines 416–423 matches the spec's description).
- **Security:**
  - Who can disable the triggers: `app_user`, accepted.
  - The triggers are off only inside the helper's transaction, and only when Events exist.
  - `lock_timeout` is `LOCAL`, so the pooled client is never left with it.
  - The `TRUNCATE` trigger is never disabled.
  - The message is constant, and there is no log call.
  - `fileParallelism: false` is set in both test configs.
- **Contract:** no rule is mirrored on the web side, so there are no Shared vectors (ADR-004).
- **Conventions:**
  - No new project-wide convention.
  - An unmapped refusal becomes `500` (ADR-008).
  - `uuidv7()` is built into PostgreSQL 18.
- **Size and quality:**
  - The story is still small, single-layer, with no bypass that nothing calls.
  - The helper steps are detailed because they are the security point.
  - Feedback addressed covers this round only.
- **Risk:** `high` matches the story (a migration on an existing table, root §7).
