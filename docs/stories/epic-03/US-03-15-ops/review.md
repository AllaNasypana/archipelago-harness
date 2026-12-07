---
artifact_type: review
story: US-03-15-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-07T10:56:07Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-15-ops/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-15-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-15-ops/implementation.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
verdict: PASS
---

# US-03-15-ops: Review

## Verdict

PASS — the runbook rows match the spec's "Row texts" word for word, every automated check passes on re-run, and the owner's re-run results are recorded with per-browser observations; the open points below are non-blocking.

## Checks

| Command                                                         | Exit | Result                                                                                                 |
| --------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                                    | 0    | services up                                                                                            |
| `pnpm --filter @archipelago/api prisma:generate`                | 0    | generated                                                                                              |
| `pnpm --filter @archipelago/web prisma:generate`                | 0    | generated                                                                                              |
| `pnpm format:check`                                             | 0    | All matched files use Prettier code style!                                                             |
| `pnpm turbo run lint typecheck test build`                      | 0    | Tasks: 12 successful, 12 total (8 cached)                                                              |
| K-1..K-8 (`tests.md` greps on the runbook)                      | 0    | all 18 string checks pass                                                                              |
| K-9 GL-5 vs HEAD, raw / whitespace-normalised (`tr -s ' '`)     | 1/0  | raw differs only by Prettier pipe padding; normalised identical (repair is technical, see F1)          |
| K-10 `pnpm exec prettier --check` runbook + `implementation.md` | 0    | clean                                                                                                  |
| Plan Checks: normalised diff of runbook vs `dc66b68`            | —    | only Rules, intro, §1 scope, GF note, GF-1/2/3/7/11, GL-4, GP-2, new Re-run section, §6 item 2 changed |
| `git diff --stat dc66b68 -- apps packages infra .github`        | —    | empty: no app, package, infra or CI change                                                             |

## AC coverage

| AC   | Test                                                           | Passing                                                                                                                     |
| ---- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | K-1..K-5                                                       | yes (re-run here)                                                                                                           |
| AC-2 | K-6..K-10 + normalised diff                                    | yes (re-run here)                                                                                                           |
| AC-3 | K-11 manual: owner results in `implementation.md` (2026-12-07) | met: header, group lines per column, GF-7 / GL-4 yes/no per browser, GF-1 project Tab order, kept-results line (see F2, F3) |
| AC-4 | K-12 manual                                                    | met: the only `not met` (F-6 extended to GF-7 run 1, Firefox Ctrl+Enter) on its own line, layer `web`; diff is docs only    |

## Findings

| #   | Severity     | Part         | File:line                                 | Finding                                                                                                                                                                                                                                                                      | Fix                                                                                                          |
| --- | ------------ | ------------ | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Test repairs | implementation.md → Check repairs         | K-9 was changed to compare whitespace-normalised rows. Technical only (Prettier re-pads every pipe of the table; a text change still fails), listed, does not loosen what K-9 proves                                                                                         | None                                                                                                         |
| F2  | non-blocking | Ops          | implementation.md → Results header, Notes | infra/AGENTS.md says the owner enters the results; here the implementor entered them on the owner's dictation. Two header values are inferred, not reported: dev-tools Tab stop "no" ("the owner did not report one") and browser versions "unchanged since US-03-13-ops"    | Owner confirms the header values and that the observation lines reflect what was seen, at `HUMAN_ACCEPTANCE` |
| F3  | non-blocking | Ops          | implementation.md → Observations          | Several observation lines (GF-1/2/3/11, GP-2) restate the runbook's expected text rather than independent observation wording; they are owner-confirmed and the GF-7 / GL-4 lines carry the required per-browser yes/no answers, so they count as evidence under D-03-09 (4) | None; noted for the human                                                                                    |
| F4  | non-blocking | Correctness  | runbook GF-11 row                         | Adds "(the Project text is not a Tab stop)" beyond the spec text; same meaning as GF-1 and R5, recorded as a deviation                                                                                                                                                       | None                                                                                                         |
| F5  | non-blocking | Scope        | implementation.md → Not met list          | F-6 now also covers GF-7 run 1 (Ctrl+Enter on the Project select, Firefox). AC-4 says a `not met` becomes a web story; F-6 was earlier kept as "no new story" by the owner (US-03-13-ops), and the spec puts the Firefox Ctrl+Enter miss out of scope                        | Owner decides at acceptance whether the F-6 entry in `backlog.md` → Open questions names GF-7 too            |

## Promote

None. The re-run shape (scope paragraph, "Re-run (US-…)" table, kept-results line) already follows infra/AGENTS.md → Manual verification and the US-03-13-ops precedent; no new convention.

## For the human

- **Confirm the recorded results (F2):** dev-tools Tab stop "no" and browser versions Chrome 158.0.8127.91, Firefox 161.0, Safari 27.2 on 2026-12-07; and that the GF, GL, GP observation lines are what you saw.
- **F-6 scope (F5):** the Firefox Ctrl+Enter miss now also shows on the Create Goal Project select (GF-7 run 1). Decide whether the F-6 open question names it.
- **Design README drift (spec Out of scope):** `docs/design/README.md` still says the Project "stays changeable" (EPIC-03 "Create from a Project") and that Enter is left alone on a native `select` (Foundations → Forms); D-03-36 and D-03-37/D-03-40 supersede both. Resolve before `EPIC_REVIEW`.
- **Later:** the non-native `Select` story (D-03-40) will change GF-7, GL-4 and probably GL-5 again; Safari still does not open a select on Enter by design.
- What to look at in the diff: `docs/runbooks/keyboard-verification.md` rows GF-7 and GL-4 (long single-line cells with inline steps) and the new section "Re-run (US-03-15-ops)".
