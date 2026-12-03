---
artifact_type: review
story: US-03-05-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-03T18:03:44Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-05-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-04-api/spec.md, version: 1 }
verdict: PASS
---

## Verdict

PASS. Every check passes, every AC has a passing test, and both blocking findings of round 1 are resolved. Manual checks M1 and M2 have no evidence yet; the human makes them at acceptance.

## Previous findings

| # | Status | How |
| --- | --- | --- |
| F1 (§9) | resolved | `components/ui/pill-link-skeleton-row.tsx` (`PillLinkSkeletonRow`, with its spec) is now the one home of the pill skeleton row. `goal-filter-fallback.tsx` and `project-status-filter-fallback.tsx` both render it. It is a separate file from `pill-link.tsx` because that one is `'use client'`, which is justified. |
| F2 (§8) | resolved | `GoalFilterFocusTarget` is in `features/goals/types.ts`. `pending-goal-filter-focus.ts` imports it. |
| F3–F6 | still open, non-blocking | Unchanged (see Findings) |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 91 files / 1780 tests, web 346 files / 5477 tests passed; lint 0 errors, 2 warnings in files the story does not touch (`priority-field.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 260 tests passed |

Test repairs: 18 of the 22 hashes in `tests.md` match. The other four are `select.spec.tsx`, `goal-list-gate.spec.tsx`, `require-goals.spec.ts` and `goal-filter-bar.spec.tsx`. Each is listed under `implementation.md` → Test repairs, and each change is technical: the missing `filters` argument, a mock reset, a props cast, and a narrower class selector that keeps the intent. The new `pill-link-skeleton-row.spec.tsx` covers the F1 component, and the Projects fallback spec is unchanged.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `goal-filter-bar.spec.tsx` (nav, `aria-current`, labelled selects, "(archived)", not muted, push, two-instance `Activity`), `use-goal-filters.spec.tsx`, `pill-link.spec.tsx`, `select.spec.tsx`, `pending-goal-filter-focus.spec.ts`; manual M1 | yes (M1 not made) |
| AC-2 | `goal-list-href.spec.ts`, `list-goals.spec.ts` (filters, `P1`–`P3`, cursor), `require-goals.spec.ts`, `use-goal-filters.spec.tsx`, `goal-list-gate.spec.tsx` | yes |
| AC-3 | `goal-list-filter-schema.spec.ts`, `require-goal-list-filters.spec.ts`, `use-goal-filters.spec.tsx`, `page.spec.tsx`; Back/Forward in M1 | yes (M1 not made) |
| AC-4 | `goal-list-filter-schema.spec.ts` (invalid, repeated key, upper-case UUID), `normalize-goal-filters.spec.ts`, `goal-list-href.spec.ts` (`hasGoalFilters`), `use-goal-filters.spec.tsx` (`clearHref`, no push) | yes |
| AC-5 | `goal-list-gate.spec.tsx` (every state row), `require-no-goals-yet.spec.ts`, `require-has-any-goal.spec.ts`, `goal-filter-gate.spec.tsx`, `goal-list-create-action.spec.tsx`, `goal-list-filtered-empty.spec.tsx`, `goal-table.spec.tsx` (badge), `goal-list-empty-kind.spec.ts`, `goal-filter-fallback.spec.tsx`; 320 px in manual M2 | yes (M2 not made) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F3 | non-blocking | Test | `components/ui/select.spec.tsx:85-89` | The test "mutes its text … by default" asserts the substring `text-muted-foreground`, which `fieldSurface` always carries, so the form default of `plainEmpty` is not guarded. | Assert `toContain(MUTED_WHEN_EMPTY)` |
| F4 | non-blocking | Readability | `features/goals/types.ts:44` | `ViewPill` is exported but not used anywhere. | Remove it, or use it to type the hook's `pills` |
| F5 | non-blocking | Readability | `features/goals/types.ts:37-42` | `GoalListFilters` is written by hand and repeats the output of `goalListFilterSchema`. The plan approved this. | Optional: use `z.infer` |
| F6 | non-blocking | Readability | `features/goals/components/goal-list-gate.tsx:35-36` | The default-empty branch repeats the last step of `requireNoGoalsYet`. The result is correct, because `cache` makes only one read. | Optional: reuse `requireNoGoalsYet` |
| F7 | non-blocking | Readability | `features/goals/components/goal-filter-fallback.tsx:5-6` | The outer `div` is `aria-hidden`, and so is the `PillLinkSkeletonRow` inside it. The second one is redundant but harmless. | None needed |

Security and boundaries: reads stay server-only through `lib/api` (`server-only` in every `require-*` file). Only schema-validated values reach `URLSearchParams`. Nothing is logged. No token or session data goes into client props. No BFF route and no `bff` schema change. Contract: query keys, the `P1`–`P3` mapping and `401 session_*` match the dependency spec. Framework: the cited docs (`use-router.md`, `use-search-params.md`, `link.md`, `page.md`, `04-linking-and-navigating.md`, `preserving-ui-state.md`) exist. The `PillLink` `onClick` + `isModifiedClick` deviation follows §13 (`GuardedLink`). Scope: only `apps/web`, and the shared `ui` changes are plan rows 14–16 plus the F1 fix. Strings: every new key has `en` and `uk`.

## Promote

- **P1** — `apps/web/docs/patterns/09-styles.md`, after the `ButtonLink` bullet: "A URL filter pill is `PillLink` (`components/ui/pill-link.tsx`: `Link`, `aria-current="page"` when selected, fill and weight not colour alone, optional `onNavigate` on a plain click as `GuardedLink`); its loading row is `PillLinkSkeletonRow` (`components/ui/pill-link-skeleton-row.tsx`). (US-03-05-web)"
- **P2** — `apps/web/docs/patterns/04-url-filters.md`. Append to the bullet "A list read on the server … changes its filter with `Link`s": "A native select filter of such a list calls `router.push(href, { scroll: false })` inside `startTransition`, where `href` is built from the normalized state by the same pure function as its `Link`s, so every change is one history entry. (US-03-05-web)"
- **P3** — `apps/web/docs/patterns/10a-form-primitives.md`, after the `Select` sentence: "A filter select whose `\"\"` option is a real choice (\"All …\") passes `plainEmpty` and has no `disabled hidden` placeholder. (US-03-05-web)"
- **P4** — `docs/architecture/module-map.md`, web features, row `goals`: `` | `goals` | Goals List page (read on the server, ADR-019, URL filters `view`/`status`/`projectId`/`priority`, Archived and filtered empty states), Goal Details page (read on the server), Create Goal page (from the list or from a Project via `?projectId=`) and its reusable form (`onCreated`, D-01-09); later Goals pages and edit forms, Update Progress, Progress History | delivered | EPIC-03, 05 | ``

## For the human

**Before accepting** (manual checks in `tests.md` that have no evidence):

- **M1**: in Chrome, Safari and Firefox, open `/en/goals`.
  - Tab to each select, change it with the keyboard, and check that focus stays on it.
  - Do the same for a pill, using Enter.
  - Check that Back and Forward step through the filters.
  - Record one note per browser.
- **M2**: at 320 px, open `/en/goals` in four states: Filtered, All, Archived-empty and filtered-empty. Check that the page has no horizontal scroll (NFR-006). Save one screenshot per state.
- During M1, also watch for two things:
  - whether the filter row's skeleton flashes on every change (spec F7);
  - whether a select snaps back to its old option while the navigation is pending (the select is controlled by `value`).

Where to look in the diff: `use-goal-filters.ts` (the focus mark and its effect) and `goal-list-gate.tsx` (the state table).

Residual risk: on every filter change the whole Workspace's Goals are read (ADR-013, accepted).

Follow-up: the Windows arrow-key `change` firing on every step belongs to US-03-13-ops.
