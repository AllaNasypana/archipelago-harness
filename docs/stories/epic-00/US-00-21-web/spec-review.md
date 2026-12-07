---
artifact_type: specification_review
story: US-00-21-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-06T21:55:05Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-21-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-21-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-21-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-06, from: IMPLEMENTATION, key: STALE_INPUT }
verdict: PASS
---

# US-00-21-web — Specification review

## Verdict

PASS. Spec v2 carries the Safari limitation (C4, D-03-40) into AC-1, AC-2, Summary, Out of scope,
the helper note and the manual check. It keeps the design, helper behavior and tests of v1, as C4
("code unchanged") requires. It adds nothing that no rule or decision supports. Two `Design — web`
rows still state the Chrome/Firefox behavior without the Safari qualifier (F5, wording only).

## Previous findings (v1)

v1 had no blocking findings. Status of its non-blocking ones:

| #   | Status     | Note                                                                                                                                                                                                                                                 |
| --- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | still open | The real opening is still listed under Out of scope. The bullet now says "a manual check, below", and §Manual check covers AC-1 to AC-3 with an expected result per browser, so the plan's manual matrix row is clear. Wording only.                 |
| F2  | still open | The AC-1 `create-goal-form.spec` "no submit" assertion is still only a regression guard in jsdom. The fail-first evidence is `defaultPrevented` plus the `showPicker` call.                                                                          |
| F3  | still open | Open points, first bullet (an Enter in the open list may reach the select) is unchanged. Manual step 2 stays the deciding check. Under D-03-40 it applies to Chrome and Firefox only: in Safari `showPicker()` opens nothing, so nothing can reopen. |
| F4  | still open | "Unless the caller already called `preventDefault()`" is still a composition rule that no AC asks for. Code is unchanged under C4, so this is left to the review.                                                                                    |

## Findings

| #   | Severity     | Area         | Spec location                                  | Finding                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                        |
| --- | ------------ | ------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| F5  | non-blocking | Faithfulness | Design — web, rows UI states and Accessibility | "Closed select: Enter opens the native list" and "Enter / Shift+Enter / Alt+Enter open the list" have no Safari qualifier. They contradict D-03-40 as written, although AC-1, AC-2 and §Manual check are correct and they win. US-03-15-ops and the D-03-37 Promote text may copy these rows. | Next revision: add "(Chrome, Firefox; in Safari prevented, list stays closed — D-03-40)" to both rows. No re-review needed for this alone. |
| F6  | non-blocking | Testability  | §Manual check step 4                           | Under D-03-40 the Safari limitation is the accepted result. A Safari list that does open (for example in a later Safari version) is not a defect, yet step 4 calls any different result "a finding".                                                                                          | REVIEW and US-03-15-ops record a Safari opening as an observation, not as a failure. A failure is only a submit or a focus move.           |

## Checked

- **Coverage:** OK. Story v3 AC-1 to AC-4 map to spec AC-1 to AC-4. C1 to C4, A1 with its result, and D-03-40 are covered, as are all Spec-checklist items, including the new Safari item: the AC text, the manual-check expectation, and the Promote naming the limitation left to the orchestrator (Out of scope, R11). See F1.
- **Testability:** OK. The jsdom rows are unchanged and still observable: `defaultPrevented`, `showPicker` calls, `router.push`, focus. The Safari behavior equals the "`showPicker` present but no effect" path, so it needs no new automated row; the manual check states the expected result for each browser. See F2 and F6.
- **Context:** OK. Opened D-03-40 (decisions.md:630) and D-03-37 (decisions.md:565, now with "Amended by: D-03-40"). Also opened NFR-005 "Forms" and "Browsers" (BRD:693, 697). The packet quotes match the sources, and no sentence next to them binds the story further. Every quote in Sources is met or named Out of scope (D-03-36, D-03-38, auth forms, the follow-up non-native `Select` story). No context gap.
- **Faithfulness:** OK. The amendment follows D-03-40 exactly: prevented, no submit, focus kept, list closed, Space/Arrows open it. The spec adds no browser sniffing and no new branch (spec note under the helper table). See F4 and F5.
- **Boundaries:** OK. The change is unchanged from v1: `components/ui/select.tsx` gets `'use client'` and composes `onKeyDown`, and a pure helper is added in `lib/utils` (pattern 08). There is no BFF, session or feature import, and `handleFormEnterKeyDown` and its spec stay unedited (root AGENTS §6).
- **Security:** OK. No request, cookie, token or log.
- **Contract:** N/A. No api call and no mirrored field.
- **Design (web):** OK. Mockups `06-create-goal.html` and `01-goals-list.html` are unchanged, there are no corrections and no new state. There are no strings, so no `en`/`uk` keys are needed. The design README drift is left to the D-03-37 and D-03-40 Promote. See F5.
- **Conventions:** OK. No new project-wide convention.
- **Size and quality:** OK. The story is still small, has a "Feedback addressed" section for this round, and contains no copied rule text or code. See F4.
- **Risk:** OK. `normal` in the story, the spec and the invocation.
