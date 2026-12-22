---
artifact_type: specification_review
story: US-06-22-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-20T13:35:37Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-22-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-22-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-22-api/spec.md, version: 3 }
verdict: PASS
---

# US-06-22-web — Spec review

## Verdict

PASS — spec v4 closes F3: the AC-7 hook row now drives TanStack's own reconnect refetch and the
`loading` state, so every case AC-7 states has a Tests row that can observe it.

## Previous findings

| # | Status | Check |
| --- | --- | --- |
| F1 | resolved | Unchanged in v4. |
| F2 | resolved | Unchanged in v4. |
| F3 | resolved | Tests → "AC-7 hook" adds `goOffline()` → `goOnline()` (`src/test/offline.ts`, which calls `onlineManager.setOnline`) in `ready` and `failed`, asserting one read and an unchanged state, and the triggers during a held `loading` read ending `ready` from one read. The row discriminates: `QUERY_DEFAULTS` (`providers/query-provider/index.tsx`) leaves `refetchOnReconnect` at its default, and in query-core 5.107.1 `Query.onOnline` refetches through an observer whose `shouldFetchOn(…refetchOnReconnect)` holds for a stale query (`staleTime` 0, also with no data in `failed`). Without `refetchOnReconnect: false` the row fails. The new UI states note matches `onlineManager.js` l. 78–85 and `query.js` l. 265–268. Nothing next to the fix changed. |

## Findings

None.

## Checked

- Coverage: OK. Story AC-1…AC-4 and the D-06-33 note map to spec AC-1…AC-7. Every Spec-checklist item is present.
- Testability: OK. AC-7 gives a defined outcome for each state.
- Tests: OK. F3 resolved. Every AC, UI state and listener change has a row that can observe it.
- Context: OK. Checked in v3: BRD D45 (l. 197, l. 1262), EPIC-02 PRJ-AC-023 (l. 182), `decisions.md` D-06-33 (l. 450). Context inputs are unchanged (v2).
- Faithfulness: OK. The Strings tables equal C1 and C3. The AC-7 trigger list is D-06-33's.
- Code claims: OK. Re-checked for v4: `src/test/offline.ts` exports `goOffline` and `goOnline`, and the query-core lines are cited above. The v3 claims (`use-page-reread.ts`, `mark-active-queries.ts`, `DialogOverlay` → `useRereadHold`) still hold.
- Boundaries: OK. File roles follow §8, the BFF read is `server-only` with `bffErrorResponse` (§7, §11).
- Security: OK. No cookie, no logging, no token on the client.
- Contract: OK. The read comes from US-06-21-api (C4), Archive and Restore from US-06-22-api v3.
- Design (web): OK. Mockup 03 states and README corrections are applied, with `en` and `uk` for every key.
- Conventions: OK. The `meta.pageReread` opt-out is in Open points for promotion at HUMAN_ACCEPTANCE (pattern 13). It needs no ADR.
- Size and quality: OK.
- Risk: OK. `normal`.
