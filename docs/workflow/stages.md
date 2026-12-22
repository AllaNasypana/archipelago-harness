# Workflow Stages (for people)

How Archipelago delivers an epic, in one page. The normative definition is
[`stage-map.yaml`](stage-map.yaml); [`scripts/harness.mjs`](../../scripts/harness.mjs) executes
it. Agents do not read this file: a stage reads [`stage-contract.md`](stage-contract.md) and its
own Skill.

## The flow

```text
DESIGN    HTML mockups of the epic drawn and approved (docs/design/README.md) — before /so:epic, not a stage

EPIC      /so:epic ──► BACKLOG_SYNC ──► [backlog approval] ──► stories … ──► EPIC_REVIEW ──► [epic acceptance] ──► merge into dev

STORY     /so:start ─► CONTEXT ─► CLARIFICATION ─► SPECIFICATION ─► SPEC_REVIEW ─► [spec approval]
                        (opus)     (you, live)                        (fresh)
                     ─► PLANNING ─► [plan approval, risk: high only] ─► TEST_FIRST ─► IMPLEMENTATION ─► REVIEW ─► [acceptance] ─► commit
                                                                          (red)         (green)        (fresh)
```

A recorded manual verification pass (an ops story with `track: manual`) skips `PLANNING` and
`TEST_FIRST`: its spec is the checklist, `IMPLEMENTATION` writes the runbook rows and asks you
for the results.

`[…]` is a human gate: only `/so:approve` or `/so:reject` moves it. `/so:run` drives everything
between gates; each automated stage runs in a fresh `stage-runner` subagent.

## Who reads what

The product documents are large (the BRD alone is ~100 KB), so they are read whole **once per
epic**: `BACKLOG_SYNC` also writes `epic-context.md`, the quotes that bind the epic, and each
story's `CONTEXT` selects from it (an epic without that file falls back to the documents).

| Stage            | Skill                                 | Reads                                                                                                            | Writes                                                 |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `BACKLOG_SYNC`   | `backlog-sync`                        | epic, BRD, PRD, ADRs, design README, rules                                                                       | `backlog.md`, `story.md`, decisions, `epic-context.md` |
| `CONTEXT`        | `context-builder`                     | story, epic, epic context, decisions, dependency spec, rules; a document section by ID for what the packet lacks | `context.md`                                           |
| `CLARIFICATION`  | `story-clarifier`                     | story, context                                                                                                   | `clarification.md`, story changes                      |
| `SPECIFICATION`  | `spec-writer`                         | story, context, clarification, dependency spec, rule files                                                       | `spec.md`                                              |
| `SPEC_REVIEW`    | `spec-reviewer`                       | the same + spec; spot-checks quotes against their sources                                                        | `spec-review.md`                                       |
| `PLANNING`       | `implementation-planner`              | story, context, spec, spec review, dependency spec, rule files                                                   | `plan.md`                                              |
| `TEST_FIRST`     | `test-writer`                         | story, spec, plan, dependency spec, rule files; the module map by section                                        | tests, `tests.md`                                      |
| `IMPLEMENTATION` | `nest-` / `next-` / `ops-implementor` | story, spec, plan, tests, dependency spec, rule files; context and the module map by section                     | code, `implementation.md`                              |
| `REVIEW`         | `story-reviewer`                      | story, context, spec, plan, tests, implementation, dependency spec, rule files + the story diff; runs the checks | `review.md`                                            |
| `EPIC_REVIEW`    | `epic-reviewer`                       | backlog, decisions, epic, rule files; file lists per commit                                                      | `epic-review.md`                                       |

**`context.md` — the context packet.** `CONTEXT` quotes, word for word, every rule that binds the
story (BRD rules, epic ACs and sections, ADR decisions, epic decisions, design corrections), each
under its source and ID, lists the rule files to read, what the repository already answers, and
the questions for you. Later stages read the packet instead of the documents. A stage that
misses a rule sends the story back (`context_gap`); it never reads around the packet.

**Rule files.** Root `AGENTS.md`, the layer's `AGENTS.md`, the pattern index
(`apps/<layer>/docs/<layer>-patterns.md`) and only the pattern topics the story needs
(`apps/<layer>/docs/patterns/`).

## What keeps it honest

| Mechanism           | What it does                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quote check         | Every quote in `context.md` must be found in its source file. A later edit of a quoted passage makes the story stale; edits elsewhere do not.     |
| Size limits         | Each artifact has a byte limit (`stage-map.yaml` → `limits`). Over it, the stage runs again and shortens it (`REWORK`). A plan holds no code.     |
| Write paths         | The tree is compared before and after each stage: a stage may change its own artifact, and tests or code only in the story's layer.               |
| Fresh reviewers     | `SPEC_REVIEW` and `REVIEW` run in a subagent that did not write what it reviews. A review `PASS` is never your approval.                          |
| Tests first         | Tests fail before code exists. The implementor may repair a technical defect in a test and must list it; it may never change what a test expects. |
| Attempt limit       | A stage entered more than three times by loop-backs since your last decision stops and asks you.                                                  |
| Deterministic state | Transitions, staleness, re-entry and history are computed by the script, not by a model.                                                          |
| Permissions         | `.claude/settings.json` denies force-push, `reset --hard`, `--no-verify`, `--amend`, rebase; every push asks you.                                 |

## Loop-backs and rejections

| From             | Key                                                                                     | Goes to                                              |
| ---------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `SPECIFICATION`  | `context_gap`                                                                           | `CONTEXT`                                            |
| `SPEC_REVIEW`    | `changes_required` / `clarification_gap` / `context_gap`                                | `SPECIFICATION` / `CLARIFICATION` / `CONTEXT`        |
| `PLANNING`       | `specification_gap`                                                                     | `SPECIFICATION`                                      |
| `TEST_FIRST`     | `plan_gap` / `specification_gap`                                                        | `PLANNING` / `SPECIFICATION`                         |
| `IMPLEMENTATION` | `partial` / `test_gap` / `plan_gap` / `specification_gap`                               | itself / `TEST_FIRST` / `PLANNING` / `SPECIFICATION` |
| `REVIEW`         | `implementation_issues` / `test_gap` / `plan_gap` / `specification_gap` / `context_gap` | the named stage                                      |
| `EPIC_REVIEW`    | `backlog_gap`                                                                           | `BACKLOG_SYNC` (amend)                               |

`/so:reject [STAGE] <comment>` sends work back from a gate; the comment is the feedback. A revised
artifact gets `version + 1`, later artifacts become stale and their stages and gates run again.

## Running it

| Command                      | Use                                                                           |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `/so:epic <Epic> [feedback]` | Activate an epic on its branch and slice it; with feedback, amend its backlog |
| `/so:start <StoryId>`        | Activate a `READY` story                                                      |
| `/so:run`                    | Run stages until you are needed (a gate, the interview, a block)              |
| `/so:next [continue]`        | Run one stage; `continue` clears a block you looked at                        |
| `/so:approve`, `/so:reject`  | Decide a gate                                                                 |
| `/so:status`                 | Where things are (read-only)                                                  |

Everything is on disk, so `/clear` at any gate and `/so:run` again in a fresh session: that keeps
the orchestrator's own context small. No command can run `/clear` for you; after an approval the
report's `Next:` line starts with it where the session is no longer needed. The same facts without an agent:
`node scripts/harness.mjs resolve`.

**Risk.** `risk: high` (authentication and sessions, a migration that changes existing data or
tables, more than one module, authorization or the outbox, production operations) adds the plan
gate and a stronger model. A new table of the story's own module is normal risk.

**Git.** One local branch per epic (`epic/<nn>-<slug>` from `dev`), one commit per accepted story,
then `--no-ff` into `dev` and push at epic acceptance. Only the orchestrator touches Git.

## Files

| File                                                       | Holds                                                                                                                                   |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `stage-map.yaml`                                           | Stages, inputs, loop-backs, gates, models, limits, write paths                                                                          |
| `artifact-paths.yaml`                                      | Where each artifact lives and who writes it                                                                                             |
| `stage-contract.md`                                        | What every stage Skill does the same way (the one file a stage reads)                                                                   |
| `artifact-schema.md`, `artifact-lifecycle.md`              | Front matter; statuses, staleness, verdicts                                                                                             |
| `state-schema.md`                                          | `workflow-state.yaml`, `history.jsonl`, the script's commands                                                                           |
| `.claude/skills/`, `.claude/agents/stage-runner.md`        | The stage Skills and the subagent that runs them                                                                                        |
| `.claude/hooks/log-tool.mjs`, `scripts/harness-report.mjs` | Telemetry: every tool call is logged to `.harness/tool-log.jsonl` (not committed); the report shows what each stage read and its tokens |

## Decisions

| Topic           | Decision                                                                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Story source    | `BACKLOG_SYNC` cuts the active epic into stories under `docs/stories/epic-<nn>/` (2026-11-11)                                                                                                  |
| Design          | A section of `spec.md` per layer, not a separate stage (2026-11-11)                                                                                                                            |
| Implementor     | One `IMPLEMENTATION` stage, Skill chosen by layer: api, web, ops (2026-11-09, ops 2026-11-25)                                                                                                  |
| Web tests       | Vitest + Testing Library — [ADR-001](../adr/ADR-001-web-testing.md) (was OQ-4); real-browser checks with Playwright — [ADR-021](../adr/ADR-021-browser-checks-for-web-stories.md) (2026-12-21) |
| Story ID        | `US-<epic>-<nn>-<layer>` (2026-11-09)                                                                                                                                                          |
| Workflow size   | Compact flow; plan gate for `risk: high` only (2026-11-11); migration rule narrowed (2026-11-25)                                                                                               |
| Git flow        | Epic branch from `dev`, one commit per story, `--no-ff` merge and push at epic acceptance                                                                                                      |
| Context packet  | Product documents are read by `BACKLOG_SYNC` and `CONTEXT` only; other stages read `context.md` (2026-11-25)                                                                                   |
| Clarification   | Preparation in a subagent (`CONTEXT`), the interview in the main session (2026-11-25)                                                                                                          |
| State           | Written only by `scripts/harness.mjs`; `stage-runner` subagent; permission denies (2026-11-25)                                                                                                 |
| Test repairs    | The implementor may repair technical defects in tests, recorded and reviewed (2026-11-25)                                                                                                      |
| Artifact size   | Hard byte limits with `REWORK` (2026-11-25)                                                                                                                                                    |
| Patterns        | Index + topic files; Promote only what another feature must follow (2026-11-25)                                                                                                                |
| Epic review     | Targeted checks on the seams between stories, no whole-epic diff (2026-11-25)                                                                                                                  |
| Mockups         | Drawn and approved before `/so:epic`, outside the stages; `/so:epic` asks when they are missing (2026-11-27)                                                                                   |
| Models          | A web or ops `SPECIFICATION` runs on opus from the first attempt (`model_by_layer`); api starts on sonnet; a `REWORK` re-entry is not escalated (2026-12-10)                                   |
| Input versions  | The script raises outdated `inputs` versions when a stage passes, so a forgotten pin costs no re-run (2026-12-09)                                                                              |
| Cheap findings  | A lint warning or a mechanical fix in a story's line is blocking; the gate lists every non-blocking finding (2026-12-10)                                                                       |
| Pattern check   | `scripts/pattern-check.mjs` checks a web story's added lines against the mechanical part of §8 and §9; run by the implementor and `REVIEW` (2026-12-10)                                        |
| Comment width   | `pattern-check.mjs --width`: a comment line a story adds past the print width is `REWORK` for `TEST_FIRST` / `IMPLEMENTATION`, every layer (2026-12-11)                                        |
| Shared cache    | `IMPLEMENTATION` ends with `pnpm turbo run lint typecheck test --filter=<package>`, so `REVIEW` replays unchanged results from the cache (2026-12-11)                                          |
| Manual track    | An ops recorded pass (`track: manual`) skips `PLANNING` and `TEST_FIRST`; its spec is the checklist (2026-12-12)                                                                               |
| Deferred checks | An api or web story never waits for a manual check: it lists it under `tests.md` → Deferred manual checks and the epic's verification pass runs it (2026-12-12)                                |
| Reference       | `TEST_FIRST` and `IMPLEMENTATION` open `context.md` and the module map by section instead of reading them whole (`reference`) (2026-12-12)                                                     |
| Epic context    | `BACKLOG_SYNC` writes `epic-context.md`; `CONTEXT` selects from it instead of reading the BRD, PRD, ADRs and design README whole (2026-12-12)                                                  |
| Lint gate       | `pattern-check.mjs --gate`: a lint finding on a line a story added is `REWORK` for `TEST_FIRST` / `IMPLEMENTATION`, like a wide comment (2026-12-12)                                           |
| Re-entry checks | The script sends back a stale pin or an unraised version (`REWORK`), names why a stage reruns, and gives an answer its question (2026-12-14)                                                   |
| Run identity    | `begin` opens a run; `record stage --run` refuses a result sent twice or from another attempt, stage or story; no snapshot, no pass (2026-12-20)                                               |
| Whole writes    | A transition goes through a journal: an interrupted command is finished by the next one; a torn history line stops every command (2026-12-20)                                                  |
| Durable journal | The journal and the run snapshot live in `.harness/`, not `node_modules`; the state counts the history events it was written after; one command at a time (2026-12-20)                         |
| Quality bar     | AGENTS.md §5.2 and the layer sections: planner, implementors, test-writer and reviewers weigh simplicity, data access, concurrency and test design alike; severity by impact (2026-12-20)      |
| Pattern gate    | After a web `IMPLEMENTATION` the script sends back a §8 / §9 line whose exception `implementation.md` does not name; `REVIEW` judges the named ones (2026-12-20)                               |
| Spec findings   | `SPEC_REVIEW`: a finding fixed inside the spec without a human decision is blocking, as in `REVIEW` (2026-12-11)                                                                               |
| Loop keys       | `IMPLEMENTATION` may return `specification_gap`; a rejection's re-entry names the review its finding IDs refer to (2026-12-10)                                                                 |
| Context         | `CONTEXT` checks a table of cross-cutting BRD rules (forms, dialogs, 320 px) against every story (2026-12-10)                                                                                  |
| Red tests       | A test must fail at its assertion, with the arrange step passing (2026-12-09)                                                                                                                  |
| Spec tests      | `spec.md` has a Tests table (case ID, level, assertion) that writer and `SPEC_REVIEW` share; test files and affected existing tests stay with `PLANNING` (2026-12-19)                          |
