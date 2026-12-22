---
artifact_type: implementation_report
story: US-06-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T14:54:15Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-19-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-16T14:52:57Z, from: REVIEW, key: implementation_issues }
---

# US-06-19-web — Implementation

Paths under `apps/web/src/`; `f/` = `features/focus/`. All stubs of `tests.md` → Stubs are replaced.

## Feedback addressed

| Finding | What changed |
| --- | --- |
| F1 | `pnpm exec prettier --write f/components/week-control/index.tsx`: root `<div>` on one line. Earlier check missed it (untracked file); now run on every changed and untracked file, and `pnpm format:check` exit 0 |
| F2 | `f/.gitkeep` deleted |

## Changes


| File | Change | AC |
| --- | --- | --- |
| `lib/api/get-week-planning-state.ts` | adapter as `get-week-of.ts`: 200 shape-checked, `timeZone` dropped, `400 week` and `401 session_*` expected | 1, 2, 7 |
| `f/types.ts`, `f/constants.ts` | types (incl. `WeeklyFocusQuery` via `z.infer`, `WeekStepHrefs`), `TAB_FOCUS_KINDS`, `WEEK_TAB_TITLE_ID` | all |
| `f/schemas/weekly-focus-query-schema.ts` | `week` absent → `undefined`, not a date shape or repeated → `null`; `tab` `.catch('plan')` | 1, 2, 6 |
| `f/utils/` `weekly-focus-href`, `week-badge-kind`, `week-step-hrefs`, `pending-week-focus` | pure helpers per spec → Components | 3, 5, 6, 7 |
| `f/utils/require-week-view.ts` | `cache`d resolution table, `redirect(…, replace)`, loop guard, session end | 1, 2, 7 |
| `f/utils/read-week-query.ts`, `week-focus-target.ts` | gates' locale + query; the selector of a mark | 6, 7 |
| `f/hooks/use-week-focus.ts`, `use-week-calendar.ts` | focus after a change (effect on `[key, kinds]`); calendar day → mark `range` + guarded push | 4, 7 |
| `components/ui/date-picker/index.tsx`, `date-picker-calendar.tsx` | optional `week` (range mode, icon first `hidden xs:block`, `weekTrigger`/`weekPanel`, row hover) and `footer`; no `week` → unchanged | 4 |
| `f/components/` badge, banner, control (+ `week-step-link.tsx`), control gate, tabs, tab gate, load error, three fallbacks, `week-marked-link` | per spec → Components | 1–7 |
| `f/index.ts` | gates, fallbacks, `WeekTabs` | all |
| `app/[locale]/(protected)/weekly-focus/page.tsx` | `.page-column`, static header and tabs frame, every gate in `<Suspense>` | 7 |
| `features/i18n/messages/en.json`, `uk.json` | `focus.page.*`, `fields.datePicker.weekPanel` / `weekTrigger` | all |
| `styles/components.css` | `.tab-link`, `.tab-bar`, `.icon-link` | 6 |
| `f/.gitkeep` | deleted: the folder is filled | — |
| `features/goals/.../goal-banner.tsx` | one class: `link inline-flex items-center gap-1 text-sm` → `icon-link` (§9 one home) | — |

Next.js docs cited by the plan were followed (`dynamic-routes.md`, `page.md`, `redirect.md`, `link.md`,
`use-router.md`, `use-search-params.md`); `PageProps<'/[locale]/weekly-focus'>` as the sibling pages.

## Deviations from the plan

- New `f/components/week-marked-link/` (client; `GuardedLink` that marks on a plain click): used by the
  control, tabs and the beyond block, so it has its own folder (§8); `week-step-link.tsx` uses it.
- Helpers the plan left inside files moved to `utils/` for §8: `read-week-query`, `week-focus-target`.
- `PlanningState` has no `timeZone` (the adapter drops it), so `WeekView = { today } & PlanningState`.
- `useWeekFocus<T extends HTMLElement>` is generic so the ref fits a `div` or `nav`; `kinds` are
  constants (`WEEK_FOCUS_KINDS`, `TAB_FOCUS_KINDS`), so `[key, kinds]` is exhaustive.
- `.tab-bar` and `.icon-link` added for the §9 repeats the checker found (tabs and fallback; control
  and goal banner). `week-tab-fallback` and `week-tabs-fallback` are `'use client'` for `useI18n`.
- Week calendar uses `mode="range"` as the plan chose; `triggerDate` still carries the chosen day.

## Green run

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 627 files, 11307 tests passed, 0 failed; lint 0 errors, 3 old warnings elsewhere, none on this story |
| `node scripts/pattern-check.mjs --gate` | 0 lines |
| `pnpm --filter @archipelago/web build` | exit 0, `/[locale]/weekly-focus` built |
| `pnpm exec prettier --check` on the 55 changed or new `apps/web` files (incl. untracked) | clean |
| `pnpm format:check` | exit 0 |

Test files are unchanged except the repair below.

## Test repairs

| File | Change | Why technical |
| --- | --- | --- |
| `f/utils/require-week-view.spec.ts:43` | `as PlanningState` → `as unknown as PlanningState` | the stub `PlanningState` carried `timeZone`, the adapter drops it; with the real type the cast has no overlap (TS2352). No expectation changed. |

## Notes for review

- `node scripts/pattern-check.mjs` (not `--gate`) prints §8 "a component file declares only its
  component" for each new `components/<name>/index.tsx` (11 lines): it compares the function name
  with the file name `index`, though `08-file-roles.md` makes `index.tsx` the component's file. Each
  file declares only its component; no other §8 or §9 line remains.
- Leave guard (F8): a mark left by Stay on the guard is cleared by the plan-form story that arms it.
- Deferred manual checks are untouched (`tests.md` → Deferred manual checks).
