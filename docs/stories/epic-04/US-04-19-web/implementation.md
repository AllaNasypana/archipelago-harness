---
artifact_type: implementation_report
story: US-04-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-19-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
---

# US-04-19-web — Implementation

Paths under `apps/web/src/`; `F/` = `features/contributions/`.

## Changes

| File                                                   | Change                                                                                      | AC      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------- | ------- |
| F/types.ts                                             | `created` carries `saved`; `ContributionSavedLineView` moved here from the hook (pattern 8) | 1–6     |
| F/utils/to-saved-contribution.ts                       | body → `SavedContribution \| null`                                                          | 1, 3    |
| F/utils/saved-outside-reason.ts                        | `'dates' \| 'filters' \| null`, dates first, lowercase ids                                  | 1, 2    |
| F/utils/saved-week-href.ts                             | bare list for the current week, else `?from&to`                                             | 3       |
| F/requests/post-create-contribution.ts                 | `created` with `saved`                                                                      | 1–3     |
| F/hooks/use-saved-contribution-state.ts                | stamp, `report`, `clear`, `useLayoutEffect` cleanup                                         | 4, 5    |
| F/hooks/use-saved-contribution.ts                      | `use(context)`, throws without Provider                                                     | 4, 5    |
| F/hooks/use-contribution-saved-line.ts                 | text, href, handlers; effect clears a stale stamp                                           | 1–5     |
| F/hooks/use-contribution-form.ts                       | `report(outcome.saved)` after `leave()`, before `close()`                                   | 1, 2, 4 |
| F/components/add-contribution.tsx                      | Provider around `FormDialog`                                                                | 4, 5    |
| F/components/contribution-saved-{line,gate,region}.tsx | client line, async gate, server `role="status"` region                                      | 1–4     |
| F/index.ts, `(list)/layout.tsx`                        | region after `{children}`, before the range Suspense                                        | 4       |
| features/i18n/messages/{en,uk}.json                    | `contributions.list.saved.*`                                                                | 1, 3    |
| lib/api/get-week-of.ts                                 | `GET /weeks/of`, like `get-today.ts`; `400` field `date`                                    | 6       |
| lib/api/create-contribution.ts                         | `Result<CreatedContribution>` (four fields, shape-checked)                                  | 6       |
| app/api/contributions/route.ts                         | `POST` answers `201` with the saved fields and the week; failed week read leaves it out     | 6       |

`styles/theme.spec.ts` (plan #21) passes with no token change.

## Deviations from the plan

- `ContributionSavedLineView` lives in `types.ts`, not the hook file: `pattern-check` (§8) flagged it.
- `get-week-of.ts` passes `fields: ['date']` to `apiFailure` so a `400` maps to a `date` field error (`get-week-of.spec.ts`).
- Close is a `Button ghost iconSm` with an `sr-only` label (spec Design), not `aria-label`.
- `-mt-6` checked: the column is `.page-column` `gap-6`, so `empty:-mt-6` cancels one gap.

## Green run

| Command                                             | Result                                                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `pnpm --filter @archipelago/web test`               | exit 0; 496 files, 8698 passed, 0 failed                                                                     |
| `pnpm --filter @archipelago/web test:int` (`db:up`) | exit 0; 17 files, 303 passed                                                                                 |
| `pnpm --filter @archipelago/web typecheck`          | exit 0                                                                                                       |
| `pnpm --filter @archipelago/web lint`               | 0 errors; 3 warnings, none in my files (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`) |
| `pnpm --filter @archipelago/web build`              | exit 0                                                                                                       |
| `pnpm format:check`                                 | exit 0                                                                                                       |
| `node scripts/pattern-check.mjs`                    | 0 lines to fix                                                                                               |

The 164 red tests of `tests.md` are green; the test hashes in `tests.md` still match.

## Test repairs

None.

## Notes for review

- Manual checks M1–M3 (`tests.md`) are not made: no browser or screen reader in this run; they stay `not met` for `HUMAN_ACCEPTANCE`.
- `empty:-mt-6` relies on the region having no element child while empty (Suspense fallback `null`); M1 checks that no gap flashes while the gate streams.
- `useLayoutEffect(() => clear, [])` runs `clear` on unmount or Activity hide, as in spec State.
- Promotion candidates (plan, spec Open points): feature-local Provider (pattern 05), `getWeekOf`, URL-stamped page status.
