# Run Flow — `/so:run` and `/so:next`

`/so:next` performs one step of `SKILL.md` → "One step". `/so:run` repeats that step until a
human is needed, at most **14 steps** per call (a story has 7 automated stages and the interview,
plus loop-backs).
With `/so:next continue`, first `record continue`.

## Loop (`/so:run`)

1. Run one step. Every step starts with a fresh `resolve`: the files are the only state, never
   what an earlier step remembers. The `record` that ends a step and the `resolve` that starts
   the next may be one shell command, joined with `&&`: a refused `record` exits 1, so that
   `resolve` does not run.
2. Stop when the step stopped (no stage, a problem, a block, a gate), when the current branch is
   not the epic branch (a `problem`), at `CLARIFICATION` in Auto Mode, or at the step cap (say
   so; `/so:run` again continues).
3. `CLARIFICATION` (not Auto Mode): run the interview in this session. When `story-clarifier`
   returns its envelope, record it and go on; do not ask the human to run `/so:next`.
4. `NEEDS_HUMAN` (`status: WAITING_FOR_HUMAN` with no gate): show the `blocking_issues` as the
   list of what the stage asks, and stop. When the human answers in this session, record their
   words unchanged — `record continue --answer "<answer>"` — and go on: the stage runs again
   with the answer as its re-entry. A `BLOCKED` stage that asks a question is answered the same
   way; a bare `record continue` runs it again without one. Never answer for the human, and
   never shorten what they said.
5. Between steps keep only the one-line reports.

At the end print the Report of `SKILL.md`.

## Subagent prompt

Agent tool, `subagent_type: stage-runner`, `model` from `resolve`. Build the prompt from the
`resolve` JSON only — paths, never file contents:

```text
Stage: <STAGE>   Skill: <skill>   Epic: <EPIC-nn>   Story: <StoryId|none>
Layer: <api|web|ops>   Risk: <normal|high>   Track: <story.track|full>   Base commit: <story.base_commit>
Inputs:
  - <key>: <path>[, <path>…]
Reference (open a section when needed, never in full; only when resolve has `reference`):
  - <key>: <path>[, <path>…]
Notes: <each line of resolve.notes; omit when empty>
Outputs:
  - <key>: <path> (limit <n> bytes)
Checks (REVIEW): <commands from resolve.checks>
Delta (EPIC_REVIEW, when resolve has `delta`): since <delta.since>, changed: <delta.files>
Rerun (when resolve has `rerun`): your <rerun.artifact> exists; revise it, because <rerun.reasons>
Re-entry: none
  | at <timestamp> from <STAGE>: key <key>; blocking issues: <list>; read <sending artifact>
  | at <timestamp>: REWORK — <list>
  | at <timestamp> from <GATE>: comment "<comment>"; read <reentry.artifacts> (the review the comment's finding IDs refer to)
  | at <timestamp>: HUMAN_INPUT — asked: <reentry.blocking_issues>; the human answered: "<reentry.comment>"
```

`BACKLOG_SYNC` also gets its mode (`new`, `revise`, `amend`) and the feedback (`epic-flow.md`).
Skipped inputs (no `dependency_spec`, no `design_index` for api and ops, no `deferred_checks`
outside a `track: manual` story, no plan or tests on that track) are simply absent. For
`reference.adr` pass the folder `docs/adr/` instead of the file list.

## Context

- Everything needed to continue is on disk: the human may `/clear` at any gate and run `/so:run`
  again in a fresh session. Where the Report says so: `human-gates.md` → Next after an approval.
- The human can interrupt at any time; the last recorded transition is consistent. A command
  killed while it wrote is finished by the next command (its JSON then has `recovered`). A
  stage whose subagent was interrupted has an open run and no result: the next `resolve`
  decides, never a remembered run id (`SKILL.md` → The script, "After an interruption").
- An interrupted `CLARIFICATION` records nothing; the next step resumes from `clarification.md`.
