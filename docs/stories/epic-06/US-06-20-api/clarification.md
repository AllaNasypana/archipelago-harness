---
artifact_type: clarification
story: US-06-20-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-17T12:27:55Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-20-api/story.md, version: 2 }
---

# US-06-20-api — Clarification

## Questions

### Q1 [rules] — Completed in the plan's week, then reopened and archived

- **Status:** answered
- **Question:** A Goal completed during W, then reopened and archived (or its Project archived): its
  latest completion is in W but it is no longer Completed. Does the own-week exception apply?
- **Why it matters:** Whether the exception checks "latest completion in W" alone or also "status is
  Completed"; an AC-2 test case.
- **Recommended:** The exception applies only while the Goal is Completed; once reopened, an archive
  (own or Project) is its own cause and marks the plan.
- **Answer:** "Yes, mark it (Recommended)"
- **Decision:** The own-week exception ends when the Goal is reopened; a later archive marks the
  plan (D-06-30).

### Q2 [data] — Completed Goal without a completion record

- **Status:** answered
- **Question:** A Completed Goal with no `completed` row in `goal_transitions` (the table came on
  2026-12-03 without a backfill): marked or not?
- **Why it matters:** A missing latest completion needs one defined outcome.
- **Recommended:** Treat it as completed before the week: the plan is marked. No migration.
- **Answer:** "Yes, mark it (Recommended)"
- **Decision:** A Completed Goal with no recorded completion marks the plan; no migration or backfill.

### Q3 [response] — Meaning of `needsReview`

- **Status:** answered
- **Question:** Does `needsReview` become the overall mark (either reason), with the reasons and the
  per-Goal cause as new fields, or stay total-only beside a separate inactive-Goal flag?
- **Why it matters:** The delivered web reads `needsReview`; the field description and several tests
  name the total.
- **Recommended:** `needsReview` = either reason, plus a reasons list and a per-Goal cause flag;
  `unallocated` keeps showing the share. Same fields on the Version History item, the inactive-Goal
  reason only on the `current` one of a current or future week.
- **Answer:** "Either reason (Recommended)"
- **Decision:** `needsReview` is true for either reason; new fields give the reasons and the causing
  Goals; `unallocated` is unchanged. Names are settled in the spec.

## Decisions

- D-06-30 (Q1): a reopened Goal has no own-week exception — recorded in the epic's decisions.md.
- C1 (Q2): a Completed Goal with no recorded completion marks the plan; no migration or backfill.
- C2 (Q3): `needsReview` = either reason, plus a reasons list and a per-Goal cause flag.

## Assumptions

- None.

## Out of scope

- Any web change: US-06-20-web shows the reasons and the causing Goals.
- What an archive or a completion would affect: US-06-21-api reuses the rule.
- The archive of a Project's Goals and its migration: US-06-22-api.
- Known until US-06-20-web: `plan-table.tsx` shows "Not allocated" whenever `needsReview` is true, so a
  100% plan with an inactive Goal shows it with 0%; US-06-20-web must tie that line to the total.

## Needs an ADR

- None.

## Spec checklist

- One pure rule in `focus/domain/` with its full case table: archived, archived Project, Completed
  before, in and without a recorded completion, reopened then archived (D-06-30), past week, future
  week, the week's timezone at both bounds; usable by US-06-21-api.
- The Workspace-scoped batch read of the latest completion on the `goals` contract.
- DTO: the new meaning and description of `needsReview`, the reasons, the per-Goal cause; on the plan
  read, the confirm, the save, Carry Forward and the Version History items.
- OpenAPI and the generated client; how each existing expectation named in `context.md` changes.
- Reading writes nothing; another Workspace's plan stays "no plan".

## Story changes

- AC-2 changed to: Given a Goal whose latest completion falls in the plan's own week, in the timezone
  of that week, and that was not reopened since, then it does not mark that week's plan, also after
  it is archived; a Goal completed before that week began, a Completed Goal with no recorded
  completion, and a Goal reopened and then archived do. _(WF-AC-42; BR-019 D44; BR-018; D-06-30)_
