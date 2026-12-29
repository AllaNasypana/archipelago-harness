---
artifact_type: specification_review
story: US-08-15-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-28T21:03:25Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-15-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-15-web/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-14-web/spec.md, version: 2 }
verdict: PASS
---

# US-08-15-web — Specification review

## Verdict

PASS — version 3 turns the owner's comment into AC-7, which can be built and tested, and breaks nothing next to it.
Two points are for the human (F4, F6).

## Findings

F1, F2, F3 (blocking) and F5 (non-blocking) were resolved in version 2; their fixes are still in version 3.

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking, open since version 1 | Faithfulness | AC-6 | Story AC-5 and C7 say without a condition that the day and the total stay in view. In a very low viewport (below about 420 px in height with the day in its middle, such as a phone held sideways) the spec keeps only the total, and the Goals may not be readable in the card; By goal has them. Below about 320 px even the total is not whole, which AC-6 does not say | For the human: approving the spec accepts this; otherwise name another behaviour for a very low viewport |
| F6 | non-blocking, new | Design | AC-7; Design → "Column of the name in Goal progress"; Open points → "For the owner, with AC-7" | One line is kept at every width, but a usual name such as "Prepare the spring conference!" (about 196 px) is cut at some of them. Goal progress: from 640 to 1023 px (136 px for the name) and on a narrow phone (153 px at 320 px beside the longest Change); the open points do not say this. By goal: with the open sidebar from 768 px (62 px) to about 900 px, and just at 640 px (190 px); it fits at 320 and 767 px. At 768 px even "Other goals" (about 75 px) is cut, and two Goals of one name look the same in By goal, "Read (H…", apart from the colour of the dot, until the chips are compared. From 1024 px on a name of 30 characters is whole | For the human: (a) approve as written: the full names stay with a screen reader, and on the screen with the card of a day for Goals with time; or (b) ask that both views keep their layout for narrow screens (the name on a line above the cells or the track) up to 1023 px, which gives the name much more room on a tablet, changes delivered layouts and does not help Goal progress at 320 px; or (c) ask for the Project under the name in By goal (changes C3), which tells repeated names apart but does not make room |

## Checked

The new layout was tried on a static page with the sizes of the code (not a run of the application) in Chromium,
Firefox and WebKit of the installed Playwright. All three agree:

| Viewport | Room of the name, By goal | Room of the name, Goal progress | Progress cell |
| --- | --- | --- | --- |
| 320 px | 222 px | 153 px (Firefox 152) | 238 px |
| 640 px | 190 px | 136 px | 318 px |
| 768 px, sidebar open | 62 px | 136 px | 190 px, as delivered |
| 1024 px, sidebar open | 318 px | 240 px, as the spec asks | 342 px |
| 1280 px, sidebar open | 574 px | 240 px | 598 px |

A name of 100 characters was one cut line at each of these widths and never widened the page. Text widths in F6 are
measured in a font file of the build that I take to be Geist Sans.

By area:

- **Coverage:** OK. Story AC-1 to AC-5, C1 to C7, the Spec checklist and the comment of 2026-12-28T20:57:22Z (both views
  it names) are in the spec.
- **Testability:** OK. AC-7 has its own rows for the full name, the one line, a usual name and the track.
- **Tests:** OK. "places name, track and Change at every width" exists and asserts what its row says;
  its check for elements wider than their box must leave out the cut names, as Open points says.
  `misplaced` reads the boxes of the cells, so a cut name does not disturb it.
- **Context:** OK. Opened at the source: D77, EPIC-08 §5.3 Names, WR-AC-54 to 58, D-08-19, D-08-22 and README → Weekly
  Attention, corrections of 2026-12-28. They match the packet. The packet has no WR-AC-58,
  but its quote of §5.3 Goal progress says the same ("every Goal … by name"), so there is no gap; a cut name with its
  full text in the row header still meets it.
- **Faithfulness:** F4. AC-7 rests on the owner's comment, which wins over the end of C6 (the full name read in By goal
  and Goal progress), over "never cut" of US-08-14-web and, for these row headers only, over `wrap-anywhere` of §9; the
  spec says so. The wider column from 1024 px serves the comment.
- **Boundaries, Security, Contract:** OK. No BFF route, session, endpoint, log or field is touched.
- **Design:** F6. The roles and the change of display below 640 px stay; no string is new.
- **Ops:** not applicable.
- **Conventions:** OK. No new project-wide convention.
- **Size and quality:** OK. Still a small story: AC-7 changes two components.
- **Risk:** OK. `normal`, as D-08-01 item 3 sets for the web stories.
