---
artifact_type: specification_review
story: US-08-09-api
layer: api
version: 3
status: APPROVED
updated_at: 2026-12-26T18:20:14Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-09-api — Specification review

## Verdict

PASS — version 3 makes the change the owner asked for at `HUMAN_ACCEPTANCE`, nothing next to it
broke, and no blocking finding is open. `story.md` still has the old wording (F6), which is for the
human.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Tests | Tests, both AC-3 race rows | An edit of the date within the week was raced nowhere | Both rows now race it |
| F2 | blocking, **resolved** | Tests | Tests, "AC-1: a Goal enters the review" | No case had a Progress Event that brings a Goal into the review | The new row covers the Event-only branch of `GetWeekReview.activeGoals` |
| F3 | non-blocking, **resolved** | Quality | Contracts and classes | `reviewVersionOf` had a second meaning in the module | Now `reviewFingerprintOf`; the name is free in `src` and `test` |
| F4 | non-blocking, **resolved** | Tests | Tests, "AC-7: a finalized week" | Nothing showed that a finalized week returns `reviewVersion` | The row now reads it |
| F5 | non-blocking, **resolved** | Faithfulness | AC-1; AC-3; Tests; Notes on the levels | The edit of a Contribution's Goal, which no use case makes, was named and changed by SQL | The owner chose option (a) on 2026-12-26: AC-1 and AC-3 name the date and duration only, and the SQL case is gone |
| F6 | non-blocking | Coverage | Open points, first item | `story.md` version 2 still says "the Goal, date or duration" in AC-1 and "its Goal, date or duration" in AC-3, though the owner's comment asks for the change in that file. The spec cannot make it. Until it is made, story and spec differ in these two places | Options: (a) take "Goal" out of both ACs of `story.md` before acceptance; `clarification.md` stays as the record of the interview; (b) leave the story and let the spec's Open points explain it. Recommended: (a), as the owner asked |

## Checked

- **Coverage:** story AC-1 to AC-5, Q1 to Q3, C1, D-08-17 and every Spec-checklist item are in the spec;
  the one departure is the owner's (F6).
- **Testability:** OK. AC-6 and AC-7 give the non-refusing changes and the validation their own AC.
- **Tests:** OK. Every AC, E1, E3 to E6 and the precedences have a row that can observe them; E2 and E7
  keep existing cases. Without the SQL case no case of AC-1 or AC-3 is lost: a user changes the Goal by
  delete and create, and both are rows of AC-1 and of the two AC-3 races. The two existing tests the
  rows name exist.
- **Context:** opened again for this version and equal to the packet: BR-029, BR-030, D22, D32, WR-AC-29,
  31, 44, 45, CON-AC-41, D-04-10, D-08-17. The other quotes were checked for versions 1 and 2 of this
  review, and `context.md` has not changed since. CON-AC-24 (the Goal is immutable) is not in the
  packet; no `context_gap`: it binds the delivered edit endpoint, and it agrees with version 3.
- **Faithfulness:** OK. The removal follows the owner's comment and contradicts no
  quoted rule: BR-029 and D32 speak of any change of the Contributions, and the version still covers time
  by Goal. The refusal of changes that the review shows, the `200` on a finalized
  week and the separate code follow D-08-17, ADR-016 §4 and epic §10.1.
- **Boundaries:** OK. The workflow uses contracts only; the answers repository and `GetWeekReview` stay
  private; no Prisma type in a DTO; no dependency is reversed.
- **Security:** OK. The guard and `CallerWorkspace` are unchanged; no answer text is hashed or logged.
- **Contract:** OK. No form mirrors the two fields, so no shared vectors are needed.
- **Code claims:** borne out. `UpdateContributionRequestDto` picks `date`, `durationMinutes` and `note` and
  adds `version`, so it has no `goalId`. The review read has a fixed order and holds no note, ID of a
  Contribution or answer.
- **Concurrency:** OK. The comparison reads after `FOR UPDATE` under `READ COMMITTED`; one week lock,
  then reads only, so no deadlock with a cross-week edit; a fixed number of statements under the lock.
- **Design (web), Ops:** not applicable.
- **Conventions:** OK. ADR-012 Consequences leaves this confirmation to the epic; the two qualified
  names are explained.
- **Size and quality:** OK. One endpoint changed, one field added, no migration.
- **Risk:** `high` matches `story_rules.risk` (a cross-module transaction).
