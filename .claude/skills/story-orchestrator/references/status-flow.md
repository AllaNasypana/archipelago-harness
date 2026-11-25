# Status Flow — `/so:status`

**Read-only.** No Skill, no `record`, no file change.

```bash
node scripts/harness.mjs resolve
git status --short | head -20
git branch --show-current
git log --oneline dev..HEAD | head -20
```

Report from that output:

- Health: `IDLE`, `HEALTHY`, `WAITING_FOR_HUMAN`, `BLOCKED`, or `INCONSISTENT` (any `problems`
  entry about the state or the branch; an epic `DONE` whose branch still exists unmerged — name
  the remaining commands of `epic-flow.md`).
- Epic: ID, status, story counts by status. Story: ID, layer, risk, `depends_on`.
- Stage, attempt, the model it will run on, `reentry` (what it must answer), `reuse`.
- `stale_route` with its reasons; `problems`; `blocking_issues`.
- At a gate: the Gate Summary of `human-gates.md`.
- Git: the branch against `epic.branch`, uncommitted files, commits ahead of `dev`.
- The recommended next command.

With no active story: the `READY` stories in backlog order, marking those whose `depends_on` is
not `DONE` or that have an unfinished earlier story; warn about uncommitted changes in `apps/` or
`packages/`; recommend the first startable one.
