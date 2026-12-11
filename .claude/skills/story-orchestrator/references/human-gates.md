# Human Gates — `/so:approve`, `/so:reject`

A gate is a stage only a human command moves. No Skill runs at a gate. `resolve` reports it as
`gate`; the script entered it (or skipped it, when its `required_when` does not hold) while
recording the stage before it.

## Gate Summary

Print this when a gate is reached and whenever it is re-reported — short enough to decide from:

```
GATE  HUMAN_SPEC_APPROVAL · US-03-02-api (api, risk normal)
Read      docs/stories/epic-03/US-03-02-api/spec.md (v2)
          docs/stories/epic-03/US-03-02-api/spec-review.md (v1) — verdict PASS
Summary   <the envelope summary of the stage that fed the gate>
Findings  0 blocking · 3 non-blocking (in spec-review.md)
          F2 UI states — the empty state has no text for a filtered list
          F5 goal-table.tsx:41 — comment runs past the line width
Changed   <HUMAN_ACCEPTANCE only: `git diff --stat <base_commit> -- apps packages infra .github | tail -1`>
Promote   <HUMAN_ACCEPTANCE only: the P-items of review.md, one line each, or "none">
Decide    /so:approve [comment]   ·   /so:reject [CONTEXT|CLARIFICATION|SPECIFICATION] <comment>
```

Paths, versions, verdicts and reject targets come from `resolve` → `gate`. For Promote, read only
the **Promote** section of `review.md`. At `HUMAN_SPEC_APPROVAL` and `HUMAN_ACCEPTANCE`, read only
the **Findings** section of the review and list every non-blocking finding under the counts: its
ID, where, and the finding in at most 100 characters — never a judgement of yours on whether to
fix it. The human decides all of them at once: one `/so:reject` names every finding to fix.

## `/so:approve [comment]`

```bash
node scripts/harness.mjs record approve --comment "<comment>"
```

The script refuses unless the stage is a pending gate, every required artifact exists and is
current, and every review among them has `verdict: PASS`. A stale artifact → run `/so:next`,
which routes back. It sets the required artifacts `APPROVED`, records the decision and moves on.
Then, by gate:

- **`HUMAN_SPEC_APPROVAL`, `HUMAN_PLAN_APPROVAL`** — nothing more; the human runs `/so:run` to
  continue.
- **`HUMAN_BACKLOG_APPROVAL`** — `epic-flow.md` → Approving the backlog.
- **`HUMAN_ACCEPTANCE`** — the script marked the story `DONE` (every artifact `APPROVED`, backlog
  row, state reset). You then **promote** and **commit** (below), and, if its result says
  `epic_complete`, start the epic review (`epic-flow.md`); otherwise list the next `READY`
  stories — especially a web story this api story unblocked.
- **`HUMAN_EPIC_ACCEPTANCE`** — do the pre-checks of `epic-flow.md` → Accepting the epic
  **before** `record approve`, the commit, merge and push after it.

### Next after an approval

No command, Skill or hook can run `/clear`: it is a built-in of the CLI that only the human types.
So the Report's `Next:` line names it as the first step wherever the session is no longer needed
(everything is on disk):

| Approved gate            | `Next:`                                                                        |
| ------------------------ | ------------------------------------------------------------------------------ |
| `HUMAN_BACKLOG_APPROVAL` | `/clear`, then `/so:start <first startable story>`                             |
| `HUMAN_SPEC_APPROVAL`    | `/clear`, then `/so:run`                                                       |
| `HUMAN_PLAN_APPROVAL`    | `/so:run`                                                                      |
| `HUMAN_ACCEPTANCE`       | `/clear`, then `/so:start <next story>` (`/so:run` if the epic review started) |
| `HUMAN_EPIC_ACCEPTANCE`  | `/clear`, then `/so:epic <next epic>` (design README → mockups first)          |

Print `/clear` only when the approval and everything after it (promote, commit, merge, push)
succeeded; after a failure the `Next:` line is the command that fixes it.

A comment that decides a product question is not applied by you: tell the human it will be
recorded at the next `CLARIFICATION`, or reject to `CLARIFICATION` now.

### Promote at acceptance

`review.md` → **Promote** lists conventions this story settled that stories of other features
must follow, each with its target file and the exact text. Approving the story approves them:
insert each text verbatim at the named place (a topic under `apps/<layer>/docs/patterns/` plus
its one-line entry in the index, `infra/AGENTS.md`, `AGENTS.md`, or a row of
`docs/architecture/module-map.md`). A comment that names items
to skip (`no promote`, `skip P2`) excludes them. A convention that needs an ADR is never
promoted: the review names it as an ADR to propose.

### Commit at acceptance

One commit per accepted story, on the **epic branch**:

1. The current branch must be `epic.branch`; otherwise do not commit (never on `dev` or `main`):
   say so and leave the tree as is.
2. Stage the story's changes only: `git add -A -- apps packages infra .github docs/runbooks
docs/stories docs/workflow` plus any file a Promote item changed. Anything else changed in the
   tree is listed for the human and not committed.
3. Message:

   ```text
   feat(api): sign in with email and password (US-01-01-api)

   Epic: EPIC-01
   ACs: AC-1…AC-5 (LOGIN-AC-02, SES-AC-11, BR-003)
   Review: PASS, 0 blocking / 3 non-blocking
   ```

   plus the session's commit attribution trailer if one is configured. Title, ACs and rule IDs
   come from the front matter and AC list of `story.md`.

4. Never `--no-verify`. A failing hook: report it; the story stays `DONE`, the tree stays dirty,
   and `/so:start` refuses until the human fixes and commits.

## `/so:reject [TARGET] <comment>`

```bash
node scripts/harness.mjs record reject [TARGET] --comment "<comment>"
```

The comment is required. A first word that is a stage ID must be one of the gate's
`reject_targets` (the script refuses and lists them otherwise); without one the work goes to the
gate's `on_reject`. The target's owner gets the comment as its re-entry on the next step and
revises its artifact in place, so every later gate is passed again.

Both commands run no stage Skill. Only `/so:approve` touches Git: the story commit at
`HUMAN_ACCEPTANCE`, and the accept commit, merge and push at `HUMAN_EPIC_ACCEPTANCE`.
