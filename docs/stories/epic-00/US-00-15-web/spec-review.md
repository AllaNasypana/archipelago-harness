---
artifact_type: specification_review
story: US-00-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-30T12:19:07Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-15-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-15-web — Spec review

## Verdict

PASS. Every story AC, clarification decision (D-03-08, C1, C2) and Spec-checklist item is in the
spec as a testable AC. The design stays inside `features/projects/components`. The findings
below are clarity items for PLANNING and TEST_FIRST.

## Findings

| #   | Severity     | Area         | Spec location        | Finding                                                                                                                                                                                                                                                                                               | Fix                                                                                                                                                                                    |
| --- | ------------ | ------------ | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | non-blocking | Coverage     | Acceptance criteria  | The spec renumbers the story ACs (story AC-1 → spec AC-1+AC-2, AC-2 → AC-3, AC-3 → AC-4+AC-6, AC-4 → AC-6, AC-5 → AC-5+AC-6) and gives no mapping. A reviewer or the human who checks against story.md has to work it out.                                                                            | Add a one-line story-AC → spec-AC mapping, or let the plan's matrix carry it.                                                                                                          |
| F2  | non-blocking | Testability  | AC-1; Tests row AC-1 | "no table element carries a `display` override" and "no table element has a display utility class" conflict with the required `hidden sm:table-cell` on the Goals `th`/`td`, because `hidden` sets display too.                                                                                       | State the rule the test checks: table elements carry no `block`/`inline*`/`flex`/`grid`/`contents` utility, and the only display utilities allowed are `hidden` with `sm:table-cell`.  |
| F3  | non-blocking | Testability  | AC-4; Open points 2  | "every element outside the dialog content is `aria-hidden` (or inside an `aria-hidden` ancestor)" cannot hold literally: `body` and the portal container are ancestors of the content and are never hidden. Radix `hideOthers` hides the content's non-ancestor siblings.                             | Say "every element that is neither inside the dialog content nor one of its ancestors". In practice, assert on the rendered page siblings and the outside controls.                    |
| F4  | non-blocking | Testability  | Open points 3        | The fallback, used if jsdom cannot show Radix pulling the focus back after an outside `.focus()`, hands the gap to US-00-18-ops, which is another story. `@radix-ui/react-focus-scope` listens to `focusin` on `document`, and jsdom dispatches that on `.focus()`, so the primary check should work. | Keep the fallback. If it is used, record it in `tests.md`/`implementation.md` as an unverified AC-4/AC-5 item for the human at acceptance. Do not change US-00-18-ops from this story. |
| F5  | non-blocking | Size/quality | Promotion (1)        | The promoted rule prescribes the raw class set `text-left font-normal` for row headers. When the Goals table (US-03-04-web) uses it again, it becomes a copied class string, which §9 (styles) forbids.                                                                                               | At acceptance, promote the semantic rule only: the row header keeps the look of a body cell. Leave the class home to §9 when the second table needs it.                                |

## Checked

- Coverage: OK. Story AC-1–AC-5 → spec AC-1–AC-6 (F1). Clarification Q1–Q4, C1, C2 and every Spec-checklist line are present. AC-7 covers the "code change only where a test fails" note.
- Testability: OK. Each AC can be observed with Testing Library by role or name, and error/edge cases (Archived row without Edit, origin gone) are named. See F2, F3, F4.
- Context: OK. I checked these quotes against their sources and found them verbatim: BRD NFR-005 (Dialogs, Tables, Browsers; `archipelago-business-requirements.md` l. 690–697), README Foundations Tables/Dialogs (l. 77–86), and D-03-08 in `docs/stories/epic-03/decisions.md`. Nothing next to them binds the story beyond the packet; the README "Actions" row is C2/Q4 and is out of scope. NFR-005 "Browsers" and NFR-006 are explicitly out of scope (US-00-18-ops, US-00-16-web), and both stories exist in the backlog.
- Faithfulness: OK. Nothing is added beyond NFR-005, D39, D-03-08, D-02-24, README Tables/Dialogs and PRJ-BR-002/PRJ-AC-009. The spec's claim that AC-6 is already covered holds: `project-state-actions.spec.tsx` covers Cancel/Esc/outside click → focus on Archive and focus on the title after success; `use-leave-guard-state.spec.tsx` covers Stay → origin or title; `unsaved-changes-dialog.spec.tsx` and `leave-guard-provider.spec.tsx` cover Stay first, Escape and outside click as Stay.
- Boundaries: OK. The change sits in `features/projects/components` (UI only, §8) and uses `PROJECT_TITLE_ID` from `../constants`. `ProjectTableFrame` is used only by `ProjectTable` (through `project-list-gate.tsx`) and `ProjectTableFallback`, both on the list page, where the h1 sits outside `<Suspense>`. No BFF, api or schema change.
- Security: OK. No endpoint, cookie, token or logging effect.
- Contract: OK. No api call, no mirrored field.
- Design (web): OK. Mockups 01–04 are named and README Tables wins over the mockups' `td` (Drift). All UI states are unchanged and listed. There are no new strings, so there is no `en`/`uk` gap.
- Conventions: OK. No new project-wide convention; D-03-08 is an owner decision.
- Size and quality: OK. Two attribute/element edits plus tests; no new abstraction (a shared test helper only if both specs use it). See F5.
- Risk: OK. `normal` in both story and spec.
