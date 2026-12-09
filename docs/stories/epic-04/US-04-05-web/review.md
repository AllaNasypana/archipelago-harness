---
artifact_type: review
story: US-04-05-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-09T21:34:19Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-05-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-05-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
verdict: PASS
---

# US-04-05-web — Review

Diff: `git diff e7780d2 -- apps packages infra .github` (6 modified files) plus 37 untracked files under `apps/web/src`. Nothing outside `apps/web`; no generated file touched.

## Verdict

PASS — every check passes, every spec AC has a passing test, the diff follows the spec, plan and patterns; the one manual check (AC-6 at 320 px) is left for the human.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | containers up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | "All matched files use Prettier code style!" |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; web lint/typecheck/test/build ran fresh (cache miss), api replayed from cache (no api change). web: 443 files passed; api: 122 files passed |
| lint warnings in diff files | — | 0. The 3 web warnings are in `priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx` (existing, not in the diff) |
| `pnpm --filter @archipelago/web test:int` | 0 | 17 files, 297 tests passed (includes `app/api/contributions/route.int-spec.ts`) |
| plan → Checks (`test -- src/features/i18n …/server-entries.spec.ts`) | — | covered by the full web run above (parity, `intl-scan`, `server-entries`, Goals/Projects parser specs all green) |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `format-duration.spec.ts`; `contribution-table.spec.tsx` (headers en/uk, API order, row header, Goal href, en/uk date + duration, "—", authored text); `contribution-table-frame.spec.tsx`; `(list)/layout.spec.tsx`, `(list)/page.spec.tsx`, `contributions/layout.spec.tsx`; `contribution-messages.spec.ts` | yes |
| AC-2 | `use-contribution-list.spec.tsx` (append with cursor, pending, 4 focus cases, failure keeps rows, Try again same cursor, key without cursor); `contribution-list.spec.tsx` (control after table, no page numbers, failure line en/uk); `contribution-list-query.spec.ts` | yes |
| AC-3 | `contribution-table-fallback.spec.tsx`; `contribution-list-error.spec.tsx`; `contribution-list-empty.spec.tsx`; hook spec (no auto retry, no focus refetch, Try again only) | yes |
| AC-4 | hook spec (`session_invalid`/`expired`/`missing` → `/api/session/clear`, stays `loading`, next page keeps control pending); `get-contribution-list-page.spec.ts`; `route.spec.ts` + `route.int-spec.ts` (no cookie or row change) | yes |
| AC-5 | `contribution-table.spec.tsx` (badge only when `weekFinalized`, icon `aria-hidden`, uk label, empty Actions) | yes |
| AC-6 | `contribution-table.spec.tsx`, `contribution-table-fallback.spec.tsx` (hide classes, `wrap-anywhere`, `line-clamp-2`, % skeleton widths); **manual** 320 px pass not made | classes yes; manual not made (F1) |
| AC-7 | `parse-list-cursor.spec.ts`; `list-contributions.spec.ts`; `route.spec.ts`; `route.int-spec.ts` | yes |

Test repairs: 17 of 18 test hashes match `tests.md`. `contribution-table-fallback.spec.tsx` differs; the change is the one listed under `implementation.md` → Test repairs (`row.children[1]` selects the Goal cell instead of the Date cell's bar). The expected widths are unchanged, so the repair is technical only and accepted.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Correctness | `tests.md` → Manual check | AC-6 manual check (320–1440 px, en/uk, no horizontal scroll) has no evidence; automated tests cover the classes | Human makes it before accepting (below) |
| F2 | non-blocking | Readability | `contribution-table.tsx:7`, `contribution-list.tsx:12`, `contribution-list-error.tsx:8`, `contribution-list-empty.tsx:5` | Props typed inline instead of a named `<Component>Props` type (web AGENTS → naming: "props types are `<Component>Props`"). Non-blocking: each has two or three fields and does not make the code hard to change | Name them `ContributionTableProps` etc. (optional) |
| F3 | non-blocking | Styles | `contribution-table-fallback.tsx:32` | Skeleton Actions cell `px-4` while the column and body cell use `px-2 sm:px-4` (§9 column paddings) | Optional: `px-2 py-4 sm:px-4`, as `goal-table-fallback.tsx` |

Checked with no finding: boundaries (`lib/api/list-contributions.ts` is `server-only`, type-only `@archipelago/api-client` imports; the browser calls only `/api/contributions`; feature `types.ts` imports the row type type-only, as Goals); security (GET without `withSameOrigin` and without `sessionFailureResponse`, §7/§11; Bearer only, no `X-Client-Ip`; `no-store`; `AbortSignal.timeout`; R9 trim drops `version`, `archived`, Project `id`; nothing logged; no secret); contract (URL `limit=25[&cursor]`, `apiFailure` with `fields: ['cursor']`, 200 body shape-checked, matches US-04-05-api → Errors); patterns §1 (no memo hooks), §4 (key `['contributions','list',{}]`, cursor only `pageParam`, list in `(list)` layout, `usePagedList`), §6 (static header, list in `<Suspense>`, no `loading.tsx`/`instant`), §8 (one role per file, `index.ts` exports two names, `.gitkeep` removed), §9 (only existing classes, `wrap-anywhere`, no hex or `style`), §9a (`link`, shared `Button`/`LoadMore`, row header `th scope="row"`), §10 (every string en + uk; `ContributionTable` and `ContributionListEmpty` are directive-free and take `locale` with `getMessages`, rendered from the client `ContributionList`, the same shape as `GoalTable`/`GoalListEmpty` under `GoalList`; `formatDuration`/`formatCalendarDate` from `features/i18n`, no `Intl` outside it), §12; framework (Route Handler `GET`, `LayoutProps`/`PageProps`, `generateMetadata`, route group: `03-file-conventions/{route,layout,route-groups,dynamic-routes}.md`, `04-functions/generate-metadata.md` exist); scope (Goals/Projects parsers change only to call `parseListCursor`, behavior unchanged, their specs green).

## Promote

- **P1** — `apps/web/docs/patterns/10-localization.md`, the ADR-020 bullet, after "`formatInteger(locale, value)` from `@/features/i18n`": insert
  "; a whole-minute duration with `formatDuration(locale, totalMinutes)` ("2 h 30 min" / "2 год 30 хв", a zero part left out, 0 → "0 min"; texts `common.duration.*`) (US-04-05-web)". No new index line.
- **P2** — `apps/web/docs/patterns/04-url-filters.md`, the "A paged list (ADR-013)" bullet: replace "refuses an empty or repeated `cursor` (`400 cursor`)" with "refuses an empty or repeated `cursor` (`400 cursor`) through `parseListCursor` (`src/lib/utils/parse-list-cursor.ts`), never a copy (US-04-05-web)". No new index line.
- **Module map** — `docs/architecture/module-map.md`, web features table (Feature | Covers | Status | Introduced by), replace the `contributions` row with:

```markdown
| `contributions` | Contributions List page (TanStack `useInfiniteQuery` through `usePagedList` over BFF `GET /api/contributions`: current week, 25 rows with Load More, key `['contributions','list',{}]`, list in the `(list)` group layout, Loading, Error with Try again and "No contributions this week" states, Finalized badge and no actions on a finalized week's row, columns by width down to 320 px); filters, range and total line, Add, Edit, Delete, Restore: later EPIC-04 stories | delivered | EPIC-04 |
```

## For the human

**Before accepting** (F1, AC-6): with `pnpm db:up`, the api and web running and a few Contributions in the current week (one with a long unbroken Goal name, one with a note; for a Finalized row set `finalized_at` on that week in the database, D-04-10), open `/en/contributions` and `/uk/contributions` at 320, 360, 640, 1024 and 1440 px. Check: no horizontal page scroll; below `sm` only Goal and Actions, with "date · duration" above the Goal link and Project / Note as muted lines; Date and Duration from `sm`, Project from `lg`, Note from `xl`; the long name wraps. Keep 320 px screenshots of a Default row and a Finalized row.

- Look at: `lib/api/list-contributions.ts` (shape check and trim) and `app/api/contributions/route.ts` (cursor only, GET with no session change).
- Residual risk: the BFF and the browser both shape-check the row (by design, as Goals); a field added in a later story must change both.
- Follow-ups: US-04-09-web fills the `{}` in the key and adds `dimmed` to the frame; US-04-04/07/08-web fill the Actions column and the empty block's Add.
