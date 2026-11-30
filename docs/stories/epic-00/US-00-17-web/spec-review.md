---
artifact_type: specification_review
story: US-00-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T14:35:10Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-17-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-17-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-17-web — Spec review

## Verdict

PASS: the spec covers all three story ACs and decisions C1–C3, A1–A2. Its test design matches the
handler, the adapters and the reference int spec as they are in the code. The three findings are
wording problems that TEST_FIRST can resolve on its own.

## Findings

| #   | Severity     | Area        | Spec location                 | Finding                                                                                                                                                                                                                                                                                             | Fix                                                                                                                                 |
| --- | ------------ | ----------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Testability | AC-5; per-case table row AC-5 | AC-5 says the read-back returns "the unchanged name and version". The table sets the start version to 3 and sends the old version 2, but the mocked GET replies with `version: 4`. That is the post-rename value from AC-2, and each case is independent (`fetchMock.mockReset()` in `beforeEach`). | Use `version: 3` in the AC-5 GET reply, or drop "and version" from AC-5. Then the "unchanged" assertion means one thing.            |
| F2  | non-blocking | Testability | Notes, 2nd bullet             | "1 for AC-3..AC-6" contradicts AC-3 and its table row, where `fetch` is not called (0 calls). AC-5 then appears in both the 1-call group and the 2-call group.                                                                                                                                      | Make the call counts 0 for AC-3, 1 for AC-4 and AC-6, and 2 for AC-2 and AC-5.                                                      |
| F3  | non-blocking | Coverage    | Acceptance criteria           | The spec renumbers the ACs: story AC-2 is split into spec AC-2..AC-6, and story AC-3 becomes spec AC-7. No line maps one set to the other. Later stages (plan matrix, review) check the story AC IDs.                                                                                               | Add one line that maps the story ACs to the spec ACs: story AC-1 → spec AC-1, story AC-2 → spec AC-2..AC-6, story AC-3 → spec AC-7. |

## Checked

- **Coverage:** OK except F3. Story AC-1 → spec AC-1. Story AC-2 → spec AC-2..AC-6, with the five cases and a read-back for the rename and stale-version cases (C1, A1). Story AC-3 → spec AC-7 plus the evidence section (C2). C3 → AC-6. A2 → the `seed()` helper. The Spec-checklist items (fixed UUIDs, removal of `register`/`createProject`, the Promote line) are all present.
- **Testability:** OK except F1 and F2. Each case has its own queued replies and its own assertions. Verified against the code:
  - `"F"` is refused by the BFF Zod `min_length` in `parseUpdateProjectBody`, so AC-3 correctly expects no `fetch` call.
  - `bffErrorResponse` returns `failure.error` as the body, so `stale_write` gives exactly `{ code: 'stale_write' }`.
  - `apiFailure` accepts the AC-6 400 reply because its `fieldErrors.name` is an allowed field.
  - `accessTokenExpiresAt` set 15 min ahead is beyond `RENEW_BEFORE_MS` (30 s), so no refresh call happens.
- **Context:**
  - Sources checked: D-03-01 item 7 (`docs/stories/epic-03/decisions.md`), EPIC-02 epic-review F3, US-02-04-web spec AC-7, FR-014, ADR-001 Decision 2 and ADR-012 Refusal. All quotes match their sources, and none of the surrounding text adds a binding rule.
  - FR-014 (Active-only rule, archived refusal) and ADR-001 Decision 2 are named Out of scope with a reason. ADR-012 is met by AC-5 (no `fieldErrors`).
- **Faithfulness:** OK. Nothing is added beyond the story, C1–C3 and A1–A2. The only change is that the "request sent" assertion is dropped for the `"F"` case, which is explained in the Open points and is true of the code.
- **Boundaries:**
  - No production code is changed (R7).
  - Session rows are written only in `archipelago_bff_test` (the setup fails closed on any other database). No `app` schema access (AGENTS.md §3.4).
  - The mocks follow `12-tests.md` (`next/headers` with `fake-cookies`).
  - The shape is copied from `auth/sign-out/route.int-spec.ts`, which I read and which matches.
- **Security:** OK. Test-only. The tokens are fake constants, and the spec does not touch logging or cookies.
- **Contract:** OK. The PATCH and GET URL, method, Bearer header, body keys and `isProjectBody` fixture fields match `lib/api/update-project.ts` and `lib/api/get-project.ts`. No vector set is involved (no new mirrored field).
- **Design (web):** OK. No screen, string, mockup or UI state is involved, and the spec says so.
- **Conventions:** OK. No new convention. The rule "web int specs mock `fetch`" is promoted to `12-tests.md` at HUMAN_ACCEPTANCE.
- **Size and quality:** OK. One file is rewritten. There is no code beyond fixture shapes and no speculative layer.
- **Risk:** `normal`, the same as the story.
- **AC-7 evidence:** I checked the int specs myself. 12 exist. 8 stub `fetch` (`lib/auth/session` among them). 3 make no NestJS call (`lib/db/session-repository`, `lib/db/google-flow-repository`, `auth/google/start`). The last one is the file this story rewrites. This agrees with the context's R4.
