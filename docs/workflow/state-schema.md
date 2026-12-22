# Workflow State Schema

Schema of the mutable harness files. Nobody edits them by hand: a stage Skill returns a result
envelope (`stage-contract.md`), `story-orchestrator` passes it to `scripts/harness.mjs`, and the
script validates it and writes both files.

| File                                | Writer                                  |
| ----------------------------------- | --------------------------------------- |
| `docs/workflow/workflow-state.yaml` | `scripts/harness.mjs` only              |
| `docs/workflow/history.jsonl`       | `scripts/harness.mjs` only, append-only |

| Command (`node scripts/harness.mjs …`)                                                                                                      | Effect                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolve`                                                                                                                                   | What runs next and with what — stage, Skill, model, inputs, outputs, re-entry, rerun, reuse, staleness, problems, or the gate. Writes nothing of its own                                          |
| `begin`                                                                                                                                     | Opens a run of the current stage: snapshots the working tree and `HEAD` (`.harness/`) and prints the `run` id its `record stage` must name                                                        |
| `verify`                                                                                                                                    | Read-only: the output checks `record stage` would apply                                                                                                                                           |
| `record stage --run r --verdict … [--key …] [--issue …] [--findings n] [--model m] [--allow-path p]`, `record stage --verdict PASS --reuse` | Refuses a result that is not of the open run, and a reuse of a `BLOCKED` stage or of an output `resolve` does not offer for reuse; checks outputs, limits and write paths; raises outdated `inputs` versions of a passed output; records the transition; enters or skips the next gate |
| `record approve` / `record reject [TARGET]`                                                                                                 | A gate decision (`--comment`)                                                                                                                                                                     |
| `record stale` / `record continue [--answer …]`                                                                                             | Stale routing / clearing a block on the human's word; `--answer` is their reply to a `NEEDS_HUMAN` or `BLOCKED` stage, kept on the event (at most 6000 chars)                                     |
| `record marker --verdict … [--patch json]`                                                                                                  | Rare epic-level events (`epic-flow.md`)                                                                                                                                                           |
| `start <StoryId>`                                                                                                                           | Activates a story at the first story stage                                                                                                                                                        |

**One transition, written whole.** A transition is its history events and the state after them.
The script writes both into a journal (`.harness/transition.json`: Git-ignored, and outside
`node_modules`, so a reinstall or a cache cleanup does not lose it) before it
touches either file, appends the events, replaces the state file by a rename, and removes the
journal. Every command starts by finishing a journal an interrupted command left, and says so
(`recovered`); it refuses, and changes nothing, when the history is not what that command left
or holds a line that is not a whole JSON record. So the state is never ahead of the history or
behind it, and a repeated command never writes an event twice. The state also records how many
events the history held when it was written (`history_events`): when the two differ — the journal
of an interrupted transition was deleted, or one file was edited or restored alone — every
command refuses and says which lines are in question; only the owner repairs that.

**One command at a time.** A command holds `.harness/lock`, created exclusively, while it runs.
A second one waits up to ten seconds, then refuses. A lock whose process is gone is removed
under a second exclusive file (`.harness/lock.reclaim`), so two commands cannot both take it; a
command removes only its own lock when it ends. Two approvals or two copies of a `record` sent
together therefore run one after the other, and the second is refused by the state the first
left. A process id that the system has given to another program reads as running: the command
refuses, and the owner deletes the lock (below).

**One result per run.** `begin` gives each run of a stage an id; the event that records it carries
the id as `run`. `record stage` refuses an id that an event already has, an id that is not the
open run of the current stage and story, and (except `--reuse`, and a `BLOCKED` raised before
any run) no id at all. A run's write paths are always checked: against its snapshot, plus a
`HEAD` that moved while it ran, because a stage never commits and a commit would hide its files.
A `--reuse` is checked too when a run of the stage is open and unrecorded, and a `begin` after
such a run keeps that run's snapshot: what an interrupted Skill wrote is still compared.

Story statuses live in the epic's `backlog.md` (`artifact-paths.yaml`), not here. Keep state
short: identifiers, statuses, counts and paths. Findings and reasoning belong in artifacts.

---

## Recovery (the owner, by hand)

The script repairs what it can prove: a transition whose journal is whole. It refuses the rest
and changes nothing; an agent never repairs these files (`AGENTS.md` §8). When a command
answers `refused` for one of the reasons below:

1. **Read the refusal and look.** `git diff -- docs/workflow` shows what changed since the last
   commit; `ls .harness` shows a journal (`transition.json`) or a lock.
2. **Copy first.** Copy `workflow-state.yaml`, `history.jsonl` and `.harness/` outside the
   repository before any edit.
3. **Find the last whole transition.** `history_events: N` in the state is the number of history
   lines the state was written after: line N is the last event the state knows.
4. **Repair the one thing named.**
   - _State written after N events, history holds more:_ the extra lines are a transition whose
     state was never written. Delete them from `history.jsonl`; the workflow is back before that
     transition and the command can be repeated.
   - _Events missing, or a line that is not whole JSON:_ restore the line or the file from the
     copy, `git diff` or `git checkout -- docs/workflow/history.jsonl` (with the state file,
     when that returns both to the last commit).
   - _An interrupted transition cannot be finished:_ the history changed after the interruption.
     Restore it to what the refusal describes, or delete `.harness/transition.json` and treat it
     as the first case.
   - _Another harness command is running, and none is:_ delete `.harness/lock` and
     `.harness/lock.reclaim`.
5. **Check before going on.** `node scripts/harness.mjs resolve` must answer without `refused`
   and name the stage you expect; then `/so:status`.

## `workflow-state.yaml`

One active epic, at most one active story inside it.

```yaml
version: 2
epic: # null when no epic is active
  id: EPIC-03
  status: IN_DELIVERY # see Epic status
  backlog: docs/stories/epic-03/backlog.md
  branch: epic/03-goals-management # stage-map.yaml → git.epic_branch; created at activation
  activated_at: 2026-11-11T09:00:00Z
story: # null between stories
  id: US-03-02-web
  layer: web
  track: manual # only when story.md has it (stage-map.yaml story_rules.tracks); stages with `skip_when_track` are recorded SKIPPED
  risk: normal # normal | high
  depends_on: US-03-02-api # or null
  path: docs/stories/epic-03/US-03-02-web/story.md
  base_commit: e9c4b12 # HEAD at /so:start; REVIEW diffs the story against it
  activated_at: 2026-11-11T10:00:00Z
status: IN_PROGRESS # see Workflow status
current_stage: PLANNING # epic_stages or story_stage_order id; null when nothing runs
previous_stage: HUMAN_SPEC_APPROVAL
attempt: 1 # 1 + entries into current_stage by loop-back or REWORK since the last human decision
last_result: # null before the first stage
  stage: HUMAN_SPEC_APPROVAL
  verdict: HUMAN_APPROVED
  recorded_at: 2026-11-11T11:00:00Z
  artifacts:
    - { type: specification, path: docs/stories/epic-03/US-03-02-web/spec.md, version: 2 }
  loop_back_key: null # with CHANGES_REQUIRED: the key from the envelope
  blocking_issues: [] # with CHANGES_REQUIRED: copied from the envelope (the target's to-do list)
  comment: null # with HUMAN_APPROVED / HUMAN_REJECTED: the human's comment
pending_human_gate: null # see below
blocking_issues: [] # short strings, only when BLOCKED
non_blocking_findings: 0 # running count for the active story
updated_at: 2026-11-11T11:00:00Z
history_events: 412 # events in history.jsonl when this file was written; every command checks it
```

`epic.status` and `status` use the epic and workflow status enums in
[`artifact-lifecycle.md`](artifact-lifecycle.md).

### `pending_human_gate`

Non-null exactly when `current_stage` is a human gate.

```yaml
pending_human_gate:
  stage: HUMAN_PLAN_APPROVAL
  status: PENDING # PENDING | APPROVED | REJECTED
  required_artifacts:
    - { type: implementation_plan, path: docs/stories/epic-03/US-03-02-web/plan.md, version: 1 }
  automated_verdict: null # verdict of the review feeding this gate, if any
  requested_at: 2026-11-11T11:30:00Z
  decided_at: null
  decided_by: null
  comment: null
```

### Transition rules

1. Only `scripts/harness.mjs` changes this file, after a stage result or a human command, and
   appends one event to `history.jsonl` per transition (two when a gate is skipped or a story or
   epic closes).
2. `/so:epic` needs no active epic, or one that is `DONE`; with feedback it amends the active
   epic's (or a `DONE` epic's) approved backlog (`epic-flow.md`). `/so:start` needs an epic
   `IN_DELIVERY`, no active story, a story `READY` in its backlog (or a `US-00` story it lists),
   its `depends_on` story (if any) `DONE`, every earlier story in the table `DONE`
   or `DROPPED` (or the human's confirmation), and a clean `apps/` + `packages/` tree. The first
   stage is `CONTEXT`.
3. `PASS` → `next`. `CHANGES_REQUIRED` → the `loop_back` target; `REWORK` → the same stage. Both
   count as an entry into their target: `attempt` is 1 + the entries into that stage since the
   last human decision, so two stages sending work back and forth are bounded too; past
   `max_attempts` the stage is `BLOCKED` until `/so:next continue`. The event keeps the key and
   the `issues`, which the target's owner receives as its re-entry. `BLOCKED` → stay,
   `status: BLOCKED`. `NEEDS_HUMAN` → stay, `status: WAITING_FOR_HUMAN` with no pending gate and
   `attempt` unchanged; `record continue --answer` makes the stage run again with the answer as
   its re-entry (`HUMAN_INPUT`), on the stage's usual model. The re-entry carries the `issues` of
   the stage's last `NEEDS_HUMAN` or `BLOCKED` event as what was asked. A `BLOCKED` the Skill
   returned itself, cleared without an answer, runs the stage again; one the script put on a
   `PASS` (a stray path) leaves the output to be reused.
4. A gate with `required_when` that does not hold is skipped: one history event with verdict
   `SKIPPED`, then the gate's `on_approve`.
5. Entering a human gate sets `WAITING_FOR_HUMAN` and fills `pending_human_gate`. `/so:approve`
   → `on_approve`; `/so:reject` → `on_reject` or a listed `reject_targets` stage.
6. A stale artifact of the active story (`artifact-lifecycle.md` §1) moves `current_stage` back
   to the earliest stage whose output is stale: one `STALE_INPUT` event, never forward. The
   epic gates do the same: a stale backlog returns `HUMAN_BACKLOG_APPROVAL` to `BACKLOG_SYNC`,
   a stale epic review returns `HUMAN_EPIC_ACCEPTANCE` to `EPIC_REVIEW`.
7. A review `PASS` is never human approval. Auto Mode never passes a gate or runs `CLARIFICATION`.
8. Reaching `DONE` sets the story `DONE` in `backlog.md` and resets `story`, `current_stage`,
   `previous_stage`, `last_result`, `blocking_issues` and `non_blocking_findings`; `status: IDLE`.

---

## `history.jsonl`

One JSON object per line, append-only, never rewritten — except an epic restart the human orders
(`epic-flow.md` → Restarting an epic).

```json
{
  "timestamp": "2026-11-11T11:00:00Z",
  "epic": "EPIC-03",
  "story": "US-03-02-web",
  "from_stage": "SPEC_REVIEW",
  "to_stage": "HUMAN_SPEC_APPROVAL",
  "skill": "spec-reviewer",
  "model": "opus",
  "verdict": "PASS",
  "artifacts": ["docs/stories/epic-03/US-03-02-web/spec-review.md"],
  "attempt": 1,
  "note": null
}
```

`verdict` is a stage verdict (`PASS`, `CHANGES_REQUIRED`, `BLOCKED`, `NEEDS_HUMAN`, `REWORK`) or a lifecycle
marker: `EPIC_ACTIVATED`, `BACKLOG_APPROVED`, `ACTIVATED`, `HUMAN_APPROVED`, `HUMAN_REJECTED`,
`SKIPPED`, `DONE`, `EPIC_REVIEW_STARTED`, `EPIC_ACCEPTED`, `EPIC_DONE`, `BACKLOG_AMEND`,
`PARKED`, `DROPPED`, `EPIC_RESTARTED`, `CONTINUED`, `STALE_INPUT`. A `CHANGES_REQUIRED`,
`REWORK`, `BLOCKED` or `NEEDS_HUMAN` event also carries `loop_back_key` and `issues` (at most 10
one-line strings); a `BLOCKED` or `NEEDS_HUMAN` event carries `envelope_verdict`, the verdict the Skill returned; an event that records a run of a stage carries `run`, the id `begin` gave it (absent on older events, on a reuse with no open run and on a block raised before a run); a `CONTINUED` event that answers the stage carries `answer`. Notes are cut at 600 characters (a rejection's comment at 6000: the stage receives it whole) and refused when they look like a secret. Epic-stage
events have `story: null`. For human decisions `skill` and `model` are `null` and `note` holds the comment. `model` is the
model an automated stage ran on (`stage-map.yaml` → `models`), `"session"` for `CLARIFICATION`.
