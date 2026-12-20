# Archipelago Harness — Post-Implementation Architecture, Code Quality and Workflow Review

Date: 2026-12-20 · Branch: `epic/06-weekly-focus-planning` at `027f608` · Workflow state: `IDLE`, EPIC-06 `IN_DELIVERY`.
Sections 1–21 are the review as written: nothing but this file was changed for it. Sections 22 and 23 record what was implemented afterwards, at the owner's request, in local commits (not pushed).

Labels: **[M]** measured (history, tool log, transcripts, a run), **[V]** verified by reading the file, **[S]** shown in a simulation on a throwaway clone, **[R]** found by an independent code review of sampled stories, **[H]** hypothesis.

## 1. Executive summary

- **The application code the harness accepts is sound, and over-built.** Two independent reviews of ten accepted EPIC-06 stories found no functional defect and no security hole. Workspace scoping, the BFF boundary, locking and layering held in every story read. What they found is debt: unreachable defensive branches, duplicated use cases, hooks that are hard to change, and tests that assert call order, constructor arity or class names. [R]
- **The story review does not look where the remaining defects are.** Its checklist has no row for runtime performance, test design or needless complexity. Across 89 REVIEW rejections, 32 include a file-role or style line that `pattern-check.mjs` already prints; a keyword search of their blocking issues found no performance finding. [M][V]
- **The human gate is catching what REVIEW passes.** 37 acceptance rejections include real behaviour defects (a 500 on rename, two hydration mismatches, a form that could not be reused) and two concurrency fixes. Ten general-purpose agents ran at the acceptance gate outside the workflow, and at least one rejection quotes an independent code review. [M]
- **The recent changes are implemented correctly, with two caveats.** The token report counts each API message once (0 duplicated ids across 2,243 transcripts), prices match the published list, and the module-map change is lossless. The spec contract change has not yet moved the result: 8 of 11 first spec reviews since it were rejected, most still for a case without a Tests row. [M]
- **`harness.mjs` has no tests, and the simulation found three reliability gaps:** a repeated `record stage` can advance stages that never ran; a stage recorded without `begin` passes with no write-path check; a torn line in `history.jsonl` stops every command with a stack trace. [S]
- **Rework, not context size, is the main cost.** Repeat runs are 735 of 1,894 subagent runs and $491 of $1,827. First-pass quality is the lever for both tokens and time.
- **Verdict:** continue product development. Do the small reliability fixes and the reviewer-contract decisions in section 17 first; no structural change is needed.

## 2. Scope and limitations

- **Read in full [V]:** `scripts/harness.mjs`, `harness-report.mjs`, `harness-report.test.mjs`, `pattern-check.mjs`, `.claude/hooks/log-tool.mjs`, `settings.json`, `stage-runner.md`, `stage-map.yaml`, `stage-contract.md`, the orchestrator Skill with `run-flow.md` and `human-gates.md`, the Skills of spec-writer, spec-reviewer, implementation-planner, test-writer, nest- and next-implementor, story-reviewer, root and layer `AGENTS.md`, CI, and the diffs of `c804bac`, `16df956`, `1f6b446`.
- **Read in part:** the prior audit (summary and follow-ups), epic-reviewer. **Not read:** context-builder, backlog-sync, story-clarifier, ops-implementor, `stages.md`, the artifact and state schemas, the pattern topics. Claims about them are limited to sizes and keyword searches.
- **Data [M]:** `history.jsonl` (3,610 events, 186 stories, 180 accepted, from 11-12), `tool-log.jsonl` (74,658 records from 11-25), 2,243 transcripts (2.3 GB).
- **Code sample [R]:** five api stories (US-06-02, -07, -11, -20, -22) and five web stories (US-06-06, -07, -09, -23, US-00-36), each read by a fresh agent that saw the code, spec and review but not my conclusions. Neither ran tests or a browser; AC conformance was judged from code and test titles for most stories.
- **Limits:** all ten sampled stories are from EPIC-06. No ops story was sampled. Keyword counts over history use the one-line blocking issues only, not the non-blocking findings in `review.md`. The eleven stories since `16df956` are too few to judge it. Subscription quota is not observable.

## 3. Current Harness architecture

Unchanged from the prior audit's section 3, which I confirmed against the files. The parts that matter below:

- `harness.mjs` (52 KB, 0 tests) is the only writer of state and history. It resolves inputs, model and re-entry, snapshots the tree, verifies outputs, and records transitions.
- Every automated stage is one `stage-runner` subagent with `Read, Write, Edit, Glob, Grep, Bash, Skill`. Git and write-path limits are instructions; the script checks write paths after the fact.
- Human gates are passed by `record approve`, which any session can run. Nothing technical ties it to a human.
- A `PostToolUse` hook logs every tool call of every session, including ad-hoc ones, with the stage and story read from the state file.

## 4. Assessment of recent changes

| Change | Verdict | Evidence |
| --- | --- | --- |
| `e17f08e` token report | Correct for the data that exists; some latent gaps (section 5) | 11 tests pass; 0 message ids in more than one transcript; 6.5 s over 2.3 GB [M] |
| `c804bac` `record && resolve` | Works as described; exposes an older gap | Success prints two JSON documents; a refused `record` exits 1 and `resolve` does not run [S] |
| `16df956` spec contract | Contracts now agree; effect not yet visible | 8 of 11 first spec reviews rejected since, against 20 of 22 earlier in EPIC-06 [M] |
| `1f6b446` module map | Lossless | 117,099 → 24,122 bytes; cell content identical after whitespace is normalised [M] |
| `05553d9` escaped-fix trailers | Sound and cheap; no data yet | 0 commits carry the trailer; `ffbb388` (a fix to US-05-16-web) predates the rule |

### Orchestration (`record && resolve`)

Simulated on a clone of the repository in a scratch directory, with one accepted story set back to `READY`:

| Case | Result |
| --- | --- |
| `record` succeeds | `PASS` recorded, then `resolve` reports the next stage; two JSON documents, exit 0 |
| `record` refused | `{"refused": …}`, exit 1, `resolve` not run, nothing written |
| `PASS` turned to `BLOCKED` by the script | Exit 0, `resolve` runs and reports `BLOCKED`. Correct, but the orchestrator must read the first document, not the second |
| The same `record stage --verdict PASS` sent again | **Recorded `PASS` for CLARIFICATION, then SPECIFICATION, with no Skill run.** `path_check` said "the snapshot belongs to another stage" and the stage still passed |
| State file unwritable during `record` | The event was appended, the state was not written, exit 1 with a stack trace. The retry appended a second event |
| A cut last line in `history.jsonl` | Every command fails with `SyntaxError` and no JSON |

The duplicate case passed because the clone's later artifacts were current. In a real loop-back they are stale, so the script records `REWORK` instead, and on a fresh story `BLOCKED` for a missing output. Both are wrong events against the wrong stage. The root cause predates `c804bac`: `record stage` does not name the stage it records. Chaining makes a retried command more likely to be a duplicate.

An isolated integration test of this kind is enough to cover the chain. It took about 30 lines of shell and touches no live state; it should become a test file (section 17, N2).

### Specification contract

- The writer's template, the reviewer's checklist and the planner now state one rule. Acceptance criteria stay authoritative: the Tests table cites case IDs and never restates them. [V]
- Two small mismatches remain. The spec lists levels as "unit, int, e2e, component"; the planner's table says "integration" and has a "route handler" level the spec cannot name. And the level is now stated in both the spec and the plan, with no rule for which wins when the planner disagrees. [V]
- The story reviewer checks "each spec AC has a test". It does not check the Tests rows for cases that are not ACs (an Errors row, a UI state). Those rows are verified at SPEC_REVIEW and then not traced again. [V]
- The same finding class persists. Of the 8 rejections since the change, at least 5 include "no Tests row checks it" (US-06-08, -09, -11, -21, -22-web). The writer now has the rule and still misses cases. [M] There is no sign of defects moving downstream: the seven REVIEW rejections since the change were all `implementation_issues`, none `test_gap`. It suggests the cause is enumeration effort, not contract ignorance. [H]
- Risk: a row per stated case, at every level, drives the test volume the code reviews criticise (section 10).

### Module map

- Lossless, and Promote has kept it compact: eight story commits since, 0 padded rows. [M]
- The quote validator is unaffected: `squash()` in `harness.mjs` already strips spaces around `|`. [V]
- Readability concern: the longest row is 7,730 characters. A diff of one promoted row is unreadable in a terminal or a review tool. The file is 30 KB again after eight stories, so content growth, not padding, is the trend to watch.
- `.prettierignore` is harmless here: `format:check` never covered `docs/`. The entry protects against editor format-on-save only.
- The same padding exists elsewhere: about 45 KB across Skills, workflow docs and pattern files, 12 KB of it in the three reviewer Skills. Its token weight is unmeasured, as the prior audit said of the map.

## 5. Implementation code quality review (the report script)

Readable, small functions, pure where it matters, and consistent with the other scripts. Findings:

| # | Kind | Finding |
| --- | --- | --- |
| C1 | Credible risk | `PRICES` matches a family (`/opus/`, `/fable|mythos/`), not a version. Opus 5 and Fable 5.1 have different prices; a session on one would be priced as 5.5 or 5.2 with no warning. Only three models appear today, all priced correctly. |
| C2 | Credible risk | De-duplication is per transcript file. No id repeats across files today, but nothing guards it if a resumed session ever copies history. |
| C3 | Minor defect | An agent whose transcript is missing is skipped before `ran.add`, so a later run of that stage is not marked a repeat. |
| C4 | Accuracy | Stage and story come from the state file at the time of each tool call. Ad-hoc sessions that run while a story is active are charged to it: 10 general-purpose agents are attributed to HUMAN_ACCEPTANCE ($44). $379 of $1,060 main-session cost has no story. The output says this is approximate. |
| C5 | Performance | Every run parses 2.3 GB of JSON and the whole tool log (37 MB, growing with every tool call of every session). 6.5 s now; linear growth. Not worth changing yet. |
| C6 | Tests | The 11 tests check behaviour, not implementation. Missing: two sessions on one story, a main session whose first message precedes its first tool call, a message id seen in two files, a family match on the wrong version. |
| C7 | Privacy | Output is aggregates only. The tool log holds absolute transcript paths and 60 characters of each command; it is git-ignored. Acceptable. |

## 6. Application code quality assessment

| Story | Verdict | Main reason |
| --- | --- | --- |
| US-06-22-api | Production quality | One transaction, Project locked before Goals, workspace-filtered cascade |
| US-06-11-api | Production quality | Pure domain function, one aggregate query on an existing index |
| US-06-20-api | Production quality | Rule isolated in a pure domain function |
| US-06-07-api | Acceptable with debt | Correct concurrency; duplicated use case, unreachable branch, about 25 sequential queries under a row lock |
| US-06-02-api | Acceptable with debt | Its own commit stored plans for closed weeks and ineligible Goals until US-06-04; plan limits live only in the DTO |
| US-00-36-web | Production quality | One mechanism (`networkMode: 'always'`) and four small guards |
| US-06-23-web | Production quality | Small, typed, both locales |
| US-06-09-web | Acceptable with debt | `useWeeklyPlanCreate`: six refs, four `setState` calls during render, five effects |
| US-06-07-web | Acceptable with debt | `usePlanForm` carries three modes in 259 lines; `plan-form.tsx` destructures 33 values |
| US-06-06-web | Acceptable with debt | Keyboard path is good; the pointer and touch path has no automated test |

Findings the story reviews passed without mention [R]:

- The 1–5 Goals, distinct Goals and total ≤ 100 rules are enforced only by `class-validator`; the domain has constants and no guard (`focus/domain/weekly-plan.ts`).
- `save-plan-changes.ts:86-96` repeats a version check already made under `FOR UPDATE`; the branch is unreachable and has its own unit test.
- `week-attention.ts` makes four reads under READ COMMITTED, so a concurrent save can pair minutes with another plan version. It corrects itself on the next read.
- `use-plan-form.ts:82,84` reports dirty and saving state to its parent through effects. The update loop the owner hit is fixed only by returning the same object, with no regression test.
- Removing the last plan row when no Goal is offered leaves focus on `body` (`use-plan-form.ts:126-132`). Not checked in a browser.

**Does accepted code satisfy the spec, or only its tests?** In this sample, the spec. The cost is on the other side: the tests over-specify the implementation.

## 7. Security and privacy assessment

- **Application [R]:** every sampled query filters by the caller's Workspace from the session; no browser-to-API call, no token in client code, no log line beyond ids; mutating BFF routes are same-origin checked and Zod-parsed. One minor point, already in the review: `findForUpdate` locks a Project row before the Workspace check.
- **Process:** risk classification is used (47 of 194 backlog rows are `high`) and the criteria in `stage-map.yaml` name the right triggers. Security is a named part of both reviewer checklists.
- **Gap:** the security row lists known boundaries. Nothing asks the reviewer to look for a defect the story does not mention, such as a race. The two concurrency corrections in the history came from the owner (US-05-02-api, US-06-22-api), not from REVIEW.
- **Harness:** stage subagents have unrestricted `Bash`. They have no web tool, so injection would have to come from a repository file or installed docs. Commits by a stage are forbidden by instruction only, and a commit would also hide its files from the write-path check, which compares dirty files (R4).

## 8. Runtime performance assessment

- Performance is not a concern of any stage. The words "N+1", "unbounded" or "re-render" appear in no Skill; the spec's Persistence row asks for indexes that enforce invariants, not ones that serve queries; the reviewer has no row for it. [V]
- The sample shows what that produces: no real problem at 20–100 users, but several unexamined choices. About 25 sequential round trips per plan save under a row lock; every version of a plan read to pick two, on a read path, with versions growing per save; five serial upstream calls to open a Create week where two are independent. [R]
- The web side has no indiscriminate memoisation, and the React Compiler topic exists. Good.
- A blocking performance gate would be premature. One reviewer row that asks for a stated reason is proportionate (D3).

## 9. Human readability and maintainability assessment

- Boundaries, naming and layering are consistently good. No `eslint-disable`, `ts-ignore` or `any` in sampled production code. [R]
- The recurring smell is **belt and braces**: a row lock plus a conditional write plus a re-read plus a test of the unreachable branch. The process rewards provable safety and has no counterweight. `AGENTS.md` §5 says "no speculative abstractions"; it does not say "no guard for a state that cannot occur".
- **Rules bend the code.** An effect writes `node.style.transform` to obey "no `style` prop" in letter; a hook reports state by effect to keep logic out of a component. In both cases the pattern file was then amended. That is the promotion mechanism working, but the code keeps the workaround.
- **REVIEW's blocking findings are small.** In EPIC-05 and EPIC-06, 76 blocking findings over 35 rejections: 15 are `pattern-check` §8/§9 lines, most of the rest are a duplicated block, a name, a blank line, braces. Structural complexity was rated "low" or not raised. The reviewer is precise about what a script could find and lenient about what only a reviewer can.

## 10. Test quality assessment

- **Strong:** integration and e2e suites are behavioural, with cross-workspace, race and refusal-order cases against real PostgreSQL. RED-to-GREEN evidence and test hashes are recorded and checked. Shared validation vectors work as designed.
- **Weak [R]:** use-case unit specs re-assert call order with fakes; two specs assert constructor arity as proof of "takes no Clock"; web specs assert class-name strings, a config object and a copy of the message file. None was flagged; each counts as AC coverage.
- **Volume:** 3–9 test lines per production line (US-06-07-api: 3,184 against 348; US-06-09-web: about 2,550 against 480), with the same behaviour asserted at util, hook and component level.
- **Mechanism:** the Tests table asks for a row per stated case and the reviewer blocks on a missing one, so coverage is counted by rows. Hash-locking then makes weak tests expensive to change. The test-writer Skill already says "never private internals"; the reviewer checklist has no matching row.

## 11. Workflow contract consistency

| Pair | Mismatch | Effect |
| --- | --- | --- |
| Implementor → Reviewer | Implementors finish with `turbo run lint typecheck test` (api adds e2e "when relevant"); REVIEW also runs `test:int` for both layers | A failing integration test is first seen by the reviewer: 4 of 89 rejections, latest US-06-23-web |
| Implementor → Reviewer | `pattern-check` §8/§9 is a self-check for the implementor and blocking for the reviewer; the script gate runs width and lint only | 32 of 89 REVIEW rejections include such a line |
| Spec writer → Planner | Level vocabulary differs; level stated twice with no precedence | Minor; a source of `specification_gap` noise |
| Spec writer → Story reviewer | Non-AC Tests rows are not traced at REVIEW | A case can lose its test between plan and code unnoticed |
| Test writer → Story reviewer | The writer has test-design rules; the reviewer has none | Implementation-coupled tests pass review |
| Story reviewer → Epic reviewer | Consistent: the epic review reads no story diff and looks at seams | None |
| Promote → Module map | Consistent after `828c9b0` | None |

## 12. Quality gate effectiveness

| Gate | Catches | Misses | Note |
| --- | --- | --- | --- |
| SPEC_REVIEW | Inconsistent sections, unbacked claims about code, untested cases | — | Rejects 28 of 33 first specs in EPIC-06; real findings, high loop cost |
| HUMAN_SPEC_APPROVAL | Product corrections (26 rejections) | — | Median decision 48 s; 117 of 210 approvals in under a minute |
| REVIEW | Failing checks, pattern breaches, duplication, test repairs | Performance, test design, needless complexity, races | Strongest where a script could do the work |
| HUMAN_ACCEPTANCE | Behaviour in a real browser, concurrency, design | — | 37 rejections; the owner adds an independent review here |
| EPIC_REVIEW | Seams, coverage, promotion | — | Not assessed in depth |

- Deterministic: failing checks, lint, width, §8/§9 lines, sizes, quotes, pins, write paths. These belong to scripts.
- Judgement: complexity, test design, performance, races. These belong to the reviewer and are currently not asked for.
- The spec-approval latency is a question, not a finding. If the gate is decided from the review summary, it is a decision on findings rather than an independent read; that may be the intended use.

## 13. Harness reliability and recovery risks

See the risk register (section 16). The design is good: files are the only state, every step starts from `resolve`, refusals write nothing, and staleness routing is thorough. `resolve` takes 129 ms. The gaps are at the edges: write ordering, duplicate commands, and the absence of tests for the script that owns all of it.

## 14. Token efficiency assessment

| Measure [M] | Value |
| --- | --- |
| API-equivalent cost per accepted story | median $13.18, p75 $18.08, p90 $27.41 (n = 156) |
| Subagents: first runs / repeat runs | $1,336 (1,159 runs) / $491 (735 runs) |
| Main session | $1,060, of which $379 with no active story |
| Costliest stages | CONTEXT $348, REVIEW $296, SPEC_REVIEW $279, SPECIFICATION (opus) $277 |

- These are list-price equivalents. They say nothing about subscription quota, and cache reads (the bulk of the tokens) are a small part of the dollars.
- No saving is claimed for the recent changes: eleven stories have had a spec review since.
- The largest lever is rework. First SPEC_REVIEW rejection rose from 13 of 29 (EPIC-01) to 28 of 33 (EPIC-06); first REVIEW rejection from 8 of 29 to 19 of 33. Script-detectable lines appear in 32 of 89 REVIEW rejections, but only 5 of the 35 in EPIC-05 and EPIC-06 had nothing else. The direct saving is about one REVIEW loop in seven; the rest of the gain is a shorter list for the reviewer and the implementor.
- CONTEXT is the costliest stage per run (about $2). I have no quality evidence to support moving it to a cheaper model and do not recommend it.

## 15. Delivery speed assessment

| Measure [M] | Value |
| --- | --- |
| Agent time per accepted story | median 31 min, p90 63 min; EPIC-06 median 43, p90 87 |
| Wall time per accepted story | median 0.9 h, p90 2.8 h |
| Stage medians | CONTEXT 5.2 min, REVIEW 2.7, TEST_FIRST 2.6, SPECIFICATION 1.9, IMPLEMENTATION 1.8, SPEC_REVIEW 1.7, PLANNING 1.4 |

- Stages are short; stories are long because they repeat stages. Speed and tokens have the same lever.
- **Parallel stages are not safe here:** one working tree, one state file, one test database, and reviewer independence all depend on sequence.
- The one safe saving is to run the deterministic REVIEW checks before the reviewer starts, from the script, and send a failure straight back to the implementor (D2). It removes an opus run from every failing-check loop and loses no independence.

## 16. Prioritized risk register

| # | Risk | Kind | Likelihood | Impact | Existing safeguard | Mitigation | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R1 | REVIEW passes over-built or implementation-coupled code and tests | Confirmed gap | High | Medium: maintenance cost grows per story | Human gate | D3 | High |
| R2 | Duplicate `record stage` records a stage that did not run | Confirmed defect | Low | Medium: wrong history, lost attempt, possible skipped stage | Staleness check catches most cases | N3 | High [S] |
| R3 | `harness.mjs` regresses unnoticed (0 tests) | Maintainability | Medium | High: every story depends on it | Careful commits | N2 | High |
| R4 | A stage without `begin`, or one that commits, escapes the write-path check | Credible risk | Low | High: the guarantee in `stage-map.yaml` does not hold | Orchestrator instructions | D1 | High [S] for `begin`; [V] for commit |
| R5 | Mechanical findings and failing integration tests reach REVIEW | Confirmed inefficiency | High | Low each; about one REVIEW loop in seven | Implementor self-check | N1, D2 | High |
| R6 | Interrupted `record` leaves history ahead of state; torn history line stops the harness | Confirmed defect | Very low | Medium: manual repair of files that must not be edited by hand | Git | N3 | High [S] |
| R7 | Human gates rest on instruction only | Architectural | Low | High | Orchestrator Skill, Auto Mode rule | D4 | Medium |
| R8 | A story commit is knowingly incomplete (US-06-02-api) | Process | Medium | Low while epics merge whole | Epic branch, epic review | Keep; never merge a partial epic | Medium |
| R9 | Report misprices an unlisted model version | Credible risk | Low | Low | — | N4 | High |
| R10 | Module-map rows too long to review | Maintainability | High | Low | — | Watch size; owner decision already recorded | Medium |

## 17. Recommended improvements and trade-offs

**Implement now** (small, reversible, no change to stage responsibilities or gates):

| # | Change | Quality | Reliability | Tokens | Time | Complexity | Residual risk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| N1 | Implementors finish with the same `test:int` / `test:e2e` commands REVIEW runs for the layer | Neutral | Neutral | Decreases | Decreases | Low (two Skill lines) | Low |
| N2 | Tests for `harness.mjs`: a temp Git repository, the main transitions, and the six cases of section 4 | Neutral | Improves | Neutral | Neutral | Medium | Low |
| N3 | `harness.mjs`: refuse a torn history line by number; write state through a temp file and rename; write state before the event or make a repeated event detectable | Neutral | Improves | Neutral | Neutral | Low | Low |
| N4 | Report: match exact model versions; one seen-set of message ids across transcripts; mark repeats when a transcript is missing | Neutral | Improves | Neutral | Neutral | Low | Low |

**Owner decision first** (they change a contract named in the brief):

| # | Change | Trade-off |
| --- | --- | --- |
| D1 | `record stage --stage <ID>` refuses when the current stage differs; an automated stage with no matching snapshot, or with `HEAD` moved since `begin`, is `BLOCKED` | Closes R2 and R4. Changes the script's CLI and one orchestrator line. Low risk; reversible |
| D2 | Put §8/§9 lines in the script gate, with remaining lines allowed only when `implementation.md` names the topic's exception; run REVIEW's deterministic checks from the script before the reviewer | Removes the most frequent class of REVIEW finding and about one loop in seven. Moves work from the reviewer to the script. Risk: a wrongly claimed exception, which the reviewer still reads |
| D3 | Three reviewer rows, non-blocking unless stated: **Data access** (queries in a loop, unbounded reads, a missing index for a new filter: each needs a reason); **Test design** (a test that asserts call order, arity, class names or copied text is not AC coverage); **Simplicity** (a guard, branch or layer for a state that cannot occur) | Improves quality where the sample shows debt. Risk: more findings and more loops. Start as "For the human" notes and measure for one epic |
| D4 | `ask` permission on `node scripts/harness.mjs record approve*` | Makes the gate technical outside Auto Mode. One more prompt per approval |
| D5 | Tests table: one level per case unless the row says why a second is needed | Cuts duplicated tests. Risk: a boundary lost between levels; the reviewer checks the stated reason |

**Test experimentally:**

- A delta re-review after a rejection whose findings were all mechanical, as EPIC_REVIEW already does. Measure REVIEW cost and acceptance rejections.
- A second, differently briefed review for `risk: high` stories, replacing the ad-hoc one the owner runs at acceptance. Measure acceptance rejections on those stories.

## 18. Changes that should not be made

- **Parallel story stages or parallel stories.** The isolation is not there.
- **New blocking gates for style or performance.** The reviewer already blocks too readily on small things.
- **Moving all test mapping to PLANNING.** It would move the finding to REVIEW, where a loop costs more. The prior audit was right.
- **A cheaper model for the three review stages.** They are the only independent checks, and the evidence says they need more depth, not less.
- **Trimming module-map content now.** It contradicts a written Promote rule; padding was the measured problem and it is solved.
- **Splitting `harness.mjs` for its size.** It is cohesive and readable. Tests are what it lacks.
- **Escaped-defect events in `history.jsonl`.** The commit trailer is enough and adds no state.

## 19. Validation and measurement strategy

- **Now available:** first-review rejection per epic, `test_gap` loop-backs, human rejections per gate, size REWORK, cost per accepted story, first against repeat runs, fixes marked `Defect: escaped`.
- **Add to the report (cheap, from existing data):** agent minutes per accepted story; share of REVIEW rejections whose issues are all script-detectable; time at each human gate.
- **Baseline to compare after EPIC-06 closes:** first SPEC_REVIEW 28 of 33, first REVIEW 19 of 33, acceptance rejections 7 of 40, median 43 agent minutes, repeat share 27% of subagent cost.
- **Judge `16df956`** on the next 20 stories by first SPEC_REVIEW rejection and by the share of rejections that cite a missing Tests row. If the share stays above half, the rule costs more than it prevents and D5 becomes the fix.
- **Escaped defects:** the trailer is sufficient if it is used. It counts fix commits, and only those someone labels. Check it at each epic acceptance: every `fix(` commit since the last one either carries the trailer or is not a story defect.
- Do not add complexity or coverage metrics. They are easy to satisfy and would reward the volume this review criticises.

## 20. Open questions requiring owner decisions

1. D1–D5 above.
2. Is HUMAN_SPEC_APPROVAL meant to be a read of the spec, or a decision on the review's findings? The answer decides whether its 48-second median is a concern.
3. Should a story commit be allowed to be unsafe on its own when a later story of the same epic completes it (R8)? Today a prose note in the review is the only guard.
4. Should the extra review the owner runs at acceptance become part of the workflow for high-risk stories?
5. Is the 7,730-character module-map row acceptable, or should a row have a length limit like the artifacts do?

## 21. Final assessment

1. **Production-quality code?** Yes for correctness, security and architecture in the sample; with steady maintainability debt.
2. **Protection of security, performance, readability, maintainability, consistency?** Security and architecture: yes. Readability: partly, on small things. Performance and test design: not addressed by any stage.
3. **Recent changes to standard?** Yes. The report is correct on current data and reasonably tested; the contract and map changes are clean.
4. **New risks?** None introduced. Chaining raises the exposure of an existing duplicate-`record` gap. The Tests table may be feeding test volume.
5. **Promise against enforcement?** Three gaps: the write-path check can be skipped silently; "no Git writes" and "only a human passes a gate" are instructions; "readability" review does not cover complexity.
6. **Needlessly complex or expensive?** The review loops for script-detectable findings, and tests asserted at three levels.
7. **Best remaining savings?** Fewer repeat runs: N1, D2, then D5.
8. **Now / experiment / defer:** section 17 and 18.
9. **Mature enough to continue?** Yes. Do N1–N4, decide D1–D3, and keep delivering.

## 22. Implementation results (2026-12-20)

Four commits on `epic/06-weekly-focus-planning`, not pushed. Workflow state, history and accepted artifacts are untouched; no application code changed. `pnpm test:scripts`: 38 tests pass (14 report, 24 harness); `pnpm format:check` passes.

### What was done

| Item | Result | Commit |
| --- | --- | --- |
| N2 | `scripts/harness.test.mjs`: 24 tests that drive the real script in throwaway Git repositories with the real `stage-map.yaml`. They never touch this repository's state | `5b1249a`, `cd1a3dc` |
| D1 | **Modified.** A run id, not `--stage`: `begin` prints `run`, `record stage --run` must name it. A stage name cannot tell a second attempt of the same stage from the first; a run id can | `5b1249a` |
| N3 | **Modified.** Reordering was not enough: a transition (events + state) goes through a journal, and the next command finishes an interrupted one. State is replaced by rename. A torn history line stops every command with its line number | `5b1249a` |
| D2 | **First half done.** After IMPLEMENTATION the script sends back a §8/§9 line unless `implementation.md` → Notes for review names the file with the topic's exception. **Second half rejected:** a check runner before REVIEW would take the checks from the independent reviewer for a saving of about 4 loops in 89 | `cd1a3dc` |
| N1 | **Modified.** Measured: api `test:int` 77 s, `test:e2e` 70 s, web `test:int` 7 s. Web: the implementor now runs it. Api: the spec files of the modules touched, both suites whole only for schema, migration, workflow or shared-fixture changes. Running 147 s on every api run would cost more time than the 4 loops it saves | `cd1a3dc` |
| D3, D5 | One quality bar: root `AGENTS.md` §5.2, `apps/api` → Data access and concurrency, `apps/web` → Rendering and data flow. Planner, implementors, test-writer, spec-writer and both reviewers point to it. `story-reviewer` has Data access, Concurrency and Test design rows; severity is by impact, not by row | `cb8c055` |
| N4 | Price rows are model versions (a version without a row is named and shown in tokens); Haiku 5.5 priced per request; a message id in two transcripts counts once; a repeat is marked when the earlier transcript is gone | `6dd3732` |
| D4 | **Not applied**: see owner decisions | — |

### How the reliability guarantees now hold

| Case (S in section 4) | Before | Now | Test |
| --- | --- | --- | --- |
| The same `record stage` sent twice | Recorded two stages | Refused, nothing written | "sent twice" |
| A result of an earlier attempt, another stage or another story | Recorded | Refused | three tests |
| A stage that ran without `begin` | `PASS`, path check skipped | Refused; can only be held (`BLOCKED`), then it runs again | "without begin" |
| A commit made during a stage | Its files left the comparison | `BLOCKED`, names both commits | "a commit made" |
| Killed between the history and the state write | Event without state; a retry wrote a second event | The next command finishes the transition once | four interruption points, plus an approval |
| A torn history line | Stack trace | Refusal with the line number; nothing dropped | "torn history line" |

A refused command (exit 1, `refused`) changes nothing. A valid result that fails an integrity check is recorded as `BLOCKED` and waits for the human, as before. The orchestrator's own commits happen at acceptance, when no run is open, so the `HEAD` check does not meet them.

### Decisions on the remaining suggestions

- **Tests-table precedence:** the spec's level is a proposal; the plan's matrix is binding and says why it differs. One vocabulary: unit, integration, e2e, component, route handler, `manual, deferred`.
- **Weak tests and hash-locking:** unchanged. A false-assurance test is `test_gap`, so TEST_FIRST rewrites it and records the new hash; the implementor still cannot.
- **Security and concurrency:** a Concurrency row tells the reviewer to investigate six questions per write and open the code that answers them. No second reviewer.
- **Gate summary, module map:** unchanged. No evidence that either fails its purpose; the longest map row is watched, not limited.
- **Accepted application code:** not touched. The sample confirmed no functional defect, so no `Defect: escaped` fix exists to record. Three items need the owner's confirmation before they are anything more than debt: reads in `week-attention.ts` made outside one transaction; plan limits enforced only in DTOs; a possible focus loss when the last plan row is removed (not reproduced). The rest is maintainability, for when the code is next changed.
- **Not done, as asked:** parallel stories or stages, cheaper reviewers, new tracks or abstractions.

### Remaining risks

- The run id is carried by the orchestrator. If it is lost, the result is refused and the stage runs again: a cost, not a wrong transition.
- ~~The journal lives in `node_modules/.cache/harness`.~~ Closed in section 23: it now lives in `.harness/`, and its loss is detected.
- The §8/§9 gate trusts a file named under Notes for review until REVIEW reads it. A false line of `pattern-check.mjs` now costs one more implementor run where no exception is named.
- The new reviewer rows can raise REVIEW loops. The severity rule limits it; only data will tell.
- The orchestrator Skill changed. The first `/so:run` on the next story is the first real run of the new commands; the tests cover the script, not the Skill's prose.

### Owner decisions

1. **D4, a permission prompt on `record approve`.** From the Claude Code documentation, not tried in a live session: a project `ask` rule is evaluated before any `allow` rule, prompts in default, accept-edits and Auto mode, and also when the command is chained. It matches the command text, so another way of writing the command passes it, and the documentation says such a rule "isn't a security boundary". It would add a prompt to every approval (444 recorded so far), after the owner has already typed `/so:approve`. Recommendation: do not add it; the approval already starts from a typed command, and the rule would be a second confirmation, not a guarantee.
2. **Mechanical fixes stay blocking in REVIEW.** Kept, because acceptance rejections showed the owner sends them back anyway. Say if the impact rule of §5.2 should replace it.
3. **Push.** The four commits ride with the EPIC-06 merge unless told otherwise.
4. Questions 2–5 of section 20 are still open; question 1 is answered above.

### Expected effect and how to measure it

| Priority | Expected | Measure (EPIC-06 remainder, then EPIC-07) |
| --- | --- | --- |
| Application quality | Fewer needless guards and weak tests accepted; data-access and race findings appear in REVIEW instead of at acceptance | Acceptance rejections per story; REVIEW findings by the three new rows; `harness-report.mjs --totals` → escaped fixes |
| Harness reliability | No duplicate or stale transition; interrupted commands recover | `refused` and `recovered` in session output; events with `run`; no hand repair of history |
| Tokens | About one REVIEW loop in seven fewer for web stories (5 of 35 were purely mechanical); slightly more per REVIEW for the new rows | First-REVIEW pass rate per epic; repeat-run cost share (now $491 of $1,827) |
| Speed | The same loops saved; +7 s per web implementation, up to +147 s for an api story that changes the schema | Agent minutes per accepted story (p50 31, EPIC-06 p50 43) |

If the first-REVIEW pass rate falls for two epics with no drop in acceptance rejections, the new rows cost more than they find: narrow them.

## 23. Readiness review (2026-12-20)

Two more commits: `0b4c2e6` (harness) and `399f2b1` (rules). `pnpm test:scripts`: 47 tests pass (33 harness, 14 report); `pnpm format:check` passes. No workflow state, history, artifact or application code changed.

### Journal durability — accepted

The journal and the run snapshot moved to `.harness/`, which already holds the tool log and is Git-ignored.

| Concern | Now |
| --- | --- |
| Dependency reinstall, cache cleanup | Not affected: nothing of the harness is under `node_modules` |
| Journal deleted by accident | Detected. The state records how many history events it was written after (`history_events`); on a difference every command refuses, names the lines in question and leaves the repair to the owner |
| Git isolation | `.harness/` is ignored: no stage sees it as a changed file, nothing is committed |
| Several working trees | Each has its own `.harness/`, next to its own state and history |
| Branch change | State and history are tracked and move together; a journal left from another branch does not match the history and is refused, not applied |
| Existing state file | No `history_events` yet, so the check starts with the first transition; the active state was not rewritten |

### Overlapping commands — accepted, small

Run identity did not cover two processes writing at once. A command now holds `.harness/lock`; a second waits up to ten seconds, then refuses; a lock left by a killed process is taken over. Tested with real simultaneous processes: two approvals pass the gate once, three copies of one `record` write one event, two commands finish one interrupted transition once. The stale-lock race this first left open is closed in section 24.

### First live run — consumers checked

Every `begin` and `record stage` use goes through one place, the orchestrator's "One step"; epic stages and the manual track use it too. Two gaps found and closed:

- **Resumed session.** A session that lost its run id was told nothing. Now: `resolve` decides. A finished output is recorded with `--reuse`, and its write paths are still checked against the open run's snapshot; otherwise the stage runs again, and `begin` keeps the first snapshot, so files an interrupted Skill wrote cannot hide in the new baseline. The run id is deliberately not offered back: a session could attach it to a reply from an earlier attempt.
- **Unparseable envelope.** The `BLOCKED` for it did not say to keep `--run`; it would have been refused.

Not exercised: the Skill prose in a real story. The next normal story is the first live run; nothing was simulated on the active state.

### Severity — clarified in two sentences

The guidance already separated mechanical fixes from judgement, but "mechanical" could be read to include a rename. Now a mechanical fix is blocking when a binding rule asks for it (an `AGENTS.md`, an ADR, a pattern topic, lint, the spec); a rename, an optional refactoring or another way to write correct code is non-blocking however small. §5.2 lists failing checks and binding-rule breaches as blocking.

### Selective api runs — widened, no dependency analysis

Both suites run whole also for a module's `contracts/`, `common/`, authentication, guards, Workspace scoping, the Unit of Work, the outbox and shared validation vectors, and whenever the reach of a change is unclear. REVIEW's full run is unchanged.

### Quality contract — consistent, not extended

Checked across planner, implementors, test-writer and both reviewers: performance is tied to what grows with user data and forbids benchmarks; the simplicity rule names what is never removed; tests are one level per case, so volume is not rewarded; severity is by effect. The layer sections hold only layer specifics and point to §5.2. No gap found that needs more text.

### Application findings (read-only)

| Finding | Class | Basis |
| --- | --- | --- |
| A. `week-attention.ts` | **Acceptable design decision** | Plan versions cannot be mixed: `findVersions` is one statement, so the version pointer, every version and the order come from one snapshot. The four reads (week, minutes, plan, Goal names) are separate statements under READ COMMITTED, so the minutes can be milliseconds older than the plan. Each part is a committed state, no rule ties them, a Workspace has one user, and the next read corrects it. Goals are never deleted, so the lookup of a Goal's name cannot miss |
| B. Plan limits in DTOs | **Maintainability debt** | BR-019 limits are domain invariants. Per-Goal 1–100 and uniqueness are also database constraints; 1–5 Goals and the total of 100 are checked only in the request DTO. Both writers are reached only through the controller, and `focus/contracts` exports no write, so no supported path bypasses them today. A future internal caller would. Fix when the module is next changed: one domain function called by both use cases |
| C. Focus after removing the last row | **Not reproduced** | The handler moves focus to the next row's field or to Add a goal; two component tests cover the last row and the only row, a third the case at five rows. A real browser was not used. Smallest check: add two Goals, press Remove on the last row with the keyboard, then on the remaining one; focus must be on Add a goal both times. It fits the epic's verification pass |

No confirmed defect, so nothing to route through the defect-fix process.

### Measurement on the next stories

`node scripts/harness-report.mjs --totals` and `history.jsonl` give all of it. Compare per layer and risk, and read cost next to cache-read share and model.

| Question | Signal |
| --- | --- |
| Reliability | `refused`, `recovered`, `continues` in session output; no hand repair of state or history |
| First-pass spec and implementation | First SPEC_REVIEW and first REVIEW pass rate per epic |
| Useful or wasteful review | REVIEW findings split: binding rule or impact (Data access, Concurrency, Test design, correctness, security) against the rest. A higher rejection rate made of the first kind is the guidance working |
| What still escapes | Acceptance rejections by cause; `test_gap` loop-backs; commits with `Defect: escaped` |
| Cost and time | API-equivalent cost and agent minutes per accepted story, first runs against repeats |

Reopen the harness work when: a state or history repair is needed by hand; a refusal blocks a legitimate step; acceptance rejections for behaviour defects do not fall while REVIEW rejections rise; the repeat-run share of cost grows over two epics; a new model, a new layer or parallel work changes the assumptions.

### Owner decisions left

1. Push: all commits ride with the EPIC-06 merge unless told otherwise.
2. Questions 2–5 of section 20.
3. Whether finding B becomes a story now or waits for the next change to the focus module.

## 24. Closing notes (2026-12-20)

- **Stale-lock race: closed.** A lock whose process is gone is now removed only under a second exclusive file, the lock is re-read there, and a command removes only its own lock on exit. A reused process id reads as running: the command refuses and names the files to delete. The regression test starts four commands on a dead process's lock with the window widened; it fails on the previous code (no approval recorded) and passes on this one. `pnpm test:scripts`: 49 tests pass.
- **Recovery procedure: added.** None existed. `docs/workflow/state-schema.md` → Recovery: look, copy, find the last whole transition, repair the one thing the refusal names, check with `resolve`. Owner only; nothing is repaired on a guess.
- **Plan limits (finding B): technical debt, not yet in a backlog.** The backlog is a versioned workflow artifact that `backlog-sync` writes; adding to it by hand or amending it now would interrupt EPIC-06. Route: at the EPIC-06 epic review, or with `/so:epic` amend when convenient, with the text "BR-019: enforce 1–5 Goals and the total of 100 in `focus/domain`, called by ConfirmFirstPlan and SavePlanChanges; the DTO checks stay as the first line".
- **Focus after Remove (finding C): manual check kept.** US-06-16-ops (keyboard verification of Weekly Focus) is the place: add two Goals, Remove the last row by keyboard, then the remaining one; focus is on Add a goal both times. Name it at that story's clarification.
- **Section 20, question by question:** 2 and 5 are answered by the owner (the spec gate is a product decision, its latency is not a concern; no length limit on a module-map row, watch it). 4 is deferred as a later experiment. 3 is the only one open.
- **The harness is frozen** from here: no further rules, stages or checks without evidence from the next stories (section 23 → Measurement).

