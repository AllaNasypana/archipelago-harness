# Stage Skill Contract

What every stage Skill does the same way. A Skill's own `SKILL.md` adds only what is specific to
its stage. This file and that `SKILL.md` are all a stage needs from the harness: do not open
`stage-map.yaml`, `artifact-schema.md`, `artifact-lifecycle.md` or `stages.md` to run a stage.

## Invocation

`story-orchestrator` passes: epic, story ID, layer, risk, track, stage, the resolved **input
paths**, the **reference paths**, the **output paths** with their size limits, and — when the
stage was re-entered — the **re-entry**:
`at`, `from`, and either a loop-back `key` with `blocking_issues`, a `REWORK` list (too long, a
quote that is not in its source, an input from a later stage, a stale pin, a version a re-entry
did not raise, a comment line past the print width, a lint finding on a line the story added, or
a §8 / §9 pattern line with no exception named),
or the human's `comment`. A stage whose output exists and whose inputs moved gets a **rerun**
instead: the reasons. Never hard-code a path.

## What to read

1. **Every input path, in full.** A missing input → `BLOCKED` naming it. A **reference path** is
   not read in full: open the section you need when the work asks for it (the quote of a rule ID
   in `context.md`, a module's row in the module map) — `grep -n` the ID, then read around it.
2. **`rules`** are binding: root `AGENTS.md` (skip it if it is already in your context as project
   instructions), the layer's `AGENTS.md`, the pattern index and the topic files `context.md`
   lists. A topic the index marks as relevant to your work but that is not in the list may be
   opened too.
3. **`context.md`** stands for the product documents. It quotes every BRD rule, epic section, ADR
   decision, epic decision and design correction that binds the story, under its source and ID.
   Do not open the BRD, PRD, epic, ADRs, `decisions.md` or the design README yourself — except
   **one section by its ID** to verify a quote or follow a reference. A rule that binds the story
   and is missing from the packet is `CHANGES_REQUIRED` + `context_gap` (where your stage has that
   key, otherwise `BLOCKED`), naming the ID. Never work from a rule you read outside the packet.
   `BACKLOG_SYNC` and `EPIC_REVIEW` have the documents among their inputs instead; `CONTEXT`
   has the epic and the epic's packet of quotes (`context-builder` → Inputs).
4. **Code, tests, generated clients and installed library docs** are free to read. Web stages also
   open the mockups `context.md` names (`docs/design/mockups/`).
5. **Web:** this Next.js version differs from older ones. Before you name or use a Next.js API,
   file convention or config flag, read its guide in `apps/web/node_modules/next/dist/docs/` (not
   visible from the repo root) and cite the doc path next to the choice. Memory of older versions
   is not a source.

## Re-entry

Read the sending artifact and fix exactly what its blocking findings, the `REWORK` list or the
comment name; keep the rest. After a human rejection the sending artifact is the review the
re-entry names: a finding ID in the comment ("fix F2") is a row of its Findings table. Revise in place (`version + 1`, `status: DRAFT`), append the
re-entry to `feedback`, and write a **Feedback addressed** section for **this round only** (each
finding or comment → what changed, or why not), replacing the previous round's. A reviewer
running again first marks every blocking finding of its previous version `resolved` or
`still open`. The script checks the `version + 1`: a revision that keeps its version comes back
(`REWORK`), because the stages after it would reuse their old output.

**Rerun.** No re-entry, but your output exists and the prompt names what moved (`spec.md is v4,
read at v3`): an earlier stage was revised. Read that input's **Feedback addressed** section,
change what depends on it and keep the rest (`version + 1`, `status: DRAFT`); do not write the
artifact again from nothing.

After a `HUMAN_INPUT` re-entry the prompt gives what your stage asked and the human's words.

## While working

- Stay in your stage: no work of another stage, no edit to an artifact you do not own, no file
  outside your outputs (and, for `TEST_FIRST` and `IMPLEMENTATION`, the story's layer). The
  harness compares the working tree before and after you; a stray change blocks the stage.
- Rules bind what the story adds or changes. Existing code is changed only where the story needs
  it (the plan lists it under Changes), and what you change then follows the rules. Existing code
  that breaks a rule and that the story does not need to touch is left as it is — not fixed, not
  reported — unless it breaks the app or opens a vulnerability; then report it, without widening
  the story.
- Never invent requirements, limits, fields or conventions. A missing product decision, or a
  project-wide convention without an Accepted ADR (AGENTS.md §5), is `BLOCKED` with the question.
- Quote rule IDs (BR-, FR-, NFR-, epic AC IDs, `D-<epic>-<nn>`, ADR numbers) so every claim is
  traceable; do not copy the rule text again — it is in `context.md`.
- Never edit `docs/workflow/**`, `.claude/**`, `scripts/**` or an `AGENTS.md`; never commit,
  push, branch or stash; never run a destructive database command (one exception: `nest-implementor` → Prisma,
  the test database); never start another agent or ask the human (only `CLARIFICATION` talks to
  them).
- Format only the files you changed (`pnpm exec prettier --write <files>`); never run a
  formatter over the repository or over `docs/`.
- A line you add or change, in a test as in code, leaves no lint warning: run the package's
  `lint` and read its warnings for your files, not only its exit code. `REVIEW` blocks on one.
- Prettier rewraps code, never a comment: a comment line you add or change stays within the
  print width (100). Before they finish, `TEST_FIRST` and `IMPLEMENTATION` run
  `node scripts/pattern-check.mjs --gate` (comment width, and the lint findings on the lines
  the story added or changed) and fix what it prints; the harness runs it again and sends a
  remaining line back (`REWORK`). After a web `IMPLEMENTATION` it also sends back a line that
  breaks the mechanical part of §8 or §9, unless `implementation.md` → Notes for review names
  the file with the exception its topic states; `REVIEW` judges whether the exception holds.
- `IMPLEMENTATION` runs its final checks through Turborepo, so `REVIEW` replays them from the
  cache when nothing changed since: `pnpm turbo run lint typecheck test --filter=<package>`.

## Manual checks

A check no command can make (a real browser, a real provider) is never claimed: a stage reports
only a check it made, with the evidence.

**Api and web stories defer it.** The check is a row in the plan's AC → test matrix marked
`deferred`, then a row of `tests.md` → **Deferred manual checks** (exactly that heading): the AC,
the exact steps, the expected result and the evidence to capture. Nobody makes it inside the
story: `IMPLEMENTATION` leaves it, `REVIEW` raises no finding for it and lists it under "For the
human" as **Deferred to the epic's verification pass**, and the gate does not wait for it. The
epic's verification pass — the `track: manual` ops story — gets every such `tests.md` as an input
of its `CONTEXT` and runs the rows with its own. An AC that only a manual check can prove, with
no automated test at all, is not deferred: it is `specification_gap` (give it a testable part, or
move it to the verification story).

**The `manual` track** (`story.track`, an ops story whose deliverable is a recorded pass) has no
`PLANNING` and no `TEST_FIRST`, so no `plan.md` and no `tests.md`: `spec.md` → Verification is
the checklist (per AC: the runbook rows to add or re-run, the expected result, the evidence),
and `IMPLEMENTATION` writes the runbook rows, then asks for the pass. The loop-back keys
`test_gap` and `plan_gap` do not exist on this track: a wrong check is `specification_gap`.

A manual check that is the story's deliverable (an ops verification pass) and that only the
human can make is asked for with `NEEDS_HUMAN`, not `BLOCKED`: write the artifact with those
rows `not met`, and list in `blocking_issues` what to run and what to report — one observation
per group of rows, since a bare "met" is not evidence. The human's answer comes back as the
re-entry `HUMAN_INPUT`; record only what they stated, under an "Owner attestation" note, and
mark a line that restates the expected text as owner-confirmed. `BLOCKED` stays for what stops
the work: a missing input, an environment failure, a missing decision.

## Test repairs

Tests are the contract of `IMPLEMENTATION`, with one allowance. The implementor may repair a
_technical_ defect in a test file — an import path, a missing `await`, setup or teardown, a
mock's shape, a selector or accessible name that the spec does not fix, a typo — when the test
cannot run or cannot reach its assertion as written, and records every repair in
`implementation.md` (file, what changed, why it is technical). It never changes what a test
expects — a status code, an error code, a value, a text the spec states, the number of calls, or
which cases run — and never deletes, skips or loosens a test; the same holds for an existing test
that `tests.md` does not list. A wrong expectation, an existing test the story makes wrong, or an
AC without a test is `CHANGES_REQUIRED` + `test_gap`, naming each test and why. A test that
expects something other than `spec.md` states is a wrong expectation: the spec wins, the code is
not bent to the test, and the verdict is never `PASS` with the conflict left as a note for
`REVIEW`. When the test
only repeats what `spec.md` states and the spec is what is wrong (two ACs that disagree, a literal
the rules forbid), the key is `specification_gap`, naming the spec line. `REVIEW` reads the
diff of every repaired file: an unrecorded or non-technical change is blocking.

## Size

Each artifact has a byte limit, passed with its output path. An artifact over it is sent back
(`REWORK`), which costs a whole run: check `wc -c <artifact>` against the limit before the
envelope and shorten it then. Write for the next stage, which reads the whole file:

- English, tables and lists before prose, one fact once. Refer to another artifact by section
  instead of repeating it.
- No code beyond a public signature, a DTO field list or a schema fragment. A plan says which
  file, what it does and its signature — the implementor writes the body.
- No command output beyond the line that proves the result (counts, exit code, the failing name).
- No history: what an earlier version said is in Git.

A story whose artifacts cannot fit is too big: return `BLOCKED` proposing the split.

## Front matter

Every artifact you write starts with (keys in this order; the Skill names any extra field):

```yaml
---
artifact_type: specification # the output key you were given
story: US-03-02-api
layer: api
version: 1 # +1 on every content change
status: DRAFT
updated_at: 2026-11-11T10:00:00Z # date -u +%Y-%m-%dT%H:%M:%SZ
produced_by: spec-writer # your Skill
inputs: # the workflow artifacts you were given, with the version you read
  - { path: docs/stories/epic-03/US-03-02-api/story.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/context.md, version: 1 }
feedback: # only after a re-entry: one entry per round, appended, never removed
  - { at: 2026-11-11T10:20:00Z, from: SPEC_REVIEW, key: changes_required }
---
```

`inputs` lists workflow artifacts only (`docs/stories/**`); rule files and product documents are
pinned once, in `context.md`. Never list your own artifact or the artifact of a later stage (the
review or rejection that sent the work back): `feedback` records it, and the script sends such an
artifact back (`REWORK`). When an automated stage passes, the script raises any `inputs` version
that is below the current one: the stage was given the current files. `feedback` copies `at` and `from` from the re-entry, with its `key`
or `comment`. Reviews add `verdict`, the same value as the envelope.

## Result envelope

End your reply with exactly this block and nothing after it:

```yaml
stage: SPEC_REVIEW
verdict: PASS # PASS | CHANGES_REQUIRED | BLOCKED | NEEDS_HUMAN
loop_back_key: null # only with CHANGES_REQUIRED: a key your Skill lists
artifacts: [docs/stories/epic-03/US-03-02-api/spec-review.md]
blocking_issues: [] # with CHANGES_REQUIRED, BLOCKED or NEEDS_HUMAN: at most 10 one-line items, each naming its finding ID
non_blocking_findings: 0 # count; the findings stay in the artifact
summary: One sentence for the human — what was produced, what needs their attention.
```

The envelope is all the orchestrator reads; everything else belongs in the artifact.
