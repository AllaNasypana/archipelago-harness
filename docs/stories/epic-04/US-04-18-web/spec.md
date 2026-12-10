---
artifact_type: specification
story: US-04-18-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T21:39:03Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-04/US-04-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-18-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-18-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-18-web — Warn when an edit makes a day's total exceed 24 hours

## Summary

The Edit Contribution dialog shows the day-total warning of Add (US-04-10-web) when the chosen
Date's other entries plus the entered Duration exceed 24 hours. The day's total is read with the
edited entry left out (`excludeId`, US-04-06-api AC-2), which now travels through the browser
request, the BFF `GET /api/contributions/total` and its server adapter. The warning never blocks
Save; an unreadable total or a locked dialog shows none (CON-AC-09, BR-012, D-04-13, D-04-28).

## Acceptance criteria

- **AC-1** Given the Edit dialog, when the current Date and a valid Duration (1–1440 min) plus that
  Date's total read with `excludeId` = the entry's id exceed 1440 minutes, then the Add warning
  (`contributions.form.dayTotalOver`, warning icon, polite `role="status"`) appears above the
  actions without a submit — on opening with the prefilled values as well as after the user
  changes Date, Hours or Minutes. _(CON-AC-09, BR-012, FR-022, epic §6 Create dialog daily
  aggregate, epic §2 Duration UI total, D-04-13, D-04-28; C1)_
- **AC-2** Given the warning is shown, then Save stays enabled and saves as built (US-04-07-web);
  changing Date or Duration so that the sum is 1440 minutes or less, or making the Duration empty
  or invalid, removes it. The entry's stored Duration is never added on top of the entered one:
  the day's total is always read with `excludeId`, also when the Date moves to another day.
  _(CON-AC-09, epic §12 QA, D-04-13, D-04-28; C1)_
- **AC-3** Given the day's total read is loading, fails (`5xx`, timeout, network, a malformed
  body, a `400`), or answers `401 session_*`, then no warning is shown, no redirect happens and
  Save is unaffected. _(epic §2 "do not block saving", D-04-28, pattern 07)_
- **AC-4** Given the dialog is locked (no longer editable), then no warning is shown. Given a
  `409 stale_write` reload, then the warning follows the reloaded Date and Duration, still read
  with the entry's id as `excludeId`. _(design README → EPIC-04 → Edit; C3)_
- **AC-5** Given a save fails with an unexpected error while the warning is shown, then both are
  shown above the actions, the warning first, then the save-failed banner. _(D-04-28, D-04-27)_
- **AC-6** Given BFF `GET /api/contributions/total?…&excludeId=<v>`, then a UUID `v` is forwarded
  to NestJS lower-cased (ADR-005) next to the four filters; a malformed `v` is dropped and the
  read goes on without it; the browser request sends `excludeId` only when given; the list page's
  URL filters and its range total never carry it (`contributionFiltersSchema` keeps four keys); a
  NestJS `400` on `excludeId` stays `unexpected`. _(C2, US-04-06-api AC-2, pattern 04, pattern 07)_

## Out of scope

- The Add dialog's warning, its text and its query key; the list page's range total (clarification
  → Out of scope). Add keeps reading without `excludeId`.
- A separate BFF route for the dialog's day total (C2).
- New `en`/`uk` strings: `contributions.form.dayTotalOver` is reused (R7, BR-032).
- FR-024 (Goal locked, cross-week move), FR-050 (Unsaved Changes), FR-051 (Enter), NFR-005 dialog
  focus, CON-AC-23 / epic §6 Edit prefill / epic §2 Duration UI Edit, epic §6 cross-week/failure: built by US-04-07-web and US-04-13-web;
  this story does not change their behavior. The warning adds no focusable control.
- FR-049: the warning is an inline status, not a notification (R8); nothing to change.
- NFR-006 (320 px) and NFR-007: the shared `ContributionFormView` and `DayTotalWarning` markup is
  unchanged; no new layout.
- ADR-014: the BFF and browser send local dates only; no week math here. ADR-020: the date and
  duration in the sentence are formatted by the existing `formatCalendarDate` / `formatDuration`.
- Any api change: US-04-06-api already accepts `excludeId`; the generated client has
  `GetContributionTotalData.query.excludeId` (no regeneration).

## Design — web

| Section       | Content                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Route         | No new UI route. Existing Route Handler `app/api/contributions/total/route.ts` (`GET`, reads `request.nextUrl.searchParams`; `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`) gains `excludeId`. Still a `GET`: no `withSameOrigin`, never ends the session or writes a cookie (pattern 07, pattern 11).                                                                                                                                             |
| Components    | No component change: `ContributionFormView` already renders `DayTotalWarning` when `state.dayTotalWarning !== undefined`, before `CrossWeekLine` and the banners (R6).                                                                                                                                                                                                                                                                                                                           |
| Hooks         | `useDayTotalWarning(date, hours, minutes, excludeId?)`: passes `excludeId` to the query options; Add's call unchanged. `useEditContributionForm`: calls `useDayTotalWarning(date, hours, minutes, reload.current.id)` unconditionally (Rules of React) and returns `dayTotalWarning: isLocked ? null : <that value>`; no `useMemo` (pattern 01).                                                                                                                                                 |
| Utils         | `contributionDayTotalQueryOptions(date, excludeId?)`: with `excludeId` the key is a different key from Add's for the same Date (Add's cached total counts the edited entry), still under `CONTRIBUTION_DAY_TOTAL_QUERY_KEY` so the save's `invalidateQueries(CONTRIBUTIONS_QUERY_KEY)` refreshes it (R5); Add's key stays `[…DAY_TOTAL, date]`; `enabled: date !== ''`; `redirectIfEnded` answers `false`. `exceededDayTotal`, `toDurationMinutes`, `contributionFilterParams` unchanged.        |
| Requests      | `getContributionTotal(filters, redirectIfEnded)`: `filters` widens to `ContributionFilters & { excludeId?: string }`; the query is `contributionFilterParams(filters)` (four keys, unchanged) plus `excludeId` appended last when present.                                                                                                                                                                                                                                                       |
| Schemas       | New `contributionTotalQuerySchema` = `contributionFiltersSchema` extended with `excludeId: id.optional().catch(undefined)` (UUID, lower-cased, malformed dropped), in `schemas/contribution-filters-schema.ts` beside it and exported through `server.ts`. `contributionFiltersSchema` and `ContributionFilters` unchanged (pattern 04).                                                                                                                                                         |
| BFF and data  | Route: parses `contributionTotalQuerySchema`; `isDateRangeOrdered` → `400 date_range_order` as today; passes `excludeId` to the adapter. Adapter `lib/api/get-contribution-total.ts`: `ContributionTotalQuery` gains `excludeId?: string`; sent after the four filters when defined; `apiFailure` keeps `fields` = the four filters, so a `400` with `fieldErrors.excludeId` only → `unexpected` (C2). Error display: every failure of this read → no warning (AC-3); none is shown to the user. |
| Types         | `types.ts`: `ContributionFormState.dayTotalWarning` doc comment: Add and Edit both supply it (`null` hides it, Edit gives `null` while locked); `undefined` no longer happens in either dialog.                                                                                                                                                                                                                                                                                                  |
| UI states     | Loading / failed / session ended / empty Date / empty or invalid Duration / sum ≤ 1440 → nothing. Sum > 1440 → warning. Locked → nothing. Stale reload → recomputed from the reset values. Save failed → warning then banner. Pending save → warning stays, Save disabled as built.                                                                                                                                                                                                              |
| Design        | Mockup 10 state Default (its note: the daily total warning is that of Add); mockup 06 state 09 "Daily total over 24 h" for the warning itself; design README → EPIC-04 → Daily total over 24 h, Edit. No new token or class.                                                                                                                                                                                                                                                                     |
| Strings       | None new. Reused: `contributions.form.dayTotalOver` (`en` + `uk`).                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Accessibility | Polite `role="status"`, always mounted inside the view as in Add, so the text is announced when it appears; not color alone (icon + sentence); no focus move, no new Tab stop.                                                                                                                                                                                                                                                                                                                   |

### Existing tests changed by this story

| Test (`apps/web/src/`)                                                    | New expectation                                                                                     |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `features/contributions/components/edit-contribution-dialog.spec.tsx:149` | Edit reads the day total with `excludeId` and shows the warning when over 24 h (AC-1)               |
| `features/contributions/hooks/use-edit-contribution-form.spec.tsx:206`    | a day-total read with `excludeId` happens; the save still goes through (AC-2)                       |
| `app/api/contributions/total/route.spec.ts:82`                            | a UUID `excludeId` is forwarded lower-cased; `limit`, `cursor`, unknown keys still dropped (AC-6)   |
| `lib/api/get-contribution-total.spec.ts:42`                               | sends `excludeId` when given, never `limit`/`cursor` (AC-6)                                         |
| `lib/api/get-contribution-total.spec.ts:137`                              | expectation kept: a `400` on `excludeId` stays `unexpected` (C2); only its title/AC refs may change |
| `features/contributions/requests/get-contribution-total.spec.ts:46`       | sends `excludeId` when given, after the four filters; never when absent (AC-6)                      |

`features/contributions/components/contribution-range-total.spec.tsx:154` stays as is.

### Tests (for the plan's matrix; ADR-001 Decision 2)

- Unit: `contributionTotalQuerySchema` (UUID kept and lower-cased, malformed dropped, four filters
  as before); `contributionDayTotalQueryOptions` (Edit key differs from Add's, both under the
  day-total prefix, `excludeId` passed to the request).
- Hook (`renderHook`): `useDayTotalWarning` with `excludeId`; `useEditContributionForm` → AC-1 to
  AC-4 (opening over 24 h, change to ≤ 24 h, invalid Duration, failed/`401` read without redirect,
  locked → `null`, stale reload recomputes with the same `excludeId`).
- Component: `edit-contribution-dialog.spec.tsx` → warning by role `status` on opening, Save
  enabled and saving, AC-5 order (warning before the save-failed banner).
- BFF: route and adapter for AC-6.

## Open points

- The exact Edit key shape (e.g. `[…DAY_TOTAL, date, excludeId]`) is the plan's choice within
  the rule above.
- Whether the Edit hook skips the read while locked or only hides it is the plan's choice; AC-4
  only fixes what is shown.
