---
artifact_type: implementation_plan
story: US-06-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T11:36:58Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
---

# US-06-20-web — Plan

## Approach

Pure rendering of two new read fields, no hook, state, route or api call (spec Route, BFF and data).
The readers in `lib/api` keep `needsReviewReasons` and `causesNeedsReview` (strict, AC-6). `PlanTable`
shows the Total row's "Not allocated" from `unallocated > 0`, highlights each causing row with
`bg-warning-soft` plus a labelled icon in the row header (`PlanGoalCell`), and renders a new flat
`PlanReviewLines` under the card. The web-derived hint and `isSnapshot` go; History snapshots
reuse `PlanTable` with the item's own fields, so AC-5 needs no new code beyond dropping the prop.
Smallest route: reuse `.hint-line`, `.data-table-tags`, `cn()`; no new class set, token or util.

## Changes

Order: readers → strings → components → comments.

| # | File (create / modify) | What and why | AC |
| - | - | - | - |
| 1 | `apps/web/src/lib/api/get-weekly-plan.ts` (modify) | `export type NeedsReviewReason = WeeklyPlanVersionResponseDto['needsReviewReasons'][number]` (type import from `@archipelago/api-client`); `PlanGoal` + `causesNeedsReview: boolean`; `PlanVersion` + `needsReviewReasons: NeedsReviewReason[]`; `toGoal` requires a boolean `causesNeedsReview`; new `export function toReasons(value: unknown): NeedsReviewReason[] \| null` (array, each member `'unallocated'` or `'inactive_goals'`; no order or duplicate check); `toPlan` requires it. `toGoal`/`toRead` are shared with carry-forward, confirm and save readers, which then bind too (spec BFF and data) | AC-6, AC-1…5 |
| 2 | `apps/web/src/lib/api/list-weekly-plan-versions.ts` (modify) | `PlanHistoryItem` + `needsReviewReasons: NeedsReviewReason[]`; `toItem` maps it through `toReasons` (import from `./get-weekly-plan`) and answers null on a bad value | AC-5, AC-6 |
| 3 | `apps/web/src/features/i18n/messages/en.json` (modify) | under `focus.plan`: add `reviewReasons.unallocated`, `reviewReasons.inactiveGoals`, `rowNeedsReview`; remove `inactiveHint` (texts: spec Strings) | AC-1, 2, 4 |
| 4 | `apps/web/src/features/i18n/messages/uk.json` (modify) | the same three keys in uk; remove `inactiveHint` | AC-1, 2, 4 |
| 5 | `apps/web/src/features/focus/components/week-tab-gate/plan-goal-cell.tsx` (modify) | prop `needsReviewLabel?: string`; when given, after the state badge inside `.data-table-tags`: `TriangleAlert` `aria-hidden` `size-4 shrink-0 text-warning-text` and `<span className="sr-only">{label}</span>`. No label, no icon (`ComparisonTable` unaffected) | AC-1, AC-3 |
| 6 | `.../week-tab-gate/plan-review-lines.tsx` (create, flat: one importer, §8) | `PlanReviewLines({ reasons, unallocated, locale }: { reasons: NeedsReviewReason[]; unallocated: number; locale: Locale }): JSX.Element \| null`; null unless `reasons` includes `'inactive_goals'`; else one `p.hint-line` per reason in array order, each with `TriangleAlert` `aria-hidden mt-0.5 size-4 shrink-0 text-warning`; the unallocated text via `formatMessage` + `formatPercent(locale, unallocated)` | AC-1, AC-2 |
| 7 | `.../week-tab-gate/plan-table.tsx` (modify) | `plan` Pick gains `needsReviewReasons`; remove `isSnapshot`; Total "Not allocated" when `plan.unallocated > 0`; row with `goal.causesNeedsReview` gets `cn('group data-table-row align-top', 'bg-warning-soft hover:bg-warning-soft')` and passes `needsReviewLabel={text.rowNeedsReview}`; return a fragment with the card then `PlanReviewLines` | AC-1…5 |
| 8 | `.../week-tab-gate/weekly-plan-view.tsx` (modify) | remove the `inactiveHint` line and the `planGoalState` / `TriangleAlert` imports; doc comment "confirmation time and table" | AC-4 |
| 9 | `.../week-tab-gate/history-body.tsx` (modify) | stop passing `isSnapshot` | AC-5 |
| 10 | `.../week-tab-gate/plan-version-badges.tsx` (modify) | doc comment only: "Needs Review when the api marks the plan" | — |
| 11 | `apps/web/src/styles/theme.css` (modify) | comments only (lines 6–7, 44): `--warning-text` is badge text and a non-decorative warning icon on `--warning-soft`; `--warning` stays fill and icon orange elsewhere. No value changes; comment lines ≤100 | F1 |
| 12 | `apps/web/src/styles/theme.spec.ts` (modify) | comment above the `warning-text`/`warning-soft` pair names the icon use; no expectation changes | F1 |

Unchanged: `version-history.tsx`, `needs-review-badge.tsx`, `index.tsx`, `PlanForm`/Edit,
`plan-goal-state.ts` (still used by `PlanGoalCell` and the form). No generated file touched
(`types.gen.ts` already has both fields: regenerate not needed).

## Impact

- Strict readers: all five api routes already send both fields (US-06-20-api AC-5), so no valid body
  is refused; a body without them now shows Load error / `unexpected` (AC-6).
- `PlanTable` rows with an archived or Completed Goal lose the old hint and are no longer
  highlighted by the web; the api decides (AC-4). "Not allocated" now follows `unallocated > 0`
  (was `needsReview`), so a 100% plan with an inactive Goal shows no "Not allocated" (closes
  US-06-20-api F5).
- Existing tests, setup only (both fields added to bodies/fixtures): `get-carry-forward.spec.ts`,
  `confirm-weekly-plan.spec.ts`, `save-weekly-plan.spec.ts`, `get-weekly-plan.spec.ts` bodies,
  `app/api/focus/plans/[week]/route.int-spec.ts` bodies, `version-history.spec.tsx` `rowsOf`
  (drops `isSnapshot`), `src/test/fixtures/weekly-plan.ts` (`planGoal` default
  `causesNeedsReview: false`, `planVersion` default `needsReviewReasons: []`, `planHistoryItem`
  takes it from `planVersion`). Specs that only call the fixtures need nothing.
- Expectation changes are the `update` rows of the matrix.
- Docs promoted at HUMAN_ACCEPTANCE, not now: §9 warning-token line and the row-highlight pattern;
  module map `focus` (web) wording (spec Open points).

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | - | - |
| 01 React Compiler | no `useMemo`/`useCallback`/`memo`; server components, pure render | #5–#9 |
| 08 File roles | `plan-review-lines.tsx` is a component with one importer, flat in `week-tab-gate/`; types stay in the reader files (`NeedsReviewReason` beside `PlanVersion`); no logic in UI beyond branching on read fields; no deep import past `index.ts` | #1, #2, #6 |
| 09 Styles | `.hint-line`, `.data-table-tags`, `cn()` reused; `bg-warning-soft`, `text-warning-text` are existing tokens (checked in `theme.css`), no new class set; stale token comments corrected | #5, #6, #7, #11, #12 |
| 10 Localization | three keys in `en` and `uk` under `focus.plan`, the dead `inactiveHint` removed from both; percent via `formatPercent` + `formatMessage` (ADR-020); parity test covers it | #3, #4, #6, #7 |
| 12 Tests | role/accessible-name queries, not classes (except the spec-fixed `bg-warning-soft`); fixtures in `src/test/fixtures/weekly-plan.ts`; en and uk via `it.each`; ADR-001 levels | matrix |

## Migration

None (no Prisma, no `bff` schema).

## Decisions

- No new library, ADR, hook, route or BFF handler. No Next.js API, file convention or config flag
  is used (server components and `lib/api` readers as today), so no guide in
  `apps/web/node_modules/next/dist/docs/` applies (spec Route).
- `toReasons` is exported from `get-weekly-plan.ts`, where `toGoal`/`isRecord` already are shared
  with other readers (no new shared module for one second use).
- Row icon `text-warning-text` (4.67:1 on `--warning-soft`), not `text-warning` (2.97:1): owner
  decision F1 of the spec.
- Mirrored validation: none (read-only views), so ADR-004 vectors do not apply.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| - | - | - | - |
| AC-1 | component | `apps/web/src/features/focus/components/week-tab-gate/plan-table.spec.tsx` | `it.each` en/uk: `['inactive_goals']`, total 100: inactive line once; no unallocated line, no "Not allocated"; causing row `bg-warning-soft`, its rowheader name has "Needs review"/"Потребує перегляду" and keeps its state badge; other row not highlighted |
| AC-1 | component | `.../week-tab-gate/index.spec.tsx` (gate) | read `needsReview: true`, `['inactive_goals']`, total 100: "Needs Review" badge, inactive line, no "Not allocated" |
| AC-1, AC-3 | component | `.../week-tab-gate/plan-goal-cell.spec.tsx` (create) | with `needsReviewLabel`: svg `aria-hidden`, `sr-only` label inside the row header after the state badge; without: no icon |
| AC-2 | component | `.../week-tab-gate/plan-table.spec.tsx` | en/uk both reasons: two lines in order (formatted percent first), "Not allocated: N%" kept; only `['unallocated']`: Total figure, no line |
| AC-3 | component | `.../week-tab-gate/plan-table.spec.tsx` | Completed Goal, `causesNeedsReview: false`, reasons `[]`: Completed badge, no highlight, no icon, no line |
| AC-4 | component | `.../week-tab-gate/weekly-plan-view.spec.tsx` (`update`) | "shows one warning line … when a row has a badge" and "shows no warning line when no row has a badge" become: archived + Completed rows with `causesNeedsReview: false`, reasons `[]`, en/uk: neither the old hint nor the inactive line; state badges shown |
| AC-4 | component | `.../week-tab-gate/plan-table.spec.tsx` (`update`) | "shows no "Not allocated" when needsReview is false even with an unallocated figure" inverts: `unallocated: 5, needsReview: false` → "Not allocated: 5%"; `unallocated: 0, needsReview: true` → none; "shows "Not allocated" in the Total row only when needsReview, in %s" retitled to follow `unallocated`; "as a snapshot" cases drop `isSnapshot` |
| AC-5 | component | `.../week-tab-gate/version-history.spec.tsx` | `rowsOf` drops `isSnapshot`; open Current item (`['inactive_goals']`, a cause): snapshot has the line and the highlighted row, list row has only the badge; item with `['unallocated']`: no inactive line, no highlight |
| AC-6 | unit | `apps/web/src/lib/api/get-weekly-plan.spec.ts` (`update` "returns the plan with the fields the card uses only (AC-1)") | mapped shape keeps both fields; missing / non-array / `['not_fully_allocated']` reasons, missing or string `causesNeedsReview` → `unexpected`; `toReasons` accepts `[]`, `['unallocated','inactive_goals']` |
| AC-5, AC-6 | unit | `apps/web/src/lib/api/list-weekly-plan-versions.spec.ts` (`update`) | "returns the zone and the items … fields the tab uses only" drops its `not.toMatch(/needsReviewReasons\|causesNeedsReview/)` and keeps both; `toHistory` "maps a valid body and drops the extra fields" keeps both; fixture literal `'not_fully_allocated'` replaced by a real enum value; bad reasons → `unexpected` |
| AC-6 | unit | `apps/web/src/lib/api/get-carry-forward.spec.ts` (`update`) | "maps one plan exactly like the plan read does" maps both fields; bad `causesNeedsReview` → `unexpected` |
| AC-6 | unit | `apps/web/src/lib/api/confirm-weekly-plan.spec.ts`, `save-weekly-plan.spec.ts` | bodies carry both fields (setup); a missing `needsReviewReasons` on `201`/`200` → `unexpected` |
| AC-6 | route handler | `apps/web/src/app/api/focus/plans/[week]/route.int-spec.ts` | api bodies carry both fields (setup only, no new expectation) |
| BR-032 | unit | `apps/web/src/features/i18n/utils/messages.spec.ts` (parity, existing) | the three keys in both files; `inactiveHint` in neither (passes through parity; `en`/`uk` tests above read the texts) |
| F1 | unit | `apps/web/src/styles/theme.spec.ts` | existing `warning-text` on `warning-soft` ≥ 4.5:1 stays green (comment-only change) |

## Checks

- `pnpm turbo run lint typecheck test --filter=@archipelago/web` (baseline).
- `pnpm --filter @archipelago/web test:int` for the `route.int-spec.ts` bodies (needs DB and `apps/web/.env`).
- `pnpm exec prettier --check` on the changed files; `node scripts/pattern-check.mjs --gate`.
- `grep -rn inactiveHint apps/web/src` returns nothing; `grep -rn isSnapshot apps/web/src` returns nothing.
- Deferred manual check (epic verification pass): none; the highlight and 320 px wrapping rely on
  existing classes and are covered by component tests only.
