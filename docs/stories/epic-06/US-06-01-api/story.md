---
id: US-06-01-api
epic: EPIC-06
layer: api
title: Tell the planning state of a week
risk: normal
depends_on: null
brd_refs: [FR-032, BR-018, BR-020, BR-029, NFR-002]
epic_refs: [WF-AC-01, WF-AC-02, WF-AC-27, WF-AC-28, WF-AC-32, D-06-02, D-06-06, D-06-08]
version: 2
---

# US-06-01-api — Tell the planning state of a week

**As** a signed-in user **I want** the server to tell me what kind of week a date names **so
that** Weekly Focus opens the right week and offers planning only where it is allowed.

- **AC-1** Given a date that is a Monday, when I ask for its week, then I get the week's Monday
  and Sunday, its timezone, and whether it is the current, a past or a future week, judged in that
  week's fixed timezone (the week starts at Monday 00:00 there). _(WF-AC-01; BR-018; epic §3 Week
  identification)_
- **AC-2** Given a `week` that is not a date, or a date that is not a Monday, when I ask for its
  planning state, then the request is refused with `400 validation_failed` and
  `fieldErrors.week` = `calendar_date` or `monday` respectively, and no week is created.
  _(epic §3; D-06-06)_
- **AC-3** Given the current week and the 4 weeks after it, then each is reported as open for
  planning, a later week (still `200`) and every past week as not open, and the answer names the
  current Monday and the last plannable Monday; the range moves with the current week.
  _(WF-AC-02, 27; BR-020 D40; D-06-08)_
- **AC-4** Given a past week, then the answer tells finalized from not finalized (finalized weeks
  are seeded until EPIC-08, D-06-02); only the caller's Workspace is read. _(WF-AC-27, 28;
  NFR-002)_
- **AC-5** Given a timezone entry that starts after a week (written by the test until EPIC-09,
  D-06-02), then that week keeps its boundaries and its timezone. _(WF-AC-32; BR-018 D22)_

Notes: `focus` owns the plannable range and the new read (D-06-08); `weeks` gives the week's
identity, boundaries, timezone and finalized state through its contract and adds only calendar
operations (ADR-014, ADR-017). `GET /weeks/today` and `GET /weeks/of` are unchanged. How a
client shows an invalid date is D-06-06. The web never computes a week, "today" or the
plannable range (ADR-014 → Web).
