---
name: implementation-planner
description: >
  Writes plan.md for the active Archipelago story from its approved spec: files to add or change,
  impact on existing code, migration steps, decisions on libraries, and the AC → test matrix.
  Owns the PLANNING stage; invoked by story-orchestrator. Use when someone asks to plan the
  implementation of a story.
argument-hint: <StoryId>
---

# Implementation Planner

Turns the approved spec into a plan the test writer and implementor follow without guessing, and
a human can approve in a few minutes when `risk: high`. Follow `docs/workflow/stage-contract.md`.
You write only `plan.md`; no code.

## Inputs

`story`, `context` (the ADR decisions and rules the Decisions section builds on),
`specification` (must be `APPROVED`), `specification_review` (its non-blocking findings are notes
the plan answers or carries to Impact), `dependency_spec` (when the story has `depends_on`: the
api calls, errors and shared vector sets the plan builds on), `rules`. Read the code the story
touches first: existing modules, components, helpers, tests, Prisma schema, package.json, and for
web the generated `packages/api-client` types it calls.
The rule files bind the plan. Api: every file in Changes sits in the module layer
`apps/api/AGENTS.md` "Structure" gives it (`domain/`, `application/`, `infrastructure/`,
`presentation/`, `contracts/`; cross-module in `workflows/`), with no import that "Backend rules"
forbid. Web: `apps/web/AGENTS.md` and the pattern topics; every file in Changes has one role from
"File roles"; a reused style gets its home from "Styles" as a Changes row.
Ops: `infra/AGENTS.md`; Changes lists workflow, infrastructure and runbook files only, and the
AC → test matrix names a check per AC (a command or script, or a manual check with its evidence).

## Pattern check

The plan is where a pattern is cheapest to follow: REVIEW blocks on a line that breaks a topic,
and that costs a whole loop. Before you write Changes:

1. Read every pattern topic in `rules`. Match the story against the index column "Read it when
   the story…" (`<layer>-patterns.md`) and open each topic that fits but is not in `rules`.
2. For each file the plan creates or changes, search the code for what it would repeat or
   misplace. Web: the class set a new element needs (`grep` it; a second use gets one home, as its
   own Changes row naming the class and every file that switches to it), a type outside
   `types.ts`, logic in a UI file or page, an import past a feature's `index.ts`. Api: a helper
   that exists in `src/common/` or the module, a fixture in `test/support/`, the layer of each
   file, an import "Backend rules" forbid.
3. A pattern the spec itself contradicts (a literal class set that already exists elsewhere, a
   file in the wrong role) is `specification_gap`, never a plan that copies the defect.

Record the result in `plan.md` → Patterns.

## Existing tests

Search the tests for what the story changes: a response shape, a constructor or signature, a
fixture default, a rendered text, role or id. An existing test whose **expectation** must change
is a row of the AC → test matrix marked `update` (file, case, the new expectation and its AC), so
TEST_FIRST changes it and records its hash; IMPLEMENTATION may not change an expectation. An
existing test that needs only new **setup** (a constructor argument, a fixture flag) is listed
under Impact.

## `plan.md`

```markdown
## Approach

3–6 sentences: how the spec is met, and why this is the simplest way.

## Changes

| # | File (create / modify) | What and why | AC |
One line per file: what it does and, for a new export, its signature (name, parameters, return
type). No function bodies, no JSX, no SQL, no test code: the implementor writes them, and the
spec already holds the fields, errors and strings — point to its section instead of repeating it.
Ordered as the implementor should work: domain → application → infrastructure → presentation for
api; types → utils/schemas → actions → hooks → components → route → BFF for web (web-patterns §8). Generated files are listed as
"regenerate", never edited.

## Impact

Existing code, contracts or tests affected; behavior that must not change. Then, only where the
story has something to say (AGENTS.md §5.2 and the layer's section it names): the queries and
requests a path makes and what they grow with, what one transaction or lock must hold, what
happens to each write under a second request, a retry or a changed row, and what could regress.
One line each; "nothing to note" for a story with none.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
One row per pattern topic that binds a Changes row — those in `rules` and any you opened from the
index; a topic the story does not touch is left out. One line each: the rule's point for this
story and the rows that carry it ("§9 — `.form-card` reused, no new class set: #4, #5").

## Migration (api `app` / web `bff`, if any)

Prisma change, migration name, data effect, how it is applied locally. Never destructive without
an explicit decision.

## Decisions

Libraries or patterns this story introduces (e.g. throttling, i18n, OpenAPI client generator), each
with the option chosen and why. Web: every Next.js API, file convention or config flag the plan
relies on cites its guide in `apps/web/node_modules/next/dist/docs/` (stage-contract → What to read, 5). A
decision that is architectural or project-wide needs an Accepted ADR — otherwise BLOCKED.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| AC-1 | unit | apps/api/src/modules/goals/domain/goal.spec.ts | … |
| AC-2 | e2e | apps/api/test/goals.e2e-spec.ts | … |
Start from the spec's Tests table: each of its rows gets its test file here. The spec's level is
a proposal: change it when another level observes the case more cheaply or more truly, and say
why in the row; the level in this matrix is the one TEST_FIRST and REVIEW hold to. One level per
case; a second only for a different guarantee, named in the row (AGENTS.md §5.2 Tests).
One row per AC and test file; cases as a short list of names ("empty", "101 chars", "other
Workspace → 403"), never the arrange/act/assert of a case. A check only a real browser or
provider can make (api, web) is a row with level `manual, deferred` and its steps in one line:
it goes to the epic's verification pass, never to this story's acceptance, and only next to an
automated row of the same AC (`stage-contract.md` → Manual checks). An existing test whose expectation
changes is a row too, with `update` before its file (Existing tests, above).

## Checks

Commands REVIEW must run for this story beyond the baseline.
```

## Test levels

| Layer | Level            | Use for                                                                                     |
| ----- | ---------------- | ------------------------------------------------------------------------------------------- |
| api   | unit             | domain rules, value objects, use cases with fake ports                                      |
| api   | integration      | Prisma adapters, transactions, Unit of Work, outbox, authorization (AGENTS.md §6) — real DB |
| api   | e2e (`test:e2e`) | HTTP contract: status codes, DTO validation, error format                                   |
| web   | unit             | pure functions, Zod schemas (with the api's accept/reject vectors), hooks via `renderHook`  |
| web   | component        | components with behavior: states, form errors, a11y roles (Testing Library)                 |
| web   | route handler    | BFF handlers: session, cookies, error mapping                                               |

Every AC gets at least one test. A rule implemented in Zod and `class-validator` gets the same
vectors on both sides (AGENTS.md §6, ADR-001), from the one location ADR-004 names:

- **api** story whose spec has **Shared vectors**: an AC → test matrix row names the vector-set
  file at that location (TEST_FIRST writes it like any test file); the DTO test iterates it.
- **web** story: the Zod schema test imports the set named in `dependency_spec`; never copies a
  case. A set the web form needs but the api did not publish is an api contract gap → `BLOCKED`.
- ADR-004 not `Accepted` while the story has a mirrored rule → `BLOCKED` naming ADR-004.

## Quality bar

The plan is the cheapest place to stop over-engineering (AGENTS.md §5 and §5.2, `apps/web/AGENTS.md` "Web
code principles"): no new layer, abstraction, option or shared module without a second real use;
reuse before create; small files with one job. Stay within the story's layer and module or
feature folder; anything wider is a finding, not a plan step.

## Result

`PASS` with `plan.md`. `CHANGES_REQUIRED` + `specification_gap` when the spec cannot be built as
written. `BLOCKED` for a missing ADR or decision.
