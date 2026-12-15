---
name: context-builder
description: >
  Builds context.md, the context packet of the active Archipelago story: verbatim quotes of every
  BRD rule, epic section, ADR decision, epic decision, design correction and dependency contract
  that binds the story, the rule files later stages must read, what the repository already
  answers, and the candidate questions for the human. Owns the CONTEXT stage, the only story
  stage that opens the product documents; invoked by story-orchestrator.
argument-hint: <StoryId>
---

# Context Builder

Every later stage of the story reads your packet **instead of** the BRD, the epic, the ADRs and
the decisions. What you leave out does not exist for them; what you add costs every one of them.
Follow `docs/workflow/stage-contract.md`. You write only `context.md`.

## Inputs

`story`, the epic (read it whole), `epic_context`, the epic's `decisions.md`, `dependency_spec`
(when the story has `depends_on`), `agents_rules` and `layer_rules` (the layer's `AGENTS.md`, its
pattern index, the module map). Read the code the story touches.

**`epic_context`** (`docs/stories/epic-<nn>/epic-context.md`) is the epic's packet: verbatim
quotes of every BRD rule, PRD statement, ADR decision and design README correction that binds the
epic, in the same Sources format as yours. Select from it; do not read the BRD, the PRD, the ADRs
or the design README whole — they come as **reference** paths. Open a reference by section only
for what the packet lacks: an ID in `story.md` (`brd_refs`, `epic_refs`) or in a passage you
quote that the packet does not have, a row of the cross-cutting table below, or a passage a
`Notes:` line says changed in its source. Quote such a passage from the source file itself, and
name it in the envelope `summary` ("not in the epic packet: BR-021"), so the next backlog amend
adds it. Your quotes are checked against the source files, never against the packet.

When the prompt has no `epic_context` (an epic sliced before the packet existed), the BRD, the
PRD, `docs/adr/` (only `Accepted` ADRs bind) and `docs/design/README.md` (web) are inputs
instead: read them completely, as the steps below assume.

**`deferred_checks`** (only for a `track: manual` story): the `tests.md` of every `DONE` api or
web story of the epic that left a manual check for this pass. Quote each row of their
**Deferred manual checks** (or older **Manual check**) section under Sources, under the
`tests.md` path with the story ID and AC as the label: they are part of this story's checklist.

## How

1. **Collect what binds the story.** Start from the IDs in `story.md` (`brd_refs`, `epic_refs`),
   then follow every reference they make and search the documents for the story's nouns and
   verbs. Take:
   - BRD: each rule (BR-, FR-, NFR-) and each decision (D-) that constrains the behavior, its
     data, errors, limits, permissions or wording.
   - Epic: the story's ACs, the flow and rule sections they belong to, the field and state tables,
     the epic's own decisions and out-of-scope lines that touch the story.
   - ADRs: the **Decision** bullets that apply (error format, IDs, dates, workspace scoping,
     concurrency, pagination, names, idempotency…), not the Context or Options.
   - `decisions.md`: every `DECIDED` entry whose **Affects** names the story, its feature or its
     dependency; every `OPEN` one that affects it (it becomes a question below).
   - Design README (web): the corrections for the screens the story touches and the mockup files
     to open.
   - `dependency_spec`: quote nothing — later stages read it whole. Name the endpoints, errors and
     vector sets the story consumes under **Existing code**.
   - **Cross-cutting rules.** No story names them in `brd_refs`, and a search for the story's
     nouns does not find them, yet they bind whatever has the trigger. Check each row against
     the story and quote the bullets that apply (the smallest passage, as always):

     | The story has…                                  | Read in the BRD                                     |
     | ----------------------------------------------- | --------------------------------------------------- |
     | a create or edit form, on a page or in a dialog | FR-050 (every AC), FR-051 (every AC), NFR-005 Forms |
     | a dialog, a menu or a table                     | the NFR-005 bullet of that element                  |
     | any screen or visible element (web)             | NFR-006, NFR-007                                    |
     | an error or a notification shown to the user    | FR-049                                              |
     | a change of data (api)                          | NFR-002, NFR-003 (and ADR-016 for a repeated save)  |
     | a log line or a diagnostic                      | NFR-004                                             |

     A BRD decision (`D<n>`) that says it **extends** or **supersedes** a rule you quote is
     quoted with it. A row that turns out to miss a rule a later stage needed is fixed here, in
     this table, by the human — say so in the `context_gap` round's **Feedback addressed**.

   - PRD: only a scope or principle statement the BRD and epic do not have. On a contradiction
     the higher source wins (BRD → epic → PRD); note it under **Drift**, do not quote the loser.
2. **Quote, never paraphrase.** Copy each passage exactly as it stands in the source — a table row
   as its row, a bullet as its bullet — as a block quote under its source file and ID (format
   below). The harness checks every quote against the file: a quote that is not found there
   sends the packet back, and a later edit of a quoted passage makes the story stale, while edits
   elsewhere in the document do not. Quote the smallest passage that carries the rule; never a
   whole section for one sentence.
3. **Choose the rule files.** `rules` in the front matter is what every later stage reads in full:
   root `AGENTS.md`, the layer's `AGENTS.md`, the pattern index, the module map (api, web), and
   the pattern **topics** this story needs (`apps/<layer>/docs/patterns/`; the index says when
   each applies). Include the testing topic for every api and web story. Pin each with
   `git log -1 --format=%h --abbrev=12 -- <path>`.
4. **Answer from the repository** what it already answers — a rule, an existing module, component,
   token or helper, the dependency's contract — one line each with the source. The human may veto
   these at `CLARIFICATION`; a question the repository answers wastes their time.
5. **Prepare the questions** the sources leave open, blocking ones first, each with a recommended
   answer. Scan the story against the layer's categories; skip what does not apply, never pad.

   | Layer   | Categories                                                                                               |
   | ------- | -------------------------------------------------------------------------------------------------------- |
   | all     | `scope`, `acceptance` (missing, untestable, contradicting ACs), `terminology`, `dependencies`            |
   | **api** | `rules`, `authz`, `validation`, `errors`, `concurrency`, `data`, `response`, `nfr`                       |
   | **web** | `states`, `design` (panels, corrections), `copy` (`en`/`uk`), `navigation`, `bff`, `a11y`                |
   | **ops** | `environments`, `secrets` (names only), `failure` (rollback), `verification` (evidence per AC), `manual` |

   Ground each in the sources ("GF-03 says X, GOAL-AC-12 says Y"); a generic best-practice
   question is noise. A project-wide convention no ADR covers is not a question for the story: list
   it under **Needs an ADR** — it blocks the story until the ADR is accepted.

## `context.md`

Front matter per `stage-contract.md`, with `inputs` = `story.md` and its version, plus:

```yaml
rules: # read in full by every later stage; a changed commit makes the packet stale
  - { path: AGENTS.md, commit: 3f6e8b8a1c2d }
  - { path: apps/api/AGENTS.md, commit: 780cec0b9e41 }
  - { path: apps/api/docs/api-patterns.md, commit: 780cec0b9e41 }
  - { path: apps/api/docs/patterns/01-unit-of-work.md, commit: 780cec0b9e41 }
  - { path: docs/architecture/module-map.md, commit: f0b4262a11c0 }
```

```markdown
# US-03-02-api — Context

## Story in one line

What the story is really about, as the sources describe it.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-008

> | BR-008 | A Goal name is unique within its Project … |

### docs/epics/EPIC-03_Goals_Management.md

#### GOAL-AC-03

> - **GOAL-AC-03** Given … when … then …

### docs/adr/ADR-015-unique-name-comparison.md

#### Decision — comparison key

> 1. `toLowerCase()` — locale-independent …

## Existing code

| What                       | Where                         | Use                     |
| -------------------------- | ----------------------------- | ----------------------- |
| `normalizeName`, `nameKey` | `apps/api/src/common/name.ts` | reuse, do not duplicate |

## Answered by the repository

| #   | Question                          | Answer                   | Source      |
| --- | --------------------------------- | ------------------------ | ----------- |
| R1  | Is the name unique when archived? | Yes, archived rows count | BR-008, D10 |

## Questions for the human

### Q1 [concurrency] — blocking

- **Question:** …
- **Why it matters:** what changes in the spec, tests or design.
- **Recommended:** the suggested answer and its reason.

## Needs an ADR

None. / The convention, and why this story cannot proceed without it.

## Drift

None. / `PRD §4.2 vs BR-014` — the higher source and what it says.

## Mockups (web)

Files under `docs/design/mockups/` to open, with the states (HTML) or the panel (PNG) each shows.
```

Rules of the **Sources** section, which the harness parses: one `### <repository path>` heading
per source file; under it one `#### <ID or short label>` per passage; the passage as a block
quote (`> `) and nothing else in block quotes. Whitespace and line wrapping may differ from the
source; the words may not.

## Re-entry

- `context_gap` (a later stage found a missing rule): add the passages its `blocking_issues`
  name, and whatever they imply; `version + 1`.
- `REWORK` — a quote is not in its source: re-copy it from the file as it is now. Too long: cut
  quotes that do not constrain this story, shorten **Existing code**; never drop a binding rule.
- The packet went stale (a quoted passage or a rule file changed): re-copy the passage and check
  what the change means. If nothing in the packet's meaning changed — a rule file moved its
  commit, a quote was only reformatted — update the pin or the quote and `updated_at` and keep
  `version`, so later artifacts do not go stale. Otherwise `version + 1`.
- A human rejection to `CONTEXT`: the comment is the feedback.

## Result

`PASS` with `context.md`. `BLOCKED` when a source named by the story does not exist, the story's
references contradict each other beyond what precedence settles, or an ADR is missing — name it.
There is no `CHANGES_REQUIRED` for this stage.
