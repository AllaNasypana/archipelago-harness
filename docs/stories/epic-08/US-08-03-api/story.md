---
id: US-08-03-api
epic: EPIC-08
layer: api
title: Read the Goals' progress at the start and end of a past week
risk: high
depends_on: US-08-02-api
brd_refs: [FR-041, BR-016, BR-017, BR-018, BR-030]
epic_refs:
  [
    WR-AC-11,
    WR-AC-12,
    WR-AC-13,
    WR-AC-14,
    WR-AC-15,
    WR-AC-16,
    WR-AC-41,
    WR-AC-42,
    WR-AC-52,
    WR-04,
    EPIC-05 PRG-AC-32,
    D-05-02,
    D-03-33,
    D-05-07,
    D48,
  ]
version: 2
---

# US-08-03-api — Read the Goals' progress at the start and end of a past week

**As** a signed-in user **I want** each Goal's progress at the start and at the end of the week **so
that** I see what moved in that week and not what is true today.

- **AC-1** Given Progress Events, then Start is the last value before the week starts, or 0% without
  one, End the last value before the week ends, and Change is End minus Start, also when it is
  negative; the Goal's current progress is never used. _(WR-AC-11, 13, 14; BR-030; PRG-AC-32)_
- **AC-2** Given no Progress Event in the week, then End equals Start and Change is 0 pp, also when
  Start is not 0%. _(WR-AC-12, 42)_
- **AC-3** Given a confirmed plan, then the Goals are those of the Original and the Current Plan,
  each once, also when now Completed or archived; the set does not depend on the version chosen for
  the comparison. _(WR-AC-15, 41)_
- **AC-4** Given no confirmed plan, then the Goals are those with a Contribution or a Progress Event
  in the week, and no other. _(WR-AC-16)_
- **AC-5** Given a profile timezone change to the east or to the west, then each Progress Event
  counts in the one week the `weeks` contract gives for its instant. _(WR-AC-52; D-03-33, D-05-07,
  D48)_

Notes:

- `risk: high`: it adds the `goals` contract read that D-05-02 left to its first reader and joins
  `reflections`, `goals`, `focus`, `contributions` and `weeks`.
- Two Events with the same timestamp need a fixed order (epic §12); the spec names it. Reflection
  computes no week boundary of its own (epic §4).
- The second timezone entry is written by the test until EPIC-09. The number of queries does not
  grow with the number of Goals (AGENTS.md §5.2).
- The progress part is one list `progress` beside `attention`: each item has the live Goal fields of
  the `attention` Goals and the whole numbers `start`, `end` and `change`; it is `[]` without a plan
  and activity, and the current progress is not sent (C2).
- Order of `progress`: with a plan, the Current Plan's Goals in plan order, then those only in the
  Original Plan in its order; without a plan, the Goals with time, most minutes first, then those with
  only an Event, ties by Goal ID (C1).
