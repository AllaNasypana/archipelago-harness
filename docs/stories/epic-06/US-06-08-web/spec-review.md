---
artifact_type: specification_review
story: US-06-08-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-19T22:56:23Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-08-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
verdict: PASS
---

# US-06-08-web — Spec review

## Verdict

PASS — spec v2 resolves F1–F3 without disturbing the sections next to them; the remaining
findings are owner choices.

## Previous findings (v1)

| #   | Status     | Check                                                                                                                                                                                                                                                                 |
| --- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved   | Design → "Sentinel kept through the conflict — a deviation from §8" quotes §8's page-form rule (`dropSentinel()` + re-arm, `08-file-roles.md` l.51) and gives the reason (`router.refresh()` re-read, C2); Open points lists the §8 widening as a promotion candidate |
| F2  | resolved   | Tests AC-1 Create: Create pressed again after Discard shows no row; AC-1 Edit: Edit Plan again shows the opened plan (numbers and order)                                                                                                                              |
| F3  | resolved   | Tests row "AC-4 Esc, click outside = Stay" cites `unsaved-changes-dialog/index.spec.tsx` l.101, which exists with that name                                                                                                                                           |
| F4  | still open | non-blocking, unchanged (owner choice)                                                                                                                                                                                                                                |
| F5  | partly met | Open points now states that a save landing during Discard's pending exit wins (D-02-25); AC-1 "never comes back" is still unqualified                                                                                                                                 |
| F6  | still open | non-blocking, nothing to do here                                                                                                                                                                                                                                      |

## Findings

| #   | Severity     | Area         | Spec location                           | Finding                                                                                                                                                                                                                           | Fix                                                                                                                                                               |
| --- | ------------ | ------------ | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F4  | non-blocking | Design       | `leave()` before own exits; Open points | The `history.back()`-during-refresh race avoided for saves remains for Cancel during the conflict or refused-Goals re-read (Cancel stays enabled, US-06-07-web AC-5) and for `leave()` when the draft turns unchanged mid re-read | Owner: (a) accept, note beside D-02-26; (b) let Cancel / the unchanged turn wait for the re-read; (c) disable Cancel while re-reading (changes US-06-07-web AC-5) |
| F5  | non-blocking | Faithfulness | AC-1 Discard; Open points 3             | A save that succeeds during Discard's pending exit keeps the plan and cancels the exit; Open points says so, AC-1 "the dropped draft never comes back" does not                                                                   | Owner: accept as written (Open points rules), or add the exception to AC-1                                                                                        |
| F6  | non-blocking | Context      | context.md D-02-25, D-02-26             | Quotes stop mid-sentence; the sources say what the spec relies on, so no `context_gap`                                                                                                                                            | None here                                                                                                                                                         |

## Checked

- Coverage: story AC-1…5, C1, C2, D-06-32 and every Spec-checklist item are in the spec. OK.
- Testability: OK.
- Tests: every AC, UI state and the D-02-25 precedence has a row; existing tests named were checked (v1, and F3's row now). OK.
- Context: FR-050, D-02-24, D-02-25, README EPIC-06 Tabs, D-06-32 verified against sources at v1; context.md unchanged (v1). F6.
- Faithfulness: OK. F5.
- Boundaries: no BFF, schema or token change; files fit §8 roles; the §8 sentinel deviation is now named with its reason. OK.
- Security: no request, cookie or session change; silent exits keep `disarm()` (D-02-24). OK.
- Contract: no api call, no mirrored field. OK.
- Design (web): mockup `01-plan-draft.html` `unsaved`, shared dialog, all UI states, `en` + `uk` reused keys. OK.
- Conventions: no new convention; the §8 widening goes to HUMAN_ACCEPTANCE as a promotion candidate. OK.
- Size and quality: one feature, no speculative input. OK.
- Risk: `normal` in story and spec. OK.
