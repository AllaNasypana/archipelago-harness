---
artifact_type: test_report
story: US-06-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T09:54:29Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/plan.md, version: 1 }
---

# US-06-10-web — Tests

Paths are under `apps/web/src/`; `G` = `features/focus/components/week-tab-gate/`.

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| AC-1, AC-6 | `lib/api/list-weekly-plan-versions.spec.ts` | path with encoded week, Bearer, no-store, 5000 ms; items in order, extra api fields dropped; `items: []`; token and 401 codes kept; 400 fields; 500/403/abort/network, 16 bad shapes, non-JSON -> unexpected; no log; `toHistory` | unit |
| AC-6 | `features/focus/utils/require-plan-history.spec.ts` | ok -> data; empty items as is; both `session_*` -> redirect; 500/400/429 -> `null` | unit |
| AC-2, AC-3 | `features/focus/hooks/use-version-snapshot.spec.tsx` | toggle opens / same closes / other switches; heading focused after open and switch; focus stays on the button after close | hook |
| AC-1 | `G/needs-review-badge.spec.tsx` | label in `badge-warning`, icon `aria-hidden`, en + uk | component |
| AC-1 | `G/week-tab-heading.spec.tsx` (update) | `count` beside the one h2 in a `.split-row`; without it no `.split-row` | component |
| AC-2 | `G/plan-table.spec.tsx` (update) | `labelledBy` names the table; takes a history item; `isSnapshot`: "Not allocated" on `unallocated > 0` (en + uk), absent on 0 with `needsReview` | component |
| AC-1 | `G/version-history.spec.tsx` | table named by heading, five columns, order given, Original/Current (one version: both), time in the zone (cell + line below sm, `dateTime`), Goal count, total, "N goals · X%", Needs Review in Total cell + line (one at 100% included), only View/Hide buttons; en + uk | component |
| AC-2 | `G/version-history.spec.tsx` | View opens the `h3` focused, region visible, Hide button `aria-expanded`; Goal links in given order, archived badge, totals, time; "Not allocated" in a snapshot; open row `bg-muted` | component |
| AC-3 | `G/version-history.spec.tsx` | region exists and `not.toBeVisible()` before View and after Hide; `aria-controls` on every button; Hide keeps focus on the button; View on another row: one snapshot, focus on new `h3`; reopen | component |
| AC-1 | `G/index.spec.tsx` (update) | reads the versions with locale and `view.weekStart`; none on Plan/Comparison; table named by the one h2, newest first; count 1/2 en, 1/2/5 uk beside h2; zone passed to times | component |
| AC-2, AC-3 | `G/index.spec.tsx` | server-rendered snapshot named by its heading with Goal links; an open snapshot closes when the week changes (`key`) | component |
| AC-4 | `G/index.spec.tsx`, `G/history-empty.spec.tsx` | empty items on current / future / beyond: title, text, "Go to Plan" link to `?week=<weekStart>` (en + uk), no table, no count, no beyond block; `data-week-focus="tab"` | component |
| AC-5 | `G/index.spec.tsx`, `G/history-empty.spec.tsx` | empty items on past / finalized: past text, no link (en + uk) | component |
| AC-6 | `G/index.spec.tsx` | `null` read: heading + one Load error, no table; week view `null`: no read, Load error; redirect propagates | component |
| AC-1, AC-4 | `features/i18n/utils/messages.spec.ts` (update) | 12 `focus.history` text keys real and different in en/uk; `{number}` placeholders; `count` and `goals` plural output en 1/2/3, uk 1/2/3/5 | unit |

Existing cases of the touched files are unchanged; the new gate cases mock `require-plan-history` (default one version in `beforeEach`), which leaves today's History-tab cases green.

## Stubs

Only so the tests compile; IMPLEMENTATION replaces them.

| File | Stub |
| --- | --- |
| `lib/api/list-weekly-plan-versions.ts` | types `PlanHistoryItem`, `PlanHistory`; `toHistory`, `listWeeklyPlanVersions` throw `not implemented` |
| `features/focus/utils/require-plan-history.ts` | `requirePlanHistory` throws |
| `features/focus/hooks/use-version-snapshot.ts` | `useVersionSnapshot` throws |
| `G/needs-review-badge.tsx`, `G/version-history.tsx`, `G/history-empty.tsx` | components throw |
| `features/focus/constants.ts` | final values of `VERSION_SNAPSHOT_ID`, `VERSION_SNAPSHOT_TITLE_ID` |
| `features/focus/types.ts` | final `VersionHistoryRow`, `UseVersionSnapshot` |
| `G/plan-table.tsx` | prop types only: `plan` as `Pick<...>`, `labelledBy?`, `isSnapshot?` (no behavior) |
| `G/week-tab-heading.tsx` | prop type only: `count?` (no behavior) |
| `test/fixtures/weekly-plan.ts` | `planHistoryItem`, `planHistory` (final test fixtures) |

## Red run

`pnpm --filter @archipelago/web exec vitest run` (whole web suite, jsdom): exit 1; 130 failed, all new; 12587 passed; no existing test fails. `tsc --noEmit` clean; `pattern-check --gate` 0 lines; web lint on the changed files 0 warnings.

- Adapter, `requirePlanHistory`, hook, `needs-review-badge`, `version-history`, `history-empty` specs: every test fails at the stub call (`not implemented`).
- `plan-table.spec` (4): table not found by `labelledBy` name; "Not allocated" absent for `unallocated: 15` (expected shown); present for `unallocated: 0` with `needsReview` (expected absent).
- `week-tab-heading.spec` (1): no `.split-row` with `count`.
- `messages.spec` (23): `focus.history.*` is `undefined` (expected string / plural object).
- `index.spec` (20): gate never reads versions (`requirePlanHistory` not called, no table, no "N versions", no no-plan block, no Load error on `null`, no redirect from the read).

## Green on entry

Four negative cases pass today because the gate does not read versions yet; they guard the implementation against reading on other tabs or after a failed week view.

| Test | Reason |
| --- | --- |
| `index.spec`: reads no versions on the plan tab / comparison tab (AC-1) | Gate has no History read yet |
| `index.spec`: reads no versions and shows the Load error when the week view failed (AC-6) | Existing `view === null` path already shows the Load error |
| `week-tab-heading.spec`: keeps the row as before without a count | Unchanged behavior is the contract (regression guard) |

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-2, AC-3 | Open `/en/weekly-focus?tab=history` for a week with 2+ versions. Tab to a View button; press Enter, then Tab and Shift+Tab through the snapshot; press Space on Hide. Repeat with View on another row while one is open | Focus goes to the snapshot heading on View; Tab reaches Goal links in order; Hide returns no focus jump (stays on the button); another View moves focus to the new heading; only one snapshot is open | Short note per step (focus target) or screen recording |
| AC-4 | On a week with no plan, open the History tab and activate "Go to Plan" with the keyboard | Plan tab opens and its tab button holds the focus (`aria-current="page"`) | Note of the focused element |
| AC-1 | Open History with 2+ versions at 320 px and 360 px width (devtools) | Only Version and the action column show; time and counts sit under the name; no horizontal page scroll | Screenshots at both widths |

Run by the epic's keyboard and 320 px pass (`docs/runbooks/keyboard-verification.md`).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `features/focus/components/week-tab-gate/index.spec.tsx` | `506e92551477afb2380a97f61225cc2bdfa566b131fda7e352fff8827ea0ac92` |
| `features/focus/components/week-tab-gate/plan-table.spec.tsx` | `04c991f1cd0854c47bf4fcd9fc832e7b90f6a4111023391b45b7c239b6d057bf` |
| `features/focus/components/week-tab-gate/week-tab-heading.spec.tsx` | `7eb6a1ffc4195e9266fa95c4bbc86456f9f133699a7f1b06091c376ff81cd8b5` |
| `features/i18n/utils/messages.spec.ts` | `3b0233fc47374b7c4810bab3da1a0cbcbeebb058271a67a096a208701e5ab8d8` |
| `test/fixtures/weekly-plan.ts` | `fd847bdf0d62c26f394ed290c3c0ad74311e2b32c8752afe49cee1cc73dd27c6` |
| `features/focus/components/week-tab-gate/history-empty.spec.tsx` | `c0121ff0b5b38552796faaaf6dbe01417479b767189ed88bc1bf59eb5befa1f8` |
| `features/focus/components/week-tab-gate/needs-review-badge.spec.tsx` | `2c7d8473ec08c752b7f8fdc1361d6eed68a687878ef6e8ef9b8b3a13a841dbe7` |
| `features/focus/components/week-tab-gate/version-history.spec.tsx` | `91be8aa069815264d798f43716ce474d195fb000296b4f2c90fb4535afabcf79` |
| `features/focus/hooks/use-version-snapshot.spec.tsx` | `6d791fb765eda0622e34ab5e33f7de347a3f96b9073fbe4263eddc7a155eb8bb` |
| `features/focus/utils/require-plan-history.spec.ts` | `c049026c5a89606a1a5d9b7c09bec3b02dae8bfa3a479f18a6b60a27c9ccf69d` |
| `lib/api/list-weekly-plan-versions.spec.ts` | `a04940ea243496f8163a10841390f078ab42334016f7794327a5a0136b3d6dce` |
