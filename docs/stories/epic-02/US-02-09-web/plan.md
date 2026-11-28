---
artifact_type: implementation_plan
story: US-02-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T17:52:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-02/US-02-09-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-09-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-09-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-09-web/spec-review.md, version: 3 }
---

# US-02-09-web — Plan

## Approach

Presentation only, in `features/projects/components/` plus two message files. The Goals column
becomes `hidden sm:table-cell` in the frame, the table and the fallback. A `<p sm:hidden>` count line
is added to the Name cell (outside the `Link`) from one new key. Long names use `wrap-anywhere` on
the link; skeleton name bars become percentage widths below `sm` (spec "Long names", "Skeleton
widths"). No new file, hook, route, BFF call or dependency: the simplest way, as the existing
components already share the frame.

## Changes

Order: strings → components → tests (web-patterns §8).

| #   | File (modify)                                                               | What and why                                                                                                                                                                                                                                                                                          | AC         |
| --- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1   | `apps/web/src/features/i18n/messages/en.json`                               | Add `projects.list.goalsCount` = `Goals: {count}` after `columns`.                                                                                                                                                                                                                                    | AC-5       |
| 2   | `apps/web/src/features/i18n/messages/uk.json`                               | Same key = `Цілі: {count}`.                                                                                                                                                                                                                                                                           | AC-5       |
| 3   | `apps/web/src/features/projects/components/project-table-frame.tsx`         | Goals `th`: `w-12 … sm:w-24` → `hidden … sm:table-cell sm:w-24` (drop `w-12`).                                                                                                                                                                                                                        | AC-1, AC-2 |
| 4   | `apps/web/src/features/projects/components/project-table.tsx`               | Name `Link`: `break-words` → `wrap-anywhere`. Goals `td`: add `hidden sm:table-cell`. After the flex span in the Name `td`, `<p className="mt-0.5 text-xs text-muted-foreground group-hover:text-foreground sm:hidden">` with `formatMessage(text.list.goalsCount, { count: 0 })`. `tr`: add `group`. | AC-1–AC-5  |
| 5   | `apps/web/src/features/projects/components/project-table-fallback.tsx`      | `ROW_WIDTHS` → `['w-3/4 sm:w-40','w-full sm:w-56','w-1/2 sm:w-32']`. Name `td`: after the bar add `<span className="skeleton mt-2 h-3 w-16 sm:hidden" />`. Goals `td`: add `hidden sm:table-cell`.                                                                                                    | AC-1–AC-3  |
| 6   | `apps/web/src/features/i18n/utils/messages.spec.ts`                         | Add `'projects.list.goalsCount'` to the key list (after `columns.*`, line ~109).                                                                                                                                                                                                                      | AC-5       |
| 7   | `apps/web/src/features/projects/components/project-table.spec.tsx`          | New cases (matrix).                                                                                                                                                                                                                                                                                   | AC-1–AC-5  |
| 8   | `apps/web/src/features/projects/components/project-table-fallback.spec.tsx` | New cases (matrix).                                                                                                                                                                                                                                                                                   | AC-2, AC-3 |

## Impact

- Existing assertions stay valid (spec "Tests": order test uses `stringContaining`, `0`-cell test,
  header assertions). The Goals `th`/`td` stay in the DOM, so role queries by column name still find
  them; `hidden` is a class, not `display` in jsdom.
- From `sm` nothing changes visually, except an unbroken long name now wraps (`wrap-anywhere`).
- `ROW_WIDTHS` entries stay unique row keys.
- `ProjectSummary`, BFF, queries, route: untouched. Real counts: EPIC-03 replaces the literal `0`
  at the single call site.

## Migration

None.

## Decisions

- No new library or Next.js API; no Next doc to cite (spec Design → Route).
- `wrap-anywhere` (Tailwind v4.3.5, `overflow-wrap: anywhere`), table layout stays `auto`; reasons in spec "Long names".
- **Hover contrast (spec Open point, review F2).** `muted-foreground` (#6b7280) on `muted` (#f3f4f6,
  row hover) is about 4.3:1, below 4.5:1 for 12 px text. Chosen: keep 4.5:1 on hover by switching the
  line to `text-foreground` through `group-hover:` (`tr` gets `group`). The pair `foreground` on
  `muted` is already in `styles/theme.spec.ts` at 4.5, so no theme.spec change. Default state
  `muted-foreground` on `card` is covered (4.5, line 104). Rejected: accepting 4.3:1 (no reason
  beyond the header row, which is never hovered).
- Count line is a `<p>` in the `td`, after the flex span: stacks under the badge line and stays
  outside the `Link` (spec Open point 1 resolved, no markup change needed).
- `tr` gains `group`; no other file uses `group` on this row, so nothing collides.

## AC → test matrix

AC-3 is split into sub-rows (review F6). jsdom has no Tailwind: breakpoints are asserted by class,
360 px by manual check M1 (ADR-001 Decision 3).

| AC   | Test level | Test file                                                          | Cases                                                                                                                                                                                            |
| ---- | ---------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC-1 | component  | `apps/web/src/features/projects/components/project-table.spec.tsx` | en line `Goals: 0` in each Name cell; line is after the name row and not inside the link; Archived-badge row (All): line after the badge; Goals `th`/`td` carry `hidden`                         |
| AC-2 | component  | `project-table.spec.tsx`                                           | Goals `th` and `td` have `sm:table-cell`; `td` text `0`; line has `sm:hidden`                                                                                                                    |
| AC-3 | component  | `project-table.spec.tsx`                                           | (link wrap) Name link has `wrap-anywhere` and not `break-words`, with a 100-char unbroken name; Actions cell still rendered                                                                      |
| AC-3 | component  | `project-table-fallback.spec.tsx`                                  | (skeleton) below-`sm` bar present with `sm:hidden`; Goals skeleton cell `hidden sm:table-cell`; each name bar has `w-3/4`/`w-full`/`w-1/2` plus its `sm:w-*`; no unprefixed `w-40`/`w-56`/`w-32` |
| AC-3 | manual     | M1 (recorded in `tests.md`, made at HUMAN_ACCEPTANCE)              | 360 px and 1024 px, en/uk, Active/Archived/All/loading, 100-char unspaced name and long spaced name: no horizontal scroll, Actions visible; screenshots per case                                 |
| AC-4 | component  | `project-table.spec.tsx`                                           | link accessible name equals Project name (`getByRole('link', { name })`); count line is text in the row, found by text, not inside the link                                                      |
| AC-5 | unit       | `apps/web/src/features/i18n/utils/messages.spec.ts`                | key present; en/uk parity                                                                                                                                                                        |
| AC-5 | component  | `project-table.spec.tsx`                                           | `en`: `Goals: 0`; `uk`: `Цілі: 0`, rendered via `getMessages`/`formatMessage`                                                                                                                    |
| AC-1 | component  | `project-table.spec.tsx`                                           | hover pair: line has `text-muted-foreground` and `group-hover:text-foreground`; `tr` has `group` (Decisions, F2)                                                                                 |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web lint`,
  `typecheck`, `test` (covers `theme.spec.ts`, `messages.spec.ts`), `pnpm format:check`.
- M1 manual check, listed under "For the human" at REVIEW.
