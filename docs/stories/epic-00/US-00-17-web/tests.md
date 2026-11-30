---
artifact_type: test_report
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T15:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/plan.md, version: 1 }
---

# Tests — US-00-17-web

The story is test-only: the one deliverable is the rewritten int spec, and production code is
unchanged. So the new tests cannot be red against production code; the red evidence is the old
spec failing with NestJS unreachable (see Red run). Plan notes F1/F2 applied (AC-5 read-back
`version: 3`; call counts 0 / 1 / 2).

## Tests

All in `apps/web/src/app/api/projects/[id]/route.int-spec.ts`, level integration (route + DB, `fetch` stubbed).

| AC   | Test name                                                                                                    | Level       |
| ---- | ------------------------------------------------------------------------------------------------------------ | ----------- |
| AC-1 | whole file: `vi.stubGlobal('fetch')`, `vi.unstubAllGlobals()` in `afterEach`, no `register`/`createProject` import | integration |
| AC-2 | renames the Project: sends the PATCH, answers 200 { id } and reads the new name back (AC-2)                  | integration |
| AC-3 | answers 400 validation_failed with fieldErrors.name for the name "F" without calling NestJS (AC-3)           | integration |
| AC-4 | maps a NestJS 409 project_name_taken to 409 with fieldErrors.name (AC-4)                                      | integration |
| AC-5 | maps a NestJS 409 stale_write to 409 without fieldErrors and reads the unchanged Project back (AC-5)         | integration |
| AC-6 | `it.each` x4: never answers 500 when NestJS replies 200 / 400 / 409 taken / 409 stale (AC-6)                  | integration |
| AC-7 | no test file: evidence command and grep run by IMPLEMENTATION (plan Checks)                                  | command     |

## Stubs

None.

## Red run

- Baseline (old spec, NestJS unreachable): `API_BASE_URL=http://localhost:3999 pnpm exec vitest run --config ./vitest.config.integration.ts projects` on the original file, exit 1: `beforeAll` fails `expected 500 to be 204` (register needs NestJS); 5 tests skipped. This is the defect the story removes.
- New spec, same command: 8 passed (4 cases + 4 `it.each`), exit 0. The full `test:int` with the real `API_BASE_URL`: 12 files, 260 tests passed.
- No new test can fail against unchanged production code; the new file is "green on entry" by design (Test-only story, spec Summary, R7).

## Green on entry

All 8 tests: the handler, `updateProject` and `getProject` already behave as asserted; the change is the test's independence from NestJS, proved by passing with `API_BASE_URL` pointing at a closed port.

## Checks run

`eslint` on the file: clean. `tsc --noEmit` (web): clean. `prettier --write`: unchanged.

## Test file hashes

| Test file                                                | SHA-256                                                          |
| -------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/app/api/projects/[id]/route.int-spec.ts`   | 1ff0186614c7c5da39c01db68acd4d1e4f027d3f6b52771d5257e5b9264ce7f2 |
