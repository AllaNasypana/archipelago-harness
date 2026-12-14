# Status Vocabularies

The single source of status values used by the harness. Each enum answers a different question;
never mix them.

| Enum            | Question it answers                     | Stored in                               |
| --------------- | --------------------------------------- | --------------------------------------- |
| Artifact status | Is this document agreed?                | `status:` in artifact front matter      |
| Stage verdict   | What did this automated stage decide?   | `verdict` in the result envelope (§2)   |
| Workflow status | Can the workflow move right now?        | `status:` in `workflow-state.yaml`      |
| Epic status     | Where is the active epic?               | `epic.status:` in `workflow-state.yaml` |
| Story status    | Where is a story in its epic's backlog? | Status column of `backlog.md`           |

---

## 1. Artifact status

| Value      | Meaning                                                                    |
| ---------- | -------------------------------------------------------------------------- |
| `DRAFT`    | Written or revised by its owner; no human has accepted this version yet.   |
| `APPROVED` | A human accepted this version (a gate, or the CLARIFICATION confirmation). |

Rules:

- An artifact is revised in place: its owner increments `version` and resets `status: DRAFT`.
  Git keeps the old text; there are no superseded copies.
- On `/so:approve` the script sets the gate's `required_artifacts` to `APPROVED` (also
  `epic_review` at `HUMAN_EPIC_ACCEPTANCE`); on `DONE` it sets every artifact of the story to
  `APPROVED`. `story-clarifier` sets `clarification` to `APPROVED` itself, because the human
  confirms inside the stage.
- A Skill never changes the status of an artifact it does not own.
- **Staleness** is computed by `scripts/harness.mjs`, never by a Skill:
  - an artifact is stale when a workflow artifact under its `inputs` is now at a higher
    `version`. When an automated story stage passes, `record stage` raises every lower version
    under its output's `inputs` to the current one (the stage ran on the current files; history
    note `inputs pinned: …`), so only a change made after the stage ran makes its output stale;
  - `context.md` is also stale when a passage it quotes is no longer in its source file, or a
    file under its `rules` has a newer commit. A change elsewhere in the BRD, the epic or an ADR
    does **not** make the story stale: only the passages that bind it are watched;
  - a backlog is stale when a document under its `inputs` has a newer commit, until it is
    approved; an epic review is stale when `HEAD` moved past its `reviewed_commit`, and its
    gate then routes back to `EPIC_REVIEW`;
  - a commit pin is current while the file has not changed since that commit: the file's own
    last commit, or any later one.
    A loop-back that revises an approved artifact therefore sends the story through that artifact's
    gate again — routing in `stage-map.yaml` already does this.
- **Stale routing:** on every step (also at a gate) the harness checks the active story's
  artifacts. If one is stale, the story moves back to the earliest stage whose own output is
  stale (history verdict `STALE_INPUT`, note: the reasons); later stages re-run in order and
  every gate on the way is passed again.
- **Refresh without revision:** when `context.md` went stale but nothing in its meaning changed
  (a rule file moved its commit, a quote was only reformatted), `context-builder` updates the pin
  or the quote and `updated_at`; `version` and `status` stay, so later artifacts do not go
  stale. Any content change is a normal revision (`version + 1`, `DRAFT`).
- **Feedback is not an input.** What sent the work back (a review, a later stage's artifact, a
  gate comment) is recorded under `feedback`, never `inputs`, and is not checked for staleness.
  The sender re-runs after the revision, so as an input each would make the other stale forever.
- **Frozen dependencies:** an artifact of a story that is `DONE` (e.g. `dependency_spec`) is
  frozen. A consumer checks only that it exists and is `APPROVED`, never its own inputs: later
  epic decisions do not make it stale. A new decision that contradicts it is an api contract gap
  (`stage-map.yaml` → `web_depends_on_api`), not staleness. A `DONE` story's artifacts are not
  deleted while a story that is not `DONE` depends on it (`depends_on`).

---

## 2. Stage verdict and the result envelope

Every automated or interactive stage ends with one result envelope — the block in
`stage-contract.md` → Result envelope (`stage`, `verdict`, `loop_back_key`, `artifacts`,
`blocking_issues`, `non_blocking_findings`, `summary`). The orchestrator passes it to
`scripts/harness.mjs record stage`, which checks it against the repository before recording.

| Value              | Meaning                                                                                                                           | Orchestrator action                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `PASS`             | Stage goal met; non-blocking findings may exist.                                                                                  | Advance to `next`.                      |
| `CHANGES_REQUIRED` | Correctable problem upstream; `loop_back_key` names a key under this stage's `loop_back`.                                         | Route to the loop-back target.          |
| `BLOCKED`          | Cannot proceed: missing or stale input, open blocking decision, environment failure, or no human confirmation at `CLARIFICATION`. | Hold the stage; show `blocking_issues`. |
| `NEEDS_HUMAN`      | The stage needs a result only the human can produce (a manual verification pass); nothing is wrong.                               | Show what is asked; record the answer.  |

The harness may record something else than the Skill returned:

| Recorded  | When                                                                                                                                                                                                                                                                                                                             | Then                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `REWORK`  | The verdict was `PASS`, but an output is over its size limit, a quote in `context.md` is not in its source, `inputs` lists the artifact of the same or a later stage, the output is stale as written (a pin under `inputs` or `rules` is behind its file), or a re-entry by loop-back or rejection left its `version` unchanged. | The same stage runs again with that list as its re-entry.         |
| `BLOCKED` | An output is missing or its front matter is wrong, the loop-back key is unknown, or a file outside the stage's write paths changed.                                                                                                                                                                                              | Held; the human decides (`/so:next continue`, or accepts a path). |

`CLARIFICATION` returns its envelope only when the interview ends. An interrupted interview
returns nothing: the state stays `IN_PROGRESS` and the next `/so:next` resumes from
`clarification.md`.

Human gates and `DONE` are **stages**, not verdicts. The history markers (`HUMAN_APPROVED`,
`SKIPPED`, …) are listed in `state-schema.md`.

---

## 3. Workflow status

| Value               | Meaning                                                               |
| ------------------- | --------------------------------------------------------------------- |
| `IDLE`              | Nothing runs: no epic, or an epic `IN_DELIVERY` with no active story. |
| `IN_PROGRESS`       | The current stage is runnable (or resumable) by `/so:next`.           |
| `WAITING_FOR_HUMAN` | A human gate is `PENDING`, or the last stage returned `NEEDS_HUMAN`.  |
| `BLOCKED`           | The last stage returned `BLOCKED`, or a workflow invariant failed.    |

`pending_human_gate.status`: `PENDING`, `APPROVED`, `REJECTED`.

---

## 4. Epic status

| Value         | Meaning                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------ |
| `BACKLOG`     | `BACKLOG_SYNC` or `HUMAN_BACKLOG_APPROVAL` is current (also an amend).                     |
| `IN_DELIVERY` | Backlog approved; stories are activated one at a time with `/so:start`.                    |
| `REVIEW`      | Every story `DONE` or `DROPPED`; `EPIC_REVIEW` or `HUMAN_EPIC_ACCEPTANCE` is current.      |
| `DONE`        | Accepted at `HUMAN_EPIC_ACCEPTANCE`, merged into `dev` and pushed; an amend can reopen it. |

---

## 5. Story status

| Value      | Meaning                                                                       |
| ---------- | ----------------------------------------------------------------------------- |
| `PROPOSED` | Written by `BACKLOG_SYNC`; the backlog is not approved yet.                   |
| `READY`    | Backlog approved (or the story was parked); startable per `start-flow.md`.    |
| `ACTIVE`   | The story in the workflow now (at most one); it starts at `CONTEXT`.          |
| `DONE`     | Accepted at `HUMAN_ACCEPTANCE`.                                               |
| `DROPPED`  | Removed from scope by a human; kept for history with the reason in `backlog`. |
