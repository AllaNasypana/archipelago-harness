# Epic Flow — `/so:epic <Epic> [feedback]`

Activate an epic on its own branch, or amend its approved backlog, and run `BACKLOG_SYNC`; close
the epic with `EPIC_REVIEW` and `HUMAN_EPIC_ACCEPTANCE`, which merge it into `dev`. Git names and
rules: `stage-map.yaml` → `git` (read that block only). State and history are written with
`node scripts/harness.mjs record …`, never by hand; `--patch` takes the JSON shown below.

## Preconditions

- **Activate:** no active epic, or the active epic is `DONE`. Another epic `BACKLOG` or
  `IN_DELIVERY` → stop and ask; never replace it.
- **Amend** (feedback given, the epic's `backlog.md` is `APPROVED`): the epic is the active one
  `IN_DELIVERY` or `REVIEW` (fix stories from `EPIC_REVIEW` or a rejected epic acceptance), or it
  is `DONE` and no other epic is active (it is reopened on a new epic branch). No active story,
  or the active story is `BLOCKED` — park it first (below). An active story that is not
  `BLOCKED` → stop and ask.
- `docs/epics/EPIC-<nn>_*.md` exists. Otherwise stop and say so.
- **Design, to activate:** `grep -n -A3 '^## EPIC-<nn>' docs/design/README.md`. The epic's section
  must carry the line `**Reference: the HTML mockups**` (approved mockups). If it lists PNG boards
  instead, or there is no section, stop before anything is changed and ask the human: prepare the
  mockups first (design README → Preparing an epic's mockups), or go on without them (the epic
  has no screens, or they accept the boards and the rework that later mockups bring). Go on only
  on their answer, kept in the `EPIC_ACTIVATED` note; never decide this in Auto Mode.
- **Git, to activate or reopen:** `git status --porcelain` is empty and the current branch is
  `dev`. Run `git fetch origin`; if `origin/dev` exists and `dev` is behind it,
  `git merge --ff-only origin/dev`; if they diverged, stop and ask. The epic branch
  (`epic/<nn>-<slug>`) must not exist yet; if it does, stop and ask. An amend of the active epic
  needs the current branch to be `epic.branch`.

## Steps

1. Activate or reopen: `git switch -c epic/<nn>-<slug> dev` (slug rule in `stage-map.yaml` →
   `git.slug`). Then

   ```bash
   node scripts/harness.mjs record marker --verdict EPIC_ACTIVATED --to BACKLOG_SYNC \
     --note "<branch>" --patch '{"epic":{"id":"EPIC-<nn>","status":"BACKLOG","backlog":"docs/stories/epic-<nn>/backlog.md","branch":"<branch>","activated_at":"<now, UTC ISO-8601>"},"story":null,"current_stage":"BACKLOG_SYNC","status":"IN_PROGRESS","attempt":1,"last_result":null,"pending_human_gate":null,"blocking_issues":[]}'
   ```

   The state change is committed with the first story.

2. **Already approved.** If `backlog.md` exists `APPROVED` and no feedback was given, the epic
   was approved before: use `"status":"IN_DELIVERY"` for the epic, `"current_stage":null` and
   `"status":"IDLE"` in the patch above, report the `READY` stories, and stop.
3. Otherwise run one step (`SKILL.md` → "One step"): `resolve` reuses a current `DRAFT` backlog
   (e.g. a migrated one) or runs `backlog-sync` — mode `new`; `revise` with the feedback on a
   `DRAFT` backlog; `amend` with the feedback on an `APPROVED` one. An amend records
   `record marker --verdict BACKLOG_AMEND --to BACKLOG_SYNC --note "<feedback>" --patch
'{"epic":{"status":"BACKLOG"},"current_stage":"BACKLOG_SYNC","status":"IN_PROGRESS","attempt":1}'`
   instead of `EPIC_ACTIVATED` and keeps `activated_at`; pass the feedback to the Skill.
4. A recorded `PASS` enters `HUMAN_BACKLOG_APPROVAL` (`human-gates.md`): the human reviews
   `backlog.md` and the story files.

## Approving the backlog

`record approve` sets the backlog `APPROVED`, every `PROPOSED` story `READY`, the epic
`IN_DELIVERY` and the state `IDLE`, with one `BACKLOG_APPROVED` event. You then:

- set stories under **Amendment → Drop on approval** to `DROPPED` in the Status column, with the
  reason in a note under the table, and record `record marker --verdict DROPPED --note
"<StoryId>: <reason>"` for each;
- if every story is now `DONE` or `DROPPED` (an amend that added none), start the epic review
  (below); otherwise recommend the first story: the earliest `READY` one in table order whose
  `depends_on` is `DONE` or empty.

Rejection (`/so:reject <feedback>`) goes back to `BACKLOG_SYNC`; the next `/so:next` runs
`backlog-sync` in `revise` mode with that feedback (`amend` again if the backlog was approved
before this round).

## Parking a blocked story

Before an amend, a `BLOCKED` active story is parked: set it `READY` in the backlog's Status
column and record

```bash
node scripts/harness.mjs record marker --verdict PARKED --note "<blocking issue>" \
  --patch '{"story":null,"current_stage":null,"status":"IDLE","attempt":1,"last_result":null,"pending_human_gate":null,"blocking_issues":[],"non_blocking_findings":0}'
```

A story is **dropped** the same way, only on the human's explicit instruction with a reason:
`DROPPED` in the Status column, the reason in a note under the table, verdict `DROPPED`.

A parked story's artifacts stay; a later `/so:start` begins at `CONTEXT` and reuses whatever is
still current. Its uncommitted code and tests in `apps/` or `packages/`
would block the next `/so:start` (clean tree): ask the human to stash them
(`git stash push -u -m "<StoryId> parked" -- apps packages`) and put the stash name in the
`PARKED` note; never stash or discard yourself.

## Restarting an epic

Only on the human's explicit instruction (e.g. after the harness changed): re-slice an epic whose
backlog was approved, keeping delivered work.

1. No active story (park a `BLOCKED` one first).
2. Keep `DONE` / `DROPPED` rows and their `story.md`. Every other story goes back to `PROPOSED`
   and its `story.md` is removed (`git rm`); artifacts of `DONE` stories may be removed only if
   no unfinished story depends on them (`artifact-lifecycle.md` §1). Agreements in removed
   artifacts that later stories need are promoted to the pattern files or an ADR first.
3. `backlog.md`: `version + 1`, `status: DRAFT`, a short "Re-slice pending" note.
4. `history.jsonl` may start fresh (the old one stays in Git; name its commit in the first note):
   `EPIC_ACTIVATED` to `HUMAN_BACKLOG_APPROVAL`, then `HUMAN_REJECTED` to `BACKLOG_SYNC` with the
   human's re-slice feedback as `note`. This is the one exception to append-only.
5. State, through `record marker --verdict EPIC_RESTARTED --to BACKLOG_SYNC --note "<feedback>"`
   with a patch: `epic.status: BACKLOG`, `epic.branch` (create the branch as in Steps 1 if there
   is none), `current_stage: BACKLOG_SYNC`, `status: IN_PROGRESS`. The next `/so:run` runs
   `backlog-sync` in `revise` mode with that feedback.

## Epic review

When a story's approval reports `epic_complete` (every story `DONE` or `DROPPED`), after that
story's commit:

```bash
node scripts/harness.mjs record marker --verdict EPIC_REVIEW_STARTED --to EPIC_REVIEW \
  --patch '{"epic":{"status":"REVIEW"},"current_stage":"EPIC_REVIEW","status":"IN_PROGRESS","attempt":1}'
```

`/so:run` (or `/so:next`) then runs `epic-reviewer` like any automated stage; a recorded `PASS`
enters `HUMAN_EPIC_ACCEPTANCE`. `CHANGES_REQUIRED` + `backlog_gap` goes to `BACKLOG_SYNC` in
`amend` mode with the blocking issues as feedback: the new stories are delivered as usual on the
same branch, and the epic comes back here when they are `DONE`. An `epic-review.md` written
before `HEAD` moved is stale and the review runs again.

### Fixes after an epic review

A `PASS` review may list non-blocking findings in documents (a pattern topic, the design README,
`decisions.md`, the backlog). They are not stories. At `HUMAN_EPIC_ACCEPTANCE` the human says,
for all findings at once, which to fix now, which to hand off and which to leave. Then, in this
session:

1. Make every fix in **one** commit on the epic branch, `docs(epic-<nn>): …` naming the finding
   IDs. Never one commit per finding: each commit makes the review stale.
2. Every artifact whose content changes gets `version + 1` and a new `updated_at`
   (`decisions.md`, `backlog.md`); a status the human approved stays.
3. A finding that waits is a `decisions.md` entry with `Hands off to: EPIC-<nn>`, naming the
   epic whose `backlog-sync` carries it over. "A later story" is not a receiver.
4. The human's confirmations (manual checks seen, a reading confirmed) go into one
   `decisions.md` entry, in their words.
5. `/so:run`: the stale review is routed back and runs as a delta review (`resolve` → `delta`),
   which keeps the recorded checks. A new finding it raises about the fix is decided at the
   gate; it does not need another commit unless the human asks for one.

The same holds for a harness fix (`.claude/`, `scripts/`, `docs/workflow/`) made while the
epic waits at this gate: `chore(harness): …`, one commit, then the delta review.

## Accepting the epic — `/so:approve` at `HUMAN_EPIC_ACCEPTANCE`

Refuse unless nothing outside `docs/stories` and `docs/workflow` is uncommitted, the current
branch is `epic.branch`, `epic-review.md` has `verdict: PASS`, and `git rev-parse --short=12
HEAD` equals its `reviewed_commit`. Then, in order; stop at the first failure and report the exact
command left for the human:

1. **Pre-check, nothing changed yet.** `git fetch origin`. If `origin/dev` exists and `dev` is
   behind it, it must fast-forward (`git merge-base --is-ancestor dev origin/dev`); diverged →
   stop. `git merge-tree --write-tree <origin/dev or dev> HEAD` must report no conflict; a
   conflict → `status: BLOCKED` ("merge conflict with dev"), stop: the human resolves it on the
   epic branch, then `/so:run` re-runs `EPIC_REVIEW`.
2. **Close the epic on its branch.** `node scripts/harness.mjs record approve --comment
"<comment>"` (the review `APPROVED`, the epic `DONE`, `EPIC_ACCEPTED` and `EPIC_DONE`).
   Commit: `git add -A -- docs/stories docs/workflow`, message `chore(harness): accept <EPIC-nn>`
   (`git.epic_accept_commit`).
3. **Merge.** `git switch dev`; if `origin/dev` moved, `git merge --ff-only origin/dev`; then
   `git merge --no-ff epic/<nn>-<slug>` with the subject and body from `git.epic_merge`. No
   commit is ever made on `dev` itself; the merge commit is the only new one there.
4. **Push.** `git push origin dev` (`-u` the first time). The approval is the human's
   authorization for this push; `.claude/settings.json` still asks them to confirm the command.
   A rejected push → stop; never force.
5. **Clean up.** `git branch -d epic/<nn>-<slug>` (safe delete: it is merged).

If step 3 or later fails, the epic is `DONE` on its branch but not merged: report it with the
exact remaining commands; `/so:status` shows it (`status-flow.md`).

The next `/so:epic` may then activate another epic from `dev`.

Rejection (`/so:reject <comment>`) → `BACKLOG_SYNC` in `amend` mode with the comment as feedback.
