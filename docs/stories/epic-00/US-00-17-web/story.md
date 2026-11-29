---
id: US-00-17-web
epic: EPIC-00
layer: web
title: Run the Edit Project BFF integration test on a mocked fetch
risk: normal
depends_on: null
brd_refs: [FR-014]
epic_refs: [D-03-01, EPIC-02 epic-review F3]
version: 1
---

# US-00-17-web — Run the Edit Project BFF integration test on a mocked fetch

**As** a developer **I want** the web integration tests to need only the database **so that**
`test:int` neither depends on a running NestJS nor leaves users and Projects in the dev `app`
database.

- **AC-1** Given `apps/web/src/app/api/projects/[id]/route.int-spec.ts`, then it mocks `fetch` to
  NestJS the way the other web `*.int-spec.ts` files do, and passes with NestJS stopped.
  _(EPIC-02 epic-review F3)_
- **AC-2** Given the cases the spec covers today, then each is still covered: the request the handler sends to NestJS and the answer it maps back.
  _(FR-014)_
- **AC-3** Given a run of `pnpm --filter @archipelago/web test:int`, then no web int spec writes
  to the `app` schema. _(EPIC-02 epic-review F3; AGENTS.md §3.4)_

Notes: test-only change in `apps/web`; no production code changes unless the spec cannot be
written without it. The end-to-end proof against a real NestJS stays with the api e2e tests of
US-02-04-api. Promotes the rule "web int specs mock `fetch` to NestJS" to `12-tests.md` and
closes the F3 question of where a live-NestJS test belongs.
