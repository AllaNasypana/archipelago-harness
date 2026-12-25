---
artifact_type: review
story: US-07-01-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-25T11:33:01Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-01-ops/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-ops/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-ops/implementation.md, version: 6 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
---

# US-07-01-ops — Review

## Verdict

PASS — the owner's answers of 11:31Z close F1 and F2. Before the story commit, one line of `backlog.md` must be repaired (F5).

## Blocking findings of version 1

| #   | State    | Evidence                                                                                                                                                                                                                                         |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | resolved | DB-21: View Plan opened `/en/weekly-focus?week=2026-12-14`, week 14-20 Dec, no Edit Plan. DB-22: 320 / 320, all readable, nothing overlaps, `en` and `uk`. Both match the owner's answer in `history.jsonl`                                      |
| F2  | resolved | `met` now covers only what was seen. The version pills and the long names are `not run`, with reason, acceptance and who can run them. The part 2 header has the owner's words on Safari, build and dev-tools; "Left for the human" is corrected |

## Checks

| Command                                                             | Exit | Result                                                                                                                 |
| ------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                                        | 0    | postgres and mailpit healthy                                                                                           |
| `pnpm --filter @archipelago/api prisma:generate`                    | 0    | client generated                                                                                                       |
| `pnpm --filter @archipelago/web prisma:generate`                    | 0    | client generated                                                                                                       |
| `pnpm format:check`                                                 | 0    | all files formatted                                                                                                    |
| `pnpm turbo run lint typecheck test build`                          | 0    | 12 of 12 tasks, all from the cache; api 3781, web 14316 tests passed; 3 web lint warnings, none in a file of the story |
| `node scripts/pattern-check.mjs 93270a2`, and `--gate`              | 0    | nothing found                                                                                                          |
| `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` | 0    | formatted                                                                                                              |
| `git diff --stat 93270a2 -- apps packages infra .github`            | 0    | empty                                                                                                                  |

## AC coverage

The browser pass is the owner's; this review compared its record with the spec and with the owner's answers in `docs/workflow/history.jsonl`, and did not repeat it.

| AC   | Test                                                                                                                                                                      | Passing                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| AC-1 | Runbook against the spec: DB-1 to DB-22 with the spec's action and expected result; the four deferred checks map to DB-9 and DB-22; DB-7 has the VoiceOver step           | yes                      |
| AC-2 | DB-8, DB-12, DB-15 and DB-22 are 320 px rows in `en` and `uk` with the expected result the AC states                                                                      | yes                      |
| AC-3 | Every row has a result with an observation; none is `not met`. Part 2 ran on another account and week by the owner's decision, with two parts `not run` and accepted (F3) | yes, with that deviation |
| AC-4 | P-25 to P-28 and the DB rows use the application only; no SQL or request command in the added lines                                                                       | yes                      |

## Findings

| #   | Severity     | Part  | File:line                                 | Finding                                                                                                                                                                                                                                                                                                   | Fix                                                                                                                                                                                                                      |
| --- | ------------ | ----- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F3  | non-blocking | Ops   | `docs/workflow/history.jsonl`, 01:07:55Z  | The stored part 1 answer is cut inside CA-10. The rest of CA-10, and CL-10, OB-9, OB-10, DB-10 to DB-20 and Safari-default, could not be traced there to the owner's words                                                                                                                                | At the gate the owner reads those lines of Part 1 and says whether they are right; no re-run                                                                                                                             |
| F4  | non-blocking | Ops   | `implementation.md` → Part 1, CA-8, CL-10 | DB-7 (2) is closed: the owner saw Tracked Time grow by 1 min after Back. Two stated departures remain: CA-8 used a click outside, since the sidebar is behind the dialog; CL-10 ran mirrored                                                                                                              | None needed: both still show the behaviour asked for                                                                                                                                                                     |
| F5  | non-blocking | Scope | `docs/stories/epic-07/backlog.md:85`      | New in the working tree: a pasted screenshot link to a temporary folder of the owner's Mac splits the story ID "US-06-11-web". It breaks the reference and would be committed with the story. It does not block only because the file is outside what `IMPLEMENTATION` may write, so a loop cannot fix it | Before the story commit, the owner or the orchestrator deletes the text from `![Screenshot` to the closing `)`, so that the line begins `(US-06-11-web), the return re-read`. Keep the status change of this story's row |

## Promote

None.

## For the human

- **Do before the commit:** F5.
- **Confirm at the gate:** F3.
- **The deviation you decided** (2026-12-25, "Variant 2"): part 2 ran on "Second User", week Dec 14 - 20, not on account S with the seven-Goal plan. Not seen in real Safari on a past week: both version pills, and the long names WF-7 and WF-8 at 320 px. Part 1 showed both on the current week. You can still run them on S from 2026-12-28 to 2027-01-03; nothing waits for it.
- **Look at in the diff:** runbook §3 "P-25 to P-28", §4 "US-07-01-ops rows", §5 "DB - Dashboard". The runbook keeps the original condition of part 2, which is right for a later pass.
- **Focus after a page change:** no visible focus was recorded after Enter on several links and after Back or a reload (DB-1, 4 to 7, 14, 21, OB-9). The spec only asks to record it, so it is no finding here; whether it should change is your decision for a later story.
- **Kept by your decision C2:** W-22, W-24, W-28 and W-29 keep results from a build before this epic changed shared parts of them.
