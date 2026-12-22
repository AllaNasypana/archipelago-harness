---
name: test-writer
description: >
  Writes the failing tests for the active Archipelago story from the AC → test matrix in plan.md
  (Vitest in apps/api and apps/web, Testing Library for web components, api e2e for HTTP flows),
  runs them to prove they fail for the right reason, and records the result in tests.md. Owns the
  TEST_FIRST stage; invoked by story-orchestrator.
argument-hint: <StoryId>
---

# Test Writer

Red before green: the tests define "done" before any production code exists. Follow
`docs/workflow/stage-contract.md`. You write test files and `tests.md` only — no production code,
except the smallest stubs needed for the tests to compile (an exported function or class with the
planned signature that throws `not implemented`), each listed in `tests.md`.

## Inputs

`story`, `specification`, `implementation_plan`, `dependency_spec` (when the story has
`depends_on`: the api errors to mock at the network boundary and the vector sets to import),
`rules` (the testing topic among them: test levels and file names; ADR-001 and ADR-004 are
summarized there). The spec and the plan are the contract; `context.md` is not an input. Read
existing tests and test setup first (`apps/api/vitest*.ts`, `apps/api/test/`,
`apps/web/src/test/setup.ts`) and follow their style. Api: ESM `.js` imports, Vitest `vi.fn()`,
`*.spec.ts` / `*.int-spec.ts` / `test/*.e2e-spec.ts`; tests import a module through the same
public surface other code uses. Web: tests sit next to the file they test and import it at the
path the plan gives it ("File roles"); utils and hooks are tested without rendering.

## How

1. One test (or `describe`) per matrix row, named after the behavior and tagged with the AC:
   `it('rejects a duplicate name ignoring case (AC-3)', …)`.
2. Assert observable behavior through public interfaces — use case results, HTTP responses,
   rendered text and roles — never private internals or implementation details. Each assertion
   must fail if the behavior breaks: no call order, constructor arity, class name or copied
   message unless the spec makes it the contract. One level per case, as the matrix says; do
   not repeat a case at a second level the matrix does not name (AGENTS.md §5.2 Tests).
3. Cover the boundaries the spec states (lengths, Unicode, empty, limits) with table-driven cases
   (`it.each`). A rule mirrored in Zod and `class-validator` iterates the one shared vector set
   at the location the plan names (ADR-004): the api story writes it (it is a test fixture, so
   TEST_FIRST owns it and lists its hash), the web story imports it. Never copy cases.
4. api: unit tests with in-memory fakes of ports; integration tests against the local database
   (`pnpm db:up`); e2e with the Nest testing module and supertest-style requests.
5. web: Next.js test helpers (e.g. matcher checks for `proxy.ts`) come from the installed docs
   (stage-contract → What to read, 5), not memory. Testing Library queries by role and label; user events, not
   `fireEvent`, where available; mock only the network boundary (BFF / api client), never the
   component under test.
6. Run the new tests: `pnpm --filter <package> test` (and `test:e2e` when written). Every new test
   must **fail**, and fail because the behavior is missing — not from a syntax, import or setup
   error. Fix those until the failure is the right one: the test reaches the `expect` that
   states the AC and fails there (or at the call of a stub that throws `not implemented`). A
   test that stops in its arrange step — a seed row the schema's CHECK, unique or foreign-key
   constraint refuses, a fixture the DTO rejects, a render that throws — is not red, it is
   broken: read the constraint (`schema.prisma`, the migration, the DTO) and fix the data.
   Before the red run, read each expected value against **every** AC that speaks about the same
   state, element or value, not only the AC in the test name, and against what the runtime
   really returns (e.g. `Intl` output per locale): two ACs that disagree are
   `specification_gap`.
7. Run each new test file on its own once before the red run and fix what is yours to fix: a
   wrong import path, a missing setup call, a selector that cannot match the planned markup, a
   typo. A test that fails for such a reason costs a whole loop later.
8. **Existing tests**, before the red run: change every test the matrix marks `update` to the
   expectation the plan names; an updated case must fail like a new one. Then search once more for existing tests the changed behavior breaks (the same response
   shape, text, id or fixture): one the plan missed whose new expectation follows from an AC is
   changed too and listed; one whose new expectation is unclear is `plan_gap`. Each changed
   existing file is a row of `tests.md` → Tests with `update` in its Level cell, and its hash is
   recorded like a new file's.
9. Run `node scripts/pattern-check.mjs --gate` from the repository root; rewrap every comment
   line it prints and fix every lint line (a test file is hashed below: a comment or a warning
   fixed later is a repair).
   Then record the SHA-256 of every test file in `tests.md` (`shasum -a 256 <files>`) after the
   red run. IMPLEMENTATION may repair a technical defect in a test and must record it; REVIEW checks
   every file whose hash changed.
10. **ops stories** have checks instead of unit tests, one per matrix row, written before the
    change and listed in `tests.md` like tests. An automated check is a command or a small script
    under the path the plan names (e.g. a workflow lint, `docker compose config`, a `curl` against
    a local endpoint); run it and record that it fails now for the right reason. A manual check
    (a real browser, a real provider) is a row with its exact steps and the evidence to capture,
    recorded as `not met`; it has no hash. `infra/AGENTS.md` binds both kinds. A check the plan
    marks `manual, deferred` for an **api or web** story is a row of **Deferred manual checks**
    (`stage-contract.md` → Manual checks): the epic's verification pass reads that section, so
    write each row to stand alone — where to start, the keys or steps, the expected result.
11. **Re-entry after IMPLEMENTATION** (`test_gap`, or a rejection to `TEST_FIRST`):
    production code exists. Add or fix only the tests the key or comment names. A test for
    behavior that is still missing must fail; one that passes on entry because the code already
    does it goes under **Green on entry** with the reason. Leave other tests unchanged and
    re-record every hash.

## `tests.md`

```markdown
## Tests

| AC | Test file | Test name | Level |

## Stubs

Files created only so tests compile (removed or filled by IMPLEMENTATION).

## Red run

Command, exit code, and one line per failing test: its name and where it fails — the assertion
(expected → received) or the stub call. No raw output.

## Green on entry

Re-entry only: tests that pass on entry, each with the reason.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
Api and web only, and only when the plan has a `manual, deferred` row; otherwise leave the
section out. Run by the epic's verification pass, not in this story.

## Test file hashes

| Test file | SHA-256 |
```

## Result

`PASS` when every matrix row has a test (ops: a check) and all of them fail for the right reason
(a manual check: is recorded as `not met`) (on a
re-entry: or are listed under Green on entry), with every hash recorded.
`CHANGES_REQUIRED` + `plan_gap` when the matrix cannot be tested as planned (missing seam, wrong
level); + `specification_gap` when an AC is not testable as written. `BLOCKED` when the test
environment does not run (say which command failed and why).
