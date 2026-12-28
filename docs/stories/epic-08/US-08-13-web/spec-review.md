---
artifact_type: specification_review
story: US-08-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T14:36:05Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-13-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-13-web — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in spec v2, and the fixes broke nothing next to them.

## Findings

No open finding. The findings of version 1:

| # | Severity | Area | Status | Evidence |
| --- | --- | --- | --- | --- |
| F1 | blocking | Faithfulness, Tests | resolved | An entry first shown by Back or Forward is dated `0`, never later than the request of its read. Traced through `dashboard-read-store.ts` for the order of F1: the read is outdated, gives no line and leaves the save unused, and the next differing read gives the line. The two claims are corrected, the open point is gone, and unit rows cover this order and Back without a save |
| F2 | blocking | Boundaries | resolved | Both hooks call `disarm()` before `location.replace`, with a component row that observes the order. `LeaveGuardProvider` is in the root layout, so both forms have the guard; Open points names the four form specs whose wrappers lack it (checked) |
| F3 | blocking | Tests | resolved | The named tests exist and observe the states: a refusal and a failure raise the count 0 times; the Load error comes with no line and no toast, and Try again brings values and line; offline asks for nothing, and one refresh follows when the connection returns |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK. Story AC-1 to AC-3, D-08-21, C1, C2, A1, A2 and every Spec-checklist item are placed |
| Testability | OK. The AC-1 checks prove that no document was loaded before the submit; the AC-2 check fails when the save settles too late to prove anything |
| Tests | OK. The new unit rows were followed through the store by reading: each expected result is what the described change gives. "is none after a save before a new entry is opened (AC-1)" notes no navigation and stays green |
| Context | OK. FR-039, D75, AD-AC-47, EPIC-07 §10 case 15 and D-08-21 compared with their sources again; `context.md` is unchanged since version 1 |
| Faithfulness | OK. The claims about Next.js 16.4.5 hold in the installed code: the hook runs before the dispatch in `navigate` and `traverse`; `staleTimes.dynamic` is `0`; the same URL pressed again is asked for anew; only a full prefetch takes data from the back/forward cache, and no link in `src` asks for one |
| Boundaries | OK. No reset code in the stores; `lib` imports no feature; `instrumentation-client.ts` uses only `lib` |
| Security | OK. The target is a path built by the application or accepted by `internalReturnPath`; no token, cookie rule or log line changes |
| Contract | OK. No api or BFF call changes |
| Design | OK. No string, token, class or keyboard stop is added |
| Conventions | OK. `onRouterTransitionStart(url, navigationType)` is used as its guide states; the experimental third argument is not |
| Size and quality | OK. Four files changed and one new, no new layer |
| Risk | OK. `high` is right: the sign-in and registration forms change |

For the human: after any save in the tab, Back or Forward to a Dashboard entry not known yet reads the page twice,
and the line waits for the second read. This is not rare: every `router.refresh()` (a return to the tab, the
revision poll, a page re-read after a save) empties the router's back/forward cache, so an ordinary Back then opens
such an entry. The result is right, and the spec states the cost; it is what keeps a save from being missed.

Not run: no test and no browser was started; the results above come from reading the spec, the stores, the named
tests and the installed Next.js.
