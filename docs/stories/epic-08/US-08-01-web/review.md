---
artifact_type: review
story: US-08-01-web
layer: web
version: 2
status: APPROVED
verdict: PASS
updated_at: 2026-12-27T08:12:23Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-web/plan.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/tests.md, version: 1 }
  - { path: docs/stories/epic-08/US-08-01-web/implementation.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-01-api/spec.md, version: 2 }
---

# US-08-01-web — Review

## Verdict

PASS — every check passes, every AC is asserted by a passing test, and the three blocking findings of
version 1 are resolved with no new finding.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL and Mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12 tasks (11 replayed from the cache, the build run again); web 14377 tests, api 4005; 3 web lint warnings, none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 23 files, 383 tests |
| `caffeinate -d -u pnpm --filter @archipelago/web test:browser` | 0 | 294 passed in three browsers, against the `pnpm dev` already running from `apps/web`; the `✘` lines are the expected failures of `sign-up-failure` |
| `node scripts/pattern-check.mjs 8f97259`, and `--gate` | 0 | nothing found |
| SHA-256 of the 12 test files of `tests.md` | — | 11 equal; `e2e/reflection-overview.browser-spec.ts` differs by the recorded repair (F3) and has the hash `implementation.md` gives |

## AC coverage

`O` = `reflection-overview/index.spec.tsx`; `B` = `e2e/reflection-overview.browser-spec.ts`; `H` = `e2e/no-horizontal-scroll.browser-spec.ts`.

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `O` rows (3); `page.spec.tsx`; `list-past-weeks.spec.ts`; `route.spec.ts`; `B` year of past weeks (real data) | yes |
| AC-2 | `O` Load more (3); `route.spec.ts` cursor cases; `get-past-weeks-page.spec.ts`; `B` | yes |
| AC-3 | `O` first week (`en`, `uk`), one request; `H` first week on a real new account | yes |
| AC-4 | `O` line and links (3), its absence in the AC-3 and AC-5 cases; `reflection-week-href.spec.ts` | yes |
| AC-5 | `O` loading, load error (4), later re-read; `page.spec.tsx` fallback | yes |
| AC-6 | `O` ended session, first and next page; `route.int-spec.ts` (row kept, no cookie) | yes |
| AC-7 | `O` focus of Try again (4); `B` (3); `H` 320 px in every state, and the table at 320, 640, 768 px | yes |

## Findings

All from version 1; none is new.

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | blocking, resolved | Readability | `apps/web/src/features/reflections/types.ts:16` | `UsePastWeeks` repeated members of `PagedList<T>` | Derived with `Pick<PagedList<PastWeek>, …>`; the unused imports are gone |
| F2 | blocking, resolved | Readability | `apps/web/src/lib/api/list-past-weeks.ts:9` | A private copy of `isRecord` | Imported from `./get-weekly-plan`; the copy is deleted |
| F3 | blocking, resolved | Readability | `apps/web/e2e/reflection-overview.browser-spec.ts:59` | `href!` inside a hand-escaped `RegExp` | A `toHaveURL` predicate compares path and query with the same `href`. Technical, listed under Test repairs, and no looser: the `href` is still matched against its pattern first |

The one deviation from the plan (`WeekTableFrame` reads its column names itself, no `columns` prop) is
justified: both callers would pass the same object.

## Promote

**P1** — `apps/web/docs/patterns/09a-interactive-elements.md`, new bullet after "Load More". No index entry.

```markdown
- Try again of a load Error block that keeps the focus: `Button keepFocus isLoading` with
  `useRetryButton({ onRetry, isPending })` (`src/hooks`). It ignores a press while pending and moves
  a focus left on the button to the page title when the block is replaced; never copied per feature.
  (US-07-01-web, US-08-01-web)
```

**P2** — `apps/web/docs/patterns/12-tests.md`, new sub-bullet under "Browser checks (ADR-021)". No index entry.

```markdown
  - Past weeks: `moveBackWeeks(email, weeks)` (`e2e/past-weeks.ts`) with the email `signUp` returns,
    called while no signed-in page is open (`page.goto('about:blank')` first). It runs the api's local
    `test-account:move-back`, the one approved departure from "never a seed or a table write"
    (D-08-04). Data is made through the application first, then moved. (US-08-01-web)
```

**P3** — `docs/architecture/module-map.md` → Web features, replace the `reflections` row:

```markdown
| `reflections` | Weekly Reflection `/reflection` (US-08-01-web): the overview of the past weeks as the api lists them, 25 a page, read with `usePagedList` under the key `['reflections', 'list']` through `GET /api/reflections/weeks` (`lib/api/list-past-weeks.ts`; only `cursor` is forwarded); each week links to `/reflection?week=<Monday>` (`reflectionWeekHref`), its badge follows the api's `status` and its time of finalization is shown in the week's own timezone; with no past week, the empty state with the api's `firstWeekEnd`; the web computes no week and no date; `?week=` is not read yet; the week page and the finalization are later stories | delivered | EPIC-08, ADR-013, ADR-014, ADR-019, D59, D62, D-08-10 |
```

## For the human

- **Look at:** `use-retry-button.ts` and `use-dashboard-retry.ts`. The Dashboard's Try again moved to a
  shared hook with the same logic; its spec is unchanged and passes. `usePagedList` changed in types only.
- **Seen in Chromium** at version 1 of this review (not a stage check; the edits since change no markup): rows with Load more at 320 and 1280 px (`en`), 320 and
  768 px (`uk`), Empty (`en`) and Load error (`uk`) match the mockup and its listed corrections.
- **Until US-08-02-web** a week link opens this same overview, as the story states; that story replaces
  the last step of the browser check.
- **Real Finalized rows** were not seen in a browser: the web has no Finalize yet, so those rows are
  stubbed BFF answers. The Finalize story (US-08-09-web) can show one end to end.
- No deferred manual check. Real Safari stays with US-08-01-ops.
