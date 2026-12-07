---
artifact_type: test_report
story: US-03-18-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-07T18:49:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-18-web/plan.md, version: 3 }
---

# US-03-18-web — Tests (TEST_FIRST, spec v5 round: H2 restyle)

Paths under `apps/web/src/`. All jsdom (D-03-01 item 6). The v1 / H1 files (AC-1 to AC-7, P-1 to
P-10) are in the tree and green; they keep their rows (`select-search.spec.ts`,
`hooks/use-select.spec.tsx`, `select-trigger.spec.ts`, `form-enter-keydown.spec.tsx`,
`next-form-field.spec.ts`, `create-goal-form.spec.tsx`, both `page.spec.tsx`, `test/setup.ts`) and
are re-hashed. This round adds the red tests for H2 (P-11 width, P-12 placeholder, P-13 option look).

## Tests

| AC | Test file | Test name (summary) | Level |
|---|---|---|---|
| AC-5 | `components/ui/select-search.spec.tsx` | **add** "searchable list size": Content (`dialog`) has `w-[min(clamp(20rem,…trigger-width,25rem),…available-width)]`, `max-h-[min(20rem,…)]`, `p-2`, no `min-w-`, no `max-w-`, no `18rem` (P-11, P-7, P-8); Viewport `overflow-y-auto min-h-0 flex-1 -m-1 p-1`, no `data-radix-select-viewport`, field outside it (F16); short list (3) has no `w-[min(` | component (add) |
| AC-5 | `components/ui/select-search.spec.tsx` | **add** searchable chosen option: `data-[state=checked]:bg-primary-soft`, stacked `…:data-[highlighted]:bg-primary-soft`, `items-start px-3 py-2`, `aria-selected`, check `size-4 shrink-0 text-primary` `aria-hidden` (P-13) | component (add) |
| AC-5 | `components/ui/select.spec.tsx` | **add** "short list and option look": keeps `min-w-[…]`, `max-w-[…]`, `max-h-[min(18rem,…)]`, no `w-[min(`, no `20rem` (P-11); Viewport `-m-1 p-1`; options `items-start px-3 py-2 justify-between`, not `items-center`; chosen has the P-13 classes, `data-highlighted`, trailing check `text-primary shrink-0`; after the highlight moves on the chosen keeps its class, other highlighted keeps `data-[highlighted]:bg-muted`, no `primary-soft`, no check | component (add) |
| AC-7 | `components/ui/select-search.spec.tsx` | **add** "search placeholder": `searchPlaceholder` = field `placeholder` and `aria-label`, no "Search" field; fallback "Search" without the prop; focus and filtering kept under the custom name (P-12) | component (add) |
| AC-7 | `features/goals/components/goal-fields.spec.tsx` | `update`: the four field queries "Search" → "Search projects…" (9 Projects field, no field with 8, typed query + Enter); **add** en "Search projects…" and uk "Пошук проєктів…" for placeholder and name | component, `update` + add |
| AC-2, 3, 7 | `features/goals/components/goal-filter-bar.spec.tsx` | `update`: `searchField()` and the other field queries "Search" → "Search projects…"; Status / Priority and 7 Projects also assert no `textbox` at all (stronger, the old null check would pass vacuously); **add** Project filter field has placeholder and `aria-label` "Search projects…" | component, `update` + add |
| AC-7 | `features/i18n/messages/select-search-strings.spec.ts` | **add** `goals.form.projectSearch`, `goals.list.filters.projectSearch`: en "Search projects…", uk "Пошук проєктів…" (U+2026) (BR-032) | unit (add) |
| AC-5 | `components/ui/dropdown-menu.spec.tsx` | unchanged, not edited (`popover-surface.ts` unchanged); stays green | unit (existing) |

Deviation from plan: the searchable-Content cases sit in `select-search.spec.tsx`, not
`select.spec.tsx`, because only that file renders `Select` inside an `I18nProvider` (the search
field needs `useI18n()`); the short-list and option-look cases are in `select.spec.tsx` as planned.
Impact grep (`'Search'` in specs): only `goal-fields`, `goal-filter-bar` query a Project select's
field; `select-search.spec.tsx` uses no `searchPlaceholder` in its v1 Harness cases, so "Search" stays.

### Manual checks (not met; no hash)

| ID | Steps | Evidence to capture | Result |
|---|---|---|---|
| MC-1 | Current Chrome, Firefox, Safari, keyboard only, >= 9 Projects: Goals List -> Create Goal Project and the three filters. Enter opens, form not sent; choose with Enter / Space, Escape returns the focus to the select, Tab leaves; Status and Priority show no search; Project: field "Search projects…" focused on open, typing narrows, caret stays; chosen row `primary-soft` + trailing check, with the ring on all four sides when highlighted, also on first and last rows (F16); Enter chooses the first match, Escape / Tab close without a change. | One row per browser (version, each step pass / fail). | not met |
| MC-2 | 320 px, real touch (Android Chrome, iOS Safari): tap opens (no keyboard rises), tap outside closes; searchable list at most 20rem tall, no wider than the viewport (20–25rem on wide screens), visible scrollbar; long names wrap from the top beside the check; no horizontal scroll; flips above near the bottom; tapping the field raises the virtual keyboard **and the list stays open** (Radix closes on `resize`: spec Open points, P-10). | Notes or screenshots per device. | not met |

## Stubs

None. H2 needs no new export; the new props and keys are absent, so the tests fail on behavior.

## Red run

Command: `pnpm exec vitest run src/components/ui src/features/goals/components/goal-fields.spec.tsx src/features/goals/components/goal-filter-bar.spec.tsx src/features/i18n` in `apps/web`: exit 1; 642 pass, 21 fail, all in this round's files.

- `select-search.spec.tsx` 5: searchable Content lacks `w-[min(clamp…)]` / `max-h-[min(20rem…)]` and still has `min-w-` (2 cases); Viewport lacks `-m-1 p-1`; chosen option lacks `data-[state=checked]:bg-primary-soft`; field `placeholder` is "Search", not the prop (2 cases).
- `select.spec.tsx` 4: options have `items-center`, no `items-start`; Viewport lacks `-m-1 p-1`; chosen / other-highlight cases lack the P-13 classes.
- `goal-fields.spec.tsx` 3, `goal-filter-bar.spec.tsx` 7: no `textbox` named "Search projects…" (Project field is still "Search"; uk "Пошук проєктів…" absent).
- `select-search-strings.spec.ts` 2: `projectSearch` keys undefined in en and uk.
- `pnpm exec eslint` on the changed specs: 0 problems; `prettier --write`: applied.

## Green on entry

Guards of behavior the story keeps; they pass now and must stay green:

- `select-search.spec.tsx` "a short list has no fixed width class"; `select.spec.tsx` "a short list keeps the trigger-wide min width and 18rem cap": the short set is unchanged in H2.
- `goal-fields.spec.tsx` "no search field with 8 Projects"; `goal-filter-bar.spec.tsx` "no search with 7 Projects", "Status / Priority never" (3): vacuous-safe now with the added `queryByRole('textbox')` null check.

## Risks for IMPLEMENTATION

- `select-search-field.tsx` takes the label as an optional `placeholder` prop; the `Select` specs without an `I18nProvider` never render it (v1 risk stands: call `useI18n()` only in the field).
- Class assertions are exact class tokens (`toHaveClass`): `data-[state=checked]:data-[highlighted]:bg-primary-soft`, `-m-1`, `p-1` on the Viewport, `items-start` replacing `items-center` (twMerge), no `min-w-` / `max-w-` on searchable Content.
- `use-select.spec.tsx` hash differs from the v2 record: the file was repaired in the H1 IMPLEMENTATION round (recorded in `implementation.md`); not edited this round.
- Git: no Git writes.

## Test file hashes

| Test file | SHA-256 |
|---|---|
| `components/ui/select.spec.tsx` | 8684f3dfb654575d50f1f2d20c411af78748dcf4a7a4e84c40dfde7eae0d495d |
| `components/ui/select-search.spec.tsx` | fb859e49401f5fa955616bd0b5251c04da3a464b874983e1968865de36a14136 |
| `hooks/use-select.spec.tsx` | 968fa6c40d80da8e8eca6f6fb7639f78fc3af8627ed15e00d667cdbd5f07d2ed |
| `lib/utils/select-trigger.spec.ts` | 809ec941f986b15f542107d5f0338bef940fd6d77eadc4c551a6f69643641c4f |
| `lib/utils/select-search.spec.ts` | c86cbb326dcfacdadec80b465db5a2e35c9268f3171ea8af7e441116b1703ad4 |
| `lib/utils/form-enter-keydown.spec.tsx` | 4a11caffb80836433c8735333bfd255bebb83bad2c7c59c3c8954c2a699e18f0 |
| `lib/utils/next-form-field.spec.ts` | bff5c7fc5ae11bdce354ba99979a6db7190fae8e15acaefadc6c7a1a79037906 |
| `features/goals/components/goal-fields.spec.tsx` | 9a89ef3d885fecff9cdde64777a78fa448334d831699dafbe0e60ad4c9f9ac43 |
| `features/goals/components/create-goal-form.spec.tsx` | 69eb6985a8d8e9be4a910f8747f1072beab023ce3361da8dfca78508509fed0e |
| `features/goals/components/goal-filter-bar.spec.tsx` | e9af13747a81a06461451ca4cde5ffbbe4cb9e0ff394721ff5947ac60fec9dd6 |
| `features/i18n/messages/select-search-strings.spec.ts` | 5c42f3ac38acb1bfbcaf3b5460dbe59bd27bf4257b38f31d150ed3ba209df237 |
| `app/[locale]/(protected)/goals/create/page.spec.tsx` | 0edd57632ba85ad8d42844f2f26e3d9128961a5dc90a4ad0e680fad556a90070 |
| `app/[locale]/(protected)/goals/(list)/page.spec.tsx` | 034da5bd0c27908c8cb1fa928057fd82c915fa7b56aa3c4991dec49d1849a3dd |
| `test/setup.ts` | 8211605229d274580f4a551621189f9eaa8cb22c2780aa1748265b61407732e8 |
