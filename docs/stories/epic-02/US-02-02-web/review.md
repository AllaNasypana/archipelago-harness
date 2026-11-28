---
artifact_type: review
story: US-02-02-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-11-27T10:25:54Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-02-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/tests.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-02-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-02-02-web — Review

## Verdict

PASS — the HUMAN_ACCEPTANCE comment (Create form stale after a create under Activity) is addressed with a guarded `useLayoutEffect` reset and a test; every check passes, every AC has a passing test; only non-blocking findings and manual checks for the human remain.

## Previous findings

| # | State | Evidence |
| - | ----- | -------- |
| F1, F2, F3, F6 | resolved (v3) | unchanged in round 4 |
| F4, F5 | non-blocking, unchanged | F5 carried below |

## Checks

Base `b067f32`; diff = tracked changes + untracked files under `apps/web`.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all matched files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 78 files / 1418 tests; web 215 files / 3130 tests; web lint 0 errors, 1 pre-existing warning (`priority-field.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 11 files, 252 tests |
| Test hashes vs `tests.md` | — | 16/17 equal; `project-list-create-action.spec.tsx` differs only by the declared `beforeEach` block-body repair (accepted in v1) |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `list-projects.spec.ts`, `project-table.spec.tsx`, `project-list-create-action.spec.tsx`, `page.spec.tsx` | yes |
| AC-2 | `project-list-filter-schema.spec.ts`, `search-params-record.spec.ts`, `project-list-href.spec.ts`, `use-project-status-filter.spec.tsx`, `project-status-filter.spec.tsx`, `project-list-gate.spec.tsx` | yes |
| AC-3 | `project-table.spec.tsx`, `project-list-gate.spec.tsx`, `project-status-filter.spec.tsx` | yes |
| AC-4 | `project-list-empty.spec.tsx`, `project-list-gate.spec.tsx`, `project-list-create-action.spec.tsx` | yes |
| AC-5 | (a) `page.spec.tsx`, both fallback specs; (b) `list-projects.spec.ts`, `require-projects.spec.ts`, `project-list-error.spec.tsx`; (c) redirect cases in require/gate/create-action specs | yes; runtime fallback on a filter click: manual M1 |
| AC-6 | `list-projects.spec.ts` (`no-store` on every page) | yes; inclusion after Create: manual M1, no evidence |
| AC-7 | `messages.spec.ts` (19 keys en/uk), `project-page-header.spec.tsx` | yes; 360 px: manual M2, no evidence |
| Human comment | `create-project-form.spec.tsx` → "hidden by Activity after the navigation" (fresh form + second create; unsubmitted draft kept) | yes; red check recorded in `implementation.md` |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F5 | non-blocking | Correctness | `tests.md` manual rows | M1 (AC-5a runtime, AC-6) and M2 (AC-7) have no evidence; automated tests cover the same ACs. | Human makes them (below). |
| F7 | non-blocking | Test repairs | `create-project-form.spec.tsx` | Test file outside `tests.md` changed in IMPLEMENTATION. Only additions (new `describe`, `Activity` import); no existing expectation touched; asked for by the human comment. | None. |
| F8 | non-blocking | Correctness | `use-create-project-form.ts:49-57` | Browser repro of the comment not made (no browser tool); jsdom `Activity` test covers it. | Human checks M3 (below). |

Reviewed round 4: the cleanup follows `next/dist/docs/01-app/02-guides/preserving-ui-state.md` → "Resetting stale status messages" (ref-guarded `useLayoutEffect` cleanup); it reuses the existing `hasSucceeded` ref, so the double-submit lock holds until the page hides; deps `form.reset` (RHF control) and `mutation.reset` (TanStack observer, bound) are stable, so the cleanup does not fire on re-render; a real unmount only resets an unmounted form (harmless); no `useMemo`/`useCallback` (§1). Rest of the diff unchanged since v3 (re-read: `list-projects.ts`, `require-projects.ts`, gate, create action, page).

## Promote

- **P1** — `apps/web/docs/patterns/06-suspense.md`, after the bullet "Filter changes run in `useTransition`…", insert:
  `- Exception: a list read in a gate (no TanStack Query) whose read is uncached and session-bound changes its filter with \`Link\`s; during the change its \`<Suspense>\` fallback (skeleton rows) replaces the list instead of a dimmed list, since the read cannot be prefetched (\`02-guides/optimizing-prefetching.md\`). (US-02-02-web, Q5 a)`
  Index row 6 unchanged.
- **P2** — `apps/web/docs/patterns/10a-form-primitives.md`, new last paragraph:
  `A form that navigates away after success stays mounted and hidden under Activity (\`cacheComponents\`). Its hook resets the form, the mutation and the "succeeded" lock in a \`useLayoutEffect\` cleanup guarded by that ref, so a finished submit starts fresh and an unsubmitted draft survives (\`02-guides/preserving-ui-state.md\` → Resetting stale status messages). Test it in \`<Activity mode>\` toggled hidden → visible. (US-02-02-web)`
  Index row 10a, append to "In one line": `; a form hidden by Activity after success resets in a layout-effect cleanup`.

## For the human

**Before accepting** (manual checks, no evidence yet):

1. **M1 (AC-6, AC-5a):** create a Project; open Projects from the sidebar → it is listed. Open it, press Back → record whether the list includes it (observation). On the list click Archived, then All → the pill is selected at once, skeleton rows, then the table; Back/Forward steps through the filters.
2. **M2 (AC-7):** at 360 px, `en` and `uk`: Active, All, an empty view, Error (API stopped) → no horizontal page scroll; Create stacks full width; View icon hidden, Name links work.
3. **M3 (your comment):** create a Project, then open Create Project again (sidebar → Projects → Create, or Back) → empty fields, no priority, "Create Project" (not "Creating…"), a second create works; type a draft, leave without submitting, come back → draft kept.

Then look at: `use-create-project-form.ts` (the round-4 cleanup, a US-02-01-web file changed at your request); `project-list-create-action.tsx` (Create hidden only for an empty Active/All view, shown on Error); header Create appearing only after the read streams (spec F3). Residual risk: gate and header action share one read via React `cache`; in separate renders the list is read twice (correct, slower). Follow-up: US-02-04-web adds the Edit row action to `ProjectTable`.
