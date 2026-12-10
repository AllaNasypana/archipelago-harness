---
artifact_type: implementation_plan
story: US-04-10-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-04/US-04-10-web/story.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-10-web/spec-review.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
---

# US-04-10-web — Plan

## Approach

The Add dialog reads the chosen Date's total through the delivered `getContributionTotal` request
(`from = to = date`, no redirect) under its own query key. A pure util compares total + entered
Duration with 1440. One hook turns that into the warning text (or `null`); `useContributionForm`
returns it and `ContributionForm` renders it through a render-only `DayTotalWarning` placed after
the Note and before the `saveFailed` banner. No api, BFF, `lib/api` or request change; Save,
`requestId`, `hasChanges` and Enter handling are untouched. Simplest because everything
reusable already exists and the only new pieces are one util, one query-options util, one hook,
one component and one string.

## Changes

Paths are under `apps/web/src/` unless noted; `F` = `features/contributions`.

| #   | File                                                      | What and why                                                                                                                                                                                                                                                                                                                                                                                                                    | AC        |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1   | `F/constants.ts` (modify)                                 | `CONTRIBUTION_DAY_TOTAL_QUERY_KEY = ['contributions','day-total'] as const` (under `CONTRIBUTIONS_QUERY_KEY`); `DAY_MINUTES = 1440`.                                                                                                                                                                                                                                                                                            | 1, 5, 6   |
| 2   | `F/utils/to-duration-minutes.ts` (modify)                 | Drop private `TOTAL_MAX`, import `DAY_MINUTES` (one home; spec Open point 3). No behavior change; its spec covers it.                                                                                                                                                                                                                                                                                                           | 2, 3      |
| 3   | `F/utils/exceeded-day-total.ts` (create)                  | `exceededDayTotal(dayTotalMinutes: number, duration: DurationResult): number \| null`: `duration.ok` and sum `> DAY_MINUTES` gives the sum, else `null`.                                                                                                                                                                                                                                                                        | 1-3       |
| 4   | `F/utils/contribution-day-total-query.ts` (create)        | `contributionDayTotalQueryOptions(date: string)` gives `{ queryKey: [...CONTRIBUTION_DAY_TOTAL_QUERY_KEY, date], enabled: date !== '', queryFn }`; `queryFn` returns `getContributionTotal({ from: date, to: date }, () => false)`; never throws.                                                                                                                                                                               | 1, 5, 6   |
| 5   | `F/hooks/use-day-total-warning.ts` (create)               | `useDayTotalWarning(date: string, hours: string, minutes: string): string \| null` (renamed from the spec's name, review F2). `useQuery` on #4, no `placeholderData`; when `data?.kind === 'total'`, `exceededDayTotal(data.total.totalMinutes, toDurationMinutes(hours, minutes))`; text via `formatMessage(texts.dayTotalOver, { date: formatCalendarDate(locale, date), total: formatDuration(locale, sum) })`, else `null`. | 1-3, 5, 6 |
| 6   | `F/hooks/use-contribution-form.ts` (modify)               | Call `useDayTotalWarning(date, hours, minutes)` with the watched values; return `dayTotalWarning`. Nothing else changes.                                                                                                                                                                                                                                                                                                        | 1, 4, 7   |
| 7   | `F/components/day-total-warning.tsx` (create)             | `DayTotalWarning({ text }: DayTotalWarningProps)`, `DayTotalWarningProps = { text: string \| null }`. Markup as in spec Design (always-mounted `role="status"` with `empty:-mt-5`; box, `TriangleAlert` `aria-hidden`, `<p>`). Classes stay in this JSX.                                                                                                                                                                        | 1, 2, 7   |
| 8   | `F/components/contribution-form.tsx` (modify)             | Render `<DayTotalWarning text={dayTotalWarning} />` after `DescriptionField`, before the `saveFailed` `Banner` and `.form-actions`.                                                                                                                                                                                                                                                                                             | 1, 7      |
| 9   | `features/i18n/messages/{en,uk}.json` (modify)            | Add `contributions.form.dayTotalOver` (spec Strings), next to `saveFailed`.                                                                                                                                                                                                                                                                                                                                                     | 1         |
| 10  | `test/contribution-form-harness.tsx` (modify; TEST_FIRST) | `routeBff(fetchMock, { post, total })`: answers by URL, a fresh `Response` per call (`GET /api/contributions/total` default `200 {totalMinutes:0,count:0}`); `postCalls(fetchMock)` returns the POST calls only.                                                                                                                                                                                                                | setup     |

Unchanged: `requests/get-contribution-total.ts`, `utils/contribution-total-query.ts`, the total BFF
route, `lib/api`, `types.ts`, `index.ts`, query provider, the Edit dialog (US-04-18-web), Goal
Details (US-04-12-web inherits via `ContributionForm`).

## Impact

- **Every spec that mounts `ContributionForm` now makes one extra `GET` on open** (Date defaults to
  today, `enabled`), so a shared `mockResolvedValue(bff(201, …))` is read twice (a `Response` body is
  readable once) and `fetchMock` call counts and indexes shift. Affected existing tests, all
  expectation-level on call count/index, therefore `update` rows below: `contribution-form.spec.tsx`
  (l. ~234, ~306), `add-contribution.spec.tsx` (l. ~100, ~292, ~304),
  `use-contribution-form.spec.tsx` (l. ~122, ~161, ~166, ~180, ~271, `sentBody(n)`),
  `use-contribution-form-saved.spec.tsx` (check for the same pattern). New expectation: the same
  assertions over `postCalls(fetchMock)`, mocks set through `routeBff`; no assertion about the
  POST body, status, `requestId` or outcome changes.
- Query keys: the new `['contributions','day-total',date]` falls under `CONTRIBUTIONS_QUERY_KEY`, so
  the form's `onSettled` invalidation re-reads it; the `['contributions','list']` and
  `['contributions','total',…]` caches and their tests are unaffected.
- Must not change: Save payload, `requestId`, field-error flow, `hasChanges`, Enter/Tab order, dialog
  focus trap, the list total hook, `Banner`.
- Spec-review F1: tests assert only "no warning while loading / failed" and "never the previous
  Date's total"; none asserts that a failed Date stays failed when chosen again. F3: US-04-18-web
  imports `DayTotalWarning`, not its classes.
- Over-count once after a timed-out-but-committed save (spec Open point 1): accepted, not designed
  around.

## Patterns

| §   | Topic           | How the plan follows it (Changes #)                                                                  |
| --- | --------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | React Compiler  | No memo hooks; warning derived in render: #5.                                                        |
| 7   | BFF errors      | Existing GET read; `401` is `failed`, no redirect, no new route: #4.                                 |
| 8   | File roles      | utils #3 #4, hook #5 #6, render-only component with props type #7, constants #1.                     |
| 9   | Styles          | One-use class set stays in the JSX (`Banner` differs: `p-4`, `h2`); existing `--warning` tokens: #7. |
| 10  | Localization    | One `en` + `uk` key; `formatCalendarDate` / `formatDuration` / `formatMessage`, no `Intl.*`: #5, #9. |
| 10a | Form primitives | No field or schema change; sibling of the Note field: #6, #8.                                        |
| 12  | Tests           | No clock read; `fetch` stubbed per URL; role queries: #10.                                           |

## Migration

None (no Prisma, no `bff` schema change).

## Decisions

- No new library. TanStack Query (existing) reads the total; options live in a util as in
  `contribution-total-query.ts`.
- Separate query key and a never-throwing `queryFn` instead of reusing `contributionTotalQueryOptions`
  (spec; D-04-28 Q1): reusing it would share cache with a list filtered to that day and throw
  `session_ended` into `useSessionClearRedirect`.
- `enabled: date !== ''`: an empty date is dropped by `contributionFilterParams` and the BFF would
  answer the current week.
- Hook renamed `useDayTotalWarning` (F2); the file is `use-day-total-warning.ts`.
- No Next.js API, file convention or config is used, so no `node_modules/next/dist/docs/` citation
  applies. No ADR needed (ADR-014, ADR-020 only followed).

## AC → test matrix

| AC            | Test level | Test file                                                                                                                                  | Cases                                                                                                                                                                                                                                                                                            |
| ------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1, 2, 3       | unit       | `apps/web/src/features/contributions/utils/exceeded-day-total.spec.ts`                                                                     | 1439+1 → null; 1440+1 → 1441; 1380+60 → null; 1380+61 → 1441; 0+1440 → null; invalid Duration (`duration_range`, `minutes_range`) with T=1440 → null                                                                                                                                             |
| 1, 5, 6       | unit       | `.../utils/contribution-day-total-query.spec.ts`                                                                                           | key `['contributions','day-total',date]` under `CONTRIBUTIONS_QUERY_KEY`, not `'list'`/`'total'`; `enabled` false for `''`, true for a date; `queryFn` requests `from=to=date` only; `401 session_expired` → `failed`, no throw; `500` / network / malformed `200` → `failed`                    |
| 1–3, 5, 6     | hook       | `.../hooks/use-day-total-warning.spec.tsx`                                                                                                 | loading → null; T=1380 + 1 h 1 min → `en` text with the `formatDuration` total (24 h 1 min); `uk` text; 1440 exactly → null; failed / `401 session_*` / malformed → null; Date change → null until new read, never the old total; empty and invalid Duration → null; a cached Date shows at once |
| 1–7           | component  | `.../components/day-total-warning.spec.tsx`                                                                                                | `text` null → empty `role="status"`, no icon; `text` → status holds the sentence, icon `aria-hidden`                                                                                                                                                                                             |
| 1, 2, 3, 6    | component  | `.../components/contribution-form.spec.tsx` (new describe "daily total (US-04-10-web)")                                                    | warning appears in `role="status"` as Hours/Minutes are typed, no submit (AC-1); 1440 none / 1441 shown, back below 1440 removes it, Date change removes it (AC-2); empty Duration and Minutes `60` show none (AC-3); loading Date → none (AC-6); `en` and `uk` copy                             |
| 4, 7          | component  | same file                                                                                                                                  | Save with warning shown posts the same body and closes (AC-4); `500` on Save → warning then `saveFailed` alert in DOM order, both above the actions (AC-7)                                                                                                                                       |
| 5             | component  | same file                                                                                                                                  | total read `500`, network error and `401 session_expired`: no warning, no error text, no redirect (`location.replace` not called), dialog open, Save posts (AC-5)                                                                                                                                |
| 1             | unit       | `apps/web/src/features/i18n/messages/messages.spec.ts` (existing parity)                                                                   | new key present in `en` and `uk`                                                                                                                                                                                                                                                                 |
| 4             | component  | update `contribution-form.spec.tsx`, `add-contribution.spec.tsx`, `use-contribution-form.spec.tsx`, `use-contribution-form-saved.spec.tsx` | Same assertions as today (POST count, body, `requestId`, single submit) read through `postCalls(fetchMock)` with `routeBff`-based mocks (Impact); Response reuse removed                                                                                                                         |
| 1, 5 (manual) | manual     | `tests.md` row M1                                                                                                                          | 320 px dialog: the warning wraps inside the dialog scroll area, no horizontal scroll (NFR-006). Evidence: screenshot at 320 px                                                                                                                                                                   |
| 1 (manual)    | manual     | `tests.md` row M2                                                                                                                          | Screen reader: the warning is announced politely once it appears and does not interrupt typing in Hours/Minutes (NFR-005). Evidence: reader name and observed announcement; not met until made                                                                                                   |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` then `pnpm --filter @archipelago/web lint`,
  `typecheck`, `test` (warnings read for the changed files); `pnpm format:check`.
- `pnpm --filter @archipelago/web exec vitest run src/features/contributions src/features/i18n` for
  the contributions and parity specs.
- `rg "Intl\.|toLocale" apps/web/src/features/contributions` shows no new hit; `rg
"border-warning bg-warning-soft" apps/web/src` shows `Banner` and `DayTotalWarning` only.
- Manual M1, M2 above (not made by automation).
