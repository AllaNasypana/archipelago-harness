---
artifact_type: clarification
story: US-02-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-28T17:45:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
---

# US-02-09-web — Clarification

## Questions

### Q1 [copy] — Text of the count line in en and uk

- **Status:** answered
- **Question:** Text of the count line in `en` and `uk`. The count is `0` throughout EPIC-02; the
  i18n layer has no plurals (web-patterns §10), and `uk` needs one/few/many forms. (a)
  `{count} goals` / `{count} цілей`; (b) `Goals: {count}` / `Цілі: {count}`; (c) real plural
  forms now (needs a plural-formatting ADR first).
- **Why it matters:** the message key and its shape, the en/uk test vectors, and whether EPIC-03
  must revisit the string; (c) stops the story until an ADR is accepted.
- **Recommended:** (b) — correct for every count, matches the column header, no ADR, survives
  EPIC-03 unchanged.
- **Answer:** "Goals: {count} (Recommended)"
- **Decision:** One key with `{count}`: en `Goals: {count}`, uk `Цілі: {count}`; no plural forms.

### Q2 [states] — Skeleton count-line bar below sm

- **Status:** answered
- **Question:** Below `sm`, does each skeleton row also get a short second bar under the name bar
  (mirroring the count line), or only lose its Goals cell?
- **Why it matters:** AC-3 requires the skeleton to follow the table's columns; a second bar keeps
  the loaded row height, so the swap from skeleton to rows does not jump.
- **Recommended:** yes — one small `.skeleton` bar under the name bar, shown only below `sm`; the
  Goals skeleton cell hidden below `sm` like the table's.
- **Answer:** "Yes, add a bar (Recommended)"
- **Decision:** Below `sm` each skeleton row has a small `.skeleton` bar under the name bar and no
  Goals cell; from `sm` the skeleton is unchanged.

## Decisions

- C1 (Q1): Count line copy is the plural-free label form `Goals: {count}` / `Цілі: {count}`
  (one new message key, filled via `formatMessage`); EPIC-03 can keep it with real counts.
- C2 (Q2): Below `sm` the loading skeleton hides the Goals cell and adds one small bar under the
  name bar; from `sm` it is unchanged.

## Assumptions

- None.

## Out of scope

- Plural formatting (web-patterns §10, not decided); real Goal counts (EPIC-03, PRJ-AC-012).
- Any BFF, query, api or route change; row-action breakpoints (unchanged).
- Automated 360 px layout test (no Playwright yet; manual check at HUMAN_ACCEPTANCE, R8).

## Needs an ADR

- None.

## Spec checklist

- Components changed: `ProjectTable`, `ProjectTableFrame`, `ProjectTableFallback`; which
  elements are hidden/shown at `sm` (Goals `th`, Goals `td`, count line, skeleton bar).
- Count line placement in the Name cell: after the name/badge line, outside the `Link`, as text.
- Message key name, `en` / `uk` values (C1) and `messages.spec.ts` parity.
- UI states: Active, Archived, All (Archived badge), Loading skeleton; empty/error unchanged.
- Accessibility: Link accessible name stays the Project name; count read within the row.
- Tests: role/name queries plus class assertions for the breakpoint (R7); en and uk copy.
- Manual check: 360 px, all filters + loading, long names, `en` + `uk`, no horizontal scroll (R8).

## Story changes

- AC-1: example "0 goals" → "Goals: 0" (`Цілі: 0` in uk).
- AC-3: add "below 640 px each skeleton row shows a small bar under the name bar in place of the
  Goals cell".
- AC-5: "the count line is `Goals: {count}` in `en` and `Цілі: {count}` in `uk`".
- UI line: "copy settled at CLARIFICATION" → "copy: `Goals: {count}` / `Цілі: {count}` (C1)".
- Candidate question C1: marked answered by clarification Q1.
