---
artifact_type: epic_review
epic: EPIC-03
version: 5
status: APPROVED
verdict: PASS
reviewed_commit: b23167a29d3b
base_commit: 28de411febd9
updated_at: 2026-12-07T21:16:56Z
produced_by: epic-reviewer
inputs:
  - { path: docs/stories/epic-03/backlog.md, version: 9 }
  - { path: docs/stories/epic-03/decisions.md, version: 44 }
  - { path: docs/epics/EPIC-03_Goals_Management.md, commit: 606c8721024f }
feedback:
  - {
      at: 2026-12-07T21:04:01Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'review v3 stale: epic changed since 4acc679544fe; HEAD moved since 922a8d58c70f (606c872 docs(epic))',
    }
  - {
      at: 2026-12-07T21:15:10Z,
      from: HUMAN_EPIC_ACCEPTANCE,
      comment: 'review v4 stale: decisions.md is v44, read at v43; HEAD moved since 606c8721024f (b23167a docs(epic-03): D-03-47..49). Owner: F8 manual checks met; F3 commits and the .gitkeep deletion acknowledged',
    }
---

# EPIC-03 Goals Management — Epic review

## Verdict

PASS. The only commit since v4, `b23167a docs(epic-03): …`, touches only `decisions.md` (v44) and
records D-03-47..49, which hand F-6 to EPIC-11 and GL-6 and `deleteExpired` to EPIC-04. With the
owner's statements on F8 and F3, F3, F7, F8 and F10 are closed. All checks pass at `b23167a29d3b`,
all 36 stories are `DONE`, every epic AC is delivered or deferred with a reason, and the merge into
`dev` is clean. Four non-blocking findings remain (F4, F5, F6, F9).

## Feedback addressed

| Re-entry item                                    | Check                                                                                                                                                                                     | Result     |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `decisions.md` v44: D-03-47 (F-6 → EPIC-11)      | `DECIDED`, has `Hands off to: EPIC-11`; the Windows Firefox check and the FR-051 fallback are stated                                                                                      | F7 closed  |
| D-03-48 (GL-6 → `US-00` web story, EPIC-04)      | `DECIDED`, has `Hands off to: EPIC-04`; names the focus target (first filter, Status on the Goals List) and the runbook GL-6 update                                                       | F7 closed  |
| D-03-49 (`deleteExpired` → `US-00` api, EPIC-04) | `DECIDED`, has `Hands off to: EPIC-04`; matches the v3/v4 analysis (subquery rescan, `MATERIALIZED` CTE). The file is EPIC-01 code, so no EPIC-03 `backlog_gap`. The v5 `test:int` passed | F10 closed |
| Owner: F8 manual checks met                      | Taken as the owner's statement at `HUMAN_EPIC_ACCEPTANCE`; no story artifact records the evidence, and this stage cannot make them (no browser)                                           | F8 closed  |
| Owner: F3 commits and `.gitkeep` acknowledged    | `b23167a` adds no app-code commit; the five commits and the deletion are the same as in v4                                                                                                | F3 closed  |
| HEAD moved to `b23167a`                          | `git diff --stat 606c872 HEAD`: `docs/stories/epic-03/decisions.md` only. Every check re-run below                                                                                        | fits       |

`decisions.md` v44 has no entry whose status is not `DECIDED`, and every `Hands off to` names an
epic.

## Checks

Branch `epic/03-goals-management` at `b23167a29d3b`, repo root, 2026-12-07.

| Command                                          | Exit | Result                                                                                                                                                                                                                              |
| ------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git status --porcelain`                         | —    | 3 modified files: harness state (`docs/workflow/workflow-state.yaml`, `history.jsonl`) and this artifact (uncommitted v4). No app, design or epic change, so the tree is not treated as dirty                                       |
| `pnpm db:up`                                     | 0    | postgres and mailpit healthy                                                                                                                                                                                                        |
| `pnpm --filter @archipelago/api prisma:generate` | 0    |                                                                                                                                                                                                                                     |
| `pnpm --filter @archipelago/web prisma:generate` | 0    |                                                                                                                                                                                                                                     |
| `pnpm format:check`                              | 0    | All matched files use Prettier code style                                                                                                                                                                                           |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks, all cache hits (no input changed since v4): api unit 102 files, 2088 tests; web unit 415 files, 7263 tests; lint 0 errors                                                                                              |
| `pnpm --filter @archipelago/api test:int`        | 0    | 56 files, 534 tests passed, first run                                                                                                                                                                                               |
| `pnpm --filter @archipelago/api test:e2e`        | 0    | 34 files, 671 tests passed                                                                                                                                                                                                          |
| `pnpm --filter @archipelago/web test:int`        | 0    | 15 files, 287 tests passed                                                                                                                                                                                                          |
| `git fetch origin`                               | 0    |                                                                                                                                                                                                                                     |
| `git merge-tree --write-tree origin/dev HEAD`    | 0    | Clean. Tree `76b8834a…` equals HEAD's tree; `origin/dev` `732da7283b90` is an ancestor of HEAD                                                                                                                                      |
| `git merge-tree --write-tree dev HEAD`           | 0    | Clean, same tree. Local `dev` `28de411febd9` (the `base_commit`) is an ancestor of HEAD; its unpushed docs and harness commits go out with the merge                                                                                |
| `pnpm db:reset` (fresh database)                 | —    | **Not run.** It is `down -v`, a destructive database command this stage may not run. The `test:int` global setup applies every migration in order with `prisma migrate deploy` on `archipelago_test`. No migration changed since v2 |

## Epic AC delivery

All 36 backlog stories are `DONE` (9 `US-00`, 27 `US-03`), with one `feat(<layer>): … (<StoryId>)`
commit each. None is `DROPPED`. No epic AC text changed since v4; † marks the rows US-03-18-web changed.

| Epic AC    | Story                                                                | Status                                                                                   |
| ---------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| GOAL-AC-01 | US-03-01-api, US-03-01-web                                           | delivered                                                                                |
| GOAL-AC-02 | US-03-01-api, US-03-06-api, US-03-01-web, US-03-06-web               | delivered                                                                                |
| GOAL-AC-03 | US-03-01-api, US-03-06-api, US-03-01-web                             | delivered                                                                                |
| GOAL-AC-04 | US-03-01-api, US-03-06-api, US-03-01-web                             | delivered (D-03-06)                                                                      |
| GOAL-AC-05 | US-03-01-api, US-03-01-web                                           | delivered                                                                                |
| GOAL-AC-06 | US-03-01-api, US-03-01-web                                           | delivered (`deadlineVectors`, D-03-16)                                                   |
| GOAL-AC-07 | US-03-01-api, US-03-01-web                                           | delivered                                                                                |
| GOAL-AC-08 | US-03-01-web                                                         | delivered                                                                                |
| GOAL-AC-09 | US-03-01-api, US-03-06-api                                           | delivered                                                                                |
| GOAL-AC-10 | US-03-01-web, US-03-03-web, US-03-10-web, US-03-14-web, US-03-18-web | † delivered (locked Project, D-03-36; Project `Select`, D-03-46)                         |
| GOAL-AC-11 | US-03-01-api, US-03-01-web, US-03-06-web                             | delivered (ADR-004 vectors)                                                              |
| GOAL-AC-12 | US-03-04-api, US-03-04-web, US-03-16-web                             | delivered; Goal row at 320 px checked by the owner (F8)                                  |
| GOAL-AC-13 | US-03-04-api, US-03-04-web, US-03-16-web                             | delivered                                                                                |
| GOAL-AC-14 | US-03-04-api, US-03-05-web, US-03-16-web                             | delivered                                                                                |
| GOAL-AC-15 | US-03-04-api, US-03-05-web                                           | delivered                                                                                |
| GOAL-AC-16 | US-03-05-web, US-00-21-web, US-03-18-web                             | † delivered; the filter selects open on Enter in all three browsers (US-03-19-ops, GL-4) |
| GOAL-AC-17 | US-03-05-web                                                         | delivered                                                                                |
| GOAL-AC-18 | US-03-04-api, US-03-05-web                                           | delivered (D-03-20)                                                                      |
| GOAL-AC-19 | US-03-04-web, US-03-05-web, US-03-16-web                             | delivered                                                                                |
| GOAL-AC-20 | US-03-06-api, US-03-06-web                                           | delivered                                                                                |
| GOAL-AC-21 | US-03-06-api, US-03-06-web                                           | delivered                                                                                |
| GOAL-AC-22 | US-03-02-api, US-03-02-web, US-03-08-api                             | delivered; the on-update proof goes to EPIC-05 (D-03-05)                                 |
| GOAL-AC-23 | US-03-08-api, US-03-08-web                                           | delivered (100% only from seeded data until EPIC-05)                                     |
| GOAL-AC-24 | US-03-08-web                                                         | delivered                                                                                |
| GOAL-AC-25 | US-03-02-web, US-03-08-api                                           | delivered in part; **deferred** part → EPIC-04, EPIC-05 (D-03-05)                        |
| GOAL-AC-26 | US-03-08-api, US-03-08-web                                           | delivered; "creates no Progress Event" → EPIC-05 (D-03-05)                               |
| GOAL-AC-27 | US-03-07-api, US-03-07-web                                           | delivered                                                                                |
| GOAL-AC-28 | US-03-07-web                                                         | delivered                                                                                |
| GOAL-AC-29 | US-03-06-api, US-03-02-web                                           | delivered in part; **deferred** part → EPIC-04, EPIC-05 (D-03-05)                        |
| GOAL-AC-30 | US-03-07-api                                                         | delivered                                                                                |
| GOAL-AC-31 | —                                                                    | **deferred** → EPIC-06 (D-03-05)                                                         |
| GOAL-AC-32 | —                                                                    | **deferred** → EPIC-06 (D-03-05)                                                         |
| GOAL-AC-33 | US-03-07-api, US-03-07-web                                           | delivered                                                                                |
| GOAL-AC-34 | US-03-07-api, US-03-07-web                                           | delivered                                                                                |
| GOAL-AC-35 | US-03-07-api                                                         | delivered                                                                                |
| GOAL-AC-36 | US-03-07-api, US-03-08-api                                           | delivered in part; **deferred** cross-epic proofs → EPIC-04/05/06/08                     |
| GOAL-AC-37 | US-03-02-api, US-03-02-web, US-03-07-web                             | delivered                                                                                |
| GOAL-AC-38 | US-03-11-api, US-03-12-api, US-03-12-web                             | delivered                                                                                |
| GOAL-AC-39 | every api story                                                      | delivered: all 9 `goals` endpoints carry `SessionGuard`                                  |
| GOAL-AC-40 | US-03-01-api, US-03-06…08-api, US-03-14-web                          | delivered (D-03-38)                                                                      |
| GOAL-AC-41 | US-03-01-api, US-03-06…08-api, US-03-01-web                          | delivered                                                                                |
| GOAL-AC-42 | every web story                                                      | delivered                                                                                |
| GOAL-AC-43 | US-03-07-web, US-03-08-web                                           | delivered                                                                                |
| GOAL-AC-44 | US-03-01-api, US-03-03-web, US-03-14-web                             | delivered                                                                                |
| GOAL-AC-45 | US-03-16-web                                                         | delivered; the manual keyboard and 320 px checks met per the owner (F8)                  |

Every row of the backlog's second Coverage table has `DONE` stories. This includes FR-051 with
US-03-18-web, the keyboard carry-over with US-03-19-ops, and EPIC-02 PRJ-BR-026 and PRJ-AC-046
with US-03-17-web.

## Findings

No blocking finding. F3, F7, F8 and F10 are closed (Feedback addressed). The rest carry over from
v4 unchanged.

| #   | Severity     | Part        | Where                                                                                                                                                 | Finding                                                                                                                                                                                                                                                                                                                             | Fix (a story to add, or the human action)                                                                                                                                                                                            |
| --- | ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F4  | non-blocking | Duplication | `features/goals/hooks/use-goal-list.ts` vs `features/projects/hooks/use-project-list.ts`; `utils/goal-list-query.ts` vs `utils/project-list-query.ts` | The paged-list state machine and the query options are copied per list.                                                                                                                                                                                                                                                             | Follow-up: the first EPIC-04 story with a third paged list extracts one shared hook (D-03-39).                                                                                                                                       |
| F5  | non-blocking | Decisions   | `backlog.md` v9                                                                                                                                       | Stale text. The header says "Two stories are `PROPOSED` … The other 34 are `DONE`", but the table shows all 36 `DONE`; Amendment → "Added (`PROPOSED`)" is stale; Open questions still list "Story ID of the non-native select", "New dependency, US-03-18-web" (settled by D-03-46) and "F2 before US-03-18-web's CONTEXT" (moot). | `backlog-sync` corrects these lines when it next touches the backlog. Not worth an amend round on its own.                                                                                                                           |
| F6  | non-blocking | Promotion   | `apps/web/docs/patterns/09-styles.md` l.15, `09a-interactive-elements.md` l.26                                                                        | Both files state the focus ring's values (`#cf6a36`, 2px, 1px offset).                                                                                                                                                                                                                                                              | Human: keep the values in 09a → Focus, and have 09 refer to it.                                                                                                                                                                      |
| F9  | non-blocking | Promotion   | `apps/web/docs/patterns/10a-form-primitives.md` l.15, l.68; `12-tests.md` l.22–23                                                                     | The US-03-18-web promotes P1, P2, P6 are applied but not lean: the 10a `Select` line (P1) carries feature detail (threshold 8, class names, the check mark); the Enter rule (P2) names internal helpers; 12-tests has two adjacent `userEvent.setup({ pointerEventsCheck: 0 })` bullets.                                            | Human: cut P1 to the rule (use `Select`; `""` is a real choice; a long list is searchable) and P2 to the behaviour (Enter opens and never submits; Tab closes). Merge the two 12-tests bullets into one "Radix popover spec" bullet. |

Seams checked with no finding (unchanged since v2, no app code changed): web against api (all 9
goals paths, the 4 projects paths and their error codes are in `openapi.json`); `Select` callers
(no native `<select` left in `apps/web/src` outside specs); `@radix-ui/react-select` `2.4.3`
pinned with its lockfile; routes, `withSameOrigin`, `SessionGuard`, the `proxy.ts` matcher and
`contracts/`-only imports; the US-03-18-web Promote items are in the web pattern topics.

## For the human

**Before merging**

1. Nothing blocks. F6 and F9 are small pattern-file trims; make them now or before EPIC-04.

**Residual risks**

- F8 rests on the owner's statement; no story artifact records the evidence of the manual checks
  of US-03-14-web, US-03-16-web and US-03-17-web.
- The Goals and Projects list hooks are copies (F4).
- Pattern 10a is getting heavy with feature detail (F9). Trim it before EPIC-04 copies the habit.
- Local `dev` carries unpushed docs and harness commits; they go out with the `--no-ff` merge and
  push.

**Follow-ups for later epics**

- EPIC-04:
  - Two `US-00` stories at its start: focus to the first filter after Clear filters (D-03-48, web)
    and the `deleteExpired` batch bound (D-03-49, api).
  - `weeks` week rows, the finalized state and the lock (D-03-03).
  - The Goal lifecycle eligibility query (D-03-05).
  - The third paged list extracts the shared hook (F4).
  - `requestId` (ADR-016).
  - TanStack reads follow D-03-41 and D-03-42.
- EPIC-05, 06, 08: the deferred parts of GOAL-AC-22, 25, 26, 29, 31, 32 and 36 (D-03-05).
- EPIC-09: the second timezone-history entry (D-03-33).
- EPIC-11:
  - No ring on mouse click, and forced colors (D-03-13).
  - `.badge-success` contrast (D-03-35).
  - Firefox Ctrl+Enter on Windows (F-6, D-03-47).
