---
artifact_type: review
story: US-03-19-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-07T20:43:05Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-19-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-19-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-19-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-19-ops/implementation.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
verdict: PASS
---

# US-03-19-ops: Review

## Verdict

PASS. The runbook edit matches the spec, and every automated check passes. The owner's results in
`implementation.md` v3 now give evidence for M-1 to M-4, and both blocking findings from the
previous round are resolved.

## Previous blocking findings

| #   | Status   | How                                                                                                                                                                                       |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | The GF-16 / GL-11 line now records step (2): one option, the caret stays, "No matches", value unchanged. It also records GF-16 step (4): Search-2 shown, focus on the select, no submit. The owner confirmed both |
| F2  | resolved | The header now says dev-tools Tab stop "no (stated by the owner, 2026-12-07)". It is no longer inferred                                                                                   |

## Checks

| Command                                          | Exit | Result                                                                                       |
| ------------------------------------------------ | ---- | -------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | postgres, mailpit healthy                                                                    |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                                                                    |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                                                                    |
| `pnpm format:check`                              | 0    | "All matched files use Prettier code style!"                                                 |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 successful (all cache hits: no app or package input changed since the previous round)  |
| K-1                                              | 0    | both Safari-exception phrases 0                                                              |
| K-2                                              | 0    | GF-7 / GL-4 hold "in any of the three" and "Tab closes the list"; GF-7 holds "a letter"      |
| K-3                                              | 0    | all 8 phrases found, 1 each (§4 "soft primary fill" included)                                |
| K-4                                              | 0    | `Windows` 0                                                                                  |
| K-5                                              | 0    | GF-13 and GL-10 equal to 1b09685 (spaces squeezed)                                           |
| K-6, K-7                                         | 0    | found: 2 / 1 / 3 / 2; "miss (GF-7 (3)" 2                                                     |
| K-8                                              | 0    | P-8 "9 options", "12 options"; 2 `B` rows GF-16 / GL-11; "Search projects…"; "P-3 to P-8"    |
| K-9                                              | 0    | `prettier --check` on the runbook passes                                                     |
| K-10                                             | 0    | outside workflow-owned paths, only the runbook and `US-03-19-ops/*` changed (`story.md` is orchestrator-owned) |
| K-11                                             | 0    | all 8 kept phrases found                                                                     |

The runbook has not changed since the previous review (mtime 22:27). This round changed only
`implementation.md`.

## AC coverage

| AC   | Test                     | Passing                                                                                                                  |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | K-1, K-2; M-1            | yes: GF-7 / GL-4 lines give, per browser, the opened-on-Enter, held-Enter, choice-reopen and focus-while-open answers     |
| AC-2 | K-3, K-4, K-5, K-11, K-9 | yes                                                                                                                      |
| AC-3 | K-6, K-7; M-2            | yes: the header has date, `owner`, three exact versions and owner-stated dev-tools "no"; kept results are named with story and date; Safari-default GF-1 / GL-1 smoke is met; the F-6 miss is listed |
| AC-4 | M-3, K-10                | yes: the Not met list holds F-6 only, with its defect and layer `web` and no new story (C5)                              |
| AC-5 | K-8; M-4                 | yes: the GF-16 / GL-11 line covers steps (1)–(5), including the caret and the focus in words                             |

## Findings

| #   | Severity     | Part        | File:line                                         | Finding                                                                                                                                                                                                                                                                                                          | Fix                                                                                                               |
| --- | ------------ | ----------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| F3  | non-blocking | Ops         | `implementation.md` → Results, Notes              | The implementor wrote the result lines from the owner's dictation. They restate the expected texts, and the owner confirmed them ("all correct, continue"). The GF-16 / GL-11 line is one shared line, not one per column; "met in all three" rests on the group table. This is accepted under D-03-09 (4), as with the US-03-15-ops precedent | None. The human confirms at HUMAN_ACCEPTANCE that the lines are what was seen                                     |
| F4  | non-blocking | Correctness | `implementation.md` → Deviations                  | §6 item 2 adds GL-4 to the landings list. This is justified because GL-4 now carries the GL-5 answer, and K-3 is unaffected                                                                                                                                                                                   | None                                                                                                              |

The diff follows spec "Steps", "Row texts", "New section" and "Results template". It also
follows plan Changes #1–#13 and the plan's Patterns rows:

- infra/AGENTS.md → Manual verification: re-run only changed rows, name kept results, `not met` → web story.
- infra/AGENTS.md → Scope: docs only.
- 12-tests keyboard bullet: the new search field is checked by GF-16 / GL-11.
- 10a: one Tab stop, no hidden control.

Other review parts:

- Scope: nothing changed outside the ops layer.
- Security: no secret, hostname, UUID, email or session value appears in the runbook or the results. There is no CI or permission change.
- Not applicable: Test repairs (no test files; tests.md has no hashes), Boundaries, Contract, Framework.

## Promote

None. The rules this pass follows are already in infra/AGENTS.md → Manual verification and in
D-03-09: re-run only changed rows, name kept results, record by exception, `not met` → web story.

## For the human

**Before accepting:** every manual check has evidence. Confirm only that the owner-dictated lines
in `implementation.md` → Results are what you saw (F3).

- What to look at:
  - The runbook rows GF-7, GL-4, GF-16, GL-11, P-8 and the "Re-run (US-03-19-ops)" table.
  - Prettier re-padded the runbook tables, so read the diff with whitespace ignored.
- Residual risks and follow-ups:
  - F-6 (Firefox Ctrl+Enter does not submit) is still a known `web` defect with no story, by the owner's decision.
  - `docs/design/README.md` still says "native `select`" (context Drift). Stories never write `docs/design/`, so the owner has to update it.
  - The Load More keyboard, throttled and 320 px checks (EPIC_REVIEW F8) are still with the human at EPIC_REVIEW.
