# Archipelago Harness — Token Efficiency and Quality Preservation Audit

Date: 2026-12-19 · Branch audited: `epic/06-weekly-focus-planning` at `c3d41cd` · Analysis only: no
harness file, artifact, state or commit was changed; this report is the only write.

Labels used throughout: **[M]** measured from transcripts, `history.jsonl` or `tool-log.jsonl`;
**[V]** verified by reading the file named; **[E]** estimate, with its assumption; **[A]** assumption.

## 1. Executive summary

- **Cost of an accepted story [M]:** median **$12.4** API-equivalent (p75 $17.5, p90 $22.9, n = 153),
  about 15.7 M tokens, of which roughly 94% are cache reads. Stage subagents are 74% of it, the
  orchestrator session 26%.
- **The cost is rising [M]:** median $10.2 for stories started 11-26…12-09, **$17.3** for stories
  started since 12-13. Runs per story barely moved (11.5 → 12.2); each run got more expensive and
  more of them are repeats.
- **Repeat runs are 28% of story-stage cost [M]** ($487 of $1,713). Since 12-13 the first
  SPEC_REVIEW rejects 94% of api specs (15/16) and 79% of web specs (11/14); the first REVIEW
  rejects 50% of api and 71% of web stories. Human rejection rates did not fall to match.
- **Largest single context item [V][M]:** `docs/architecture/module-map.md` grew from 6 KB (11-25)
  to 75 KB (12-10) to **117 KB** today and is a full-read `rules` input of five stages.
- **The token report cannot be trusted [M]:** `harness-report.mjs` printed 208.7 M cache-read tokens
  for US-06-21-api; the de-duplicated subagent total is 19.4 M (about 10× over).
- **Recommended first phase:** P0 — fix measurement (a de-duplicating aggregator, no workflow
  change), then P2 items that need no model or gate change (module map as reference, mechanical
  findings caught before review).

## 2. Audit scope and limitations

- **Read [V]:** `AGENTS.md`, `stage-map.yaml`, `stage-contract.md` (What to read, Re-entry),
  `stage-runner.md`, `harness-report.mjs`, `log-tool.mjs`, `settings.json`, the orchestrator Skill
  and its `run-flow.md` / `human-gates.md`; targeted sections of `harness.mjs` (model choice, size
  check, reuse), `pattern-check.mjs` (header, gate), `story-reviewer` and `spec-reviewer` Skills.
- **Not read in full:** `harness.mjs` (52 KB), the other Skills, `artifact-*.md`, `state-schema.md`,
  `stages.md`, layer `AGENTS.md` files. Claims about them are limited to sizes and telemetry.
- **Data [M]:** 330 session transcripts and 1,894 subagent transcripts (2026-11-18 … 12-19),
  `history.jsonl` (3,386 events from 11-12), `tool-log.jsonl` (60,053 records from 11-25).
- **Limits:**
  - Subscription quota is not observable. All money figures are API-equivalent at list prices
    (Opus 5.5 $4 / $5 / $0.20 / $20, Sonnet 5.5 $2 / $2.50 / $0.10 / $10, Fable 5.2 $8 / $10 / $0.20 / $40
    per MTok input / 5-min cache write / cache read / output; 1-hour writes at 2× input). Do not
    read them as quota share.
  - 16 of 169 DONE stories predate the transcripts and are excluded. EPIC-01 main-session cost is
    not attributable (no tool log yet).
  - Main-session tokens are attributed to a story by the nearest earlier tool-log record of the
    same session: approximate, and $525 of main-session cost had no active story (ad-hoc work,
    harness maintenance, analyses like this one).
  - Period comparisons are confounded by story complexity (EPIC-06 `focus`) and by harness changes
    made on 12-09…12-14.
  - Defects found after acceptance are not recorded anywhere, so escaped-defect rate is unknown.

## 3. Current Harness architecture [V]

- **Epic level:** BACKLOG_SYNC (opus) → HUMAN_BACKLOG_APPROVAL → stories → EPIC_REVIEW (opus, fresh)
  → HUMAN_EPIC_ACCEPTANCE (accept commit, `--no-ff` merge into `dev`, push).
- **Story level:** CONTEXT (opus) → CLARIFICATION (interactive, session model) → SPECIFICATION
  (sonnet; opus for web, ops and high risk) → SPEC_REVIEW (opus, fresh) → HUMAN_SPEC_APPROVAL →
  PLANNING (sonnet; opus high risk) → HUMAN_PLAN_APPROVAL (high risk only) → TEST_FIRST (sonnet) →
  IMPLEMENTATION (sonnet) → REVIEW (opus, fresh) → HUMAN_ACCEPTANCE → DONE (one commit).
- **Model choice** (`harness.mjs` ≈ line 638): any loop-back, rejection or attempt ≥ 2 → `escalate_to:
  opus`, except `REWORK` and `HUMAN_INPUT` re-entries; else high-risk model, else layer model, else
  the stage default.
- **Isolation:** every automated stage is one `stage-runner` subagent whose prompt carries paths
  only; it returns a YAML envelope the script verifies against the tree.
- **Deterministic guards in `harness.mjs`:** size limits, write-path snapshot, verbatim-quote check
  of `context.md`, version pins and staleness routing, `reuse` of current outputs, attempt cap (3),
  `pattern-check --gate` after TEST_FIRST and IMPLEMENTATION.
- **Tracks:** full; `manual` (ops verification pass: no PLANNING, no TEST_FIRST). `risk: high` adds
  the plan gate and the stronger model.
- **Git:** only the orchestrator writes; destructive commands are denied in `settings.json`.

## 4. Existing strengths (keep)

- Product documents are opened by BACKLOG_SYNC and CONTEXT only; later stages read the packet.
  Telemetry agrees: no BRD/PRD reads in PLANNING, TEST_FIRST or IMPLEMENTATION [M].
- Prompts carry paths, never contents; the orchestrator never opens artifact bodies.
- `REWORK` is not escalated; size limits hold: 0 over-limit artifacts in EPIC-02…06 except one
  `tests.md` [M], and only 9 size REWORKs in 3,386 events.
- `reuse`, version pins and `stale_route` prevent silent reuse of stale outputs (30 STALE_INPUT
  events routed correctly).
- TEST_FIRST and IMPLEMENTATION take `context` and the module map as `reference`, not full reads.
- Reviewers send check output to a log file and read the tail (story-reviewer §1): check output is
  not a material token cost (§12).
- Cache read share of input is 92–96% in every stage [M]: prompt caching already works well.

## 5. Measured token consumption baseline [M]

Whole period, de-duplicated by API message id:

| Scope | Requests | Cache write | Cache read | Output | API-equivalent |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stage subagents — Opus | 24,425 | 131.4 M | 2,216.7 M | 17.4 M | $1,449 |
| Stage subagents — Sonnet | 11,477 | 62.1 M | 996.5 M | 12.1 M | $376 |
| Main session — Fable | 6,329 | 22.1 M | 723.2 M | 4.3 M | $668 |
| Main session — Opus | 9,161 | 22.0 M | 934.8 M | 4.0 M | $443 |
| **Total** | | | | | **≈ $2,937** |

Uncached input is negligible (< 0.11 M tokens). Main-session writes use the 1-hour cache; subagent
writes the 5-minute cache.

Per accepted story (n = 153):

| Group | n | Median $ | p75 | p90 | Median runs | Repeat-run share | Orchestrator share |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 153 | 12.4 | 17.5 | 22.9 | 10 | 16%* | 26% |
| api | 51 | 10.0 | 13.2 | 17.5 | 9 | 14%* | 29% |
| web | 92 | 13.8 | 18.4 | 27.0 | 11 | 16%* | 23% |
| ops | 10 | 16.4 | 18.2 | 18.8 | 12 | 24%* | 40% |
| risk normal | 127 | 12.3 | 17.6 | 22.9 | 10 | 16%* | 27% |
| risk high | 26 | 13.1 | 17.2 | 20.6 | 10 | 14%* | 23% |
| track manual | 4 | 17.9 | 18.2 | 18.2 | 10 | 26%* | 38% |

\* Share of runs whose prompt carried a re-entry or rerun. Counting every run of a stage after its
first for the story (which also catches the repeat reviews) gives **28%** overall ($487 of $1,713).

By start date: 11-26…12-09 median $10.2 (n = 73); 12-10…12-12 $13.2 (n = 39); ≥ 12-13 $17.3 (n = 33).

## 6. Monitoring accuracy assessment

Verified defects of `scripts/harness-report.mjs` and `.claude/hooks/log-tool.mjs`:

| # | Defect | Evidence |
| --- | --- | --- |
| M1 | Usage is summed per transcript line; one API message is written once per content block | 71,600 usage lines for 36,124 messages in subagent transcripts (1.98×), 1.54× in main [M] |
| M2 | A subagent's `PostToolUse` records carry the **main** transcript path (`agent_transcript_path` arrives only on `SubagentStop`), so every agent group adds the whole main session | hook line `transcript: payload.agent_transcript_path ?? payload.transcript_path` [V] |
| M3 | The same transcript is printed and summed once per group | US-06-21-api: 30 token lines over 12 distinct transcripts [M] |
| M4 | Net effect | Report: 208.7 M cache read, 9.2 M cache write; de-duplicated subagents: 19.4 M and 1.1 M [M] |
| M5 | No model, no price, no totals per story, no first-run vs repeat split | report source [V] |
| M6 | Commands are cut to the first line and 60 characters, so wrapped check commands are invisible | REVIEW shows ≈ 0 `turbo` / `test:int` calls per run although every review runs them [M] |
| M7 | File reads made inside the newer `REPL` tool carry no path | 699 `REPL` calls in December, none with `path` [M] |
| M8 | `history.jsonl` records the requested alias (`opus`), not the resolved model, and no tokens | schema [M] |
| M9 | The `subagent_tokens` figure in a completion notice is the final context size, not consumption | IMPLEMENTATION today: 126,964 reported; 2.08 M cache read + 118 k write billed [M] |

What is sound: stage attribution of subagents (0 mismatches between the prompt's `Stage:` and the
hook's stage, wherever both exist), agent ids, and model ids in transcripts (no run mixed models). Zero-usage
`<synthetic>` messages exist and must be skipped. No sidechain messages were found in main
transcripts, so subagent usage is not double-counted there.

The aggregation used for this audit is a 90-line script kept outside the repository
(`/private/tmp/claude-501/s/782240867845/scratchpad/agg.mjs`); P0 proposes promoting its logic.

## 7. Stage-level consumption analysis [M]

| Stage | Runs | Total $ | $ / run | First runs | Repeat-prompt runs | Peak context / run |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| CONTEXT | 158 | 323 | 2.04 | 149 | 9 | 313 k |
| SPECIFICATION | 322 | 315 | 0.98 | 168 | 154 | opus 169 k · sonnet 82 k |
| REVIEW | 274 | 307 | 1.12 | 251 | 23 | 173 k |
| SPEC_REVIEW | 314 | 285 | 0.91 | 283 | 31 | 127 k |
| TEST_FIRST | 232 | 203 | 0.88 | 181 | 51 | sonnet 137 k |
| IMPLEMENTATION | 334 | 160 | 0.48 | 215 | 119 | sonnet 81 k |
| PLANNING | 182 | 120 | 0.66 | 177 | 5 | opus 241 k · sonnet 84 k |
| BACKLOG_SYNC | 46 | 72 | 1.57 | 19 | 27 | 208 k |
| EPIC_REVIEW | 27 | 40 | 1.47 | 13 | 14 | 197 k |

- **Model effect on one stage:** first-run SPECIFICATION costs $1.93 on Opus and $0.40 on Sonnet;
  PLANNING $1.66 and $0.40. Opus runs hold 2–3× the context for 1.2–1.9× the tool output. The cause
  is not established (tokenisation, retained reasoning, mockup images, harder stories) [A]. The
  price list alone (2×) understates the gap.
- **Every subagent starts at 26–31 k tokens** before its first tool result.
- **Orchestrator:** median 67 requests and $3.17 per story (p90 117 and $6.68), at an average
  102–114 k tokens of context per request; it ran on Fable or Opus in all but 9 requests.
- **CONTEXT** is the dearest single run and did not get cheaper when `epic_context` arrived:
  $1.92–2.34 per first run in EPIC-02…04, $2.11–2.20 in EPIC-05…06.

## 8. Context and instruction audit

Mandatory full reads per stage run today (bytes on disk [V]):

| Item | Size | Read by |
| --- | ---: | --- |
| `docs/architecture/module-map.md` | 117,181 | `rules` of CONTEXT, SPECIFICATION, SPEC_REVIEW, PLANNING, REVIEW (api, web) |
| Root `AGENTS.md` | 17,329 | every stage (`stage-contract` lets a stage skip it when already in context) |
| `stage-contract.md` | 12,557 | every stage |
| Stage `SKILL.md` | 4.9–13.5 k | its stage |
| Layer `AGENTS.md` + pattern index | api 13.7 k · web 18.1 k | CONTEXT, SPECIFICATION, SPEC_REVIEW, PLANNING, REVIEW |
| Pattern topics CONTEXT chose | api ≈ 14 k (4 topics) · web ≈ 82 k (11 topics, US-06-07-web) | same five stages |

- **Module map (finding F1).** It is half of a web story's rules and about 70% of an api story's.
  The `focus` row alone is one ≈ 7 KB cell that narrates each story's endpoints, checks and status
  codes. The reviewer Skill says what is *not* for promotion: "how this feature works (that is its
  code)". The rows accumulate exactly that. Telemetry shows the file opened in at least 111 of 158
  CONTEXT and 95 of 253 REVIEW runs; shell loops hide the rest (M6).
- **Root `AGENTS.md`** is already in a subagent's project instructions; 116 of 158 CONTEXT runs and
  20–28 reviewer runs opened it again anyway [M]. Small per run; the contract's skip rule is not
  followed reliably.
- **`stage-contract.md`** holds sections only some stages need (Manual checks, Test repairs).
  At 12.5 KB the saving from splitting is small; not recommended (§17).
- **Web pattern topics:** 11 of 13 topics were bound to one form story. Whether CONTEXT over-selects
  cannot be judged from telemetry; an owner spot-check is cheaper than a mechanism.
- **Next.js docs** were opened in 12–37 runs per stage: within the contract and bounded.
- **Main-session overhead:** the session loads about 90 skills and 6 MCP servers (Postman plugin,
  platform docs, artifacts, GitHub, Docs, easel) that the delivery flow does not use. Their token
  cost was not measured [A].

## 9. Artifact dependency matrix

Sizes are current files [M]; "read" is the share of that stage's runs that opened it by `Read`
(shell reads add to it).

| Artifact | Producer | Consumers (full read) | p50 / p90 bytes | Limit | Notes |
| --- | --- | --- | ---: | ---: | --- |
| `epic-context.md` | BACKLOG_SYNC | CONTEXT | 36.5 k, 79.8 k (2 files) | 80,000 | EPIC-06 sits at the limit; no CONTEXT saving measured |
| `decisions.md` | BACKLOG_SYNC, CLARIFICATION | CONTEXT, EPIC_REVIEW | 25–53 k | none | 18.8 KB per CONTEXT run; grows through the epic |
| `story.md` | BACKLOG_SYNC | all | 2.4 k / 3.4 k | — | fine |
| `context.md` | CONTEXT | SPECIFICATION, SPEC_REVIEW, PLANNING, REVIEW; reference for IMPLEMENTATION | 27.4 k / 33.8 k | 36,000 | read 4× in full per story plus repeats; carries verbatim quotes and pins — keep whole |
| `clarification.md` | CLARIFICATION | SPECIFICATION, SPEC_REVIEW | 6.6 k / 11.0 k | 16,000 | fine |
| `spec.md` | SPECIFICATION | SPEC_REVIEW, PLANNING, TEST_FIRST, IMPLEMENTATION, REVIEW; next story's `dependency_spec` | 17.7 k / 29.0 k | 24,000 | read 371× in 186 SPECIFICATION runs (re-reads while editing) |
| `spec-review.md` | SPEC_REVIEW | PLANNING (full), SPECIFICATION on re-entry | 6.2 k / 8.0 k | 8,000 | PLANNING needs only the open non-blocking findings |
| `plan.md` | PLANNING | TEST_FIRST, IMPLEMENTATION, REVIEW | 14.8 k / — | 18,000 | fine since EPIC-02 |
| `tests.md` | TEST_FIRST | IMPLEMENTATION, REVIEW | 8.7 k / 14.4 k | 12,000 | hashes are needed by REVIEW |
| `implementation.md` | IMPLEMENTATION | REVIEW | 4.4 k / 7.4 k | 8,000 | fine |
| `review.md` | REVIEW | human gate; IMPLEMENTATION / TEST_FIRST on re-entry | 9.2 k / 11.7 k | 12,000 | fine |
| `epic-review.md` | EPIC_REVIEW | human gate | 12–34 k | none | fine |

Artifact reads are not where the tokens go: a whole story's artifact set is about 90 KB, less than
the module map. No lossy summary of any artifact is proposed.

## 10. Model routing assessment

First SPEC_REVIEW of a story, by the model that wrote the spec [M]:

| Period | api · sonnet | api · opus | web · sonnet | web · opus |
| --- | ---: | ---: | ---: | ---: |
| EPIC-01…04 | 3/21 (14%) | 6/18 (33%) | 29/48 (60%) | 13/35 (37%) |
| EPIC-05…06 | 14/15 (93%) | 7/7 (100%) | — | 15/20 (75%) |

- **The Opus override for web specs** was supported when made (60% → 37%). It has no current
  control group, and Opus web specs are now rejected 75% of the time. Keep it for now; it is not
  the lever.
- **The stage-map comment "api stays on sonnet (1 of 15)" is stale:** api Sonnet specs now come back
  14 of 15 times, and Opus api specs 7 of 7. The rejection rate moved with the date, not the model.
- **After one rework round** the next review rejects 5% (api, Opus rewrite) and 20% (web, Opus
  rewrite). Sonnet rewrites: 0/7 web, 2/5 ops — too few to conclude.
- **Escalation volume:** 147 SPECIFICATION, 87 IMPLEMENTATION and 47 TEST_FIRST re-entries ran on
  Opus. An Opus IMPLEMENTATION re-entry costs $0.61; a Sonnet first run $0.47.
- **Orchestrator:** nothing in the flow needs Fable or Opus for the mechanical steps; CLARIFICATION
  shares the session, which is the one reason to keep a strong session model.
- **CONTEXT on Opus for normal risk:** no evidence either way. Only 4 `context_gap` loop-backs
  exist, but missing rules surface later as spec findings that are not labelled by cause.
- **Reviews:** no downgrade is proposed for SPEC_REVIEW, REVIEW or EPIC_REVIEW.

## 11. Rework and escalation analysis [M]

Loop-backs recorded (CHANGES_REQUIRED, 251): SPEC_REVIEW → SPECIFICATION 111; REVIEW →
IMPLEMENTATION 64; IMPLEMENTATION → TEST_FIRST 33; REVIEW → TEST_FIRST 13; to CLARIFICATION 7; to
CONTEXT 4; REVIEW → SPECIFICATION 4; EPIC_REVIEW → BACKLOG_SYNC 3; others 12. Human rejections: 77
(spec gate 23, acceptance 34, backlog 13, epic 5, plan 2). REWORK 15; BLOCKED 24; NEEDS_HUMAN 10.

First-pass rejection by start period:

| Period | SPEC_REVIEW api | SPEC_REVIEW web | REVIEW api | REVIEW web | Human spec gate | Human acceptance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 11-26…12-09 | 17% | 59% | 0% | 39% | 6 of 95 | 20 of 93 |
| 12-10…12-12 | 78% | 37% | 33% | 48% | 7 of 49 | 6 of 44 |
| ≥ 12-13 | 94% | 79% | 50% | 71% | 4 of 40 | 6 of 40 |

- Review loops rose sharply after the 12-10…12-14 harness commits ("cut the review and acceptance
  loops…", "a test against the spec is test_gap…"). Human acceptance rejections fell from 22% to
  15%; spec-gate rejections did not fall. The automated loops grew more than the human ones shrank.
  EPIC-06 complexity is a confound.
- A rejected spec carries a median of **2** blocking findings (p90 3).
- Keyword grouping of 202 spec findings (a finding can match several): requirement / AC wording
  119, tests named or missing 91, UI state / design 86, architecture and names 29, artifact format
  21, security 13, accessibility 13, localisation 10. For 152 code-review findings: UI / style 49,
  tests 43, architecture / pattern 34, requirement 23, format 14, localisation 8, accessibility 6,
  security 4, unclassified 47. Keyword matching is coarse [A].
- **Recent blocking findings include checks a script can make:** a guard name that does not exist
  (`JwtAuthGuard`), existing tests left out of the "tests that change" table, a missing brace, an
  `import { type … }` form, lines `pattern-check` already prints for §8 / §9. `pattern-check --gate`
  enforces only comment width and lint lines; the §8 / §9 output stays advisory until an Opus
  REVIEW cites it [V].
- **Escalation is all-or-nothing:** a missing brace and a wrong authorization rule both re-enter on
  Opus and both trigger a full second review.
- Size limits cause few reruns (9 in total, most before the limits were raised on 11-26).
- Environment failures and unparseable envelopes are rare (2 unparseable envelopes).

## 12. Automated checks and tool output analysis [M]

- Tool output per run: CONTEXT 404 KB, SPECIFICATION 237 KB, REVIEW 231 KB, TEST_FIRST 210 KB,
  PLANNING 199 KB, SPEC_REVIEW 193 KB, IMPLEMENTATION 125 KB.
- Check commands are a small part of it: in REVIEW the largest command family is `git diff`
  (18.5 KB per run); vitest output in TEST_FIRST is 4.1 KB per run; lint, typecheck and build output
  are each under 1 KB per run where visible.
- REVIEW re-runs the full check list by design; Turborepo replays unchanged results
  (`stage-contract.md` line 88, `nest-implementor` line 62). That costs wall-clock time, not tokens.
- Wrapped commands are invisible to the log (M6), so duplicate execution of integration and e2e
  suites between IMPLEMENTATION and REVIEW cannot be quantified today.
- Generated code and lock files were opened in fewer than 10% of runs of any stage.
- A deterministic check runner would save little: the reviewer already reads tails. Its real value
  would be evidence quality (exit codes, counts, tree identity), not tokens.

## 13. Prioritized optimization findings

**F1 — The module map is read whole by five stages and grows with every story.** Confidence: high.
- Evidence: 117,181 bytes; 6,431 on 11-25; in `rules` of today's PLANNING and REVIEW `resolve`.
- Root cause: Promote appends per-story behaviour to the Owns cell; `rules` means "in full".
- Current: about 30 k tokens [E, 4 bytes per token] enter five stage contexts and are re-read from
  cache on every later request of those runs.
- Proposed: CONTEXT quotes the rows of the story's module and of each module it depends on into
  `context.md` (verbatim, checked by the existing quote check, pinned by commit); the map moves from
  `rules` to `reference` for SPECIFICATION, SPEC_REVIEW, PLANNING and REVIEW, as it already is for
  TEST_FIRST and IMPLEMENTATION. Separately the owner decides whether rows are trimmed to
  ownership, contracts and decisions (§18 Q1).
- Token impact [E]: roughly $1.0–1.5 per story at today's size, on a $17 story, and growing about
  5 KB a day. Assumes 3 Opus and 2 Sonnet first runs plus repeats, 15–25 requests per run.
- Quality risk: a reviewer misses a boundary stated in a row that was not quoted.
- Mitigation: reviewers keep the map as `reference` and open any row; `context_gap` exists for a
  missing row; EPIC_REVIEW still reads the map.
- Files: `stage-map.yaml` (Rules comment), `harness.mjs` (`stageInputs`), `context-builder/SKILL.md`,
  `stage-contract.md` §What to read. Complexity: low–medium. Dependencies: P0.
- Validation: peak context and $ per run of the four stages before and after; `context_gap` and
  boundary findings per story must not rise. Rollback: put the path back in `rules`.

**F2 — Mechanical findings reach the Opus reviewers and cost a full loop.** Confidence: medium.
- Evidence: §11; repeat runs $487 (28%); `pattern-check` header: "REVIEW sent half of its web
  stories back for exactly these".
- Root cause: checks that need no judgement run only as reviewer reading.
- Proposed: (a) extend `pattern-check --gate` with the §8 / §9 lines that have no exception, and with
  brace and import-form rules via ESLint, so they return as non-escalated REWORK to the Sonnet
  stage; (b) add a deterministic spec check after SPECIFICATION: every code identifier and file
  path the spec names exists (or is marked new), and every existing test file that imports a
  changed symbol is in the "tests that change" table. Both are REWORK, not review verdicts.
- Token impact [E]: bounded by the mechanical share of the $487; that share is not measured.
  Classify one epic's findings by hand before building (b).
- Quality risk: false positives block a stage; the attempt cap (3) then needs the owner.
- Mitigation: only rules with no stated exception; reviewers still check everything.
- Files: `scripts/pattern-check.mjs`, ESLint config in `packages/config`, `harness.mjs` (`gateLines`),
  a new `scripts/spec-check.mjs`. Complexity: medium. Dependencies: P0, P1.
- Validation: first-pass rejection rate and findings per rejection, by category. Rollback: remove
  the rule from the gate.

**F3 — Every loop-back escalates to Opus regardless of the finding.** Confidence: medium.
- Evidence: §10 volumes; `harness.mjs` ≈ line 638.
- Proposed: the reviewer labels each blocking finding with a class from a closed list
  (`mechanical`, `local`, `semantic`, `architecture`, `security`). The script escalates unless every
  finding is `mechanical` or `local`, the story is not high risk, and it is the first loop-back of
  that stage. Unknown or missing class → escalate. The second review is unchanged.
- Token impact [E]: up to the difference between Opus and Sonnet re-entry runs on the eligible
  share of 281 Opus re-entries ($211 in total); the eligible share is unknown.
- Quality risk: a Sonnet fix fails and adds a third round.
- Mitigation: a failed non-escalated fix escalates on the next attempt (already the attempt ≥ 2
  rule); high risk always escalates.
- Files: `stage-map.yaml` (`models.choose`), `harness.mjs`, both reviewer Skills,
  `artifact-schema.md`. Complexity: medium. Dependencies: P0, P1, after F2.
- Validation: A/B by story (§15). Rollback: one line in `models.choose`.

**F4 — The orchestrator session is a quarter of story cost.** Confidence: high on the measurement,
medium on the remedy.
- Evidence: $587 on active stories; median $3.17 and 67 requests per story; 102–114 k average
  context; Fable $668 of $1,112.
- Root cause: four to five round trips per stage (resolve, begin, Agent, record, resolve), each
  re-reading a growing session on a premium model; `resolve` JSON is printed twice per stage.
- Proposed: (a) one script call per transition: `record` returns the next `resolve` and the ready
  subagent prompt, and performs `begin`; (b) run `/so:run` segments that contain no CLARIFICATION
  on Sonnet (owner habit or a documented `/model` step, since a command cannot switch models);
  (c) a harness-only settings profile without unused plugins and MCP servers.
- Token impact [E]: (a) removes about 2 of 5 requests per stage; (b) halves the price of the rest.
- Quality risk: low for (a) and (c); for (b) the gate summaries and Promote edits are done by a
  weaker model.
- Mitigation: Promote text is inserted verbatim and can be checked by the script; gates stay human.
- Files: `harness.mjs`, `story-orchestrator/SKILL.md`, `run-flow.md`. Complexity: low–medium.
- Validation: requests and $ per story in the main session. Rollback: keep the old commands.

**F5 — CONTEXT costs $2.14 per run and `epic_context` did not lower it.** Confidence: medium.
- Evidence: §7; BRD still opened in 77 runs (39.6 KB per run average, 61 ranged reads);
  `decisions.md` 18.8 KB per run; peak 313 k tokens.
- Root cause [A]: the stage reads the epic packet *and* still verifies in the sources, plus the
  whole epic file, `decisions.md`, the dependency spec and the module map.
- Proposed: measure first (P1): which inputs a CONTEXT run opens, with sizes. Then let the script
  pre-extract the sections the story's IDs name (`brd_refs`, `epic_refs` in `story.md`) into the
  prompt as paths with line ranges; the stage still quotes verbatim and the quote check stays.
- Quality risk: a rule the story does not reference by ID is missed.
- Mitigation: the epic file and `decisions.md` stay full inputs; cross-cutting rules live in ADRs
  and patterns, which are unaffected.
- Complexity: medium. Dependencies: P0, P1. Rollback: drop the ranges from the prompt.

**F6 — The token report over-counts about tenfold** (§6). Confidence: high. Fix in P0.

## 14. Quality preservation strategy

- No proposal removes a stage, a gate, a reviewer input, a check command or a test level.
- Reviewers keep full access to spec, context, code, tests and the map (as reference).
- Every new deterministic rule returns REWORK to the producing stage; none replaces a review
  verdict or passes a gate.
- Any class or label the script cannot parse falls back to today's behaviour (escalate, read in
  full).
- Verbatim quotes, version pins, staleness routing, write-path snapshots and the Git boundary are
  untouched.
- One mechanism changes at a time, each behind a single line that reverts it.

## 15. Controlled validation plan

- **Baseline:** the 33 stories started since 12-13 (same harness version), re-measured with the P0
  aggregator.
- **Design:** alternate stories of one epic between control and one changed mechanism, stratified
  by layer and risk; at least 8 stories per arm for api and web; ops is reported, not tested (too
  few).
- **Metrics per accepted story:** total tokens by type; API-equivalent $; runs; first-pass
  SPEC_REVIEW and REVIEW results; loop-backs by key; blocking findings by class; human rejections
  at each gate; ACs with a passing test; security and boundary findings; EPIC_REVIEW findings
  traced to the story; wall-clock time; human interventions.
- **Controls:** same model versions; note cache state (first run of a session); record story size
  (ACs, changed lines).
- **Regression criteria — roll back when any holds:** human acceptance rejections rise above the
  baseline rate (15%) by more than 10 points; any security or boundary defect is found at
  EPIC_REVIEW or later that the changed stage should have caught; AC-to-test coverage drops below
  100%; rounds per story rise.
- **Missing instrument:** escaped defects. Add a `found_after_acceptance` marker (story, stage that
  should have caught it) so later epics can be compared.

## 16. Incremental implementation roadmap

| Phase | Scope | Benefit | Quality risk | Acceptance | Rollback | Go / no-go |
| --- | --- | --- | --- | --- | --- | --- |
| P0 Measurement | Rewrite the token part of `harness-report.mjs`: de-duplicate by message id, read each transcript once, use `subagents/agent-<id>.jsonl`, print model, $ and first-run vs repeat per story | A trustworthy baseline | None (read-only script) | Totals for 3 stories match a hand count within 1% | Revert the script | Required before anything else |
| P1 Monitoring | Hook: keep the full first command (cap 300 chars) and the agent transcript path; log REPL-internal reads if the payload exposes them; write tokens and resolved model to `history.jsonl` at `record`; finding class in review tables; escaped-defect marker | Rework can be costed by cause | None | A per-story report needs no transcript scan | Revert hook and schema | Go if P0 shows > 20% repeat cost (it does) |
| P2 Deterministic | F1 (map as reference, rows quoted by CONTEXT); F4a (one call per transition); F2a (gate rules with no exception) | Largest verified items | Low | §15 metrics flat, cost down | One line each | Go per item; stop an item on a regression criterion |
| P3 Instructions | Enforce "skip root AGENTS.md when in context"; owner spot-check of web topic selection; harness-only settings profile (F4c) | Small | Low | No rise in pattern findings | Revert | Only if P2 leaves instruction reads visible in the report |
| P4 Artifact inputs | F5 (pre-extracted source ranges for CONTEXT); PLANNING reads only open findings of `spec-review.md`; F2b spec check | Medium, uncertain | Medium | `context_gap` and spec findings flat | Revert prompt fields | Only with P1 data on what CONTEXT opens |
| P5 Routing | F3 (class-based escalation); Sonnet for non-clarification orchestration (F4b); trial of Sonnet CONTEXT on normal-risk api stories | Medium | Medium | §15 A/B passes | One line in `models.choose` | One experiment at a time, after P2 settles |
| P6 Tracks | None proposed | — | — | — | — | No-go (§17) |

## 17. Rejected optimization proposals and reasons

- **Lightweight track for small changes.** Runs per story are already near the minimum (median 10
  for 8 automated stages); the cost is per run and in repeats, not in stage count. A fourth track
  adds routing rules and an eligibility judgement that can be wrong. No story in the history is
  labelled as a styling or copy fix, so there is no evidence of demand. Improve the full track.
- **Downgrading SPEC_REVIEW, REVIEW or EPIC_REVIEW.** They are the quality gates; no data supports it.
- **Summarising `context.md`, `spec.md` or `clarification.md` for later stages.** Lossy, and the
  artifacts are not the cost.
- **Splitting `stage-contract.md` per stage.** About 3 k tokens per run against the risk of the
  copies drifting apart.
- **Raising or removing size limits.** They hold and cause almost no reruns.
- **Reusing check results between IMPLEMENTATION and REVIEW beyond the Turborepo cache.** Token
  saving is negligible; independence of the review would weaken.
- **A structured check runner for token reasons.** Check output is already tailed.
- **Moving Sonnet back onto web specs now.** The earlier data favoured Opus and nothing newer
  contradicts it.

## 18. Open questions requiring owner decisions

1. **Module map content:** should rows be cut back to ownership, contracts and decision IDs, with
   per-story behaviour left to code and story artifacts? This changes what Promote writes.
2. **Reviewer strictness since 12-10:** were the higher rejection rates intended? If readability
   nits should not block, the reviewer Skills need a rule; if they should, F2a makes them cheap.
3. **Session model:** is running `/so:run` on Sonnet outside CLARIFICATION acceptable?
4. **Plugins and MCP servers:** may a harness-only profile disable those the flow does not use?
5. **Escaped defects:** will you record them, so later comparisons have a quality outcome?
6. **Subscription quota:** is there a usage view that can be exported, to relate API-equivalent
   cost to quota?

## 19. Final recommendations

1. Do P0 now; it is a read-only script change and every later decision depends on it.
2. Decide Q1 and Q2; they determine F1 and F2, the two largest pools.
3. Ship F1 and F4a first: both are verified, reversible and touch no gate or model.
4. Treat model routing (F3, Sonnet orchestration, Sonnet CONTEXT) as experiments under §15, one at
   a time, after the deterministic changes have settled.
5. Leave reviews, gates, checks, tracks and size limits as they are.

## 20. Follow-up after the owner's review (2026-12-19)

### Implemented

- **`scripts/harness-report.mjs`** — the token part is rewritten (finding F6, defects M1–M5):
  usage is counted once per API message id; a subagent's tokens come from its own transcript; the
  main session's are split between stages by time; each row carries the resolved model and an
  API-equivalent cost; totals show cost per accepted story, stage × model, first run against
  repeat run, and the main session apart. `--totals` prints the totals only. The tool-call part
  is unchanged. For US-06-21-api it now reports 24.1 M cache-read tokens and $14.69, where the old
  report summed 208.7 M.
- **`scripts/harness-report.test.mjs`** — 8 regression tests (`pnpm test:scripts`): repeated
  content blocks, synthetic messages, a cut last line, a missing transcript, 1-hour cache pricing,
  an unpriced model, subagent and main-session attribution with repeats, epic stages.
- **`run-flow.md`** — one sentence: the `record` that ends a step and the `resolve` that starts the
  next may be one shell command joined with `&&`. Order, validation and state writes are the
  script's and do not change; a refused `record` exits 1, so the `resolve` does not run.

Nothing else was changed: no gate, model, reviewer rule, stage input, hook or workflow state.

### Why first-pass spec reviews fail (recommendation 2)

All 28 first-review rejections of specs started since 12-13 were read (about 75 blocking findings):

| Class | Share of findings | Examples |
| --- | ---: | --- |
| A stated case has no named test, or the named test cannot observe it | ≈ 35% | US-06-01-api F1–F3, US-06-11-api F1–F2, US-06-03-web F1–F2 |
| Existing tests the spec breaks are not listed | ≈ 10% | US-06-03-api F1–F2, US-06-20-api F3, US-06-17-api F1 |
| A claim about the code that the code does not bear out | ≈ 25% | US-06-04-api F1 (guard order), US-06-05-api F1–F3, US-06-20-api F2 |
| Behaviour left undecided or stated two ways | ≈ 30% | US-06-07-web F1–F3, US-06-12-api F2, US-06-06-web F2 |

- These are real defects, not nits. The stricter review is doing its job and should stay.
- **Root cause of the first two classes: the writer and the reviewer hold different contracts.**
  On 12-10 the reviewer was told that "a stated case without a test" is blocking. The spec
  template in `spec-writer/SKILL.md` has no Tests section and no such rule, yet 20 of 21 EPIC-06
  specs carry an ad-hoc `## Tests` section. `stage-map.yaml` gives the AC → test matrix to
  PLANNING, and `implementation-planner/SKILL.md` → Existing tests gives the planner the search for
  tests a change breaks. The reviewer blocks the spec for work two other documents assign to the
  plan.
- The third class is covered by an instruction the writer already has ("every fact about the
  repository is checked by a command"); it is not followed reliably. A script can check that named
  files, classes and test titles exist; it cannot check behaviour claims.
- Code review (same period): most blocking findings are duplication, naming and file-role
  findings that need judgement. The reliably mechanical ones are few: a failing `format:check`
  (1), a leftover TEST_FIRST stub comment (1), `pattern-check` §8 / §9 lines left in place (4).

### Other measurements

- **Unused integrations (recommendation 9):** a main session starts at about 49 k tokens (median
  of 76 sessions since 12-13); a stage subagent at 26–31 k. The difference re-read over a median 67
  requests is about $0.25 per story [E]. A separate execution profile is not worth its upkeep.
- **Module map provenance (recommendation 3):** a rough probe found 27 of 40 long clauses of the
  Owns cells verbatim in story reviews or specs; the remainder are mostly the short ownership
  statements that should stay. The probe is imprecise (escaped pipes in cells). Every promoted
  clause is also in Git history and in the `review.md` → Promote section it came from.
- **Corrected baseline from the new report:** 145 accepted stories with tool-log coverage, median
  $13.13, p75 $18.07, p90 $23.39; repeat subagent runs $454 of $1,678 (27%). The audit's 153
  stories were found in the transcripts (from 11-18); the report works from the tool log (from
  11-25). The 8 missing are the EPIC-01 stories that ran on 11-19…11-23: US-01-03-web,
  US-01-06-api, US-01-06-web, US-01-07-web, US-01-08-web, US-01-09-api, US-01-09-web, US-01-14-api.
- **Chained `record && resolve`:** checked on the refusing path only (`record` printed
  `{"refused": …}`, exit 1, `resolve` did not run, state and history unchanged). Each command prints
  one JSON document, so a successful chain prints two, in order. If `record` succeeds and `resolve`
  then fails, the transition is already written and the next step's `resolve` reads it, as today.

### Decisions for the owner

1. **Who owns test mapping in a spec?** Recommended: the spec names, per stated case, the test
   level and what it asserts (add a Tests section and that rule to `spec-writer/SKILL.md`); the
   list of existing tests that break stays with PLANNING, and the spec reviewer blocks on it only
   when the spec itself names a test wrongly. The alternative, moving all test mapping to PLANNING,
   postpones these findings to REVIEW, where a loop costs more.
2. **Module map:** trim rows to ownership, contracts and decision IDs, change what Promote may
   add, and move the map from `rules` to `reference` with the story's rows quoted in `context.md`.
3. **Gate additions:** `prettier --check` on the story's changed files and a grep for leftover stub
   markers are safe to add to `pattern-check --gate`. §8 / §9 lines have stated exceptions; they can
   be gated only if `implementation.md` must list each remaining line with its exception.
4. **Hook:** keep more of each command (M6). The hook's header limits it to 60 characters on
   purpose, so this is a privacy choice.

## 21. Second follow-up (2026-12-19)

### Correction to finding F1

The module map's size was mostly table padding, not content. Prettier aligns table cells to the
widest one, so every row of the two large tables was padded to about 4.8 KB: **93 KB of the 117 KB
were spaces**; the content is 24 KB. The "about 30 k tokens" and "$1.0–1.5 per story" estimates in
§13 F1 assumed 4 bytes per token over the whole file and are too high; the real token weight of
the padding was not measured (no run read the file alone in one request). The growth figures in
§1 and §8 are bytes on disk and include the padding.

Consequences:

- The padding is removed and the file is in `.prettierignore`; content is byte-for-byte the same
  after whitespace is normalised. This is lossless, so no row quoting, no `rules` → `reference`
  move and no change to what reviewers see is needed to get it.
- Trimming the content to an architectural index is now a smaller gain (24 KB, of which the two
  `focus` rows are about 9 KB). It also contradicts a written rule: `epic-reviewer/SKILL.md` →
  Promotion says "feature facts belong to the code and the module map". Changing that is the
  owner's call (decision 1 below). The reviewer's Promote rule and the map are unchanged.

### Implemented, one commit each

| Commit | Change |
| --- | --- |
| `e17f08e` | Token report: once per API message, per stage and story; tests in `pnpm test:scripts` and CI; a note in the output that main-session attribution is approximate |
| `c804bac` | `run-flow.md`: `record` and the next `resolve` may be one shell command |
| `16df956` | One contract for spec tests: a Tests table in `spec.md` (case ID, level, assertion; cases with one assertion share a row), the same row in the reviewer's checklist, test files and affected existing tests left to PLANNING; the writer names where it read a claim about existing code and reads the spec once against the reviewer's blocking list |
| this one and the next | Module map without padding; this section |

### Remaining causes of spec rejection

- **Claims about code (≈ 25%).** These are statements about behaviour (guard order, a library
  default, what a helper returns), not about names, so a script cannot check them. The writer now
  names the file and symbol behind each claim an AC or a Tests row rests on, and writes unread
  behaviour as an Open point. Trivial statements need no citation.
- **Undecided or inconsistent behaviour (≈ 30%).** None of the 28 rejections used
  `clarification_gap` or `context_gap`: the product rules were there. The cause is the spec's own
  consistency — an AC against the Errors table or an Open point, a branch the design introduces
  with no outcome. The reviewer's list of what it sends back was not in the writer's Skill; it is
  now, as one closing self-check. No new stage or agent.

### Evaluated and not done

- **Format check in the gate:** 1 of 152 blocking code-review findings. `REVIEW` already runs
  `pnpm format:check`. Not worth a second execution.
- **Stub-marker check:** 1 of 152; the implementor Skills already say "remove every stub listed in
  `tests.md`". A grep would need a marker convention first. Left to the reviewer.
- **Longer command logging:** the audit found check output is not a token cost, so the extra
  telemetry would not change a decision. The 60-character limit stays.
- **Model routing and escalation:** unchanged; experiments after the next epic's baseline.

### Escaped defects

The history has no event for a defect found after acceptance, and adding one to `history.jsonl`
is not free: stage re-entry is decided from the last events of a story's scope. A cheaper source
exists: fixes to accepted stories are commits. Of 8 application `fix(…)` commits so far, one
names its story (`ffbb388`, US-05-16-web). Proposed convention (decision 2 below): a fix to an accepted
story names the StoryId in its subject and adds one body line, `Missed-by: <stage>`; the report
then counts them per story and stage. No new file, no manual step beyond the commit message.

### Decisions still open

1. Module map content and the Promote rule (see the correction above).
2. The fix-commit convention for escaped defects.
3. Whether `SPEC_REVIEW` should keep blocking on the list of existing tests when a spec written
   before today has an ad-hoc Tests section with file names (none is in flight now).

### Measuring the effect

After each epic: `node scripts/harness-report.mjs --totals` for cost per accepted story and the
first-run / repeat split, and `history.jsonl` for first-pass `SPEC_REVIEW` and `REVIEW` results and
human rejections. Baseline for stories started since 12-13: first spec review rejected 15 of 16
api and 11 of 14 web specs; median cost $17.3. The contract change is judged on the spec
rejection rate and on spec findings by class; it must not raise `test_gap` loop-backs from
`IMPLEMENTATION` or `REVIEW`, which would mean test mapping only moved later.

## 22. Close of the first optimization phase (2026-12-19)

### Final decisions

- **Module map:** content and full-read behaviour stay. The Promote rule in `story-reviewer` now
  says what a row holds: ownership, the contracts and guarantees another module or a later story
  relies on, dependencies, decision IDs and the story ID — not response fields, status-code orders
  or test names. No retrospective rewrite.
- **Escaped defects:** Git trailers on the fix commit (`Story:`, `Defect: escaped`, optional
  `Missed-by:`; root `AGENTS.md` §8). Several stories and several stages are allowed, a missing
  `Missed-by` is `unknown`, and only commits with `Defect: escaped` count, so maintenance and
  product changes are left out. The report lists them and calls the count a proxy. No history
  event, no gate, no classification of old commits.
- **Report:** without a StoryId it also prints, per epic, the first `SPEC_REVIEW` and first
  `REVIEW` results, `test_gap` loop-backs, human decisions per gate and `REWORK` (with those for
  size), from `history.jsonl`.
- **Older specs:** no change. No story is parked or in flight with a spec written before the
  Tests table, accepted specs are not reviewed again, and `spec-reviewer` already raises a finding
  on unchanged text of a re-entered spec only when it would make the story fail.
- **Unchanged:** model routing, escalation, reviewers, gates, checks, context loading, the tool-log
  hook, size limits.

### Baseline per epic (from the report)

| Epic | First SPEC_REVIEW rejected | First REVIEW rejected | `test_gap` loop-backs | Human rejections: spec / acceptance | REWORK (size) |
| --- | ---: | ---: | ---: | ---: | ---: |
| EPIC-04 | 13 of 42 | 16 of 42 | 8 | 3 of 48 / 10 of 52 | 4 (4) |
| EPIC-05 | 18 of 24 | 11 of 24 | 6 | 6 of 32 / 3 of 27 | 1 (0) |
| EPIC-06 so far | 20 of 22 | 14 of 22 | 7 | 3 of 26 / 4 of 26 | 1 (0) |

### To watch in the next stories

- First `SPEC_REVIEW` result, and the class of each blocking finding: a missing Tests row, a claim
  about code, two sections that disagree.
- `test_gap` loop-backs from `IMPLEMENTATION` and `REVIEW`: a rise means test mapping only moved
  later.
- `spec.md` size against 24,000 bytes and any size `REWORK`: look for a Tests table that repeats
  the ACs before touching the limit.
- Human rejections at the spec gate and at acceptance.
- The first chained `record && resolve` in a real run: two JSON documents in order, the first one
  authoritative, a gate still stopping the run, no stage begun or recorded twice.
- Cost per accepted story and the first-run / repeat split, read by layer and risk, with the
  model versions noted.

### Reopen the investigation when

- First spec reviews of the next 10 stories are still rejected in more than about half the cases:
  the contract change did not reach the cause.
- `test_gap` loop-backs or human acceptance rejections rise above the EPIC-06 rate.
- Spec size `REWORK` appears more than once in an epic.
- Median cost per accepted story does not fall below the EPIC-06 level over a whole epic of
  comparable stories, or falls while a quality figure above gets worse.
- A commit marked `Defect: escaped` names a stage more than twice.
- The module map's content passes about 40 KB.
