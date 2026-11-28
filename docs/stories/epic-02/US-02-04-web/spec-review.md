---
artifact_type: specification_review
story: US-02-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T19:07:54Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-web/clarification.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS. Spec v4 matches story v3 and clarification v3. AC-3 now cites C9 and D-02-20, which is
recorded as DECIDED in `decisions.md`. No blocking findings remain.

## Previous findings (v3)

| #   | Was          | Now        | Note                                                                                                                                                                                                 |
| --- | ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F6  | non-blocking | still open | Unchanged by design (spec Feedback addressed)                                                                                                                                                        |
| F7  | non-blocking | still open | Unchanged; promoted at HUMAN_ACCEPTANCE (spec Out of scope)                                                                                                                                          |
| F8  | blocking     | resolved   | Story AC-3 v3, clarification Q9/C9 and D-02-20 (`decisions.md` l. 279) record the change and the readings (a)–(d); the "(D-02-13/D-02-14)" tag is explained; the "orchestrator records" line is gone |
| F9  | non-blocking | resolved   | The `pnpm dev` restart is the first Before-accepting step and names what it must show                                                                                                                |
| F10 | non-blocking | resolved   | The spec states "AC-7 passes on this source" and leaves the recording to TEST_FIRST                                                                                                                  |

## Findings

| #   | Severity     | Area         | Spec location                    | Finding                                                                                                                                                                                                                                                                | Fix                                                                                                                         |
| --- | ------------ | ------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| F11 | non-blocking | Faithfulness | AC-4 "the return target is kept" | Q9 (a)–(d) does not state that a stale re-read keeps the return target. It follows from `router.refresh()` keeping the URL, and it is consistent with D-02-20, so it is a derived reading, not an invented rule.                                                       | None needed. Confirm it at HUMAN_ACCEPTANCE together with the return-target promotion.                                      |
| F12 | non-blocking | Context      | Open points, D-02-20             | `context.md` v1 predates D-02-20, so the packet does not quote it. The decision text in `decisions.md` matches clarification C9 and spec AC-3/AC-5. Its **Affects** lists only US-02-04-web, but the spec's Open points say it binds US-02-05-web and the epic review. | Not a spec fix. At HUMAN_ACCEPTANCE, add US-02-05-web to D-02-20 **Affects**, so the US-02-05-web context packet quotes it. |

## Checked

- **Coverage: OK.** Story AC-1…AC-5 map to spec AC-1…AC-6: story AC-4 is split into spec AC-4
  (stale) and AC-5 (archived). The HUMAN_ACCEPTANCE items map to AC-7 (item 1) and AC-3 (item 2).
  Every Spec-checklist item is in the spec: C1–C9, A1 and D-02-18.
- **Testability: OK.** Each AC is observable. Error cases have their own AC (AC-4, AC-5, AC-6, the
  AC-7 error cases). The tests list covers every AC, including the tampered-origin vectors for
  `editReturnTarget`. Making `test:int` need a running NestJS is an Open point for HUMAN_ACCEPTANCE.
- **Context: F12.** I checked these against their sources and found exact quotes, with nothing
  binding next to them: PRJ-BR-015 (EPIC-02 l. 49), UF-03 step 6 (l. 127), PRJ-AC-020 (l. 173),
  ADR-012 Refusal and Web (l. 40, 55), D-02-17 (`decisions.md` l. 229), and D-02-20 (l. 279).
  PRJ-BR-022, PRJ-AC-019 and epic §4 were verified in v3.
- **Faithfulness: F11.** The override of PRJ-BR-022, PRJ-AC-019, UF-03 step 4 and epic §4 is
  limited to the list origin, as D-02-20 states. The archived case always goes to Details (D-02-20,
  C1). Nothing else is added beyond C1–C9, ADR-012, ADR-016 and D-02-xx.
- **Boundaries: OK.** The gate reads through `requireProject` only, with no TanStack query and no
  BFF GET (C2). The BFF route rebuilds the body. The adapter is the only NestJS call and
  `apiFailure` the only error mapper. File roles follow pattern 08. No `bff` schema change.
- **Security: OK.** `withSameOrigin` guards the route and tokens stay server-side. Nothing is
  logged. The return target is one of two fixed destinations and no query value becomes a path.
- **Contract: OK.** The path, the body, the `version` bounds 1…2147483647, the codes
  (`project_name_taken`, `stale_write`, `project_archived`) and the `200` shape match the
  US-02-04-api v1 spec. `storedNameVectors` and `descriptionVectors` are named.
- **Design (web): OK.** The spec covers mockups 04, 03 and 01 and the C3 banner. The back label
  follows Foundations ("names its parent"). The app shell follows D17. Every new string has an `en`
  and a `uk` value. The Next.js docs it cites exist under `apps/web/node_modules/next/dist/docs/`.
- **Conventions: OK.** The `stale_write` handling, the hide-reset and the return target are
  promoted at HUMAN_ACCEPTANCE. No ADR is needed.
- **Size and quality: OK.** One page, one route and one adapter. There is no code beyond
  signatures.
- **Risk: OK.** `normal` in both the story and the spec.
