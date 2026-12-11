---
artifact_type: review
story: US-00-26-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-08T19:27:02Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-26-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-26-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-26-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-26-web — Review

## Verdict

PASS — every check is green, every AC is covered by a passing test, the diff matches the spec and
the plan, and there are no blocking findings.

## Checks

Run from the repo root against base `20d137a` plus the untracked story files.

| Command                                          | Exit | Result                                                  |
| ------------------------------------------------ | ---- | ------------------------------------------------------- |
| `pnpm db:up`                                     | 0    | up                                                      |
| `pnpm --filter @archipelago/api prisma:generate` | 0    | generated                                               |
| `pnpm --filter @archipelago/web prisma:generate` | 0    | generated                                               |
| `pnpm format:check`                              | 0    | all files use Prettier style                            |
| `pnpm turbo run lint typecheck test build`       | 0    | 12/12 tasks; web 426 files / 7476 tests; api 2243 tests |
| `pnpm --filter @archipelago/web test:int`        | 0    | 16 files / 293 tests                                    |
| Plan: vitest on the shared hook, goals, projects | 0    | 132 files / 2890 tests                                  |
| Plan: `grep -rn "@/features"` on the hook, types | 1    | no match                                                |
| Plan: `git diff --stat` and untracked files      | —    | only Changes #1–#6; project spec, query utils untouched |

- Turbo: web lint, typecheck, test and build ran (cache miss); the api tasks were cache hits.
- Web lint: 3 warnings, in `priority-field.tsx`, `edit-goal.spec.tsx` and `edit-project.spec.tsx`.
  All three files existed before this story, and it did not touch them.

## AC coverage

Test files are under `apps/web/src/`.

| AC   | Test                                                                                                          | Passing |
| ---- | ------------------------------------------------------------------------------------------------------------- | ------- |
| AC-1 | `use-goal-list.spec.tsx`: existing groups, plus 2 new cases ("loading, never none…", "none … own empty page") | yes     |
| AC-2 | `use-project-list.spec.tsx` and `project-list-create-action.spec.tsx`, neither edited                         | yes     |
| AC-3 | session-end groups of both specs, 2 new Goals cases, 4 predicate cases in `use-paged-list.spec.tsx`           | yes     |
| AC-4 | focus groups of both specs; `use-paged-list.spec.tsx` "passes its focusKey…"                                  | yes     |
| AC-5 | `use-paged-list.spec.tsx` (5 shape cases); typecheck, lint, the `@/features` grep                             | yes     |

The AC-3 predicate cases each assert one read call, which shows there is no retry.

## Findings

| #   | Severity     | Part        | File:line                                       | Finding                                                       | Fix                    |
| --- | ------------ | ----------- | ----------------------------------------------- | ------------------------------------------------------------- | ---------------------- |
| F1  | info         | Test repair | `hooks/use-paged-list.spec.tsx:43`              | Hash differs from `tests.md`; the repair is technical (below) | none                   |
| F2  | info         | Correctness | `types/paged-list.ts:7`                         | Plan deviation: `TQueryKey` generic and `unknown` page param  | none                   |
| F3  | info         | Correctness | `hooks/use-paged-list.spec.tsx`                 | Focus case narrowed from the spec, as the plan says (below)   | none                   |
| F4  | non-blocking | Readability | `use-goal-list.ts:11`, `use-project-list.ts:13` | Doc comments cite "AC-3: previous rows stay, dimmed"          | drop or qualify the AC |

- **F1:** I added the `<Row>` type argument back and ran Prettier. The result reproduces the
  `tests.md` hash `821cb3…` exactly, so the only change is the one listed in
  `implementation.md` → Test repairs. `use-goal-list.spec.tsx` matches its `tests.md` hash.
- **F2:** `implementation.md` justifies both changes. Neither uses a cast or `any`, and the spec
  left this generic open.
- **F3:** The spec → Tests asked for a check that a `focusKey` change drops the old plan. The plan
  narrowed it, following spec review F3, to "focusKey reaches `useLoadMoreFocus`".
- **F4:** The "AC-3" in these comments is from the old list stories' numbering. In this story,
  AC-3 is the session end.

Other parts:

- **Spec view rule:** `view()` matches rows 1–6. X1 and X2 now give `loading` for Goals (D-04-19).
  Load More state, activation and retry match the spec table.
- **Boundaries and security:** no BFF route, `server-only`, `bff` schema, token or secret change.
  The ended session still goes through `useSessionClearRedirect`, which leads to
  `/api/session/clear` (D-03-41). The hook sets neither `retry` nor `refetchOnWindowFocus` (D-03-42).
- **Contract:** no api change and no shared vectors.
- **Patterns:**
  - §1: no memoization.
  - §4: `keepPreviousData` and the dimming are kept, and the wrappers still parse the filters.
  - §5: global query defaults.
  - §8: the hook is in `src/hooks/` and its types in `src/types/`. It imports no feature, has one
    hook per file, and is used by two features.
  - §9a: `useLoadMoreFocus` is reused.
  - §11: the redirect stays in the wrappers.
  - §12: `renderHook` with a test `QueryClient`.
  - §13: no navigation.
  - Every row of plan → Patterns holds.
- **Framework:** no new Next.js API. The doc the plan cites,
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`,
  exists.
- **Scope:** web layer only. No string, component or query utility changed.

## Promote

- **P1** — `apps/web/docs/patterns/04-url-filters.md`: append to the bullet "A paged list
  (ADR-013)":

  > Every paged list is read through `usePagedList` (`src/hooks/use-paged-list.ts`). Its feature
  > wrapper passes the list's `infiniteQueryOptions`, a focus key (the parsed filters) and an
  > `isSessionEnded(error)` predicate, then renames `items`. A first page with no row is `loading`
  > while it is placeholder data and after an ended session. It is never Empty, and there is no
  > per-list option. (US-00-26-web, D-04-19)

  Index row 4 needs no change. The module map needs no row: this is a shared hook, not a feature
  or module.

## For the human

- **What to look at:**
  - `apps/web/src/hooks/use-paged-list.ts`, now the one home of the Load More mechanic.
  - The two wrappers, each now about 20 lines.
- **Intended visible change (D-04-19), Goals List only:**
  - A filter change away from a filter with no Goals now shows skeleton rows while the new rows
    load.
  - After an ended session with no cached row, it shows skeleton rows until `/api/session/clear`
    replaces the page.
- **Residual risk:** low. Both lists run on the same body as before, and the existing hook and
  component specs pass without edits.
- **Follow-ups:**
  - US-04-05-web (Contributions List) reads through `usePagedList`.
  - F4 is an optional cleanup of two comment lines.
