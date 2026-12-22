---
artifact_type: review
story: US-06-19-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-16T14:55:32Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-19-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
verdict: PASS
---

# US-06-19-web — Review

Paths under `apps/web/src/`; `f/` = `features/focus/`.

## Verdict

PASS. Rerun on `implementation.md` v2: F1 and F2 are fixed, every check passes, every AC is covered, and no blocking finding remains.

## Previous findings

| # | Status | Evidence |
| --- | --- | --- |
| F1 | resolved | `week-control/index.tsx:28` now has the root `<div>` on one line; `pnpm format:check` exit 0 |
| F2 | resolved | `features/focus/.gitkeep` deleted (`git status`: `D`) |

Since v1, only `f/components/week-control/index.tsx` (format only) and `f/.gitkeep` changed in `apps/web/src` (`find -newer review.md`, generated Prisma files aside).

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached). web test: 627 files, 11307 passed. api test: 158 files, 3599 passed. Lint: 0 errors, 3 old warnings (`priority-field`, `edit-goal.spec`, `edit-project.spec`), none in the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 21 files, 361 passed |
| `node scripts/pattern-check.mjs --gate` (plan → Checks) | 0 | 0 lines |
| `node scripts/pattern-check.mjs d8ff700` | 1 | the same 11 §8 false positives on `f/components/*/index.tsx` as v1; §8 makes `index.tsx` the component's file (N1) |

Test hashes: 21 of 22 files match `tests.md`. `f/utils/require-week-view.spec.ts` differs by the one recorded technical repair (`implementation.md` → Test repairs: `as unknown as PlanningState`); 23 cases, no `.skip`/`.todo`/`.only`, package total unchanged at 11307.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `f/utils/require-week-view.spec.ts` (no week, accepted week, one read); `week-control/index.spec.tsx` (range name); `week-badge-gate/index.spec.tsx`; `lib/api/get-week-planning-state.spec.ts` | yes |
| AC-2 | `require-week-view.spec.ts` (`9999-12-21` → `9999-12-20`, `9999-12-27` bare, loop guard, tab kept, no-shape with no read); `weekly-focus-query-schema.spec.ts` (non-date, repeated) | yes |
| AC-3 | `week-step-hrefs.spec.ts`, `weekly-focus-href.spec.ts`, `week-control/index.spec.tsx` (hrefs, `aria-disabled` and its description, `null` neighbours, current-week link) | yes |
| AC-4 | `ui/date-picker/index.spec.tsx` (week mode, beyond week, dimmed and skipped days, no lower limit, footer, icon); `week-control/index.spec.tsx` (day push, shown-week day, This week, dimmed days) | yes |
| AC-5 | `week-badge-kind.spec.ts`, `week-badge-gate`, `week-banner-gate`, `week-tab-gate` specs (beyond block only on Plan) | yes |
| AC-6 | `week-tabs/index.spec.tsx`, `weekly-focus-query-schema.spec.ts`, `weekly-focus-href.spec.ts`, `week-tab-gate` spec | yes |
| AC-7 | `page.spec.tsx`; the three fallback specs; `week-load-error`, `week-control-gate` specs; `hooks/use-week-focus.spec.tsx`; `pending-week-focus.spec.ts`; the session and Load error rows of `require-week-view.spec.ts` | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| N1 | non-blocking | Patterns | `scripts/pattern-check.mjs` (§8 rule) | Flags each feature `components/<name>/index.tsx` because it compares the function name with `index`. §8 covers these files | Harness owner: compare with the folder name for `index.tsx` (outside this stage's write scope) |
| N2 | non-blocking | Patterns | `f/components/week-control/index.tsx:22-23`, `week-load-error/index.tsx:15-17` | §8 "one hook call (plus context hooks)": `WeekControl` calls `useWeekFocus` and `useWeekCalendar`. `WeekLoadError` calls `useRetryLoad`, `useWeekFocus` and `useSearchParams`. Existing precedent calls two (`unverified-banner.tsx`, `add-contribution-dialog.tsx`) | (a) fold each into one hook (`useWeekControl`, `useWeekLoadError`); (b) keep, as the precedent does |
| N3 | non-blocking | Readability | `f/hooks/use-week-calendar.ts:15-17` | Repeats the guard-then-push of `useGuardedNavigate` (`components/ui/guarded-link/`). That hook takes its `href` when called, so it cannot take a day chosen later | Keep. Or, when a second caller needs it, add a call-time-href variant to `components/ui/guarded-link` |
| N4 | non-blocking | Checks | `apps/api/src/modules/focus/domain/expected-attention.spec.ts:93` | The property case "for every list of 5 Goals" timed out (5.8 s) once in the v1 full run and passed alone; it passed in this run (cached). Not this story's code | Follow-up for US-06-05-api's owner: a per-test timeout or fewer runs |
| N5 | non-blocking | Patterns | `styles/components.css` `.tab-link` | A link with hover and focus states lives in `components.css`, but §9 gives interactive elements `components/ui/<name>/`. The spec (Design → Tabs) and plan #27 chose this. The fallback puts the class on a `<span>`, which then takes `hover:text-foreground` | Keep for now. A `TabLink` primitive in `components/ui` when a second page uses tabs |

Accepted deviations: `goal-banner.tsx`, `.icon-link` and `.tab-bar` follow §9, because each class set appears a second time. `week-marked-link/` has its own folder because it is imported from three folders (§8). `read-week-query.ts` and `week-focus-target.ts` are in `utils/` (§8). Next.js APIs (`RedirectType.replace`, `PageProps`, `useSearchParams` in `<Suspense>`) and the doc paths the plan cites exist in `node_modules/next/dist/docs/01-app/`.

Security and boundaries: the adapter is `server-only`, takes its token from `getLiveAccessToken`, uses `no-store` and a timeout, and never logs or throws. Client props carry dates only. There is no route handler, cookie write or `bff` schema change. `session_*` goes through `redirectIfSessionEnded`. No week is computed: dates come from the planning state, `GET /weeks/today` and `GET /weeks/of` (ADR-014, D-06-24). `null` neighbours are handled as US-06-18-api AC-2 states.

## Promote

- P1. Change this row in `docs/architecture/module-map.md` → Web features:
  `` | `focus` | Weekly Focus page `/weekly-focus` (US-06-19-web): `?week=<Monday>` (the current week without it) and `&tab=plan|comparison|history` in one Zod schema; `requireWeekView` (`React.cache`, `server-only`) reads `GET /weeks/today` and `GET /focus/planning-state` (`lib/api/get-week-planning-state.ts`) and corrects a refused `week` through `GET /weeks/of` (`redirect` replace, tab kept, D-06-06); badge, past-week banners, week control (Previous / Next from `previousWeekStart` / `nextWeekStart`, Next `aria-disabled` from the last plannable week, the `DatePicker` week calendar capped at `lastPlannableWeekEnd`, "Go to the current week"), the beyond-range block, tab links with section cards; focus returns to the control used after a week or tab change (`pending-week-focus`); later Weekly Focus parts | delivered | EPIC-06 | ``
- P2. Add to `apps/web/docs/patterns/09-styles.md`, after the `.inline-row` line:
  `- A text link with an icon beside its label uses .icon-link (components.css: link inline-flex items-center gap-1 text-sm). Page section tabs are links in .tab-bar, each .tab-link, the selected one aria-current="page". (US-06-19-web)`
- P3. Add to `apps/web/docs/patterns/09-styles.md`, after the `PillLink` line:
  `- A week chooser is the shared DatePicker with week={{ start, end }} (range shown, whole week drawn chosen, icon before the text, hidden below xs) and an optional footer(choose) under the grid; dates come from the api (ADR-014). (US-06-19-web)`

## For the human

- Deferred to the epic's verification pass: 5 check(s), `tests.md` → Deferred manual checks.
- Look at: `f/utils/require-week-view.ts` (resolution order and loop guard), `f/hooks/use-week-focus.ts` with `pending-week-focus.ts` (focus mark in module state), and the `DatePicker` week branch (`mode="range"`).
- Decide N2 (fold the hooks or keep), N3 and N5. N1 is a fix to `scripts/pattern-check.mjs`. N4 is a flaky api test to hand to its owner.
- F8 (spec → Open points): a mark left after Stay on the leave guard is cleared by the plan-form story that arms the guard.
