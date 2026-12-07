---
artifact_type: implementation_plan
story: US-03-12-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-04T14:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-12-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-12-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-12-web/spec-review.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-12-api/spec.md, version: 1 }
---

# US-03-12-web — Plan

## Approach

`getGoal` gains a stricter body check (`isGoalReadBody`) and returns `GoalRead` (`Goal` plus the api's
`overdue` flag). `requireGoal` passes the type through; `GoalDetails` renders a new directive-free
`GoalOverdueBadge` next to the Deadline only when `goal.overdue` is true. The badge text moves to a
new token `--warning-text` through `.badge-warning`; the Deadline, Project and Status rows share one
new `.inline-row` class. No new route, BFF handler, dependency or Next.js API. `Goal`, `isGoalBody`
and every other caller stay untouched (D-03-34), so the change is a few small edits.

## Changes

| #   | File (create / modify)                                                   | What and why                                                                                                                                                                                                                                                                                                                                                                                                                           | AC               |
| --- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | `apps/web/src/lib/api/get-goal.ts` (modify)                              | Add `export type GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue'>` (type import from `@archipelago/api-client`) and `export function isGoalReadBody(body: unknown): body is GoalRead` = `isGoalBody(body)` + `typeof overdue === 'boolean'` + not (`overdue === true` and `deadline === null`). `getGoal` returns `Promise<Result<GoalRead>>`, uses the new check, copies `overdue` into `data`. `Goal`, `isGoalBody` unchanged. | AC-2, AC-4       |
| 2   | `apps/web/src/features/i18n/messages/en.json` (modify)                   | `goals.details.overdue`: "Overdue", after `statusCompleted` (spec Strings).                                                                                                                                                                                                                                                                                                                                                            | AC-3             |
| 3   | `apps/web/src/features/i18n/messages/uk.json` (modify)                   | `goals.details.overdue`: "Прострочено", same position.                                                                                                                                                                                                                                                                                                                                                                                 | AC-3             |
| 4   | `apps/web/src/styles/theme.css` (modify)                                 | `--warning-text: #b45309;` next to `--warning-soft` with a comment (badge text only, 4.67:1 on `--warning-soft`; `--warning` stays the fill/icon orange); `--color-warning-text: var(--warning-text);` in `@theme inline`; one clause in the header comment naming `--warning-text` as the badge-only text color (the "three oranges" sentence stays).                                                                                 | AC-5             |
| 5   | `apps/web/src/styles/components.css` (modify)                            | `.badge-warning` → `@apply bg-warning-soft text-warning-text;`. New `.inline-row { @apply flex flex-wrap items-center gap-2; }` in `@layer components`, exactly the set of the two existing rows (mockup `gap-x-2 gap-y-1` deliberately not adopted).                                                                                                                                                                                  | AC-3, AC-5       |
| 6   | `apps/web/src/features/goals/components/goal-overdue-badge.tsx` (create) | UI only, no `'use client'`: `GoalOverdueBadge({ label }: GoalOverdueBadgeProps): JSX.Element`, `GoalOverdueBadgeProps = { label: string }`; `span.badge.badge-warning` with `Clock` (lucide, `aria-hidden="true"`, `size-3`) and the label. Same shape as `GoalStatusBadge`, without `useI18n`.                                                                                                                                        | AC-1, AC-3       |
| 7   | `apps/web/src/features/goals/components/goal-details.tsx` (modify)       | Prop `goal: GoalRead` (type import from `@/lib/api/get-goal`). Deadline `DetailRow`: `goal.deadline === null` → existing `noDeadline` span; else `<div className="inline-row">` with `formatCalendarDate(...)` and, only if `goal.overdue`, `<GoalOverdueBadge label={text.overdue} />`. The Project and Status rows swap `flex flex-wrap items-center gap-2` for `inline-row`. No date or status logic (ADR-014).                     | AC-1, AC-2, AC-3 |
| 8   | `apps/web/src/features/goals/utils/require-goal.ts` (modify)             | Return type `Promise<GoalRead \| null>`; import `GoalRead`. No logic change (`GoalRead` is assignable to `Goal`, so `EditGoalGate` is unaffected).                                                                                                                                                                                                                                                                                     | AC-1, AC-4       |

`goal-details-gate.tsx`, `types.ts`, `index.ts` and all other `Goal` users: no change. Nothing is
regenerated: `GoalReadResponseDto.overdue` is already in `packages/api-client` (US-03-12-api).

## Impact

- `list-goals`, `update-goal`, `call-goal-transition` and the mutation reads keep `isGoalBody`, so
  bodies without `overdue` still pass (D-03-34); their specs must stay green unchanged.
- Visible change: the P2 `PriorityBadge` text (Projects and Goals pages) turns `#b45309`. Banners,
  toasts and state icons keep `--warning`. The existing P2 `badge-warning` class assertions stay valid.
- Setup-only edits (no expectation change), done by TEST_FIRST with the matrix files: fixtures that
  are typed `GoalRead` get `overdue` in `goal-details.spec.tsx` (`active`), `goal-details-gate.spec.tsx`
  and `require-goal.spec.ts` (`goal`, a typecheck need), and `route.int-spec.ts` `nestGoal()` gets
  `overdue: false` because its `getGoal(ID)` reads now reject a body without the flag.
- Spec review had no non-blocking findings to carry.
- Promotion at HUMAN_ACCEPTANCE (not a plan step): `--warning-text` and `.inline-row` go to
  `apps/web/docs/patterns/09-styles.md` only.

## Patterns

| §   | Topic                | How the plan follows it (Changes #)                                                                                                                                                                              |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | React Compiler       | No `useMemo`/`useCallback`/`memo`; the badge and the row are plain render code: #6, #7.                                                                                                                          |
| 07  | BFF errors           | The read stays in server-only `lib/api/get-goal.ts`; an invalid body is the existing `unexpectedFailure` (the page's `GoalLoadError`), no new error code or route: #1.                                           |
| 08  | File roles           | Type and body check in `lib/api` (#1); badge is a UI file with one job and no directive, text passed as a prop from the Server Component (#6); `require-goal` stays a util (#8); nothing past `index.ts`.        |
| 09  | Styles               | Row set used 3 times gets one home `.inline-row` in `components.css`, every file that used the literal switches (both rows in #7); token in `theme.css` + `@theme inline`; no raw hex in components: #4, #5, #7. |
| 09a | Interactive elements | The badge is not interactive: no focus, no `title`; label carries the meaning, icon `aria-hidden`: #6.                                                                                                           |
| 10  | Localization         | `goals.details.overdue` in `en` and `uk`; the parity spec (`messages.spec.ts`) lists it; no hard-coded text: #2, #3.                                                                                             |
| 12  | Tests                | `// @vitest-environment node` stays for `get-goal.spec.ts`; `theme.spec.ts` carries the contrast pair; int spec stubs `fetch` and needs only the fixture flag; no new mock style.                                |

Searched for a repeated set: `flex flex-wrap items-center gap-2` occurs only at `goal-details.tsx`
l.58 and l.75 (plus the new Deadline row), so `.inline-row` is the second-use home. `badge-warning`
has one definition (`components.css`); no component builds its own warning text color.

## Decisions

- No Next.js API, file convention or config flag is used beyond what the page already uses (Server
  Component read, `cache: 'no-store'`), so no `node_modules/next/dist/docs` citation applies.
- `GoalRead = Goal & Pick<GoalReadResponseDto, 'overdue'>` instead of widening `Goal`: keeps list and
  mutation reads unchanged (D-03-34, spec F2). No new library.
- `--warning-text` as a token (not a raw hex in `.badge-warning`): pattern 09 puts a value in
  `theme.css`; value kept as `#b45309` after the 4.67:1 computation (clarification A1, D-03-35).
- Badge as a Server-Component-safe file with a `label` prop, not a client component calling `useI18n`.
- No ADR needed: no project-wide convention or boundary changes.

## AC → test matrix

| AC   | Test level  | Test file                                                                                       | Cases (incl. boundaries)                                                                                                                                                                                                                                                                                                         |
| ---- | ----------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | component   | `apps/web/src/features/goals/components/goal-overdue-badge.spec.tsx` (create)                   | renders the label with `badge badge-warning`; `Clock` svg is `aria-hidden="true"`; no role/focusable.                                                                                                                                                                                                                            |
| AC-1 | component   | `apps/web/src/features/goals/components/goal-details.spec.tsx`                                  | `overdue: true` → Deadline `dd` holds the date and "Overdue" with `badge-warning` and an `aria-hidden` svg; title badges have no "Overdue"; badge appears once.                                                                                                                                                                  |
| AC-1 | unit        | `apps/web/src/features/goals/utils/require-goal.spec.ts` (fixture only)                         | the returned Goal still equals the read data, `overdue` included.                                                                                                                                                                                                                                                                |
| AC-2 | component   | `apps/web/src/features/goals/components/goal-details.spec.tsx`                                  | `overdue: false` with a past deadline; completed; archived; Goal of an archived Project → no `/overdue/i` text (extend the assertion of "shows no banner…"); `deadline: null` + `overdue: false` → "No deadline" and no badge; `overdue: true` is never inferred from a past date (past date + false → none).                    |
| AC-3 | component   | `apps/web/src/features/goals/components/goal-details.spec.tsx`                                  | `it.each(['en','uk'])`: "Overdue" / "Прострочено"; the badge's parent has `inline-row`; Project and Status rows also use `inline-row`.                                                                                                                                                                                           |
| AC-3 | unit        | `update` `apps/web/src/features/i18n/utils/messages.spec.ts`                                    | `GOAL_DETAILS_KEYS` gains `'overdue'` (key parity en/uk, non-empty).                                                                                                                                                                                                                                                             |
| AC-4 | unit        | `update` `apps/web/src/lib/api/get-goal.spec.ts`                                                | success cases now carry `overdue` in `apiBody` and the expected `data`; new: `overdue: true` with a deadline and `false` returned as sent; missing, `null`, `"true"`, `1` → `unexpectedFailure`; `true` + `deadline: null` → `unexpectedFailure`; `false` + `deadline: null` → ok; unexpected result is never a default `false`. |
| AC-4 | unit        | `apps/web/src/lib/api/list-goals.spec.ts` (unchanged, must stay green)                          | list items without `overdue` still accepted.                                                                                                                                                                                                                                                                                     |
| AC-4 | unit        | `apps/web/src/features/goals/components/goal-details-gate.spec.tsx` (fixture only)              | the gate passes the read value, `overdue` included, to `GoalDetails`.                                                                                                                                                                                                                                                            |
| AC-4 | integration | `apps/web/src/app/api/goals/[id]/route.int-spec.ts` (fixture only: `nestGoal` `overdue: false`) | the existing post-PATCH `getGoal` reads still succeed.                                                                                                                                                                                                                                                                           |
| AC-5 | unit        | `apps/web/src/styles/theme.spec.ts`                                                             | `['warning-text', 'warning-soft', 4.5]` in the `it.each` pairs; `--warning` is still `#d97706`; `--color-warning-text` maps to the token.                                                                                                                                                                                        |
| AC-3 | manual      | HUMAN_ACCEPTANCE, spec "Manual check" steps 1–4                                                 | 320/360/640/1024/1440 px in `en` and `uk`: badge beside the date, wraps below it when narrow, no horizontal page scroll; complete/archive → badge gone; P2 badge is the darker orange. Evidence: screenshot or note per width. Recorded in `tests.md` as `not met`.                                                              |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web typecheck`,
  `lint`, `test` (the matrix files above).
- `API_BASE_URL=http://localhost:3999 pnpm --filter @archipelago/web test:int` (needs `pnpm db:up`);
  the `route.int-spec.ts` reads go through the new check.
- `pnpm format:check` on the changed files; `pnpm --filter @archipelago/web build`.
