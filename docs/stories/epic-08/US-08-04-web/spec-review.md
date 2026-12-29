---
artifact_type: specification_review
story: US-08-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-27T15:32:30Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-04-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-08/US-08-04-api/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS: spec v4 states the owner's bar widths (24 px below a 960 px viewport, 40 px from 960 px on), and
its test now sees a page opened at either width as well as one that is resized. No blocking finding is
open.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F8 | resolved (was blocking) | Tests | Tests, "AC-1: bar width" | The row now asserts 40 px on a page opened at 960 px and 24 px on one opened at 959 px, each before any resize, and keeps the steps 959 → 960 → 959 px. Code that only reacts to a resize, or only reads the width once, fails it | none |
| F4 | non-blocking | Tests | Pure functions, Axis vectors | The vectors end at 1440 minutes, but that bounds one Contribution, not a day (US-08-04-api, Response DTO). The formula copes | `PLANNING` may add 1441 → 0, 7, 14, 21, 28 |
| F5 | non-blocking | Design | The day control, card height; Open points | A card taller than the free space scrolls, and a sighted keyboard user cannot scroll it: the focus stays on the day. It needs many long names on a low screen; the name of the day still has every time for a screen reader | Accept it, or limit the lines of a name in the card |
| F6 | non-blocking | Design | The day control, Radix parts; Open points | Radix sets `aria-describedby` on the trigger while the card is open, so a screen reader may read the times twice, as name and as description | Accept it, or have `PLANNING` leave the description out |
| F9 | non-blocking | Design | Open points, "At acceptance" | The mockup draws 24 px and 28 px from `sm`; the new widths are recorded only in story artifacts, which are not where later work looks (AGENTS.md §8) | At acceptance, add the widths to README → EPIC-08, Weekly Attention |

F1, F2 and F3 (version 1) stay resolved. F7 (axis 48 px wide, card above the day) is closed: the owner
approved the spec with both at `HUMAN_SPEC_APPROVAL` and changed only the bar width at acceptance.

## Checked

- Coverage: OK. The owner's comment, story AC-1 to AC-4, C1, C2, D-08-19, A1, A2 and the Spec-checklist
  items are in the spec.
- Testability: OK. Both widths and the boundary (959 / 960) are exact.
- Tests: F8 resolved; F4. The browser is the right level: `jsdom` has no `matchMedia`.
- Context: OK. All 36 quotes of `context.md` were matched again with their sources word for word (FR-041,
  D76, WR-AC-54, 55, 57, D-08-19 and README → EPIC-08 among them). The README gives no bar width.
- Faithfulness: OK. AC-1, the Bars row, the Tests row and Open points agree on the two widths.
- Boundaries: OK. No new request or route; the mapper stays in `lib/api`.
- Security: OK. No change to session, cookies or authorization.
- Contract: OK. `weeklyAttention` matches the api spec; no mirrored field, so no vector set.
- Design: F5, F6, F9. A 40 px bar fits its day: 960 − 288 − 50 − 48 = 574 px, 82 px per day.
- Ops: not applicable.
- Conventions: OK. None invented; how the drawing learns the width is left to `PLANNING`.
- Size and quality: OK. 21 695 bytes of 24 000.
- Risk: OK, `normal`.
- Not run again: the Recharts behaviour the spec reports for 3.11.3.
