---
artifact_type: specification_review
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T12:20:52Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-28-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
---

# US-06-28-web — Specification review

## Verdict

PASS — the spec covers the story and both clarification decisions, and its claims about the code hold.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Tests | "The look: no browser check and no deferred manual row" | The story Notes offer a browser check or a deferred manual row; the spec chooses neither. The reason is sound: the class body and each icon's class list pin the same declarations as today. | The owner's choice: accept as it is (recommended), or add one deferred row for US-06-27-ops |

## Checked

- **Coverage:** OK. Story AC-1…3, C1, C2 and all five Spec-checklist items (class and name, tones,
  proof, unchanged behaviour, promotion) are in the spec.
- **Testability:** OK. The Tones table gives one expected class list per icon; the two tones without
  a color of their own are stated.
- **Tests:** OK. Every AC has a row that can observe it: the class body is read from
  `components.css`, the class list from the rendered icon. The new class assertions fail on today's
  code, given the whole-token note. The seven existing tests named were opened: they exist and assert
  what the row says. The refused and retained hints share one element (`plan-form-row.tsx:100`), so
  one case is enough.
- **Context:** OK. Every quote was matched against its source text; the sections of BR-022, BR-032,
  NFR-005…007, WF-AC-24, F5 and ADR-021 Decision were opened and hold no further rule that
  binds the story.
- **Faithfulness:** OK. The four callers, their present classes and the `TONES` values match the
  code. No other file under `apps/web/src` uses either old class. The raw copies stay (C1).
- **Boundaries:** OK. The class stays in `components.css` (§9), the tone with the caller; no file
  changes its role (§8). `tailwind-merge` has no group that matches `line-icon`, so `cn()` keeps it
  beside the tone.
- **Security, Contract:** not applicable; no request, session or data change.
- **Design (web):** F1. No new state, token or string. No browser row is right: ADR-021 Decision 2
  asks for NFR-005 and NFR-006 rows when a story changes a page or a dialog; here the declarations
  that apply stay the same, so no layout and no keyboard path changes.
- **Conventions:** OK. The `09-styles.md` text is written out and waits for `HUMAN_ACCEPTANCE`; both
  bullets it edits exist as described.
- **Size and quality:** OK. Five source files, no option or layer added.
- **Risk:** OK. `normal`: styles only.
