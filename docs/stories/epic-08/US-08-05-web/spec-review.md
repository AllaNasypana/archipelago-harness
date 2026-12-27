---
artifact_type: specification_review
story: US-08-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-27T16:16:16Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-05-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
verdict: PASS
---

# US-08-05-web — Specification review

## Verdict

PASS — the four blocking findings of version 1 are resolved in `spec.md` v2 and the fixes broke
nothing next to them. Two non-blocking points are left for the owner (F3, F6), and one departure from
the words of C3 is to be approved knowingly (F2).

## Findings of version 1

| # | Was | State | Evidence in v2 |
| --- | --- | --- | --- |
| F1 | blocking | resolved | (a) "AC-1: open card": hover opens the card, the keyboard presses the pill; a focus elsewhere does not close such a card, so the case is reachable. (b) "AC-2: filter over the views". (c) "AC-5: focus": the first Goal goes last, so its chip is the node that moves; the installed React restores the focus after such a move, and chips keyed by place would fail the check. (d) "AC-3: marks without a chip": clearing only the marks of the chips shown fails it |
| F2 | blocking | resolved | AC-5 is limited to a re-read after which the section is still on the page; it agrees with UI states and "AC-5: section gone", and Open points names the case beside C3 |
| F4 | blocking | resolved | Open points, At acceptance: the exception to the shared table classes, for web-patterns §9 and for `implementation.md` |
| F5 | blocking | resolved | Open points: five digits are wider than the cell at both sizes |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Faithfulness | State, moving into and out of Other goals; Open points 1 | For the owner. C3 says both "a switched-off Goal stays off wherever it moves in the order" and "Other goals keeps its own on/off state whichever Goals are in it". The spec lets the second win: a switched-off Goal counts again inside a shown Other goals, and a Goal hidden only through Other goals is shown once it moves out. Open points now names both directions | Options: keep it (recommended: AC-4 has one chip, on and off together), or let the Goal carry its hidden state across, which makes Other goals show less than its Goals have |
| F6 | non-blocking | Design | UI states, "Every series off" | For the owner. The message replaces the chart while the focus is on a chip, and assistive technology is not told of the message itself (WCAG 4.1.3; NFR-005 targets 2.2 AA). The spec keeps the design: `aria-pressed` tells the state of the pressed chip | Options: accept, or an always-mounted polite `role="status"` around the message, as the plan form does |

**Also for the owner (F2, not a defect):** C3 says "Only a reload resets". A background re-read that
fails, or that finds no time in the week, also resets the view and the filter, because the section leaves
the page. The compared version of the same page already behaves so after a failed re-read.

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK: story AC-1…AC-5, C1–C3 and the Spec checklist are in the spec |
| Testability | OK: each AC is observable; the empty filter and 320 px have their own AC |
| Tests | OK: every stated case has a row that can observe it. The named existing tests and helpers exist and read what the spec says; `WeekReviewGate`'s spec can re-read in place, which the new rows need. The step vectors and the refit give the stated steps |
| Context | OK. Opened at the source for version 1 and equal to the packet, which has not changed: FR-041, D76, BR-012, NFR-005, NFR-006, NFR-007, epic §5.3 and WR-AC-54…57, D-08-13, D-08-19, design README Tables, Mobile and EPIC-08. No binding rule is missing |
| Faithfulness | F3; nothing added without a source |
| Boundaries | OK: no business rule in the web, §8 roles kept, the new primitive imports no feature |
| Security | OK: no endpoint, cookie, token or log is touched |
| Contract | OK: `weeklyAttention` and its Goal fields are in `get-week-review.ts`; no new field or error |
| Design (web) | F6. Mockup states and texts match; every new key has `en` and `uk`; the contrast pairs and the 30.6 px cell at 320 px were computed for version 1 and are unchanged |
| Conventions | OK: both exceptions (display below 640 px, shared table classes) are named for acceptance; no project-wide convention without an ADR |
| Size and quality | OK: one section, one state hook, one primitive; no speculative option |
| Risk | OK: `normal`, display only |
