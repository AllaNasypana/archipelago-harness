---
artifact_type: clarification
story: US-08-15-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-28T19:31:40Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-15-web/story.md, version: 2 }
---

# US-08-15-web — Clarification

## Questions

### Q1 [design] — Colours of the ninth, tenth and eleventh Goal

- **Status:** answered
- **Question:** Which three colours do the ninth, tenth and eleventh Goal get?
- **Why it matters:** AC-1 needs eleven; the palette has eight. They become tokens, and the README asks that they
  are checked for colour-vision deficiency.
- **Recommended:** Three dark ones after the eight, which do not move: 9 brown `#5c3b1e`, 10 navy `#123f8c`,
  11 burgundy `#8a1250`. The existing eight are bright, so lightness tells the new ones apart where hue does
  not. Measured for this packet (OKLab distance × 100, the smallest of normal vision and simulated full
  protanopia, deuteranopia and tritanopia): each new colour is at least 6.7 from every other colour and the
  grey, while the closest approved pair is at 3.6; neighbours in the stack (8–9, 9–10, 10–11, 11–grey) are at
  least 10.7 apart. On white they have 9:1 or more. How they look together is for you to judge.
- **Answer:** "yes, accept these three colours"
- **Decision:** The ninth, tenth and eleventh Goal are brown `#5c3b1e`, navy `#123f8c` and burgundy `#8a1250`, as chart tokens after the eight, which do not move.

### Q2 [design] — Colours past eleven named Goals

- **Status:** answered
- **Question:** Which colour do the twelfth and further named Goals get, when more than ten Goals of the plan have
  time?
- **Why it matters:** A plan holds up to 100 Goals (BR-019) and each keeps its own entry (AC-3). D77 promises an
  own colour only up to 11 Goals; so many colours cannot be told apart.
- **Recommended:** The eleven colours start again from the first: the twelfth Goal is blue like the first. Two
  Goals of one colour are then eleven places apart in the stack, and the chips, the card of a day and By goal
  name them. The grey stays for Other goals alone. The other way, one shared colour for all of them, would draw
  neighbouring segments alike.
- **Answer:** Option picked: "Start again (Recommended)".
- **Decision:** From the twelfth named Goal on the eleven colours start again from the first; the grey stays for Other goals alone.

### Q3 [design] — Project of a repeated name in the day card and By goal

- **Status:** answered
- **Question:** Where does the Project of a repeated name stand in the card of a day and in By goal, and among which
  Goals is a name "repeated"?
- **Why it matters:** The owner spoke of the legend only (D-08-22 item 4); D-08-19 has "Goal (Project)" in the other
  places. And epic §5.3 counts repeats "among the Goals shown", D-08-19 "among the Goals of the week", which also
  counts a Goal inside Other goals.
- **Recommended:** The card and By goal keep "Read (Work)": names wrap there and nothing is cut, and the card, which
  can now have eleven rows and more, stays shorter. Repeats are counted among all Goals with time in the week, as
  delivered: a name then does not gain or lose its Project when a Goal is switched off or moves into Other goals.
- **Answer:** Options picked: Q3a "Keep \"Read (Work)\" (Recommended)"; Q3b "All Goals of the week (Recommended)".
- **Decision:** The card of a day and the By goal grid keep "Goal (Project)" on one line (D-08-19); only the legend chip puts the Project under the name. A name is repeated when it occurs more than once among all Goals with recorded time in the week, also one switched off or inside Other goals (D-08-19; epic §5.3 "among the Goals shown" is read this way).

### Q4 [design] — Width of a chip

- **Status:** answered
- **Question:** How wide may a chip get before its name is cut, and is a long Project name cut too?
- **Why it matters:** "When it does not fit" (AC-4) has no width. Today a chip may be as wide as the section: on a
  wide screen a 100-character name would fill most of a row and hardly ever be cut.
- **Recommended:** At most 240 px at every viewport, and never wider than the section, so that several chips share a
  row and the legend stays short. The Project line is cut on one line in the same way.
- **Answer:** "yes, 240 px with a cut Project line"
- **Decision:** A chip is at most 240 px wide at every viewport and never wider than the section; the name and the Project line are each on one line, cut with an ellipsis.

### Q5 [a11y] — Reading the full name of a cut chip

- **Status:** answered
- **Question:** How is the full name of a cut chip read?
- **Why it matters:** Two long names with the same beginning look alike in the legend, and since they are not equal,
  no Project tells them apart.
- **Recommended:** Nothing is added to the chip. A screen reader reads the full name from it. On the screen By goal
  shows it whole beside the same colour, the card of a day too, and Goal progress names every Goal with time in
  full, also one switched off. The other way is a tooltip with the full name on hover and keyboard focus; it does
  not help on a touch screen, where a tap switches the Goal off.
- **Answer:** "yes, nothing added to the chip"
- **Decision:** A cut chip gets no tooltip and no other addition; its accessible name is the full name of the Goal and, for a repeated name, its Project. On screen the full name is read in By goal, the card of a day and Goal progress.

### Q6 [a11y] — Keyboard access to a tall day card

- **Status:** answered
- **Question:** When the card of a day is taller than the room it has, how does a keyboard user who sees the screen
  reach its last rows and the total?
- **Why it matters:** WR-AC-55 asks that the times and the total can be read with the keyboard. With eleven Goals
  and more the card overflows more often, and the total, its last line, is the first thing lost. By goal has no
  total of a day.
- **Recommended:** The day and the total stay in view and only the list of Goals scrolls; By goal is the way to the
  remaining rows by keyboard. The other way is to make the list scroll with the arrow keys while the card is open,
  at the price of a key rule of its own.
- **Answer:** "yes, the day and the total stay in view"
- **Decision:** In the card of a day the day and the total stay in view and only the list of Goals scrolls when the card is too tall; no key scrolls the list, By goal is the keyboard way to the remaining rows.

## Decisions

- C1 (Q1): Goals 9–11 are `#5c3b1e`, `#123f8c`, `#8a1250`; the first eight and the grey of Other goals do not change.
- C2 (Q2): the colour of a named Goal is its place in the list modulo eleven; Other goals alone is grey.
- C3 (Q3): the Project stands under a repeated name in the legend chip only; the day card and By goal keep "Goal (Project)".
- C4 (Q3): repeats are counted among all Goals with recorded time in the week, as delivered.
- C5 (Q4): a chip is at most 240 px wide and never wider than the section; the name and the Project line are cut on one line each.
- C6 (Q5): nothing is added to a cut chip; its accessible name carries the full name and the Project.
- C7 (Q6): in a tall card of a day the day and the total stay in view and only the list of Goals scrolls; no new key rule.

## Assumptions

- None.

## Out of scope

- A tooltip or any other way to show the full name on a cut chip (Q5).
- Scrolling the list of a day card with the keyboard (Q6).
- Moving the Project under the name in the card of a day or in By goal (Q3).
- Any change to Goal progress, the axis, the bar widths or the grid steps (R7, R10).

## Needs an ADR

- None.

## Spec checklist

- Which Goals are named: all when at most 11 have time, else the first max(10, planned with time) of the api's list; the web keeps the order and never sorts; always the Current Plan, also while Original is chosen.
- Chart tokens 9–11 (`#5c3b1e`, `#123f8c`, `#8a1250`) in `theme.css` with their utilities and `theme.spec.ts`; the colour of a named Goal by its place modulo eleven; Other goals known by what it is, not by its index, always grey.
- The chip: at most 240 px and never wider than the section; name on one line with an ellipsis; the Project of a repeated name on a second line, cut the same way, readable on hover and press (`foreground` there); accessible name with the full name and the Project apart.
- Repeats counted among all Goals with time in the week; the card of a day and By goal keep "Goal (Project)".
- The card of a day: the day and the total stay in view, the list of Goals scrolls.
- UI states: at most 11 Goals; 12 or more with at most ten planned; more than ten planned with and without Goals outside the plan; no confirmed plan; a Goal switched off.
- Strings `en` + `uk`: whether any new key is needed (none expected).
- Tests the story makes wrong (context.md, table of existing tests) and the browser checks at 320 px in `en` and `uk` with 12 long and repeated names, by keyboard, in Chromium, Firefox and WebKit (ADR-021).
- At acceptance: the README chart colours and the module map row `reflections` take the new numbers and colours.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 extended: "… The ninth, tenth and eleventh Goal have the colours brown, navy and burgundy after the eight of the palette, which do not change."
- AC-3 extended: "… From the twelfth named Goal on the eleven colours start again from the first; the grey is the colour of Other goals alone."
- AC-4 changed to: Given a chip, then it is at most 240 px wide and never wider than the section; the name of its Goal stays on one line and is cut with an ellipsis when it does not fit; a name that occurs more than once among the Goals with recorded time in the week has the name of its Project under it, on one line and cut in the same way; nothing else is added to a cut chip, and its accessible name is the full name and the Project. The card of a day and By goal keep "Goal (Project)".
- AC-5 extended: "… When the card of a day is taller than its room, the day and the total stay in view and only the list of Goals scrolls."
- Notes: the line "Left to CLARIFICATION: …" replaced with "Settled at CLARIFICATION: clarification.md C1–C7."
