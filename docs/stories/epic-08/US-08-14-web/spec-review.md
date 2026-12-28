---
artifact_type: specification_review
story: US-08-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T17:54:17Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-14-api/spec.md, version: 2 }
verdict: PASS
---

# US-08-14-web — Specification review

## Verdict

PASS — F1 and F2 are resolved in v2, their fixes broke nothing next to them, and no blocking finding is left.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, **resolved** | Design | AC-5; Design → Percents, Ground of a percent, Order of drawing | v1 did not say how a percent stays readable over the scale and the guides. v2 gives each a `--card` ground, places it in the order of drawing, asks for it in AC-5 and checks it in the row "a percent over the scale". C3 holds: the place of the percents is unchanged | none |
| F2 | blocking, **resolved** | Tests | Tests → "the drawing", "the header row" | v1 had no assertion for the guides, the muted dots of the legend and the header row. v2 has one for each, at a level that can observe it | none |
| F3 | non-blocking, open | Design | Open points, third item | The subtitle of a pending week still invites the user to "look at the progress of the goals" in a week without recorded time, where this story removes the progress. The spec keeps it, as no source changes it | Owner's choice: keep it (as specified), or change the copy in a later story |

## Checked

- **Coverage:** OK. Story AC-1 to AC-5, C1 to C4 and each item of the Spec checklist are in the spec. AC-6 and
  AC-7 come from the story's Notes.
- **Testability:** OK. Edge cases are explicit: 0%, 100%, values 1 pp apart, equal values, every chip off.
  The new part of AC-5 (nothing runs through the digits) is observable in a browser.
- **Tests:** OK. F2 is resolved. Every stated case has a row at a level that can observe it. The two existing
  tests named, in `theme.spec.ts` and `messages.spec.ts`, exist and assert what the rows say.
- **Context:** OK. BR-030, D77, WR-AC-41, 54, 58 and the README corrections were opened again for v2.
  Compared with their sources: BR-030, FR-041, D77, NFR-005, NFR-006,
  EPIC-08 §5.2 and §5.3, WR-AC-11 to 16, 41, 42, 54, 58, D-08-22, README → Foundations → Tables. The quotes
  match. The one line of these sections that the packet lacks and that touches the view (§5.2: Reflection never
  creates or edits Progress Events) is met, since the view only reads.
- **Faithfulness:** OK. A red fall follows D77 and the corrections of 2026-12-28; the older orange rule and
  the "union" of WR-04 are named as drift in the packet.
- **Boundaries:** OK. The web draws `progress` in the api's order and computes no Change; file roles follow
  §8; `repeatedNameIds` is shared, not copied.
- **Security:** OK. No route, cookie, session or log effect.
- **Contract:** OK. `start`, `end`, `change` and the Goal fields are read and checked in
  `get-week-review.ts`; set and order match the dependency's AC-1, AC-3 and AC-5. No input, so no vector set.
- **Design (web):** F3; F1 is resolved. The ground lies under the line and the dots and outside both, so close and
  equal values stay as C3 has them. Checked in the code: the roles of `GoalGrid`, the `.data-table` classes, the stop
  after the section in its three cases, `en` and `uk` for every new key, and the reused column keys.
- **Conventions:** OK. No new token, shared class or project-wide rule; the README exception is promoted at
  acceptance (C1).
- **Size and quality:** OK. One view, two new components and one util; no speculative option.
- **Risk:** OK. `normal` matches `story_rules.risk` and D-08-01 item 3.
