---
artifact_type: specification_review
story: US-06-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T18:20:02Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-05-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-05-web — Spec review

## Verdict

PASS — spec v2 fixes both blocking findings of v1 (F1, F2) and the fixes leave the rest of the
spec consistent; two owner choices remain non-blocking (F3, F4).

## Previous findings (v1)

| #   | Status     | How                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved   | `use-expected-attention` maps `isFetching` to `loading` whatever `data` holds. This matches AC-2 and AC-4. Checked against `@tanstack/query-core` 5.107.1 (`queryObserver.js` l.331–338): a key change to a stale cached key (`staleTime: 0`) is reported as `fetching` on the first render, so the re-added selection shows "—", not the cached numbers. The hook spec now names the cached re-add, the removed old key and a refetch of the current key. |
| F2  | resolved   | The `plan-form.spec.tsx` bullet names the hint with values, pending and failed, and its absence with no row (AC-6). It also names Confirm posting while the `GET` never answers (AC-5) and no Expected text in `aria-live`, `status` or `alert` in each state (AC-6).                                                                                                                                                                                      |
| F3  | still open | Non-blocking. Listed under Open points for the owner.                                                                                                                                                                                                                                                                                                                                                                                                      |
| F4  | still open | Non-blocking. Listed under Open points for the owner.                                                                                                                                                                                                                                                                                                                                                                                                      |

## Findings

| #   | Severity     | Area   | Spec location         | Finding                                 | Fix                                   |
| --- | ------------ | ------ | --------------------- | --------------------------------------- | ------------------------------------- |
| F3  | non-blocking | Design | Design → cell classes | Mockup `pt-5` alignment dropped         | Owner: keep mockup or row padding     |
| F4  | non-blocking | Design | UI states → loading   | Loading reads "Expected: not available" | Owner: keep (C4) or add a loading key |

- **F3.** The mockup cell (`weekly-focus.js` l.311) has `pt-5`, which aligns the number with
  the Planned input. The spec's `px-2 py-3 sm:px-4` puts it at the top of the row.
- **F4.** C4 says "the same muted —" with `aria-busy`. A screen reader hears "not available"
  for a value that is about to arrive. Keeping it follows C4 literally.

## Checked

- Coverage: OK. Story AC-1 maps to spec AC-1 and AC-2, story AC-2 to AC-3, and story AC-3 to
  AC-4 and AC-5. The spec has C1–C6 and every Spec-checklist item.
- Testability: OK. F1 and F2 are resolved. The Open points line on reconnect refetch agrees with
  AC-4 (`refetchOnReconnect` is not in `QUERY_DEFAULTS`, so it stays on and shows "—").
- Context: OK, unchanged since v1. The quotes of BR-023, WF-AC-33/34, D-06-07 and D-06-15 were
  verified against their sources in v1, and v2 adds no new rule ID.
- Faithfulness: OK. The web never computes Expected (D-06-07). The order check on the answer is a
  shape check (§7).
- Boundaries: OK. The §8 roles hold. The hook alone calls `useQuery`, the adapter is
  `server-only`, and `server.ts` re-exports a pure util.
- Security: OK. A read-only `GET` has no `withSameOrigin` (§11), and failures go through
  `bffErrorResponse`, never `endSession` or a cookie (§7). There is no redirect (C3) and no
  logging.
- Contract: OK. `GetExpectedAttentionData`, `ExpectedAttentionResponseDto` and the 400, 401,
  403 and 404 errors exist in the US-06-05-api spec and `packages/api-client`. No field is
  mirrored.
- Design (web): F3, F4. Every key has `en` and `uk`.
- Conventions: OK. The spec adds no project-wide convention. The background-read pattern is
  flagged for acceptance.
- Size and quality: OK.
- Risk: OK, `normal`.
