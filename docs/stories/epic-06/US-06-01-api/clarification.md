---
artifact_type: clarification
story: US-06-01-api
layer: api
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-15T13:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-01-api/story.md, version: 2 }
---

# US-06-01-api — Clarification

## Questions

### Q1 [scope] — D-06-06: a `?week=` that is not a Monday

- **Status:** answered
- **Question:** What does `/weekly-focus` show for a non-Monday or a non-date — (a) the
  containing week, URL corrected; (b) the current week, URL corrected; (c) Not Found?
- **Why it matters:** With (a) the web resolves any date to its Monday through the existing
  `GET /weeks/of`, so AC-2's refusal applies only to this story's read; with (b) the web uses
  `GET /weeks/today`; with (c) the refusal itself drives Not Found.
- **Recommended:** (a), via the existing `GET /weeks/of`; the web never computes the Monday
  (ADR-014 Web) and this read stays Monday-only (epic §3).
- **Answer:** "(a) Containing week (Recommended)" — option text: "Show the week that contains
  the date and correct the URL to its Monday (the web gets the Monday from GET /weeks/of). A
  non-date falls back to the current week."
- **Decision:** D-06-06 = (a); the new read accepts only a Monday, `GET /weeks/of` is unchanged.

### Q2 [rules] — Who owns the plannable range, and where the read lives

- **Status:** answered
- **Question:** Which module answers "open for planning" and the last plannable Monday, and is
  `GET /weeks/today` / `GET /weeks/of` extended or a new read added?
- **Why it matters:** ADR-014 says `weeks` owns three things and nothing else; D40 is a Weekly
  Plan rule. Putting it in `weeks` changes its ownership → an ADR (root §3.12) and the story
  blocks.
- **Recommended:** `focus` owns the D40 rule and exposes a new read in `focus/presentation`;
  `weeks` adds only calendar operations to its contract (week status; "the Monday N weeks after a
  Monday"). `/weeks/today` and `/weeks/of` stay unchanged.
- **Answer:** "focus + new read (Recommended)"
- **Decision:** D-06-08 — `focus` owns D40 and the new read; `weeks` gains only calendar
  operations; no ADR.

### Q3 [response] — The timezone on the wire

- **Status:** answered
- **Question:** AC-1 returns the week's timezone; `GetWeekOfDate` deliberately does not expose
  it (D-04-17). Expose it on the new read?
- **Why it matters:** later reads show times "in the timezone of the week"; the web formats
  instants only in a zone from the server (ADR-020).
- **Recommended:** yes, as an IANA name on the new read only.
- **Answer:** "Yes, new read only (Recommended)"
- **Decision:** C1.

### Q4 [errors] — The code for a non-Monday and the bounds

- **Status:** answered
- **Question:** Which `fieldErrors` code does a valid date that is not a Monday get, and what is
  the upper bound?
- **Why it matters:** no DTO checks a Monday today; a `RangeError` from the domain would be `500`.
- **Recommended:** `400 validation_failed`, new code `monday` (`calendar_date` stays for a
  non-date); last accepted Monday `9999-12-20`; api-only rule, no ADR-004 vectors.
- **Answer:** "400 + code `monday` (Recommended)"
- **Decision:** C2.

### Q5 [response] — What the answer carries besides the week

- **Status:** answered
- **Question:** Should the read also name the current week's Monday beside the last plannable
  Monday?
- **Why it matters:** the web may not compute "today" or the range (ADR-014 Web, ADR-017).
- **Recommended:** yes: `weekStart`, `weekEnd`, `timeZone`, `kind`, `finalized`, `plannable`,
  `currentWeekStart`, `lastPlannableWeekStart`; a later week is `200` with `plannable: false`.
- **Answer:** "Full set (Recommended)"
- **Decision:** C3.

## Decisions

- C1 (Q3): the new read returns `timeZone` as an IANA name; `GET /weeks/of` and
  `GET /weeks/today` stay as they are.
- C2 (Q4): a value that is not a date → `400 validation_failed`, `fieldErrors.week` =
  `calendar_date`; a date that is not a Monday → `400 validation_failed`, `fieldErrors.week` =
  `monday` (new code); last accepted Monday `9999-12-20`. Api-only rule: no Zod mirror, no
  ADR-004 vector set.
- C3 (Q5): the response is `weekStart`, `weekEnd`, `timeZone`, `kind`
  (`current`/`past`/`future`), `finalized`, `plannable`, `currentWeekStart`,
  `lastPlannableWeekStart`; a week after the range is `200` with `plannable: false`.

- D-06-06 (Q1): (a) — a non-Monday opens its containing week via `GET /weeks/of`, a non-date
  the current week; this story's read refuses both with `400` (recorded in decisions.md).
- D-06-08 (Q2): `focus` owns the D40 range and exposes the planning-state read in
  `focus/presentation`; `weeks` adds only calendar operations (status, Monday + N weeks);
  `/weeks/today` and `/weeks/of` unchanged (recorded in decisions.md).

## Assumptions

- A1: `finalized` is `false` for every current and future week (only a past week can be
  finalized, BRD Glossary; context R4).

## Out of scope

- Any change to `GET /weeks/today` and `GET /weeks/of` (D-06-08, C1).
- What `/weekly-focus` shows for an invalid `?week=` (D-06-06, US-06-01-web).
- Refusing a plan write outside the range: the later plan-write stories call `focus`'s range
  check (D-06-08).
- Creating a week row: the read uses the unlocked `WeekStatus.finalizedOf` (context R5).

## Needs an ADR

- None (D-06-08 keeps the range out of `weeks`).

## Spec checklist

- Route in `focus/presentation` (name settled in SPECIFICATION, epic §12), `SessionGuard`,
  Workspace via `CallerWorkspace` (ADR-011); no ID in the request; OpenAPI response schema.
- Query DTO: `week` with `calendar_date` and the new `monday` constraint, bound `9999-12-20`;
  `400 validation_failed` shapes (C2, ADR-008).
- Response DTO fields of C3 and their derivation: kind by Monday compare (R2), range current +4
  inclusive (R3), finalized via `WeekStatus.finalizedOf` (R4).
- `weeks` contract additions (week status; Monday + N weeks) inside ADR-014 Ownership; Temporal
  only in `weeks/domain` (ADR-017); `focus` depends on `weeks/contracts` only.
- No week row created (R5); one read transaction.
- Tests: unit for the range and kind rules with a moved `Clock`; integration for finalized
  seeded via `finalized_at` and for a second `workspace_time_zones` row (D-06-02, AC-5);
  e2e for `400` codes, `401`, and Workspace isolation.

## Story changes

- AC-2 changed to: Given a `week` that is not a date, or a date that is not a Monday, when I ask
  for its planning state, then the request is refused with `400 validation_failed` and
  `fieldErrors.week` = `calendar_date` or `monday` respectively, and no week is created.
  _(epic §3; D-06-06; C2)_
- AC-3 changed to: Given the current week and the 4 weeks after it, then each is reported as
  open for planning, a later week (still `200`) and every past week as not open, and the answer
  names the current Monday and the last plannable Monday; the range moves with the current week.
  _(WF-AC-02, 27; BR-020 D40; D-06-08; C3)_
- Notes replaced by: `focus` owns the plannable range and the new read (D-06-08); `weeks` gives
  the week's identity, boundaries, timezone and finalized state through its contract and adds
  only calendar operations (ADR-014, ADR-017). `GET /weeks/today` and `GET /weeks/of` are
  unchanged. The web never computes a week, "today" or the plannable range (ADR-014 → Web).
