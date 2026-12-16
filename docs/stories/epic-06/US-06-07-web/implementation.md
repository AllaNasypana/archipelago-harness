---
artifact_type: implementation_report
story: US-06-07-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-16T22:28:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/spec.md, version: 5 }
  - { path: docs/stories/epic-06/US-06-07-web/plan.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-07-web/tests.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-07-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-16T22:25:51Z, from: REVIEW, key: implementation_issues }
---

# US-06-07-web — Implementation

Verdict: `PASS`. Plan v2 Changes #1–#24 are done, #17 and the F2 part of #16 / #20 in this round (spec v5, plan v2, tests v3). Paths under `apps/web/src/`; `F` = `features/focus/`, `WTG` = `F/components/week-tab-gate/`.

## Changes

| File | Change | AC |
| --- | --- | --- |
| `F/utils/plan-change.ts`, `plan-rows-of.ts`, `plan-refusal-of.ts`, `parse-save-plan-body.ts` | stubs replaced (plan #2, #3, #4, #8) | 1–6 |
| `F/schemas/save-plan-body-schema.ts` (new), `confirm-plan-body-schema.ts` | `version` ≥ 1; goals schema exported, no copy | 2 |
| `F/server.ts` | exports `parseSavePlanBody` | 2 |
| `F/requests/put-save-plan.ts`, `post-confirm-plan.ts` | `PUT`; both end in `planRefusalOf`; `stale` / `plan_exists` the only difference | 2, 3, 5, 6 |
| `F/types.ts` | `PlanFormProps` union (create / `edit`); `EditSession` (moved from the hook, §8) | 1–6 |
| `lib/api/plan-refusals.ts` (new), `confirm-weekly-plan.ts` | `PLAN_EXPECTED`, `GOAL_REFUSALS`, `withRefusedGoals` moved unchanged | 6 |
| `lib/api/save-weekly-plan.ts` | `PUT`, `200` read with `toRead`, same refusals | 2, 6 |
| `app/api/focus/plans/[week]/route.ts` | `PUT = withSameOrigin(…)`, empty `200` | 2, 5, 6 |
| `src/hooks/use-stale-edit.ts` | `onStale(baseline?)`; `onSubmitStart` also drops the toast check (plan #14) | 5 |
| `F/hooks/use-weekly-plan-edit.ts` | `(plan, eligibleGoals \| null)`; session object per `open()` (a late `onSaved` / `onStale` of an ended one only re-reads); opened-version baseline; held Goals (`goals`); `open()` clears the flag; Cancel focuses the title when Goals are `null`; also `refreshGoals` | 1–3, 5–7 |
| `F/hooks/use-plan-form.ts` | returns `isStale`; rows from `planRowsOf`, `planChange`, `isSaveDisabled`, `saveRef`; PUT outcomes; lock release and Save focus on `isStale`; functional row updaters; `add` / `remove` / `change` ignored while saving; focus on Add a goal moves to Save at submit start (create too) | 1–6 |
| `WTG/weekly-plan-edit.tsx` (new), `edit-plan-button.tsx` | read ↔ edit block; `eligibleGoals` nullable: closed + `null` → heading and `WeekLoadError`; form gets the held Goals; button takes `onClick`, `ref` | 1, 2, 5–7 |
| `F/hooks/use-plan-form-row.ts` | `usePlanFormRow(row, isEdit, isDisabled, registerHandle)` also returns `warning` (retained, edit / create refused, else `null`) (#17) | 4, 6 |
| `WTG/plan-form.tsx`, `plan-form-row.tsx`, `plan-status-line.tsx` | form reads `isStale` from `usePlanForm` for rows, Select and `Banner` (#20); row renders `warning`, `describedBy` from it (#18); Save Changes + `Save` icon, hint, conflict `Banner` + Reload, locked fields / Remove / handles / Select; Planned field `readOnly`, Remove `keepFocus` + `disabled`, Select `disabled` while saving; retained and refused wording | 1–6 |
| `WTG/index.tsx` | reads Goals for `plan && canPlan`; `WeeklyPlanEdit` always rendered (nullable Goals) and both blocks `key={view.weekStart}`; gate `WeekLoadError` only for create | 1, 6, 7 |
| `features/i18n/messages/en.json`, `uk.json` | `focus.plan.editForm.*` | 1–6 |

## Deviations from the plan

None. `usePlanForm` returns `planChange` (the kind) because `change` stays the row-text updater
(`tests.md` → Choices). No new library, class or token.

## Green run

- `pnpm turbo run lint typecheck test --filter=@archipelago/web`: exit 0, 5/5 tasks; 665 files,
  12306 tests passed, 0 failed; lint 0 errors, 3 warnings, none in files of this story.
- `node scripts/pattern-check.mjs --gate` and `node scripts/pattern-check.mjs a57a1cc`: exit 0,
  nothing found. Test hashes unchanged against `tests.md` v3. `test:int` (DB) not run; the `POST`
  handler behaviour is unchanged and covered by its unit spec.

## Test repairs (technical; no expectation changed)

| File | Change | Why technical |
| --- | --- | --- |
| `F/hooks/use-weekly-plan-edit.spec.tsx` | "raises the flag and re-reads once on stale": keeps the `slowRefresh()` finisher and `await finish()` at the end | teardown: React entangles async transitions across roots, so a re-read left pending blocked the next 3 tests |
| `F/hooks/use-plan-form.spec.tsx` | "sends PUT … for a Goal added / replaced": opened version set to 50 + 40 (was the 60 + 40 default) | setup: a third Goal on 100 % is over 100 and blocked; assertions untouched |
| `WTG/plan-form.spec.tsx` | order-only hint case: `type '5'` → `clear` + `type '55'` | input typed `605`, an invalid number; both assertions untouched |
| `WTG/plan-form.spec.tsx` | "sends the opened version and the new order …": `fetchMock.mockResolvedValue(bff(200))` | mock's shape: the default `201` is a Confirm answer; the save answers `200` |
| `WTG/plan-form.spec.tsx` | "lets the retained Goal be removed …": `rowNames()` and the Save assertion moved before the Select opens | query order: an open listbox hides the page from the role queries |
| `WTG/index.spec.tsx` | `show` wraps the tree in `QueryClientProvider` | setup: the form opened by Edit Plan uses TanStack Query, as in the app shell |

## Notes for review

- Opened-version conflict: `useWeeklyPlanEdit` calls `stale.onStale(opened.version)`; a late outcome
  (`isLive()` false) calls its own `reread()` only. `use-stale-edit.ts` is shared; no other caller
  passes a baseline.
- Re-read after save and on conflict is `router.refresh()` in a transition (D-06-25 extended); the
  form closes on the edge where the save's transition ends, so an order-only save (same version)
  closes too. A goals-refused re-read leaves the form open.
- `EditPlanButton` is imported by a Client Component only, so it needs no `'use client'`.
- The change hint sits in `.form-actions` before Cancel (no new class; spec → Components).
- Deferred manual check (320 px, tests.md → Deferred manual checks) left for US-06-16-ops.

## Feedback addressed

REVIEW v2 (`implementation_issues`):

- **F4** `usePlanFormRow` takes `row` and `isEdit` and returns `warning`; `plan-form-row.tsx`
  renders `{warning ? <p id={refusedId}>…</p> : null}`, no nested ternary, and `describedBy`
  uses `warning`. The badge still comes from `refusal ?? retained`.
- **F5** `usePlanForm` returns `isStale`; `plan-form.tsx` has no local `isLocked` and no
  `edit?.isStale`: rows' `isLocked`, the Select and the `Banner` read `isStale` (`edit && isStale`
  only narrows `edit` for Reload).
- **F6** `EditSession` moved to `features/focus/types.ts`; the hook imports it.
- **F3** non-blocking: unchanged (the owner decides P1).
