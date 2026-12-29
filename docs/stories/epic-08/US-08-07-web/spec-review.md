---
artifact_type: specification_review
story: US-08-07-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-27T21:07:24Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-07-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-07-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-06-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-07-web — Specification review

## Verdict

PASS — `spec.md` v3 carries the owner's banner text word for word and adds a browser check that the text
under the banner can be copied; nothing else in the behaviour changed.

## Earlier findings

| # | Status | Evidence in `spec.md` v3 |
|---|---|---|
| F1–F4 | resolved in v2 | AC-1 and the state table still name one condition; the rows for NFR-006, focus at the start and Session are unchanged |
| F5 | resolved | Strings, `conflict.description`: both texts are identical to the owner's comment at `HUMAN_ACCEPTANCE` (compared by script with the recorded comment). They match AC-2: Load replaces all three answers |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
|---|---|---|---|---|---|
| F6 | non-blocking | Faithfulness | Accessibility, "Exception to web-patterns §9a" | Carried over from version 2. C4 decides the focus for a successful Load only; the spec extends it to the switch to the finalized banner and says so. The base spec does the same for Retry. | None needed if the owner agrees |

## Checked

- **Coverage:** OK. Story AC-1…AC-5, C1…C5, the Spec checklist and both parts of the owner's comment are
  in the spec.
- **Testability:** OK. "Their text can be selected and copied" in AC-1 is observable alone.
- **Tests:** OK. The new row "AC-1: the text can be copied" is at the right level: `jsdom` has no real
  clipboard, a browser has. The paste into an editable field proves the exact text. The new banner text is
  asserted by "AC-1: banner" in both locales, and its greater length by the 320 px row.
- **Context:** OK. FR-042, FR-049, FR-050, FR-051, D31, WR-15, WR-AC-34 and WR-AC-43 compared again with
  their sources: faithful, and nothing next to them is missing. The banner text in the packet is the
  mockup's; the spec names the owner's text as the departure from it.
- **Faithfulness:** F6. The copy requirement and the new text rest on the owner's comment.
- **Boundaries:** OK. No change since version 2.
- **Security:** OK. No new endpoint, log or cookie effect; the copy is the browser's own, no clipboard code.
- **Contract:** OK. No change since version 2.
- **Design (web):** OK. `en` and `uk` for every key. The old wording left in the mockup is an open point
  for acceptance.
- **Ops:** not applicable.
- **Conventions:** OK. None is invented.
- **Size and quality:** OK. The change is two strings and one browser check. The claims under Open points
  hold: the conflict spec reads the banner texts from the message files, and the answer fields are
  `readOnly`, not disabled.
- **Risk:** `normal` is right.
