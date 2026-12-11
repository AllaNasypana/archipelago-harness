---
artifact_type: review
story: US-04-11-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-10T15:52:09Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-11-web/spec.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-11-web/plan.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-11-web/tests.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-11-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-06-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-11-web — Review

## Verdict

PASS — every check passes, every AC has a passing test, and the last blocking finding (F4) is resolved. The manual check M1 is left for the human at acceptance.

Previous version: **F4 resolved**. In `goal-contributions-skeleton.tsx:20,23` the Date and Duration bars are now `w-3/4 sm:w-20` and `w-2/3 sm:w-16`, which meets §9 ("Skeleton bars in a shrinking cell use percentage widths below `sm`") and plan #14. The copied `ROW_WIDTHS` is gone (`grep ROW_WIDTHS features/contributions` finds only `contribution-table-fallback.tsx`). The Note bar uses a local `NOTE_WIDTHS` with `sm:`-only widths (its cell is `hidden sm:table-cell`), joined with `cn`, and the row keys are unique. F2 (M1) stays open as non-blocking.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all matched files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. api: 122 files, 2762 tests passed. web: 512 files, 8874 tests passed. web lint: 3 warnings, none in a story file (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 17 files, 303 tests passed |
| `node scripts/pattern-check.mjs e24705e` | 1 | 2 lines, both covered (below) |
| `grep -rn "features/contributions" apps/web/src/features/goals` (plan Checks) | 1 | no output, so no cycle |
| `grep -rn "card flex flex-col gap-4 p-6" apps/web/src` (plan Checks) | 1 | no output |

The two pattern-check lines are `hidden px-4 py-3|py-4 sm:table-cell` in `goal-contribution-table.tsx:39` and `goal-contributions-skeleton.tsx:25`. Both are covered by the exception in 09-styles.md:56: "Column widths, paddings and hide classes stay in the table's JSX" (US-03-04-web).

Test repairs: all 19 test-file SHA-256 hashes match `tests.md` v3. The one recorded repair, `vi.mock('next/navigation')` in the view spec, changes setup only.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | hook (populated, count taken from the total, `en`/`uk` plurals); view (line, table, no row actions); `goal-contribution-table.spec.tsx`; `goal-details.spec.tsx` (slot after Progress); `page.spec.tsx`; `goal-section-strings.spec.ts` | yes |
| AC-2 | `goal-contributions-href.spec.ts`; hook (href without `from`); view (link name and href in `en`/`uk`); gate spec | yes |
| AC-3 | hook (count 0 with entries pending or answered); view `empty` (block texts, no line, table or link, `en`/`uk`) | yes |
| AC-4 | hook (each failure, today `null`, retry targets, `isPending`); view (inline Error, Try again, no toast); `contribution-list-error.spec.tsx` (`inline`); gate spec (`null` today) | yes |
| AC-5 | view `loading`; skeleton spec; `goal-contributions.spec.tsx`; fallback spec (three `section-card` cards); `require-today.spec.ts`; gate spec (`preloadToday` before `requireGoal`) | yes |
| AC-6 | hook (`session_*` stays `loading`); request spec; query-options spec | yes |
| AC-7 | `latest/route.spec.ts`; `list-contributions.spec.ts` (5, and 25 by default); `to-latest-contributions.spec.ts`; `server-entries.spec.ts` | yes |
| AC-1, 2, 5 (M1) | manual: 320 px, keyboard, link target | not made (F2) |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F2 | non-blocking | Manual check | tests.md M1 | M1 has no evidence. The jsdom tests cover AC-1, AC-2 and AC-5. | The human makes the check at acceptance (see For the human). |

Not findings:

- Deviations recorded in implementation.md:
  - `to: today ?? ''` is never sent, because both queries are disabled while today is `null`.
  - `isPending` counts only the failed reads that are being refetched, which are the only reads Try again refetches.
  - `URLSearchParams` keeps the spec's `goalId`, `to` order.
- Inline prop types, such as `GoalContributionsView({ goalId, today }: {...})`, are the existing convention (36 component files at base).
- A `GET /api/contributions/latest` call without `goalId` answers the caller's newest five of the current week. This is harmless: NestJS scopes the Workspace, and the only client always sends both values.

Reviewed and clean:

- **BFF route (§7, §11):** `GET` only, with no `withSameOrigin` and no cookie or session write. It imports through `features/contributions/server` and fixes `LATEST_LIMIT = 5`. It reads only `goalId` and `to` through the schema, answers `no-store` and sends failures through `bffErrorResponse`. No token reaches the client.
- **Cycle and preload (D-04-29, §6):** `features/goals` does not import `contributions`; the page passes the section in as a slot. `preloadToday` uses the same `cache`d read in a `server-only` file.
- **State hook (§1, §8):** values are derived inline with no `useMemo`. The hook follows the spec's precedence `error` → `empty` → `populated` → `loading`. The view has one hook call and only renders.
- **Strings (§10, ADR-020):** `en` and `uk`, CLDR plurals, and the i18n formatters.
- **Keys (§4, ADR-019):** all under `['contributions']` and outside `'list'`.
- **Table (§9a):** the table is named by the heading. Date is `th scope="row"`, with `whitespace-nowrap` only on its span. Below `sm` the Note sits under the Date. There are no row actions.
- **Next.js docs:** the cited docs exist and are not deprecated (`route.md`, `use-router.md`, `link.md`).

## Promote

- **P1** — `apps/web/docs/patterns/08-file-roles.md`: extend the bullet "When a layout component needs a feature's Server Function, the route passes it in as a prop…" with: "Likewise a page section owned by a feature that already imports the receiving one is passed in by the `app/` page as a `ReactNode` slot prop (`<GoalDetailsGate contributions={<GoalContributions params={params} />} />`); the receiving feature renders it in place and never imports that feature. (US-04-11-web, D-04-29)" Index: no new row.
- **P2** — `apps/web/docs/patterns/09-styles.md`: after the first sentence of the `card form-card` bullet, add: "A stacked card section of a details page (heading, then content, `gap-4`) is `card section-card` (`components.css`: `flex flex-col gap-4 p-6`, declared after `.card`); `DetailsSkeleton` cards use it too. (US-04-11-web)" Index: no new row.
- **P3** — `docs/architecture/module-map.md`, web `contributions` row: insert the text below before "; Edit, Delete, Restore: later EPIC-04 stories". Keep the rest of the row and `| delivered | EPIC-04 |`.

  "; Contributions section of Goal Details (`GoalContributions`, passed in by the page as a slot, D-04-29: the api's today from `requireToday` on the server; the total from BFF GET /api/contributions/total with `{ goalId, to: today }`; the five newest entries from BFF GET /api/contributions/latest (limit 5, key ['contributions','latest',{ goalId, to }]); "Total time: <duration> · <count>", a Date/Duration/Note table with no actions, "View all in Contributions" to `/contributions?goalId=&to=<today>`; the EPIC-03 empty block; a section-only Error with Try again; skeleton rows)"
- **P4** — `docs/architecture/module-map.md`, web `goals` row: after "Goal Details page (read on the server;" insert " the Contributions section comes from `contributions` as a slot the page passes in (D-04-29), and `preloadToday` starts the today read with the Goal's;".

## For the human

**Before accepting** (M1, `tests.md`): open Goal Details for a Goal with five entries, one of them with a 300-character Note, in `en` and in `uk`.

1. At 320 px: two columns, the Note under the Date, and no horizontal scroll (NFR-006).
2. Keyboard only: Tab reaches "View all in Contributions" (and Try again in the Error state), with a visible focus ring (NFR-005).
3. Click the link: the list opens with `goalId` and `to` in the URL and shows every entry of the Goal.

Evidence: a screenshot per locale at 320 px, the Tab order, and the opened URL.

What to look at:

- `use-goal-contributions.ts`: the state precedence is the core of the story.
- `components/ui/details-skeleton.tsx` and `components.css` change shared code. `.section-card` equals the old class set, so other details pages look the same.
- Residual risk: the total and the entries come from two reads, so an Add or Delete between them can show a count that differs from the rows. The spec accepts this, and US-04-12-web's invalidation of `['contributions']` refreshes both.
- Follow-up (outside this diff): `ROW_WIDTHS` is still copied between `goal-table-fallback.tsx` and `contribution-table-fallback.tsx`.
