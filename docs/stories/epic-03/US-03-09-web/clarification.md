---
artifact_type: clarification
story: US-03-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-04T09:06:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-09-web/story.md, version: 2 }
---

# US-03-09-web — Clarification

## Questions

### Q1 [states] — Empty list with a failed counts read

- **Status:** answered
- **Question:** The Projects read succeeds with no Projects (Empty state) but the counts read
  fails. Empty state, or Error state?
- **Why it matters:** AC-3 says "rather than wrong counts"; with no rows there is no count to be
  wrong. It decides whether the gate awaits the counts before branching on `[]`, and one gate
  test.
- **Recommended:** Empty state — with no rows nothing would be wrong.
- **Answer:** "Empty state (Recommended)"
- **Decision:** C1 — an empty Projects list shows the Empty state whatever the counts read
  returned; the Error state for a failed counts read applies only when there are rows to show.

### Q2 [terminology] — `formatPlural` argument order

- **Status:** answered
- **Question:** Keep ADR-020's `formatPlural(messages, count, locale)` or align with the siblings
  as `formatPlural(locale, messages, count)`?
- **Why it matters:** the first plural sets the signature later count messages copy; the pattern
  10 Promote records it.
- **Recommended:** align with the siblings (`locale` first); the ADR marks the signature as a
  vetoable detail.
- **Answer:** "Locale first (Recommended)"
- **Decision:** D-03-31 — `formatPlural(locale, messages, count)`; ADR-020 unchanged.

## Decisions

- C1 (Q1): Empty Projects list → Empty state, even when the counts read fails; a failed counts
  read with rows → the list's Error state with Try again, never `0` or a partial table.
- D-03-31 (Q2): `formatPlural(locale, messages, count)` — recorded in the epic's decisions.md.

## Assumptions

- None beyond the repository answers R1–R13 in `context.md`, which the human did not veto.

## Out of scope

- Regenerating `packages/api-client` (R2: types already committed by 441aca8).
- Any change to the `projects` endpoints or to `ProjectListCreateAction` (R3).
- Rewriting other count texts that avoid a plural on purpose (ADR-020 "Existing strings stay").

## Needs an ADR

- None.

## Spec checklist

- Server-only `lib/api` adapter for `GET /api/v1/goals/counts`: expected `401 session_invalid` /
  `session_expired`, shape check, timeout, never throws (model: `list-projects.ts`).
- Cached `require…` twin in `features/projects`, `redirectIfSessionEnded` on session codes.
- `ProjectListGate` join by `projectId`, absent = `0`, unknown `projectId` ignored; branch order:
  Projects failure → Error; `[]` → Empty (C1); counts failure → Error; else table. Parallel reads
  allowed (R12).
- `ProjectTable`: column number through a new integer style; mobile line through `formatPlural`;
  classes, `th scope="row"`, `hidden sm:table-cell`, `data-table-meta sm:hidden` unchanged (AC-4).
- `features/i18n`: `formatPlural(locale, messages, count)` (D-03-31) with `Intl.PluralRules` and
  the locale tag; integer number style; plural-aware `merge` in `resolveMessages` (keeps `uk`
  `few`/`many`); types accept the `uk` category set; parity test checks each locale has exactly
  its CLDR categories for plural objects, strict parity elsewhere.
- Copy: `projects.list.goalsCount` en `{one,other}`, uk `{one,few,many,other}` (R7); vectors
  0, 1, 2, 5, 11, 21, 22 in both locales.
- Tests: pure functions, adapter with mocked `fetch`, gate states (incl. C1), table by role;
  `project-table.spec.tsx` updated for the copy change.
- Promote at acceptance: pattern `10-localization.md` — plural message shape, `formatPlural`
  signature, category parity (R10).

## Story changes

- AC-3 changed to: Given the Projects List has Projects and the Goals counts cannot be read, then
  the list shows its Error state with Try again rather than wrong counts; with no Projects it shows
  its Empty state. _(EPIC-02 PRJ-AC-015, C1)_
- Notes: `formatPlural(locale, messages, count)` (D-03-31); `epic_refs` gains `PRJ-AC-015`,
  `D-03-31`.
