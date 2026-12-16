---
artifact_type: review
story: US-06-03-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T15:41:39Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-03-web/tests.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-03-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-03-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-03-web — Review

Paths under `apps/web/src/`; `WTG` = `features/focus/components/week-tab-gate`. Base `703edcb`.

## Verdict

PASS: all checks pass, every AC is covered, and F1 (the only blocking finding of v1) is resolved;
the two remaining `pattern-check` lines are §9 exceptions (F2, F3).

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 (blocking) | resolved | `PlanGoalState` is in `features/focus/types.ts:9`; `plan-goal-state.ts` and `WTG/goal-state-badge.tsx` import it; `pattern-check` prints no §8 line |
| F4 | resolved | `implementation.md` v3 → Green run records both runs, matching this review's |

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web 637 files / 11442 tests, api 158 files / 3599 tests passed; 0 lint warnings on the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 21 files, 361 tests passed |
| `node scripts/pattern-check.mjs 703edcb` | 1 | 2 lines: F2 and F3, both covered by a §9 exception |
| `node scripts/pattern-check.mjs --gate` | 0 | 0 lines to fix |
| Test file SHA-256 vs `tests.md` | — | all 12 match; no test repairs (none recorded) |
| Next.js docs cited in plan | — | `05-server-and-client-components.md`, `02-components/link.md` exist |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `WTG/plan-table.spec.tsx`, `weekly-plan-view.spec.tsx` (Kyiv instant, en/uk), `plan-version-badges.spec.tsx`, `week-tab-heading.spec.tsx`, `index.spec.tsx` (badge beside the single h2, link, v2), `lib/api/get-weekly-plan.spec.ts` (mapping, order) | yes |
| AC-2 | `plan-version-badges.spec.tsx`, `plan-table.spec.tsx` (Not allocated only when `needsReview`), `index.spec.tsx` | yes |
| AC-3 | `utils/plan-goal-state.spec.ts` (precedence), `goal-state-badge.spec.tsx`, `plan-table.spec.tsx`, `weekly-plan-view.spec.tsx` (one warning line), `index.spec.tsx` | yes |
| AC-4 | `weekly-plan-empty.spec.tsx`, `index.spec.tsx` (Empty on current and future, No confirmed plan on past and finalized, en/uk) | yes |
| AC-5 | `edit-plan-button.spec.tsx`, `index.spec.tsx` (current, future; none on past, finalized) | yes |
| AC-6 | `get-weekly-plan.spec.ts` (shape misses, 401 codes, 5xx/403/429/400, abort, token), `require-weekly-plan.spec.ts`, `index.spec.tsx` (Load error, no read on beyond, Comparison, History, failed view; redirect propagates) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Patterns §8 | `features/focus/utils/plan-goal-state.ts:3` | `PlanGoalState` is a type outside `types.ts`; the feature has `features/focus/types.ts`, which already holds the sibling `WeekBadgeKind` (§8 file roles; printed by `pattern-check`) | Move `PlanGoalState` to `features/focus/types.ts`; import it from `../../types` in `plan-goal-state.ts` and `WTG/goal-state-badge.tsx`. The adapter types in `lib/api/get-weekly-plan.ts` stay, as in the `get-week-planning-state.ts` template |
| F2 | non-blocking (exception) | Patterns §9 | `WTG/plan-table.tsx:33` | Class set `px-4 py-3 text-left font-normal` repeats in other tables | Covered: §9 data table "Column widths, paddings and hide classes stay in the table's JSX" (US-03-04-web) and §9a "name cell is `<th scope="row">` with `text-left font-normal`". No change |
| F3 | non-blocking (exception) | Patterns §9 | `WTG/weekly-plan-view.tsx:27` | Icon class set `mt-0.5 size-4 shrink-0 text-warning` also in `day-total-warning.tsx` | Covered: §9 `.hint-line` "the icon keeps `mt-0.5 size-4 shrink-0`" (inline by rule); `text-warning` is the token tone the caller adds, as `.notice-line` callers do. No change |
| F4 | resolved | Process | `implementation.md` → Green run; `tests.md` | Both record "`pattern-check --gate`: 0 lines to fix", but the run against the base prints 3 lines (F1–F3) | The implementor reruns `node scripts/pattern-check.mjs 703edcb` after F1 and records its output |
| F5 | non-blocking | Readability | `WTG/edit-plan-button.tsx:5`, `WTG/goal-state-badge.tsx:8` | Inline prop types, whereas the web AGENTS naming rule is `<Component>Props` | Optional with F1: `type EditPlanButtonProps`, `type GoalStateBadgeProps` |
| F6 | non-blocking | Readability | `WTG/goal-state-badge.tsx:1` | `'use client'` only to read `useI18n`, while its siblings are Server Components that take `locale` and call `getMessages` | Judgement call: keep as is (a small leaf), or pass `locale` and drop the directive. Recorded in `implementation.md` → Notes |
| F7 | non-blocking | Readability | `WTG/weekly-plan-view.tsx:10-13` | Takes the whole `WeeklyPlanRead` and has a `plan: null` branch the gate never reaches | Judgement call: keep (plan Changes #10 names `read`), or take `plan` and `timeZone` |

Security: `getWeeklyPlan` is `server-only`, its token comes from `getLiveAccessToken`, with
`no-store` and a timeout; it never logs and returns only the UI fields. No token, session ID or
NestJS body reaches the client: `GoalStateBadge` receives only a state string. No cookie or
session change, no `bff` schema change. Boundaries: the read stays in the gate (ADR-019 Server
gate); no business rule is computed in the web (total, unallocated and Needs Review come from the
response, AC-2); the row order is as given (BR-020 D41). Contract: matches US-06-03-api spec
(`{ weekStart, timeZone, plan | null }`, `400`/`401` only); the path `satisfies
GetWeeklyPlanData['url']`. Strings: every key in `en` and `uk`, and the parity spec passes.

## Promote

- `docs/architecture/module-map.md`: replace the web `focus` row with:

`| \`focus\` | Weekly Focus page \`/weekly-focus\` (US-06-19-web): \`?week=<Monday>\` (the current week without it) and \`&tab=plan\|comparison\|history\` in one Zod schema; \`requireWeekView\` (\`React.cache\`, \`server-only\`) reads \`GET /weeks/today\` and \`GET /focus/planning-state\` (\`lib/api/get-week-planning-state.ts\`) and corrects a refused \`week\` through \`GET /weeks/of\` (\`redirect\` replace, tab kept, D-06-06); badge, past-week banners, week control (Previous / Next from \`previousWeekStart\` / \`nextWeekStart\`, Next \`aria-disabled\` from the last plannable week, the \`DatePicker\` week calendar capped at \`lastPlannableWeekEnd\`, "Go to the current week"), the beyond-range block, tab links with section cards; focus returns to the control used after a week or tab change (\`pending-week-focus\`); the Plan tab reads \`GET /focus/plans/{week}\` in the gate (\`requireWeeklyPlan\`, \`lib/api/get-weekly-plan.ts\`; not on beyond, Comparison, History) and shows the Current version read-only (version badge and Needs Review beside the \`h2\`, confirmation time in the week's zone, rows in plan order with a Project archived / Archived / Completed badge and one warning line, Total and Not allocated from the response), or Empty with Create Weekly Plan on a plannable, non-finalized week, else "No confirmed plan"; Edit Plan only on such a week (US-06-03-web); later Weekly Focus parts | delivered | EPIC-06 |`

- Patterns: none. The heading-row-with-badges layout reuses `.section-heading-row` and `.inline-row` (§9).

## For the human

- Deferred to the epic's verification pass: 2 check(s), `tests.md` → Deferred manual checks.
- Create Weekly Plan and Edit Plan are enabled buttons without an action until US-06-02-web and
  US-06-07-web (C1); the epic must not merge into `dev` before both.
- "Project archived" reuses `contributions.list.restriction.projectArchived` (spec → Open
  points); a later copy change there also changes this badge.
- F5, F6 and F7 are judgement calls, left as they are (`implementation.md` → Feedback addressed).
