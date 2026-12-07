---
artifact_type: clarification
story: US-00-17-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-30T14:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
---

# US-00-17-web — Clarification

## Questions

### Q1 [acceptance] — What AC-2 asserts once NestJS is mocked

- **Status:** answered
- **Answer:** "Also read back via mock" (chose: also check a follow-up GET against a mocked reply).
- **Decision:** Each case asserts the request sent to NestJS and the answer mapped back; in addition, the rename and `stale_write` cases keep a read-back step: a follow-up `getProject` call (as the spec does today) against a mocked NestJS GET reply, asserting the new name and `version` + 1 after the rename and the unchanged name after `stale_write`. Stored-state proof against a real NestJS stays with `apps/api/test/projects-update.e2e-spec.ts`.
- **Question:** AC-7 of US-02-04-web also checked NestJS state (after a rename the Project carries the new name and `version` + 1, read back with `getProject`; after `stale_write` the name was not stored). With `fetch` mocked those are only the mocked replies. Is AC-2 met by asserting the request the handler sends (URL `/api/v1/projects/<id>`, `PATCH`, Bearer of the stored session, body `{ name, description, priority, version }`) and the answer it maps back, with the stored effects left to `apps/api/test/projects-update.e2e-spec.ts`?
- **Why it matters:** decides whether the spec keeps a "read back" step (impossible without NestJS) and what TEST_FIRST asserts per case.
- **Recommended:** yes; story Notes place the end-to-end proof in the api e2e tests, and ADR-001 Decision 2 makes request and error mapping the web's test duty.

### Q2 [acceptance] — How AC-3 is proven

- **Status:** answered
- **Answer:** "Evidence only (Recommended)"
- **Decision:** AC-3 is shown by a recorded `pnpm --filter @archipelago/web test:int` run that passes with NestJS stopped, every NestJS-calling int spec stubbing `fetch`; no new guard in `src/test/`.
- **Question:** Is recorded evidence enough (`pnpm --filter @archipelago/web test:int` passing with NestJS stopped, every NestJS-calling int spec stubbing `fetch`), or should the int setup add a guard failing any unstubbed `fetch` to `API_BASE_URL`?
- **Why it matters:** a guard changes shared test setup (`src/test/`) and the environment of the other int specs, but prevents regressions.
- **Recommended:** evidence only; the rule promoted to `12-tests.md` keeps future specs in line.

### Q3 [scope] — Keep the "never 500" case

- **Status:** answered
- **Answer:** "Keep it (Recommended)"
- **Decision:** Keep the fifth case as one `it.each`: no `500` for mocked NestJS replies 200, 400, 409 `project_name_taken`, 409 `stale_write`.
- **Question:** Keep the fifth case as "no 500 for NestJS 200, 400, 409 `project_name_taken` and 409 `stale_write` replies", or drop it as covered by the four specific cases?
- **Why it matters:** AC-2 says every current case stays covered.
- **Recommended:** keep it with mocked replies; one `it.each`, matches AC-2 literally.

## Decisions

- C1 (Q1): every case asserts the NestJS request (URL `/api/v1/projects/<id>`, `PATCH`, Bearer of the stored session, body `{ name, description, priority, version }`) and the mapped answer; the rename and `stale_write` cases also read back via `getProject` against a mocked NestJS GET reply.
- C2 (Q2): AC-3 is proven by evidence — `test:int` passes with NestJS stopped; no fetch guard.
- C3 (Q3): the "never 500" case stays, over mocked replies 200, 400, 409 `project_name_taken`, 409 `stale_write`.

## Assumptions

- A1 (Q1): the read-back uses the existing `getProject` adapter (as the spec does today) with its GET to NestJS mocked; no BFF GET route is added.
- A2: the session is seeded with `createSession` in `archipelago_bff_test` with `accessTokenExpiresAt` far enough ahead that no refresh `fetch` happens (R2).

## Out of scope

- Any production code change in `apps/web` (R7).
- A shared guard against unstubbed `fetch` in `src/test/` (Q2).
- Stored-state proof against a real NestJS (stays in `apps/api/test/projects-update.e2e-spec.ts`).

## Needs an ADR

- None.

## Spec checklist

Web, test-only: the file rewritten (`apps/web/src/app/api/projects/[id]/route.int-spec.ts`); fetch-mock shape copied from `auth/sign-out/route.int-spec.ts` (R1); session seeding without NestJS (R2, A2); per case the mocked NestJS reply, the asserted request and the asserted BFF answer — rename 200 `{ id }` + read-back (new name, `version` + 1), `"F"` → 400 `validation_failed` + `fieldErrors.name`, other name → 409 `project_name_taken` + `fieldErrors.name`, old version → 409 `stale_write` + read-back (name unchanged), no 500 `it.each`; removal of `register` / `createProject` setup and fixed UUIDs (R5); AC-3 evidence command run with NestJS stopped; the Promote line for `12-tests.md` ("web int specs mock `fetch` to NestJS").

## Story changes

- AC-2 changed to: Given the five cases the spec covers today (rename, invalid name, taken name, stale version, never 500), when each runs on a mocked `fetch`, then it asserts the request the handler sends to NestJS and the answer it maps back, and the rename and stale-version cases also read the Project back through `getProject` against a mocked NestJS reply. _(FR-014; US-02-04-web AC-7)_
- AC-3 changed to: Given NestJS is stopped, when `pnpm --filter @archipelago/web test:int` runs, then it passes, and every int spec that calls NestJS stubs `fetch`, so none writes to the `app` schema. _(EPIC-02 epic-review F3; AGENTS.md §3.4)_
