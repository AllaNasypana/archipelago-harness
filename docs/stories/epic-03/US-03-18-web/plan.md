---
artifact_type: implementation_plan
story: US-03-18-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-07T18:50:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-18-web/spec-review.md, version: 5 }
---

# US-03-18-web — Plan

## Approach

`Select` is a thin wrapper of `@radix-ui/react-select` 2.4.3 (D-03-46) with a data API. Rows #1–#19
(v1 + H1: Radix select, `useSelect`, search util, search field, list caps) are in the working tree,
uncommitted. Spec v5 (H2) changes only classes, one optional prop and two strings: the searchable
Content width and height (P-11, P-7), `searchPlaceholder` (P-12) and the option look (P-13). The
delta is in `select.tsx`, `select-search-field.tsx`, the two Project callers and the two message
files. `use-select.ts`, `select-search.ts`, `popover-surface.ts`, `dropdown-menu.tsx` do not change.
The F8 / F15 rules of v2 (excluded options stay mounted; the field takes focus before the query
hides the focused option) are implemented and stay.

## Verified against Radix 2.4.3 (`dist/index.mjs`; spec Open points)

- **Width (P-11):** `minWidth` / `width` inline writes are in the item-aligned path only; popper
  Content sets `--radix-select-trigger-width`, `--radix-select-content-available-height`,
  `--radix-select-content-available-width` (= `--radix-popper-available-width`). A fixed `w-[…]`
  class and no `min-w` therefore hold (spec-review "Checked").
- **Roles, focus, excluded options, keys, Item `onPointerLeave`, portal and form:** as built in H1
  (v2 of this plan); no H2 row touches them.
- **Scrollbar:** Radix's injected `[data-radix-select-viewport]{scrollbar-width:none}` is unlayered;
  `Viewport` gets `data-radix-select-viewport={undefined}` (in tree), so P-9 holds.
- **Resize:** Content closes on window `resize` / `blur`; not testable in jsdom: MC-2 (spec Open
  points), BLOCKED if the virtual keyboard closes the list.
- Next.js: no API, convention or flag used; no guide cited.

## Changes

Paths under `apps/web/`. In order of work.

| # | File | What and why | AC |
|---|---|---|---|
| 1 | `package.json`, `pnpm-lock.yaml` | `@radix-ui/react-select` `2.4.3` exact (in tree). | all |
| 2 | `src/components/ui/popover-surface.ts`, `dropdown-menu.tsx` | `popoverSurface` (`p-1`), `popoverItem` (`px-2`, `items-center`); unchanged, `DropdownMenu` keeps them (P-13). | AC-5 |
| 3 | `src/lib/utils/select-trigger.ts`, `form-enter-keydown.ts`, `next-form-field.ts`, `select-enter-keydown.*` (deleted), `src/test/setup.ts` | Trigger is a form field; stubs (in tree, unchanged). | AC-1, 4 |
| 4 | `src/lib/utils/select-search.ts`, `src/hooks/use-select.ts`, `select-no-matches.tsx` | `SELECT_SEARCH_THRESHOLD = 8`, `isSearchable`, `filterOptions`; keys, focus, query (in tree, unchanged in H2). | AC-3, 7 |
| 5 | `src/features/goals/components/create-goal-form.tsx`, `use-create-goal-form.ts` | `Controller` for Project (in tree, unchanged in H2). | AC-4, 6 |
| 6 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | Add `goals.form.projectSearch` and `goals.list.filters.projectSearch`: en "Search projects…", uk "Пошук проєктів…" (U+2026; spec Strings, BR-032). Placed beside `projectPlaceholder` / `projectLabel`. | AC-7 |
| 7 | `src/components/ui/select-search-field.tsx` (modify) | Add optional prop `placeholder?: string`; `const label = placeholder ?? messages.fields.selectSearch` feeds `placeholder` and `aria-label` (P-12). `fieldSurface` (with `field-focus`), `h-10`, `pl-9`, icon unchanged. | AC-7 |
| 8 | `src/components/ui/select.tsx` (modify) | (a) Prop `searchPlaceholder?: string` in `SelectProps`, passed as `placeholder` to `SelectSearchField`. (b) Content size via `searchable ? A : B` inside `cn`: A = `w-[min(clamp(20rem,var(--radix-select-trigger-width),25rem),var(--radix-popper-available-width))] max-h-[min(20rem,var(--radix-select-content-available-height))]`, no `min-w`; B = the in-tree short set (`min-w-[…trigger-width] max-w-[…available-width] max-h-[min(18rem,…)]`). Shared: `popoverSurface flex flex-col p-2`. (c) Viewport adds `-m-1 p-1` (F16, below). (d) Item: `cn(popoverItem, 'items-start justify-between px-3 py-2', 'data-[state=checked]:bg-primary-soft data-[state=checked]:data-[highlighted]:bg-primary-soft')` (P-13; twMerge replaces `items-center`). (e) `ItemIndicator` › `Check` `size-4 shrink-0 text-primary`; keep `aria-selected`. If the file passes ~170 lines, move the class strings to consts in the file, not a new layer. | AC-5, 7 |
| 9 | `src/features/goals/components/goal-fields.tsx` (modify) | Project `Select` gets `searchPlaceholder={texts.projectSearch}` (`texts` = `messages.goals.form`). | AC-7 |
| 10 | `src/features/goals/components/goal-filter-bar.tsx` (modify) | Project filter `Select` gets `searchPlaceholder={list.filters.projectSearch}`; Status / Priority none. | AC-7 |

**Chosen vs highlighted (spec "PLANNING picks"):** stacked variants. `data-[state=checked]:data-[highlighted]:bg-primary-soft`
has two attribute selectors, so it beats `popoverItem`'s `data-[highlighted]:bg-muted` (one) by
specificity, not by source order; `data-[state=checked]:bg-primary-soft` covers the unhighlighted
row. `popoverItem` stays shared with `DropdownMenu` and untouched. The `focus-ring` already in
`popoverItem` shows on the keyboard-highlighted chosen row; mouse hover on it stays `primary-soft`.

**F16 (ring clipped):** Radix gives Viewport inline `overflow: hidden auto`, and the ring is drawn
2px + 1px offset outside the row, so it would be cut at the Viewport edges. `-m-1 p-1` on the
Viewport gives the ring 4px of room inside the scroll box while the net distance to Content's `p-2`
is unchanged. The field's `mb-2` is unaffected. MC-1 checks the ring on all four sides, also on the
first and last rows.

## Impact

- Callers: Create Goal Project and the Project filter gain a placeholder / name; Status and Priority
  pass nothing, keep width, 18rem cap, no search. Their `Select` use is unchanged.
- The field's `aria-label` changes for the two Project selects: "Search" → "Search projects…". Existing
  cases that query the field by name "Search" in `goal-fields`, `goal-filter-bar` or `select` with a
  Project select must use the new name (setup of `Select` specs without `searchPlaceholder` stays
  "Search"). Confirm with `grep -rn "name: 'Search'\|Search" apps/web/src --include=*.spec.tsx` at
  TEST_FIRST; a case whose **expectation** changes is marked `update` there.
- Existing `select.spec.tsx` AC-5 case "is at least as wide…" (short list, 3 options) keeps its
  expectations: the short classes are unchanged. Option-class and check-icon assertions, if any, are
  checked at TEST_FIRST; H2 adds cases rather than changing expectations.
- `dropdown-menu.spec.tsx` stays green: `popover-surface.ts` unchanged.
- Rewrites of design README, patterns 10a and 04, and the H1 + H2 epic decision with P-1…P-13 and the
  AC-5 override (spec-review F14): at HUMAN_ACCEPTANCE (D-03-40). Spec-review F15 is implemented.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
|---|---|---|
| 01 | React Compiler | No `useMemo` / `useCallback` / `memo`; no hook change: #8 |
| 04 | URL filters | `onValueChange` → `handleSelect` unchanged; only a placeholder prop is added: #10 |
| 08 | File roles | UI classes and props in `components/ui`; strings from the `features/goals` callers; no new file, type or logic in UI: #7–#10 |
| 09 | Styles | No new class set copied: `popoverItem`, `popoverSurface`, `fieldSurface` reused; the searchable-width and checked-row strings are used once, stay in `Select` (spec: styles in `Select`); no `!important`, no hex, no `style={{}}`, no new token (`primary-soft`, `primary` exist): #8 |
| 09a | Interactive elements | Chosen = fill + check + `aria-selected`, not colour alone; `focus-ring` kept on keyboard highlight; field keeps `field-focus`, no ring; targets ≥ 36 / 40 px: #7, #8 |
| 10 | Localization | One key per screen namespace (`goals.form`, `goals.list.filters`), `en` + `uk`, read by the caller from `useI18n()`; default `fields.selectSearch` stays: #6, #9, #10 |
| 10a | Form primitives | Optional prop only; `Controller`, `field.ref`, mount slot unchanged: #8, #9 |
| 12 | Tests | `userEvent.setup({ pointerEventsCheck: 0 })`, role / name queries, `toHaveClass`; no stubs outside `setup.ts`: matrix |

## Migration

None (no Prisma, no `bff` schema).

## Decisions

- **Library:** `@radix-ui/react-select@2.4.3` exact, no new dependency (D-03-46, P-10).
- **Chosen row vs highlight:** stacked data variants (above) over scoping `bg-muted` to unchecked,
  because `popoverItem` is shared and must not change (P-13).
- **Placeholder wiring:** the field takes `placeholder?` and owns the fallback to
  `fields.selectSearch`; `Select` only forwards `searchPlaceholder`. One source for both `placeholder`
  and `aria-label` (P-12).
- **Ring room (F16):** `-m-1 p-1` on the Viewport over an inset ring on rows, because `focus-ring` is
  shared (09a) and must not fork.
- **Check alignment:** the indicator is `shrink-0`; with `items-start` it sits on the first text line
  (row `py-2`, 20px line, 16px icon; add `mt-0.5` to the `Check` only if MC-1 shows it high).
- **Scrollbar, field focus on open, dialog name, P-6 same value:** as built in H1 (v2).

## AC → test matrix

All jsdom (D-03-01 item 6); paths under `apps/web/src/`. v1 / H1 rows for AC-1…AC-7 stay as in
`tests.md` and are re-run; H2 adds:

| AC | Level | Test file | Cases (incl. boundaries) |
|---|---|---|---|
| AC-5 | component | `components/ui/select.spec.tsx` (add cases) | **Searchable (9 options):** Content has `w-[min(clamp(20rem,var(--radix-select-trigger-width),25rem),var(--radix-popper-available-width))]`, `max-h-[min(20rem,var(--radix-select-content-available-height))]`, `p-2`, and no `min-w-` class. **Short (3–4):** keeps `min-w-[…trigger-width]`, `max-w-[…available-width]`, `max-h-[min(18rem,…)]` and has no `w-[min(` class. Viewport: `overflow-y-auto`, `min-h-0`, `-m-1`, `p-1`, no `data-radix-select-viewport`; field outside it. Options `px-3 py-2 items-start`; `ItemText` span `wrap-anywhere` |
| AC-5 | component | `components/ui/select.spec.tsx` (add) | Chosen option: `data-[state=checked]:bg-primary-soft` and the stacked `…:data-[highlighted]:bg-primary-soft` classes, trailing `Check` svg with `text-primary shrink-0`, `aria-selected="true"`; an unchosen option has no check and no `primary-soft` class; chosen stays chosen after keyboard highlight (class set unchanged, `data-highlighted` present); other highlighted keeps `data-[highlighted]:bg-muted` (from `popoverItem`) |
| AC-5 | unit | `components/ui/dropdown-menu.spec.tsx` (existing) | unchanged: still `bg-muted` highlight, `px-2`, `items-center`, no `primary-soft` |
| AC-7 | component | `components/ui/select.spec.tsx` (add) | `searchPlaceholder="Search projects…"`: field `placeholder` and `aria-label` both equal it, reachable by `getByRole('textbox', { name: 'Search projects…' })`; without the prop: "Search" (P-12); empty-string option and focus rules from H1 unchanged (re-run) |
| AC-7 | component | `features/goals/components/goal-fields.spec.tsx` (add) | Create Goal Project with 9 Projects: field named "Search projects…" (en); 8 → no field; locale `uk` → "Пошук проєктів…" |
| AC-7 | component | `features/goals/components/goal-filter-bar.spec.tsx` (add) | 8+ Projects: Project filter field named "Search projects…"; Status and Priority open without a field; typing pushes nothing; choosing a filtered option pushes once |
| AC-7 | unit | `features/i18n/messages/select-search-strings.spec.ts` (add cases) | `goals.form.projectSearch` and `goals.list.filters.projectSearch`: en "Search projects…", uk "Пошук проєктів…" (U+2026, not three dots) |
| AC-1…7 | all | existing specs | `update` only if the Impact grep finds a case that queries a Project select's field as "Search"; none expected |
| AC-5, 7 | manual | `tests.md` MC-1, MC-2 (updated) | **MC-1** (Chrome, Firefox, Safari, keyboard only, ≥ 9 Projects, Create Goal Project + the three filters): Enter opens, nothing sent; choose / Escape return focus; Tab leaves; search filters, caret kept; chosen row `primary-soft` + check, ring on all four sides when highlighted, also on first and last rows (F16). **MC-2** (320 px, real touch): searchable list 20rem tall at most, width within the viewport, 20–25rem on wide screens, visible scrollbar, long names wrap from the top beside the check, no horizontal scroll, flips above near the bottom, tapping the field raises the keyboard and the list stays open. Evidence per spec Verification |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then web `lint`, `typecheck`, `test`, `build`;
  `pnpm format:check`.
- `grep -rn "showPicker\|select-enter-keydown\|plainEmpty\|selectOptions" apps/web/src` returns nothing.
- `grep -rn "data-radix-select-viewport" apps/web/src` only in `select.tsx`; no `!` modifier in
  `select*.tsx` classes; no `bg-muted` on a checked row; `git diff` shows `popover-surface.ts` and
  `dropdown-menu.tsx` unchanged by this round.
- `package.json` pins `"@radix-ui/react-select": "2.4.3"`.
- MC-1, MC-2 recorded in `tests.md`; REVIEW lists them under **Before accepting** without evidence.
