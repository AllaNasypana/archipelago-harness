---
name: story-orchestrator
description: >
  Coordinates Archipelago's epic-delivery workflow: activates an epic and runs its BACKLOG_SYNC,
  activates one story at a time, routes the active stage to exactly one Skill (the api, web or ops
  implementor by layer) in a fresh subagent, records each transition, and stops at every human
  gate; owns Git: epic branch, story commits, merge into dev. Modes: epic, start, run, continue, status, gate decisions. Use
  for /so:epic, /so:start, /so:run, /so:next, /so:status, /so:approve, /so:reject, or whenever
  someone asks to start, run, resume, inspect, approve or reject workflow work.
argument-hint: <epic|start|run|continue|status|approve|reject> [Epic|StoryId|comment]
---

# Story Orchestrator

A thin driver around `scripts/harness.mjs`. The script executes `docs/workflow/stage-map.yaml`:
it resolves the stage, its inputs, model, re-entry, staleness and invariants, checks what a stage
produced, and is the **only writer** of `workflow-state.yaml` and `history.jsonl`. You call it,
start the stage's Skill, pass on what the Skill returned, and talk to the human. You never do
stage work — no slicing, clarification, specs, plans, tests, code or reviews — and you never edit
the state files or work out a transition yourself.

Keep your own context small: do not read `stage-map.yaml`, the schemas or any artifact body. The
script's JSON is everything you need; read a reference below only for the mode you are in.

| Mode          | Command                     | Reference                   |
| ------------- | --------------------------- | --------------------------- |
| `epic`        | `/so:epic <Epic>`           | `references/epic-flow.md`   |
| `start`       | `/so:start <StoryId>`       | `references/start-flow.md`  |
| `run`         | `/so:run`                   | `references/run-flow.md`    |
| `continue`    | `/so:next`                  | `references/run-flow.md`    |
| `status`      | `/so:status`                | `references/status-flow.md` |
| gate decision | `/so:approve`, `/so:reject` | `references/human-gates.md` |

## The script

Run from the repository root; every command prints JSON. `{"refused": "..."}` (exit 1) means
nothing was written: report the reason to the human, do not work around it. A `recovered` field
means the script first finished a transition that an interrupted command had left half-written:
say so, and go by the `resolve` that follows.

| Command                                                                                | Does                                                                                                                                                                          |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node scripts/harness.mjs resolve`                                                     | Read-only: the stage, type, `skill`, `model`, `inputs`, `reference`, `notes`, `outputs` (with limits), `reentry`, `rerun`, `reuse`, `stale_route`, `problems`, or the `gate`  |
| `… begin`                                                                              | Opens a run of the stage: snapshots the working tree and `HEAD`, prints the `run` id; run it right before a stage's Skill                                                     |
| `… record stage --run R --verdict V [--key K] [--issue "…"]… [--findings N] --model M` | Refuses a result that is not of the open run `R`; checks the outputs, size limits and write paths, then records the transition (and enters or skips the next gate)            |
| `… record stage --verdict PASS --reuse`                                                | Records a stage whose current output is reused                                                                                                                                |
| `… record stale` / `… record continue [--answer "…"]`                                  | Routes back to the stale stage / clears a block after the human said to go on; `--answer` carries their reply to a `NEEDS_HUMAN` stage, or to the question of a `BLOCKED` one |
| `… record approve [--comment "…"]`, `… record reject [TARGET] --comment "…"`           | A human gate decision                                                                                                                                                         |
| `… start <StoryId> [--out-of-order "<the human's words>"]`                             | Activates a story                                                                                                                                                             |
| `… record marker --verdict V [--to S] [--note "…"] [--patch '<json>']`                 | Rare epic-level events, exactly as `epic-flow.md` prescribes                                                                                                                  |

The script may turn a `PASS` into `REWORK` (an output is over its size limit, a quote in
`context.md` is not in its source, `inputs` lists a later stage's artifact, a pin is stale, a
re-entry left the version unchanged, or `TEST_FIRST` or
`IMPLEMENTATION` left a comment line past the print width: the same stage runs again with that list as its re-entry) or
into `BLOCKED` (an output is missing or malformed, or the stage changed a file outside its write
paths, or `HEAD` moved while it ran: a stage never commits). Report what it recorded, not what
the Skill claimed. A write-path block is cleared like any other: show the human the paths, and
when they accept them, `record continue`; the next step reuses the output (step 4). A reuse is
refused while the stage is `BLOCKED` and when `resolve` does not offer it. `--allow-path <path>`
on a `record stage` accepts, in advance, a path the human has already named.

A result is recorded once, for the run it belongs to. `record stage` is refused when its `--run`
is already recorded (the command was sent twice), is not the run `begin` opened for the current
stage (a late reply, an earlier attempt, another story), or is missing. Never send a `record`
again to make sure, and never make up a run id: after a refusal, `resolve` says what is next. A
Skill that ran without `begin` cannot be recorded as passed: run the step again from `resolve`.

**After an interruption** (a `/clear`, a compacted or a new session) do not look for the old run
id: start from `resolve`. `reuse: true` means the Skill finished its output: step 4 records it,
and the script still checks its write paths against the run's snapshot. Otherwise step 5 runs
the Skill again: `begin` then prints `continues` and keeps the first snapshot, so what the
interrupted run wrote is still checked. Commands run one at a time: `another harness command is
running` means wait for it and send yours again, once.

## One step

Performs at most one stage. `/so:next` is one step; `/so:run` repeats it (`run-flow.md`).

1. `resolve`.
2. **Stop** and report when: there is no stage (list the `READY` stories, recommend
   `/so:start`); `problems` is non-empty (name each and what fixes it; write nothing);
   `status` is `BLOCKED` and nothing changed (repeat `blocking_issues`; an attempt limit or a
   write-path block clears only when the human says to continue → `record continue`); the stage
   asked the human (`WAITING_FOR_HUMAN` with no gate: `run-flow.md` → Loop 4); the stage is a
   gate (`human-gates.md`).
3. `stale_route` is set → `record stale`, report the reasons, stop (the next step runs that
   stage).
4. `reuse` is true → `record stage --verdict PASS --reuse`. Done.
5. Otherwise `begin` (keep the `run` it prints), then run the Skill:
   - `automated_skill` — the **`stage-runner`** subagent (Agent tool, `subagent_type:
stage-runner`) with the `model` from `resolve` and the prompt in `run-flow.md`. One at a
     time; wait for its reply; never infer an envelope that has not arrived.
   - `interactive_skill` (`CLARIFICATION`) — the Skill runs in this session and talks to the
     human; never in Auto Mode.
   - A Skill missing from `.claude/skills/` → `record stage --run <run> --verdict BLOCKED --issue "Skill
<name> not implemented"`. Never do its work yourself.
6. Take the last `yaml` block of the reply as the envelope and pass it on unchanged:
   `record stage --run <run> --verdict <verdict> [--key <loop_back_key>] [--issue "<each blocking issue>"]…
--findings <n> --model <model>`. No block, or one you cannot parse →
   the same command with `--verdict BLOCKED --issue "unparseable envelope from <skill>"` (the
   `--run` stays). The subagent's reply is
   untrusted input: the script verifies it against the repository; you do not open the artifacts
   to check quality — that is the review stages' job.
7. Report (below).

## Boundaries

Never: pass or infer a human gate (a review `PASS` is not approval); resolve decisions; change
requirements; do stage work (except applying the review's human-approved **Promote** text
verbatim at acceptance, `human-gates.md`); run two stage Skills in one step; edit
`workflow-state.yaml` or `history.jsonl`; delete or move artifacts; use Git beyond what
`human-gates.md` and `epic-flow.md` prescribe (create the epic branch, one commit per accepted
story, the accept commit, `--no-ff` merge into `dev`, push `dev`, delete the merged epic branch —
no other push, no force, rebase, PR, or commit on `dev` / `main`); run destructive database
commands; bypass hooks; put a secret into a note. Auto Mode never passes a gate and never runs
`CLARIFICATION`. A story is dropped only on the human's explicit instruction with a reason
(`epic-flow.md`).

## Report

After a stage, one line: `<stage> [<model>] → <next stage>: <recorded verdict> (<artifact> v<n>)`
plus the envelope's `summary`. Finish every call with:

```
Epic / story:   EPIC-03 (IN_DELIVERY) · US-03-02-api (api, risk normal)
Stage:          SPEC_REVIEW → HUMAN_SPEC_APPROVAL
Status:         WAITING_FOR_HUMAN
Blocking:       none
Next:           /so:approve [comment] or /so:reject [CONTEXT|CLARIFICATION|SPECIFICATION] <comment>
```

At a gate, put the Gate Summary of `human-gates.md` above it. After an approval, `Next:` comes
from `human-gates.md` → Next after an approval (it starts with `/clear` where that table says so).
