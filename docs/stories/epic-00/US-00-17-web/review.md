---
artifact_type: review
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T14:40:29Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-17-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/implementation.md, version: 1 }
verdict: PASS
---

## Verdict

PASS. All checks pass. Every spec AC is covered by a passing test or by the AC-7 command, and the
one changed file follows the spec, the plan and the `sign-out` int-spec shape.

## Checks

Diff against `a1f3ff7` (`apps packages infra .github`): 1 file,
`apps/web/src/app/api/projects/[id]/route.int-spec.ts` (+133 −74). No untracked files under those paths.

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | Postgres + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | clean |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 82 files / 1505 tests; web 279 files / 4182 tests |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 260 tests (NestJS `apps/api/dist/main` was listening on :3001 during this run; `fetch` is stubbed, so it was not used) |
| `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (AC-7, closed port; dotenv does not override it) | 0 | 12 files / 260 tests |
| `grep -rLE "stubGlobal\('fetch'" apps/web/src --include='*.int-spec.ts'` | — | only `auth/google/start`, `lib/db/session-repository`, `lib/db/google-flow-repository`; none of them contains `fetch` or `API_BASE_URL` |
| `grep "register\|createProject"` over the changed spec | — | no match |
| SHA-256 of `route.int-spec.ts` against `tests.md` | — | `1ff01866…ce7f2`: matches, so there are no test repairs |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | whole file: `vi.fn<typeof fetch>()`, `vi.stubGlobal` in `beforeEach`, `vi.unstubAllGlobals` in `afterEach`, no `register`/`createProject` import; passes with a closed `API_BASE_URL` | yes |
| AC-2 | "renames the Project: sends the PATCH, answers 200 { id } and reads the new name back": checks URL, method, Bearer, exact body, `{ id }`, the GET read-back and 2 calls | yes |
| AC-3 | "answers 400 validation_failed … for the name "F" without calling NestJS": 0 calls | yes |
| AC-4 | "maps a NestJS 409 project_name_taken …": request shape, `fieldErrors.name`, 1 call | yes |
| AC-5 | "maps a NestJS 409 stale_write …": old version 2 sent, body equals `{ code: 'stale_write' }`, read-back `Original`/3 (plan F1), 2 calls | yes |
| AC-6 | `it.each` ×4 "never answers 500 when NestJS replies …": 1 call each | yes |
| AC-7 | closed-port `test:int` run and grep (Checks above); this re-runs the evidence in `implementation.md` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | low (non-blocking) | Correctness / evidence | `implementation.md` → Green run | It says nothing listened on `API_BASE_URL` (:3001). At review time a NestJS build (`apps/api/dist/main`) was listening there. The closed-port run (:3999) still proves AC-7, and this review reproduced it. | None needed. The closed-port command is the evidence to keep (see P1). |

Security: the test-only diff adds no production code. The tokens are fixed dummy strings, and the
session is written only to `archipelago_bff_test` (the setup fails closed on any other database).
Nothing is logged. Boundaries, patterns §7, §8 and §11 and the framework: unchanged. The file only
mocks `next/headers` and `next/server` `connection`, the same as before the change. §12: follows
the int-spec rules. Readability: the helpers (`seed`, `nest`, `patch`, `sentToNest`) are small and
match the sign-out spec. The `seed()` body is the same as in `sign-out/route.int-spec.ts`, which is
acceptable for a test file and not worth a shared helper yet.

## Promote

- **P1**: `apps/web/docs/patterns/12-tests.md`, extend the "Integration tests (`*.int-spec.ts`)"
  bullet with:
  > An int spec never reaches NestJS: it stubs `fetch` (`vi.fn<typeof fetch>()`,
  > `vi.stubGlobal('fetch', …)` in `beforeEach`, `vi.unstubAllGlobals()` in `afterEach`) and seeds
  > its session with `createSession`. Proof against a real NestJS belongs to the api e2e tests.
  > `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` must pass.
  > Example: `app/api/auth/sign-out/route.int-spec.ts`. (US-00-17-web)

  Index line in `web-patterns.md` §12 "In one line": change "`*.int-spec.ts` needs the database"
  to "`*.int-spec.ts` needs the database and stubs `fetch` to NestJS".
- Module map: no change, because no feature, module or workflow changed.

## For the human

- This closes EPIC-02 epic-review F3: the test level is "web int specs mock NestJS" (P1), and the
  live-NestJS proof stays in `apps/api/test/projects-update.e2e-spec.ts`.
- The read-backs in AC-2 and AC-5 use mocked GET replies. They prove the `getProject` adapter and
  the Bearer wiring, not persistence (spec Open points).
- Residual risk: nothing stops a future int spec from calling an unstubbed `fetch` (the guard was
  left out of scope, spec C2). The closed-port command in P1 catches it when someone runs it. It
  does not run in CI, because int tests run locally.
- Working-tree changes outside this story's files: `docs/stories/epic-03/backlog.md` and
  `story.md` (orchestrator and workflow files). Make sure the story commit includes only what it
  should.
