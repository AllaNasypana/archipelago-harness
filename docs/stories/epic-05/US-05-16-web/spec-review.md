---
artifact_type: specification_review
story: US-05-16-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-14T19:18:21Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-16-web/context.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-16-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-16-web/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-13-api/spec.md, version: 3 }
verdict: PASS
---

# US-05-16-web — Specification review

## Verdict

PASS. Spec v2 fixes both blocking findings of review v1. The fixes break nothing next to them.
F3 and F4 are still open for the owner as Open points 5.

## Previous findings

| #   | v1 severity  | Status       | Evidence in spec v2                                                                                                                                                                                                                                                                             |
| --- | ------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | blocking     | resolved     | The Baseline table splits the return trigger by phase. `idle` resets the baseline and adds 1 to the generation. `due`/`running` changes neither. AC-2 and the `use-page-reread.ts` line agree. Hook test added: "return trigger while `due` … first idle poll after the refresh re-reads once". |
| F2  | blocking     | resolved     | Tests → `use-page-reread.spec.tsx` adds (a) the pending mark with the state the query had, (b) no second `fetch` while a poll is in flight, (c) unmount with a poll in flight → no invalidate or refresh, (d) a mutation added during a poll → that answer is ignored and the next one adopted. |
| F3  | non-blocking | open (owner) | Open points 5: the browser `fetch` has no timeout. A stalled network leg keeps the in-flight guard and stops polling until reload. Option: `AbortSignal.timeout(REVISION_POLL_MS)`, with an abort → `null`.                                                                                     |
| F4  | non-blocking | open (owner) | Open points 1 and 5: the owner confirms the own-mutation blind window, which the spec adds to C1. The US-05-20-ops rows must not expect a change that falls inside a blind window.                                                                                                              |

## Findings

| #   | Severity     | Area    | Spec location    | Finding                       | Fix                                                              |
| --- | ------------ | ------- | ---------------- | ----------------------------- | ---------------------------------------------------------------- |
| F3  | non-blocking | Design  | Open points 5    | Carried over from v1 (above). | Owner: choose the timeout option, or accept and record the risk. |
| F4  | non-blocking | Context | Open points 1, 5 | Carried over from v1 (above). | Owner: confirm the blind window at HUMAN_SPEC_APPROVAL.          |

## Checked

- **Coverage:** story AC-1 maps to spec AC-1, 2 and 4. Story AC-2 maps to AC-5. Story AC-3 maps
  to AC-6 and 7. The own-write note maps to AC-3. D-05-24, D-05-28, C1 and every item of the Spec
  checklist are met. OK.
- **Testability:** every row of the Baseline and Timer tables has a unit or hook case. Route and
  adapter have unit tests and an int spec. That int spec covers the same cases as
  `weeks/today/route.int-spec.ts`: live `200`, `401` codes, `session_missing` with no NestJS
  call, renewal, and a refused renewal. OK.
- **Context:** I checked D-05-18, D-05-19, D-05-24 and D-05-28 against epic-05 `decisions.md`.
  The quotes match, and nothing next to them binds the web. D-05-20 is read only. No gap. OK.
- **Faithfulness:** the return-trigger reset now follows C1, so the change is not lost. The
  mutation reset rests on story Notes and context R7. Nothing else is added. OK.
- **Boundaries:** the route and the adapter follow the template exactly (`weeks/today/route.ts`,
  `lib/api/get-today.ts`). `proxy.ts` skips `/api` (matcher), so no redirect reaches the poll.
  Single-owner helpers stay in the listener folder (pattern 08). There is no
  `useMemo`/`useCallback` (pattern 01). `window`/`navigator` are read only in a hook or helper
  (pattern 13). The plain `fetch` is never marked or invalidated by `markActiveQueries`. OK.
- **Security:** a `GET` with no session or cookie change (D-03-41, pattern 11). The body is only
  `{ revision }`, with `no-store` on both legs. There is no ID parameter (ADR-011, NFR-002), no
  `X-Client-Ip` and no logging. OK.
- **Contract:** `GetWorkspaceRevisionData` (url `/api/v1/workspace/revision`) and
  `WorkspaceRevisionResponseDto { revision: string }` exist in `types.gen.ts`. The `401` codes
  and `^[0-9]+$` match the US-05-13-api spec. There is no mirrored field, so no vector set. OK.
- **Design (web):** no screen, mockup or string is added. All four UI states are listed. The cited
  Next.js route-handler docs exist under `apps/web/node_modules/next/dist/docs/01-app/`. OK.
- **Ops:** n/a.
- **Conventions:** no new project-wide convention. The D-05-28 exception and the pattern 13 line
  are promotion candidates (Open points 4). OK.
- **Size and quality:** one listener extension plus one GET route. No speculative option. OK.
- **Risk:** `high` matches the story and the owner's note. OK.
