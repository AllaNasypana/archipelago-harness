---
artifact_type: implementation_report
story: US-06-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T10:12:31Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/tests.md, version: 1 }
feedback:
  - { at: 2026-12-20T10:09:29Z, from: HUMAN_ACCEPTANCE, comment: "форматувати час на сервері за ADR-020" }
---

# US-06-10-web — Implementation

Paths are under `apps/web/src/`; `G` = `features/focus/components/week-tab-gate/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-weekly-plan.ts` | export `isRecord`, `toGoal` | AC-1, AC-2 |
| `lib/api/list-weekly-plan-versions.ts` | adapter: `toHistory`, `listWeeklyPlanVersions` (stub replaced) | AC-1, AC-2, AC-6 |
| `features/focus/utils/require-plan-history.ts` | `requirePlanHistory` (stub replaced) | AC-6 |
| `features/focus/hooks/use-version-snapshot.ts` | open state, focus of the heading in an effect keyed on `openNumber` | AC-2, AC-3 |
| `G/needs-review-badge.tsx`, `G/plan-version-badges.tsx` | badge extracted, output unchanged | AC-1 |
| `G/week-tab-heading.tsx` | optional `count`: `split-row` | AC-1 |
| `G/plan-table.tsx` | `labelledBy`, `isSnapshot` ("Not allocated" on `unallocated > 0`) | AC-2 |
| `G/version-history.tsx` | client table, View/Hide, always-rendered `#version-snapshot` (`hidden` while closed); props `{ rows }`, renders the row's `confirmed` text in each `<time>`, no `formatDateTime` | AC-1..AC-3 |
| `features/focus/types.ts` | `VersionHistoryRow` gains `confirmed: string` | AC-1, AC-2 |
| `G/history-empty.tsx` | no-plan block, link only with `planHref` | AC-4, AC-5 |
| `G/history-body.tsx` (new, server) | empty vs versions by `weekBadgeKind`; per item `confirmed = formatDateTime(locale, confirmedAt, history.timeZone)` and one `PlanTable` node; `key={weekStart}` | AC-1..AC-5 |
| `G/index.tsx` | reads versions only on History; count in heading; Load error on `null` | AC-1, AC-6 |
| `features/i18n/messages/en.json`, `uk.json` | `focus.history.*` with plural forms | all |

## Deviations from the plan

- Spec → Components / plan row 12: `VersionHistory` props `{ timeZone; rows }` become `{ rows }`, and the confirmation time is formatted on the server (`history-body.tsx`) and passed as text in `VersionHistoryRow.confirmed`, per the human's comment and ADR-020 "Server and client" (a value the runtimes could format differently is formatted in a Server Component and passed down as text).
- `G/history-body.tsx` is new (plan row 14 allowed a flat server part when the gate grew); the gate keeps only the read, the count and the Load error condition. Only `index.tsx` imports it.
- The View/Hide name is the visible word, a space in the parent text and the sr-only " version N" without its own leading space: the accessible-name algorithm trims a span's leading space ("Viewversion 2").

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 5 tasks successful; 680 files, 12717 tests passed, 0 failed |
| `node scripts/pattern-check.mjs --gate` | nothing found, 0 lines to fix |
| `pnpm exec prettier --write` on the 4 files changed this round | done |

Round 1: before the last fixes 14 failures (12 from the sr-only space above, 2 from the first two test repairs); `weekly-plan-create.spec` failed once in a parallel run and passed on every rerun (timing, untouched).

## Test repairs

| File | What changed | Why technical |
| --- | --- | --- |
| `G/index.spec.tsx` "reads no plan on the %s tab (AC-6)" | before `show('en', { tab })` added `readHistory.mockResolvedValue(planHistory({ items: [] }))` | the file-wide default mock returns one version, so History now renders a table and a View button that this older case asserts absent; the mock's shape is set, the expectations are unchanged. `tests.md` expected the default to leave this case green. |
| `G/index.spec.tsx` AC-4 case, `queryByText(/versions?$\|версі[яїй]$/)` | anchored to `/^\d+ (versions?\|версі[яїй])$/` | the selector also matched the uk heading "Історія версій" (ends in "версій"), not the count it meant to rule out; the assertion (no count shown) is the same |
| `G/version-history.spec.tsx` harness only (`rowsOf`, `show`) | `rowsOf(items, locale, timeZone)` adds `confirmed: formatDateTime(locale, item.confirmedAt, timeZone)`; `show` passes the zone to `rowsOf` instead of a `timeZone` prop | the component's input moved to the server (comment above); every `it` block and `expect` is unchanged. The zone reaching the times is still proved at the gate: `index.spec.tsx` "passes the zone of the read to the times (AC-1)". New SHA-256 `19351a3e…ed46` |

## Feedback addressed

| Comment | Change |
| --- | --- |
| HUMAN_ACCEPTANCE "форматувати час на сервері за ADR-020" | the three `formatDateTime` calls left the client `version-history.tsx`; `history-body.tsx` (Server Component) formats each `confirmedAt` in the response `timeZone` (ADR-020 Instants, Server and client; ADR-006) and passes it as `confirmed` text; numbers and plurals unchanged (not named). The `<time dateTime>` attributes keep the ISO instant |

## Notes for review

- Deferred manual checks of `tests.md` (keyboard path, focus on Go to Plan, 320 / 360 px) are left to the epic's verification pass.
- Pattern self-check: no type outside `types.ts`, no import past a feature's `index.ts`, no new class set; the Needs Review badge markup has one home. `version-history.tsx` holds one hook call (`useVersionSnapshot`) plus `useI18n`.
- Next.js docs cited by the plan (server/client interleaving, `use-client`) were followed: snapshots reach the client component as server-rendered `ReactNode` props.
- A Current item of a current week at 100% with `needsReview` shows the badge without a reason until US-06-20-web (spec Open points).
