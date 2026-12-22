# Archipelago Harness — Early Regression and Pre-EPIC-07 Readiness Audit

- **Date:** 2026-12-22
- **Repository state:** branch `dev` at `d1c041a`, working tree clean before this file; `origin/dev` at `0ea735b`
- **Harness version:** the nine commits `5b1249a`…`6fb05e9` (2026-12-20) plus `ca523d3` (2026-12-20, pattern checker fix)
- **Classification:** **READY WITH OBSERVATIONS**

## 1. Executive summary

The updated orchestrator has now run for real: 16 stories started after the optimization commits, all 16 reached `DONE`, and EPIC-06 went through five epic reviews, acceptance, the `--no-ff` merge into `dev` and the push. Every stage result since the first live command carries a run id, no run id is duplicated, no `record stage` was refused, no recovery was triggered, and the state agrees with the history (3,941 events).

One regression attributable to the recent changes was confirmed and was already corrected during delivery: the new §8 pattern gate reported false positives on `components/<name>/index.tsx` files and blocked US-06-14-web once; `ca523d3` fixed the checker the same day. No other regression was found.

The independent code spot check of the post-optimization api and web stories found no material defect. The quality signals that could be compared moved the right way (first REVIEW passed 13 of 16 against 14 of 33; no `test_gap` loop-back against 13), but the post-optimization stories are smaller and six of them are manual-verification stories, so this is an early signal, not a trend.

Nothing needs correcting before EPIC-07. Two items need an owner decision before the first EPIC-07 **web** story (section 13: O1 the `REVIEW` line for browser checks, O2 price rows for the new model versions). The rest is monitoring.

## 2. Scope, observation population and baseline

**Verified baseline.**

| Claim | Found |
| --- | --- |
| EPIC-06 completed and approved | `workflow-state.yaml`: epic `DONE`, status `IDLE`, last result `EPIC_ACCEPTED` at 2026-12-22T20:39:31Z; `epic-review.md` v5 `PASS` |
| Merged | `0ea735b merge: EPIC-06 Weekly Focus Planning` on `dev`, pushed (`origin/dev` = `0ea735b`); the epic branch is deleted |
| EPIC-07 not started | No `docs/stories/epic-07/`, no EPIC-07 event in the history |
| Nine Harness commits | All nine exist with the reported subjects, dated 2026-12-20 17:52–18:18 (+02:00), and are contained in `origin/dev`: they travelled with the EPIC-06 merge, as decided. The old branch `harness/upgrade` is an ancestor of `dev` |
| 49 script tests | Now 52 pass (`ca523d3` added three pattern-check tests) |
| Later Harness changes | `ca523d3` (checker fix) and the wording of `f50d890` (documentation review). No change to `scripts/harness.mjs` after `b0cd410` |

`dev` is one commit ahead of `origin/dev`: `d1c041a`, a documentation-only commit made on 2026-12-22 after the merge (product documents, epics, design README, ADR notes). It changes no Harness script, skill, state or application code.

**Deviation from the requested boundaries.** This audit ran in the session that had recorded the EPIC-06 acceptance and made `d1c041a`, not in a separate session. The workflow was `IDLE` with no active story throughout. No Harness command other than the read-only `resolve` was run by the audit; nothing was committed, merged or pushed. This report is the only file the audit wrote.

**Observation population.** The cut is the last optimization commit (2026-12-20T16:18Z). The first live command of the new contract is the `BACKLOG_SYNC` result of 16:32Z (run `6575a832`).

| Cohort | Stories | Layers | Outcome |
| --- | --- | --- | --- |
| EPIC-06 before the cut | 34 started | 16 api, 18 web | 33 `DONE`, 1 dropped (US-06-01-web) |
| EPIC-06 after the cut | 16 started | 3 api, 7 web, 6 ops | 16 `DONE`; none incomplete or abandoned |

The post-cut cohort is not like the pre-cut one: it holds the three onboarding wizard stories, the plan-limit stories, and ten small corrective or verification stories (four of the ops stories are `track: manual`). Median requests per story fell from 273 to 168. Comparisons below are given for all 16 and, where it matters, for the 10 api and web stories only.

**Sources.** `docs/workflow/history.jsonl` (all 3,941 events, aggregated by script), `.harness/tool-log.jsonl`, the 35 session transcripts the tool log names after the cut (searched for refusals and recoveries, and read around four specific moments), `node scripts/harness-report.mjs --totals`, the Git history, and the code of the sampled stories.

## 3. Live workflow validation

| Mechanism | Evidence | Status |
| --- | --- | --- |
| `resolve` → `begin` → Skill → `record stage --run` | 192 stage results with a run id after the cut; none without one except the 9 reuses; no duplicate run id in the history | Verified through live execution |
| Chained `record … && resolve` | Used throughout (transcripts of US-06-26-api and US-00-38-ops); the chained JSON was parsed correctly each time | Verified through live execution |
| `PASS`, `CHANGES_REQUIRED` and loop-back keys | 13 spec loop-backs, 3 from `REVIEW` (`plan_gap`, `implementation_issues`, `specification_gap`), 1 from `IMPLEMENTATION` (`specification_gap`) | Verified through live execution |
| `REWORK` by the pattern gate | 5 (US-06-13/14/15-web: §8 and §9 lines, lint in `TEST_FIRST`; a non-verbatim quote in `CONTEXT`) | Verified through live execution |
| `BLOCKED` for a write outside the stage's paths | 3 (US-06-26-api, US-00-38-ops twice); the envelope said `PASS`, the script recorded `BLOCKED`; cleared only after the owner named the paths in chat | Verified through live execution |
| `BLOCKED` for an unparseable envelope, `--run` kept | 1 (US-06-13-web) | Verified through live execution |
| `NEEDS_HUMAN` and `record continue --answer` | 6, all manual passes or an acceptance comment that needed a choice | Verified through live execution |
| Reuse after a block or a stale route | 9 `--reuse` results | Verified through live execution |
| Stale routes | 4 (`record stale`): backlog after an epic edit, a story after a module-map commit, the epic review after a docs commit | Verified through live execution |
| Human gates | 41 approvals, 4 rejections; no gate passed without a typed command | Verified through live execution |
| `/so:start` order guard | 4 refusals for stories started before US-06-24-ops, each followed by the owner's `--out-of-order` | Verified through live execution (intended refusal) |
| Session resumption after `/clear` | 35 sessions for 16 stories; every session started from `resolve` | Verified through live execution |
| Epic transitions | 5 `EPIC_REVIEW` runs, 3 `backlog_gap` loop-backs, 2 backlog rejections, `EPIC_ACCEPTED`, accept commit, merge, push, branch deleted | Verified through live execution |
| Model escalation on re-entry | Seen in US-06-13-web and US-06-26-api: a stage re-entered by a loop-back ran on `opus`, a `REWORK` re-entry stayed on `sonnet`; not checked for every story | Verified through live execution (sampled) |
| `begin` on an already open run (`continues`) | Never occurred | Isolated automated tests only |
| Journal recovery (`recovered`), lock wait, stale-lock takeover, PID reuse | Never occurred | Isolated automated tests only |
| Refusal on a state and history mismatch | Never occurred | Isolated automated tests only |
| Attempt limit (`max_attempts`) | Highest attempt reached is 3; no block by the limit | Not yet exercised (and has no script test) |
| Size-limit `REWORK` | None after the cut | Not exercised after the cut |

No incorrect transition, missing snapshot, stale remembered run id or outdated CLI example was found in the executions.

## 4. Reliability and recovery assessment

- **State and history.** `history_events: 3941` equals the number of history lines; every line parses; the working tree was clean. No sign of a manual repair.
- **`.harness/`.** It holds the tool log and `snapshot.json` of the last run (the delta `EPIC_REVIEW`); there is no lock and no journal left behind.
- **Refusals.** Transcripts after the cut contain no `recovered`, no `continues` and no refusal of a `record`. The only refusals are the four intended order-guard answers above.
- **Recovery procedure.** `docs/workflow/state-schema.md` → Recovery matches what the script refuses for; it was read, not executed. No fixture reproduction was run because no credible defect was found.

Two small inconsistencies in how a write-path block is cleared (neither lost data):

- The orchestrator Skill names `--allow-path` but not the command that applies it; in both stories the orchestrator first searched `scripts/harness.mjs` to find out. Both times the owner's words ("accept both paths", "accept all four paths", "accept module-map.md") preceded the command.
- For US-06-26-api the block was cleared with `record continue` and then `record stage --reuse --allow-path`; for US-00-38-ops the reuse was recorded directly on the blocked stage, with no `CONTINUED` event. The script accepts both; the Skill describes only the first.

## 5. Confirmed and suspected regressions

| ID | What | Attribution | State |
| --- | --- | --- | --- |
| R1 | The §8 pattern gate (`cd1a3dc`) reported a component in `components/<name>/index.tsx` as "declares only its component" and refused `client.ts` imports: 10 false positives, one `BLOCKED` in US-06-14-web and a needless `REWORK` in US-06-13-web | **Recent change, confirmed** | Corrected by `ca523d3` with three tests; no false positive in the eight later web and ops stories |
| R2 | US-00-38-ops (layer `ops`) had to write `apps/web/e2e`, `playwright.config.ts` and `apps/web/package.json`, which the ops write paths do not include: two blocks, two owner confirmations | Story-shaped: a foundation story of one layer writing into another. The check worked as designed | Isolated; later browser checks are written by web stories |
| R3 | US-06-26-api's implementor edited `docs/architecture/module-map.md` (block), the owner had it committed mid-story, which made `context.md` stale and re-ran `CONTEXT` (six reuses, about two minutes) | Pre-existing rule (the map is promoted at acceptance) meeting the now mandatory write-path check | One occurrence; monitor |
| R4 | Unparseable envelope after a `REWORK` re-entry (US-06-13-web) | Isolated agent execution | One occurrence, one re-run |
| R5 | First `SPEC_REVIEW` still rejects most specs (12 of 16; 7 of 10 api and web) | Pre-existing (28 of 33 before the cut) | Not a regression; see section 8 |

No evidence of over-engineering, growing artifacts or review severity drift attributable to the quality contract was found in the sample.

## 6. Independent application code quality spot check

Two independent read-only reviews inspected the code and tests of the post-cut stories before reading the story reviews: api `193b4bc`, `581befb`, `e403b9e`; web `103ee8e`, `0445f23`, `a86ea47`, `d906d87`, `7fb603e`, `40e11f8`, `5f2cd60`, `ad76d6f` and the non-story fix `67e1b35`. The api review ran the focus, goal-reference and project-reference unit specs (681 tests pass). Integration, e2e and browser suites were not run by the audit; the web review is static inspection only.

**Result: no material defect.** Correctness, authorization and Workspace scoping, the BFF boundary, lock order and transaction scope were found sound. The plan write went from 3N statements to 3; the wizard steps are thin compositions over the existing forms with no duplicated form logic; `en` and `uk` key sets are identical.

| ID | Story | Where | Finding | Class | In the story review |
| --- | --- | --- | --- | --- | --- |
| A1 | US-06-26-api | `apps/api/src/modules/focus/domain/expected-attention.ts:21-26` | With more than 50 Goals of mixed priority the largest-remainder rounding can recommend 0% for low-priority Goals (derived by following the algorithm for 50 P1 + 50 P3 Goals; not run against the code by this audit). BR-023 does not forbid 0 and the value is advisory; the "at least 1" test covers 1–5 Goals only | Real but minor; **product question** raised by lifting the limit of five | No |
| A2 | US-06-25-api | `focus/domain/weekly-plan.ts:12-27` | The domain check covers the count and the total; the per-Goal range, integer and distinctness rules remain in the DTO (the range also in a database `CHECK`). Not reachable over HTTP | Technical debt (the deferred plan-limits item, delivered in part) | No |
| A3 | US-06-29-api | `expected-attention.spec.ts:124-138` | The sibling exhaustive test still asserts per pair and took about ten times longer than the fixed one; same time-limit risk under load | Real but minor, pre-existing | No |
| W1 | US-00-38-ops | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts:12-22` | The 320 px sample check looks at an empty Dashboard and compares `scrollWidth` with `clientWidth`; it cannot see content clipped by `overflow-hidden`, the defect `67e1b35` fixed | Real but minor (false-assurance risk) | No |
| W2 | `67e1b35` | `features/focus/components/plan-form/index.spec.tsx` | The stacked row is asserted by class-name patterns; the earlier form of this test enforced the layout that was broken at 320 px | Real but minor | No review: non-story fix |
| W3 | US-06-14/15-web | `features/onboarding/utils/mark-entry-for-reload.ts:7` | Back after a save relies on a Next.js internal history flag, guarded by a text check of the framework source; no browser check walks the wizard | Technical debt, accepted knowingly in review | Yes |
| W4 | US-06-13/14/15-web | step and gate specs | A few assertions on layout classes where the class is not the contract; step-3 toasts re-tested above `PlanForm`'s own spec | Preference to minor | No |
| W5 | US-06-13-web | `features/onboarding/components/wizard-progress/index.tsx:17-43` | At 320 px with the Ukrainian step-3 label the progress row is tight (static estimate) | Unverified early signal | No |

The remaining items (two stale comments, two unreachable empty-list guards kept for symmetry with sibling methods, fixed sleeps in the offline browser spec) are preferences.

## 7. Shared engineering quality contract

- **Earlier detection, observed.** Spec review caught design errors before any code: the limit check placed inside the Unit of Work against the Transactions rule (US-06-25-api), a lock described for a read that must not lock (US-06-26-api), where an online flag is read (US-00-37-web). The pattern gate returned mechanical §8, §9 and lint lines to the producing stage five times, before `REVIEW`.
- **`test_gap`.** No `test_gap` loop-back in 16 stories, against 13 in the 33 before the cut. The spot check found no false-assurance test in the api sample and one weak browser check (W1). The path itself was therefore not exercised after the cut.
- **Not treated as blocking.** No story review after the cut blocked on a preference; the one mechanical block from `REVIEW` (US-06-15-web, a class set duplicating a §9 class) is a binding pattern rule.
- **No gap that needs more contract text.** A1 is a rule question, not a quality-bar gap. W1 and W2 point at verification level, not at the contract.

## 8. Review and manual acceptance findings

**Review after the cut.** 16 first `SPEC_REVIEW` verdicts: 4 pass. The 12 rejections are missing or impossible test rows, an AC without a row, internal contradictions and, in the manual stories, wrong expected results; each took one loop of one to three minutes except US-06-16-ops (two). 16 first `REVIEW` verdicts: 13 pass. The three rejections were material or binding: a failing web build (a server barrel imported by a client file, US-06-13-web → `plan_gap`), the §9 class rule (US-06-15-web), and wrong expected results recorded as "not met" in a verification pass (US-06-16-ops → `specification_gap`).

**Human gates after the cut.** One acceptance rejection in 16 (7 in 33 before): the button layout of the Welcome card in US-06-13-web, where the spec said side by side from `xs` and the owner chose always stacked on seeing the Ukrainian labels — a design choice made at acceptance, not a defect `REVIEW` could have found. One spec rejection (US-00-37-web, "fix F4").

**Defects found after acceptance, in the window.**

| Defect | Origin story | Cut | Found by | Repair |
| --- | --- | --- | --- | --- |
| Offline Restore Goal and Log out leave the page | US-00-36-web | before | Manual pass US-06-16-ops (row OF-2) | US-00-37-web, `Defect: escaped` |
| Remove clipped in the plan form at 320 px | US-06-06-web | before | Manual pass US-06-16-ops | `67e1b35`, outside the workflow, no trailer; re-verified by US-06-30-ops |
| Exhaustive test over its time limit | US-06-05-api | before | `EPIC_REVIEW` (uncached run) | US-06-29-api, `Defect: escaped` |
| Test that fails at random | US-06-09-web | before | `EPIC_REVIEW` (uncached run) | US-06-31-web, `Defect: escaped` |
| Playwright output breaks `format:check` | US-00-38-ops | **after** | `EPIC_REVIEW` | US-00-39-ops, `Defect: escaped` |

Four of five originate before the cut, so they say nothing against the new quality bar; they do show where defects are still found:

- **Narrow screens are found only by a person.** The 320 px defect was a spec choice (four columns at every width) that a jsdom test then locked in. Earlier fixes of the same kind exist (`a1f3ff7`, `7f6798f`, `506c39d`). It is a recurring gap between component tests and what a browser shows, not a Harness regression.
- **Two test defects surfaced only in the epic review's uncached full runs.** Whether story `REVIEW` runs were answered from the Turborepo cache was not established.
- **`67e1b35` bypassed the workflow.** An application fix decided by the owner was committed without a story, a `REVIEW` or the `Defect: escaped` trailer, so the report undercounts by one. The epic review read its diff and found no defect; US-06-30-ops verified it on screen.
- **Open, older than the epic:** tests that send mail to Mailpit time out at random (epic review F15); cause unknown; recorded on 2026-12-22 as a precondition of EPIC-10 HARD-07.

## 9. Verification strategy assessment

- **Web.** Eight of ten api and web stories passed their first `REVIEW`. The one failure of a check (`pnpm build`, US-06-13-web) is not among the implementation-stage checks and was caught by `REVIEW`'s full run, as designed. No case was found where `test:int` failed in `REVIEW` after passing in `IMPLEMENTATION`.
- **Api.** Three stories; none failed a suite in `REVIEW`. US-06-26-api touches a module contract, where the widened rule asks for whole suites; the audit did not verify from the artifact which suites its implementor ran.
- **`REVIEW`'s full verification** is intact (`stage-map.yaml` → `checks`).
- **Browser checks.** ADR-021 Decision 4 asks `REVIEW` to run `test:browser` for web stories; `stage-map.yaml` has no such line, and the Playwright config starts no server. From the first EPIC-07 web story on, browser checks will be written and not run by `REVIEW` unless this is decided (O1).

## 10. Early token and execution-time measurements

Method: `node scripts/harness-report.mjs --totals` for requests, tokens and API-equivalent dollars (list prices in the script; not subscription quota); agent time is the sum, per story, of each subagent's first-to-last tool call in the tool log. Main-session tokens are split by time and are approximate.

| Measure | All accepted | EPIC-06 before | EPIC-06 after | After, api + web |
| --- | --- | --- | --- | --- |
| Accepted stories | 196 | 33 | 16 | 10 |
| With a price | 166 | 33 | 10 | 7 |
| Median cost per story | $13.34 (script) | $17.37 | $16.18 | $18.17 |
| Median requests per story | 247 | 273 | 168 | 205 |
| Median output tokens | 0.18M | 0.22M | 0.125M | 0.135M |
| Repeat runs, total | 793 | 188 | 58 | 34 |
| Repeat-run cost / story cost | 20% | 19% | 13% | 14% |
| Repeat-run cost / subagent cost | 28% | 26% | 21% | 20% |
| Main-session cost / story cost | 29% | 27% | 37% | 33% |
| Median agent minutes | 30.1 (n=172) | 40.3 | 26.3 | 31.9 |
| Median elapsed, start to `DONE` | 57 min | 57 min | 61 min | 50 min |

- **Historical values.** The $13.18 median recomputes to $13.34 over 166 priced stories; the 27% repeat share used the subagent-only denominator and recomputes to 28% over all priced stories; 31 and 43 agent minutes recompute to 30.1 and 40.3 with this audit's measure.
- **Unpriced models.** From 2026-12-22 stages ran on `claude-opus-5-6` and `claude-sonnet-5-6`, which the report has no price row for: six post-cut stories and every later total show `n/a`. Tokens are counted. Dollar figures after the cut therefore rest on ten stories.
- **Main-session share rose** from 27% to 37%. The post-cut stories are smaller, so the fixed orchestration cost weighs more, and the manual-pass interviews run in the main session (US-06-16-ops: $14.08 of $26.31). No sign that `begin` or the run checks added measurable cost.
- **Elapsed time** is dominated by human waiting in the manual stories (US-06-16-ops 651 min, US-06-30-ops 225 min).

No early warning of higher token use or longer agent time. Ten priced stories of a different mix do not support a claim of improvement either.

## 11. Before-and-after comparison

Window: EPIC-06 stories started before and after 2026-12-20T16:18Z. "n/c" = not comparable.

| Metric | Previous baseline (EPIC-06 before, n=33) | Post-optimization (n=16) | Assessment |
| --- | --- | --- | --- |
| Successful live workflow executions | Old contract: 33 of 34 `DONE`, 1 dropped | 16 of 16 `DONE`; epic accepted and merged | New contract verified live |
| Incorrect transitions | None found | None found | No regression |
| Refusals of a legitimate command | n/c (no run identity) | 0 (4 intended order-guard refusals) | No regression |
| Recovery failures | n/c | 0; recovery never triggered | Not exercised |
| Manual state or history repairs | None found | None found | No regression |
| Unexpected stage reruns | n/c | 3: checker false positive (R1, fixed), unparseable envelope, `CONTEXT` after a mid-story commit | One attributable, corrected |
| First-pass `SPEC_REVIEW` | 5 of 33 (15%) | 4 of 16 (25%); api + web 3 of 10 | Unchanged within noise |
| First-pass `REVIEW` | 14 of 33 (42%) | 13 of 16 (81%); api + web 8 of 10 | Early positive signal; smaller stories |
| Mechanical findings blocking in `REVIEW` | 5 of 35 web reviews purely mechanical (earlier audit) | 1 of 16 (a binding §9 rule); 5 returned earlier by the gate | Moved earlier, as intended |
| Meaningful engineering findings in `REVIEW` | n/c (not classified) | 2 of 3 rejections material (build failure, false "not met" results) | — |
| `test_gap` loop-backs | 13 | 0 | Early positive signal |
| Human Acceptance rejections | 7 | 1 (a design choice) | Early positive signal |
| Escaped defects, by origin story | 4 found in the window (plus the Mailpit flake) | 1 (tooling, US-00-38-ops) | Too few to compare |
| Median API-equivalent cost | $17.37 | $16.18 (n=10 priced) | No warning; 6 unpriced |
| Repeat-run cost share (of subagent cost) | 26% | 21% (n=10 priced) | No warning |
| Median agent execution time | 40.3 min | 26.3 min; api + web 31.9 | No warning; smaller stories |

## 12. Automated verification results

| Command | Result |
| --- | --- |
| `pnpm test:scripts` | 52 tests, 52 pass, 0 fail (about 28 s). Covers run identity, duplicate records, interrupted transitions, reuse after an interruption, simultaneous commands, stale-lock takeover, PID reuse, the report arithmetic and the pattern checker |
| `pnpm format:check` | Pass |
| `node scripts/harness.mjs resolve` | `IDLE`, no problems (read-only) |
| `node scripts/harness-report.mjs --totals` | Ran; warns that two model versions have no price row |
| api unit specs of `focus`, goal and project references (by the spot check) | 681 pass |

Not run: `pnpm lint`, `typecheck`, `test`, `build` for the whole repository, the integration, e2e and browser suites (the last `EPIC_REVIEW` ran the full checks on `5f2cd60`; its first `test:int` and `test:e2e` runs each had one Mailpit timeout and then passed twice). No test was modified. No interruption or corruption scenario was reproduced.

## 13. Prioritized findings and recommendations

Nothing is classified **Fix before EPIC-07**.

**Owner decision before the first EPIC-07 web story**

| ID | Finding | Evidence | Recommended action | Confidence |
| --- | --- | --- | --- | --- |
| O1 | `REVIEW` does not run `test:browser` (ADR-021 Decision 4); the config starts no server | `stage-map.yaml` `checks.web`; `apps/web/playwright.config.ts`; EPIC-06 epic review F11 | Decide how `REVIEW` gets a running app (add the check line and a documented precondition, or keep browser checks an implementor and owner step and say so in ADR-021). Pre-existing, not a regression. Without a decision the browser checks EPIC-07 writes are not independently run | High |
| O2 | No price rows for `claude-opus-5-6` and `claude-sonnet-5-6` | Report warning; 6 of 16 post-cut stories `n/a` | Add the two rows from the pricing page before the next comparative audit; a reporting-only change, no effect on delivery. Caused by the model change, not by the Harness | High |

**Investigate during the next stories**

| ID | Finding | Trigger to act |
| --- | --- | --- |
| I1 | Narrow-screen and clipping defects are found only by the manual pass; the sample browser check cannot see clipped content (W1, W2) | A second 320 px defect reaches acceptance or the epic pass in EPIC-07: have the web story that builds a dense screen write a 320 px browser check of that screen |
| I2 | Test defects that only uncached full runs show (epic review F7, F10); whether story `REVIEW` is served from the Turborepo cache is not established | Another timing or flaky test found first by `EPIC_REVIEW` |
| I3 | A1: Expected Attention can be 0% for a Goal in plans of more than 50 Goals | Product question for the owner (BR-023): acceptable, or at least 1% |
| I4 | R3: an implementor editing the module map mid-story costs a block, a commit and a `CONTEXT` rerun | A second occurrence |
| I5 | Main-session share of cost 27% → 37% | Still above 35% on EPIC-07 api and web stories of normal size |
| I6 | Random Mailpit timeouts (F15) | Already a precondition of EPIC-10 HARD-07; earlier if it blocks a story `REVIEW` |

**Technical debt**

| ID | Finding |
| --- | --- |
| D1 | The orchestrator Skill does not give the `--allow-path` command, and the two ways of clearing a write-path block differ (section 4) |
| D2 | `67e1b35` and two repairs inside `7fb603e` carry no `Defect: escaped` trailer; the escaped-fix count is a lower bound |
| D3 | A2 (domain check partial), A3 (sibling exhaustive test), W3 (Next.js internal in the wizard Back) |
| D4 | Twenty wording inconsistencies between `stage-map.yaml`, the explaining documents, the skills and `scripts/harness.mjs` were listed by the documentation review of 2026-12-22 (for example: the attempt limit blocks on the third re-entry while the text says "more than three"; `state-schema.md` lists gate fields the script never writes; `epic-flow.md` describes a history restart the script refuses). None was hit in a live run |
| D5 | No script test covers the attempt limit |

**No action required:** R2 and R4 (isolated), R5 (pre-existing, cheap loops), the leftover `.harness/snapshot.json`, the preferences of section 6.

Deferred owner decisions were left as they are: no extra high-risk reviewer, no module-map row limit, section 20 question 3, the permission-prompt decision and the severity policy. The plan-limits debt entry was partly delivered by US-06-25-api at the owner's backlog amend of 2026-12-20; A2 is what remains. No deferred decision is tied to a confirmed defect.

## 14. Remaining unverified scenarios and limitations

- Journal recovery, lock contention, stale-lock takeover, PID reuse, the state and history mismatch refusal, `begin` continuing an open run, and the attempt limit have no live execution; all but the last have script tests.
- The tool log keeps the first 60 characters of a command, so command shapes were confirmed from transcripts at four moments, not for every command.
- Cost after 2026-12-22 is unknown in dollars (unpriced models); agent time is this audit's approximation.
- The web spot check is static: no layout, focus order or hydration was observed in a browser. The api integration and e2e suites were not run by the audit.
- A1 was derived by following the algorithm, not by executing the code.
- Sixteen stories of an unusual mix (six ops, ten small) are an early signal only. Api stories of normal size under the new contract number three.
- The audit shared a session with the epic acceptance; its judgement of that session's own orchestration is not independent.

## 15. Final pre-EPIC-07 readiness assessment

1. **Has the updated orchestrator completed real story executions and EPIC-06 transitions?** Yes: 16 of 16 stories and the whole epic closure.
2. **Are the new CLI contracts followed in practice?** Yes. Every stage result has its run id; chained commands were parsed correctly; one usage gap (`--allow-path`, D1).
3. **Have run identity, locking, recovery or consistency checks failed a legitimate operation?** No.
4. **Are state, history and artifacts consistent?** Yes.
5. **Confirmed regressions attributable to recent changes?** One (R1, checker false positives), corrected on the day by `ca523d3`.
6. **Are the new quality expectations improving application code?** The evidence is compatible with it (no `test_gap`, first `REVIEW` 13 of 16, no material defect in the spot check) but the sample cannot establish it.
7. **Are reviewers detecting meaningful issues without disproportionate rework?** Yes: the three `REVIEW` rejections were material or binding; spec loops stayed short.
8. **Are important defects still escaping into Human Acceptance or beyond?** Defects still surface in the manual pass and the epic review (five in the window); four come from stories written before the changes, the fifth is tooling. Narrow-screen layout is the recurring class (I1).
9. **Early warnings of higher token use or delivery time?** No. One signal to watch: main-session share (I5).
10. **Which mechanisms remain unverified live?** Recovery, locking, the mismatch refusal, `continues`, the attempt limit.
11. **Are immediate corrections necessary before EPIC-07?** No. O1 needs a decision before the first EPIC-07 web story; O2 before the next cost comparison.
12. **Is the evidence sufficient to keep the Harness unchanged until the next comparative audit?** Yes, with O1 decided either way.

**Overall: READY WITH OBSERVATIONS.** Confidence: high for workflow integrity (complete history, direct evidence), medium for application quality (bounded, partly static sample), low for cost and speed trends (small, unlike cohorts, six unpriced stories).

**Reopen the Harness work when:** a state or history repair is needed by hand; a refusal blocks a legitimate step; a recovery or lock path fires and does not resolve itself; a second defect of class I1 or I2 escapes in EPIC-07; acceptance rejections for behaviour rise while first-`REVIEW` passes stay high; the repeat-run or main-session share grows over EPIC-07.
