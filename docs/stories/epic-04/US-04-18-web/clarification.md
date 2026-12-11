---
artifact_type: clarification
story: US-04-18-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-10T21:50:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
---

# US-04-18-web — Clarification

## Questions

### Q1 [acceptance] — Warning on opening when the stored values already exceed 24 h

- **Status:** answered
- **Question:** When the dialog opens with the stored values and the day's other entries plus the
  stored Duration already exceed 24 hours, is the warning shown at once, before anything is
  changed?
- **Why it matters:** AC-1 and CON-AC-09 count "the entry with its new values", and the design
  shows the warning "as soon as the Date and the Duration give more than 24 hours", so the
  prefilled values would show it on opening. AC-2's "the entry's stored values alone never raise
  it" can be read as "never on opening". Decides an AC and its tests.
- **Recommended:** Show it on opening. AC-2's last clause means the stored row is never added on
  top of the entered values (`excludeId`), so lowering the Duration never warns falsely.
- **Answer:** "Show on open (Recommended)"
- **Decision:** The warning is computed from the dialog's current Date and Duration from the moment
  it opens, prefilled values included; the stored row is never counted on top of them.

### Q2 [bff] — How `excludeId` reaches NestJS

- **Status:** answered
- **Question:** How does `excludeId` reach NestJS?
- **Why it matters:** The browser request, the BFF route and the server adapter all drop it today,
  and existing tests assert that. The plan must know which files and tests change.
- **Recommended:** An optional fifth key on the existing `GET /api/contributions/total`, the adapter
  and the browser request: accepted only as a UUID, lower-cased (ADR-005), dropped when malformed,
  never part of the list page's URL filters; a NestJS `400` on `excludeId` stays `unexpected` (no
  warning). The existing tests change to the new rule.
- **Answer:** "5th key on existing route (Recommended)"
- **Decision:** `excludeId` is an optional fifth query key of BFF `GET /api/contributions/total`,
  the server adapter and the browser request: UUID only, lower-cased, dropped when malformed, not
  a list-page URL filter (`contributionFiltersSchema` keeps four keys); a NestJS `400` on it is
  `unexpected` → no warning. The six listed tests are changed to this rule.

### Q3 [states] — Locked and stale-reload states

- **Status:** answered
- **Question:** Is the warning hidden while the dialog is locked, and recomputed after a
  `stale_write` reload from the reloaded values?
- **Why it matters:** The cross-week line is hidden when locked; the warning has no rule yet.
- **Recommended:** Hidden while locked; after a stale reload, computed from the reloaded Date and
  Duration with the same `excludeId`.
- **Answer:** "Hide locked, recompute (Recommended)"
- **Decision:** No warning while the dialog is locked (no longer editable); after a `stale_write`
  reload it is computed from the reloaded Date and Duration with the same `excludeId`.

## Decisions

- C1 (Q1): Warning shown on opening when the prefilled values already exceed 24 h; AC-2's last
  clause reworded to "the stored copy is never counted on top of the entered values".
- C2 (Q2): `excludeId` as an optional fifth key on the existing BFF total route, adapter and
  browser request; not a list-page filter.
- C3 (Q3): Hidden while locked; recomputed after a stale reload.

## Assumptions

- None.

## Out of scope

- Any change to the Add dialog's warning, its text, or the list page's range total.
- A separate BFF route for the dialog's day total.
- New `en`/`uk` strings (the Add sentence is reused).

## Needs an ADR

- None.

## Spec checklist

- Edit form hook: `dayTotalWarning` from current Date/Duration with `excludeId` = the entry's id
  (the reloaded row's id after a stale reload); `null` while locked.
- Query options: Edit's day-total key separate from Add's, still under `['contributions']` so a
  save invalidates it; never redirects.
- BFF route, server adapter, browser request: `excludeId` accepted as UUID, lower-cased, dropped
  when malformed; `400` on it → `unexpected`; `contributionFiltersSchema` unchanged.
- UI states: opening over 24 h, change to ≤ 24 h removes it, invalid/empty Duration, unreadable
  total / session ended, locked, stale reload, save failed (warning before banner).
- Existing tests to change: the six listed in context.md → Existing code.
- `types.ts` doc comment on `ContributionFormState` updated.
- `en`/`uk`: reuse `contributions.form.dayTotalOver`.

## Story changes

- AC-1: "as soon as the values are entered" → "as soon as the dialog opens with, or the user
  enters, such values".
- AC-2 last clause: "the entry's stored values alone never raise it" → "the entry's stored values
  are never counted on top of the entered ones".
- AC-4 added: Given the dialog is locked (entry no longer editable), then no warning is shown;
  after a `stale_write` reload the warning follows the reloaded Date and Duration.
- Notes: `excludeId` travels as an optional key of the BFF `GET /api/contributions/total`.
