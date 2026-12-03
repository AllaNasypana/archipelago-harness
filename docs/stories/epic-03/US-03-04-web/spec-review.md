---
artifact_type: specification_review
story: US-03-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T16:17:44Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-04-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-03-04-web — Specification review

## Verdict

PASS — REVIEW R1 is met: `.data-table-actions` gets one home and both tables' Actions cells use it. No blocking finding is left. Three earlier non-blocking points are fixed in the plan but not yet in the spec text.

## Previous round

The previous version (v2, PASS) had no blocking findings. Its non-blocking points:

| #   | Now                               | Note                                                                                                                                                                                                                             |
| --- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8  | still open in spec (non-blocking) | Plan step 1 and its tests use "no filter params; first request no query, later only `cursor`", and so does the code (`list-goals.ts` `readPage`). Spec → Components and Required tests still say "no query" / "no query string". |
| F9  | still open in spec (non-blocking) | Plan step 3 and the code add `.data-table-tags`, which the Projects Name cell and the Goals Project cell use. Spec → Shared table classes does not list it.                                                                      |
| F10 | still open in spec (non-blocking) | Plan steps 12 and 17 reuse `goals.details.loadError.text`. Spec → Strings still lists a new `goals.list.loadError.text`.                                                                                                         |

## Findings

| #   | Severity     | Area             | Spec location                                    | Finding                                                                                                                                                                                                                         | Fix                                                                                                                                                                                                                                          |
| --- | ------------ | ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F11 | non-blocking | Size and quality | Components; Shared table classes; Strings; tests | The spec and the approved plan now disagree in three places (F8, F9, F10). The code follows the plan. The next REVIEW checks the diff against both, and the P1 promotion text in `review.md` already names `.data-table-tags`.  | When the spec is next touched, fold in F8 (cursor-only query after page 1), F9 (`.data-table-tags` = `flex flex-wrap items-center gap-x-2 gap-y-1`, Projects Name cell + Goals Project cell) and F10 (reuse `goals.details.loadError.text`). |
| F12 | non-blocking | Design           | Shared table classes → `.data-table-actions`     | The new bullet says Projects "switches to it". `project-table.tsx` is already listed as changed, so no new file is added. Its spec only needs the `span` class swap; the Edit link and its `?from=list` query stay as they are. | None needed. The plan's step 6 should add the `span` swap and an assertion through `.data-table-actions` in `project-table.spec.tsx`, as the spec's Required tests say.                                                                      |

## Checked

- Coverage: OK. Story AC-1…AC-5 map to spec AC-1…AC-5. C1 is in AC-3 and D-03-23 is in AC-4. Every Spec-checklist item is covered, and the session end has its own AC-6. REVIEW R1 is addressed (Feedback addressed).
- Testability: OK. Each state has its own observable AC. Required tests assert `.data-table-actions` in both tables. F8 remains as wording only.
- Context: OK. I checked these against their sources: D-03-23 and D-03-08 (`docs/stories/epic-03/decisions.md`), and README → Tables and README → EPIC-03 "List" (`docs/design/README.md`). The quotes match, and the neighbouring EPIC-02 "List" binds Projects stories only. Every Sources quote is either met or named Out of scope. No `context_gap`.
- Faithfulness: OK. The spec follows ADR-018 (no web sort), ADR-013 (all pages), D14 / D-03-20 (no `view`), D-03-21 and D-03-23. The new class is a pattern 09 home, not a new behavior.
- Boundaries: OK.
  - The gate reads through `lib/api` with no BFF route or TanStack Query (ADR-019).
  - The page has one `<Suspense>` per read and no `loading.tsx` (pattern 06).
  - Failures use `Result` with the expected `401` codes (pattern 07).
  - File roles follow pattern 08.
  - The Actions set is now in `components.css` (pattern 09), with no `@apply` in component files.
- Security: OK. The adapter is server-only and uses `no-store`. No token reaches props, and nothing is logged.
- Contract: OK. `listGoals` / `ListGoalsData`, the item = `GoalDetailsResponseDto` (D-03-22), and the `400`/`401` codes match the US-03-04-api spec. No field is mirrored, so no vector set is needed.
- Design (web): OK (F12). Mockup states, README corrections, breakpoints per `goals.js` `table()`, and `en` + `uk` for every key all check out.
- Conventions: OK. Nothing new project-wide. The `data-table-*` classes are promoted at acceptance (review P1).
- Size and quality: F11. The story is still small, and the Projects change is limited to class swaps.
- Risk: OK. Both story and spec say `normal`.
