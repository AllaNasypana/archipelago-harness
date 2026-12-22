---
artifact_type: specification
story: US-06-20-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T11:34:02Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
feedback:
  - { at: 2026-12-20T11:33:33Z, from: HUMAN_SPEC_APPROVAL, comment: "F1: accept text-warning-text, list the comment and §9 updates" }
---

# US-06-20-web — Show why a plan needs a review

## Summary

The read-only confirmed plan on the Plan tab of `/weekly-focus`, and the History snapshot of a
version, render the api's Needs Review as it now comes: the badge from `needsReview`, one line
per reason under the table when the inactive-Goals reason is present, and a highlighted row with a
labelled icon for each Goal with `causesNeedsReview`. The web derives no reason and no cause; the
old web-derived inactive hint goes (BR-019 D44, FR-028, WF-AC-09, 10, 41…43, C1…C5).

## Acceptance criteria

"Inactive line" = the C5 text "Some goals are no longer active…"; "unallocated line" = the C5 text
"{percent} of your attention is not allocated."; "highlighted" = the row has `bg-warning-soft`
and its row header holds the `TriangleAlert` icon labelled "Needs review" (C3).

- **AC-1** Given the Plan tab of a plan whose read has `needsReview: true` and
  `needsReviewReasons: ['inactive_goals']` (total 100), then the Needs Review badge stands beside
  the version badge, exactly one inactive line is under the table, no unallocated line and no
  "Not allocated" in the Total row are shown, each Goal row with `causesNeedsReview: true` is
  highlighted and keeps its state badge, and every other row is not highlighted.
  _(WF-AC-41, BR-019 D44, FR-028, NFR-005, README EPIC-06 Needs Review, C3)_
- **AC-2** Given reasons `['unallocated', 'inactive_goals']`, then two lines are under the
  table, the unallocated line (with `unallocated` as a percent) first and the inactive line
  second, and the Total row keeps "Not allocated: N%". Given only `['unallocated']`, then the
  view is as today: badge, "Not allocated: N%" in the Total row, no line under the table.
  _(WF-AC-09, WF-AC-10, WF-AC-41, C2, C5)_
- **AC-3** Given a Goal with `completed: true` and `causesNeedsReview: false` (completed in the
  plan's own week), then its row shows only its Completed badge, is not highlighted, and no
  inactive line is shown for it. _(WF-AC-42, BR-019 D44, D-06-30, README Needs Review)_
- **AC-4** Given a read with `needsReviewReasons` without `'inactive_goals'` and every
  `causesNeedsReview: false` — also when Goals are archived, Completed or of an archived Project
  (a past week; a Goal removed, restored or reopened) — then no inactive line and no highlight are
  shown, and the old line "A goal of this plan is no longer active…" is shown on no plan. The
  badge, the lines and the highlights follow only `needsReview`, `needsReviewReasons` and
  `causesNeedsReview`; the Total row's "Not allocated" follows `unallocated > 0`, never
  `needsReview`. _(WF-AC-41, WF-AC-43, BR-019 D44, ADR-014, C1, R1, R2)_
- **AC-5** Given History and a version item whose fields mark inactive Goals (the api sends them
  only on the `current` item), when its snapshot is opened, then the snapshot shows the same
  lines and highlights from that item's own fields; the list row keeps only its Needs Review badge
  (no line, no highlight); an item with reasons without `'inactive_goals'` (an earlier version)
  shows neither. _(WF-AC-41, US-06-10-web Q1, C4)_
- **AC-6** Given a plan read, carry-forward, confirm `201`, save `200` or versions body whose
  `needsReviewReasons` is missing, not an array or holds a value other than `'unallocated'` /
  `'inactive_goals'`, or whose Goal lacks a boolean `causesNeedsReview`, then the reader answers
  `unexpected` as for any other bad field (the Plan or History tab shows its Load error).
  _(R4, US-06-20-api AC-5, Response DTO)_

## Out of scope

- Edit mode (US-06-07-web): `PlanForm`, `planRowsOf` retained warnings and Save are unchanged (R5,
  BR-022, story Notes); its closed `view` slot is `WeeklyPlanView` and so gets AC-1…AC-4.
- The plan form status line (`plan-status-line.tsx`, `focus.plan.editForm.status.*`): it judges the
  draft total, not the read; unchanged.
- Comparison tab: `ComparisonTable` reuses `PlanGoalCell` without the new prop; unchanged.
- Any web-side week, timezone or completion logic (ADR-014 web, D-06-30 decided by the api).
- The History list row: badge only (C4). Mockup drift (`weekly-focus.js` badge from `total < 100`,
  old hint): README → Needs Review wins (context Drift); the mockup is not edited.
- Sources met by existing code, not changed: NFR-005 Tables and README Tables (semantic table,
  `th scope="row"`), README History (list, disclosure), D-06-03 (live state badges), NFR-007
  (orange is not an error color: the highlight is a warning tone, no `destructive`), BR-032 (both
  locales below), NFR-006 / README Mobile (below, Accessibility).

## Design — web

### Route

No new route, segment, file convention or Next.js API: `/[locale]/(protected)/weekly-focus`,
Plan and History tabs as in US-06-19-web / US-06-03-web / US-06-10-web; all changed components are
Server Components except `VersionHistory` (`'use client'`, unchanged, renders the server-built
snapshot). So no `node_modules/next/dist/docs` guide applies.

### Components (`features/focus/components/week-tab-gate/`, file roles §8)

| File | Change |
| --- | --- |
| `plan-table.tsx` (`PlanTable`) | `plan` Pick gains `needsReviewReasons`; `isSnapshot` prop removed; Total "Not allocated" when `plan.unallocated > 0` (R2); a row with `goal.causesNeedsReview` gets `bg-warning-soft hover:bg-warning-soft` via `cn()` and passes `needsReviewLabel` to `PlanGoalCell`; renders `PlanReviewLines` after the card (fragment) |
| `plan-review-lines.tsx` (new, flat: one importer) | `PlanReviewLines({ reasons, unallocated, locale })`: nothing unless `reasons` includes `'inactive_goals'`; else one `p.hint-line` per reason in the array order the api gives (`unallocated` then `inactive_goals`), each with `TriangleAlert` `aria-hidden` `mt-0.5 size-4 shrink-0 text-warning` (as today's hint, text names it) |
| `plan-goal-cell.tsx` | optional `needsReviewLabel?: string`; when given, after the state badge inside `.data-table-tags`: `TriangleAlert` `aria-hidden` `size-4 shrink-0 text-warning-text` + `<span className="sr-only">{needsReviewLabel}</span>`; the row header's name then includes "Needs review" |
| `weekly-plan-view.tsx` | the `inactiveHint` line, `planGoalState` and `TriangleAlert` imports removed; doc comment "confirmation time and table" |
| `history-body.tsx` | stops passing `isSnapshot` |
| `plan-version-badges.tsx` | doc comment only: "Needs Review when the api marks the plan" (no longer "total below 100") |
| `src/styles/theme.css` | comments only (F1): the header line and the `--warning-text` line no longer say "badge-only" / "badge text only": `--warning-text` is badge text and a non-decorative warning icon on `--warning-soft`; `--warning` stays the fill and icon orange elsewhere. No value changes |
| `src/styles/theme.spec.ts` | the comment "Badge-only warning text" above the `warning-text` / `warning-soft` pair names the icon use too; no expectation changes |
| `version-history.tsx`, `needs-review-badge.tsx`, `index.tsx` | unchanged (badge already from `needsReview`) |

No hook, no util, no state: pure rendering of read fields (§1: no memoisation).

### Form

None (read-only views).

### UI states

| State (read fields) | Badge | Total row | Lines under the table | Rows |
| --- | --- | --- | --- | --- |
| reasons `[]` | none | no Not allocated | none | none highlighted; state badges as given |
| `['unallocated']` | Needs Review | Not allocated: N% | none | none highlighted |
| `['inactive_goals']`, total 100 | Needs Review | no Not allocated | inactive line | causes highlighted |
| `['unallocated','inactive_goals']` | Needs Review | Not allocated: N% | unallocated line, inactive line | causes highlighted |
| Goal completed in its week (`causesNeedsReview: false`) | per reasons | per total | none for it | Completed badge, no highlight |
| Past week / earlier History version (api: total only) | per total | per total | none | none highlighted |
| History Current item snapshot | list row: badge only | snapshot as rows above | snapshot as rows above | snapshot as rows above |

Loading, empty, no-plan and Load error states are unchanged (`requireWeeklyPlan`,
`requirePlanHistory`, `WeekLoadError`); AC-6 routes a bad body there.

### Design

- Mockup `08-plan-confirmed.html` states **08 Needs Review** (badge beside the version badge,
  Not allocated in the Total row) and **08 Confirmed · goal later completed** (Completed badge
  only); `11-history-comparison.html` **11 Read-only Snapshot**. README → EPIC-06 Confirmed view,
  Needs Review applied over the drawing (Drift).
- Row highlight: `bg-warning-soft` (as the plan form's refused rows, mockup `formRow`), kept on
  hover over `.data-table-row`'s `hover:bg-muted`.
- Reason lines: `.hint-line` (§9), as the removed inactive hint.
- Token use, new: the row icon takes `text-warning-text`, not `text-warning`. The icon is the
  non-color cue (NFR-005), so WCAG 1.4.11 needs 3:1 on `--warning-soft`: `--warning` gives
  2.97:1 (the decorative exemption in `theme.spec.ts` does not apply), `--warning-text` 4.67:1,
  a pair `theme.spec.ts` already asserts. No new token or class; the stale "badge-only" comments in
  `theme.css` / `theme.spec.ts` are updated (Components, F1).
- App shell unchanged (`general/`, BRD D17).

### Strings (`features/i18n/messages/en.json`, `uk.json`, under `focus.plan`)

| Key | en | uk |
| --- | --- | --- |
| `reviewReasons.unallocated` | {percent} of your attention is not allocated. | {percent} уваги не розподілено. |
| `reviewReasons.inactiveGoals` | Some goals are no longer active. Edit the plan to remove them, or restore or reopen them. | Деякі цілі більше не активні. Відредагуйте план, щоб вилучити їх, або відновіть чи знову відкрийте їх. |
| `rowNeedsReview` | Needs review | Потребує перегляду |
| `inactiveHint` | removed (C1; its only reader is `weekly-plan-view.tsx`) | removed |

`{percent}` is `formatPercent(locale, unallocated)` through `formatMessage` (ADR-020).
`rowNeedsReview` is its own key: the badge's `focus.plan.needsReview` is "Needs Review".

### BFF and data

No BFF route, no new api call (R7). Readers in `lib/api` (`server-only`):

| File | Change |
| --- | --- |
| `get-weekly-plan.ts` | `export type NeedsReviewReason = WeeklyPlanVersionResponseDto['needsReviewReasons'][number]` (generated client, R3); `PlanGoal` + `causesNeedsReview: boolean`; `PlanVersion` + `needsReviewReasons: NeedsReviewReason[]`; `toGoal` requires a boolean `causesNeedsReview`; new exported `toReasons(value: unknown): NeedsReviewReason[] \| null` (array, each member one of the two literals; no order or duplicate check); `toPlan` requires it |
| `list-weekly-plan-versions.ts` | `PlanHistoryItem` + `needsReviewReasons`; `toItem` uses `toReasons` |

`toGoal` and `toRead` are shared, so the stricter shape also binds `get-carry-forward.ts`,
`confirm-weekly-plan.ts` and `save-weekly-plan.ts`; the api sends both fields on all five routes
(US-06-20-api AC-5), so no valid answer is refused. Failures map as today (`unexpectedFailure`).
No session effect.

### Accessibility

- Highlight is not color alone: the icon with its visually hidden label in the row header
  (`th scope="row"`) names it; the state badge stays (NFR-005, C3). No new focusable element.
- Reason lines are static text (server-rendered), no live region; their icons are `aria-hidden`.
- 320 px: `.data-table-tags` and `.hint-line` wrap; no new column (NFR-006, README Mobile).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1 (en, uk) | component (`PlanTable`) | reasons `['inactive_goals']`, total 100: the inactive line once; no unallocated line, no "Not allocated"; the causing row `toHaveClass('bg-warning-soft')`, its rowheader's name contains "Needs review" / "Потребує перегляду" and its state badge; another row neither |
| AC-1 badge | component (`index.spec.tsx` gate) | a read with `needsReview: true`, `['inactive_goals']`, total 100: "Needs Review" visible, inactive line visible, no "Not allocated" |
| AC-1 icon | component (`PlanGoalCell`) | with `needsReviewLabel`: the svg `aria-hidden`, the label `sr-only` inside the row header, after the state badge; without it: no icon (Comparison unaffected) |
| AC-2 both (en, uk) | component (`PlanTable`) | two lines in this order: "{percent} of your attention is not allocated." with the formatted `unallocated`, then the inactive line; "Not allocated: N%" in the Total row |
| AC-2 only unallocated | component (`PlanTable`) | `['unallocated']`: "Not allocated: N%" in the Total row, neither line |
| AC-3 | component (`PlanTable`) | Completed Goal, `causesNeedsReview: false`, reasons `[]`: Completed badge, no highlight, no icon, no line |
| AC-4 (en, uk) | component (`WeeklyPlanView`) | archived + Completed rows with `causesNeedsReview: false`, reasons `[]`: neither the old hint (en/uk text) nor the inactive line; state badges shown |
| AC-4 Not allocated | component (`PlanTable`) | `unallocated: 5`, `needsReview: false` → "Not allocated: 5%"; `unallocated: 0`, `needsReview: true` → none |
| AC-5 | component (`VersionHistory` with `HistoryBody`-built rows) | open the Current item (reasons `['inactive_goals']`, a cause): the snapshot shows the inactive line and the highlighted row; the list row has the badge, no line, no highlight; open an item with `['unallocated']`: no inactive line, no highlight |
| AC-6 | unit (`get-weekly-plan.spec.ts`, `list-weekly-plan-versions.spec.ts`) | missing / non-array / `['not_fully_allocated']` reasons and a missing or string `causesNeedsReview` → `unexpected`; a valid body maps both fields through |
| AC-6 shared readers | unit (`get-carry-forward.spec.ts`) | "maps one plan exactly like the plan read does" maps both fields |
| Strings | unit (`features/i18n/utils/messages.spec.ts` parity) | the three keys in both files; `inactiveHint` in neither |

Existing expectations that change (spec-backed, never loosened):

- `plan-table.spec.tsx` "shows no "Not allocated" when needsReview is false even with an
  unallocated figure (AC-2)" inverts (R2, AC-4); "shows "Not allocated" in the Total row only when
  needsReview, in %s (AC-2)" is retitled to follow `unallocated`; the "PlanTable as a snapshot"
  cases drop the removed `isSnapshot` prop.
- `weekly-plan-view.spec.tsx` "shows one warning line under the table when a row has a badge, in
  %s (AC-3)" and "shows no warning line when no row has a badge (AC-3)" become the AC-4 row (C1).
- `get-weekly-plan.spec.ts` "returns the plan with the fields the card uses only (AC-1)",
  `list-weekly-plan-versions.spec.ts` "returns the zone and the items in the order given, with the
  fields the tab uses only (AC-1, AC-2)" (its `not.toMatch(/needsReviewReasons|causesNeedsReview/)`)
  and `toHistory` "maps a valid body and drops the extra fields of the api": the mapped shape now
  keeps both fields; the fixture literal `'not_fully_allocated'` becomes a real enum value.
- Api bodies in `get-weekly-plan.spec.ts`, `get-carry-forward.spec.ts`,
  `confirm-weekly-plan.spec.ts`, `save-weekly-plan.spec.ts` and
  `app/api/focus/plans/[week]/route.int-spec.ts` gain both fields (the strict reader needs them).
- `version-history.spec.tsx` `rowsOf` drops `isSnapshot`.
- Fixtures `test/fixtures/weekly-plan.ts`: `planGoal` default `causesNeedsReview: false`,
  `planVersion` default `needsReviewReasons: []`, `planHistoryItem` takes it from `planVersion`.

## Open points

- Promotion at HUMAN_ACCEPTANCE (F1): web-patterns §9 (`09-styles.md`, the warning-token line)
  gains "a non-decorative warning icon on `--warning-soft` (a row cue) uses `--warning-text`; `--warning`
  stays the icon orange elsewhere", and the row-highlight pattern: a table row the api marks takes
  `bg-warning-soft hover:bg-warning-soft` plus a `TriangleAlert` with an `sr-only` label in its row
  header (US-06-20-web).
- F5 of US-06-20-api (a 100% plan with an inactive Goal showing "Not allocated 0%") is closed by AC-1
  and AC-4; EPIC_REVIEW checks this story is DONE before the merge.
- Module map row `focus` (web): "one warning line" and `isSnapshot` wording are updated at
  HUMAN_ACCEPTANCE.
- Spec checklist (clarification): route and components → Route, Components; readers → BFF and
  data, AC-6; rendering rules → AC-1…AC-4, UI states; `inactiveHint` removal → Components,
  Strings; UI states → UI states; accessibility → Accessibility, Design (token); strings →
  Strings; tests → Tests.

## Feedback addressed

| Comment | Change |
| --- | --- |
| F1: accept `text-warning-text` | Kept: Design → "Token use, new" (row icon `text-warning-text`). |
| F1: list the comment updates | Components gains `theme.css` (header and `--warning-text` comments) and `theme.spec.ts` (pair comment), comments only; Design token bullet points to them. |
| F1: list the §9 update | Open points: the §9 warning-token line and the row-highlight pattern, for promotion at HUMAN_ACCEPTANCE. |
