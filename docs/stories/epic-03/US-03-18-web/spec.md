---
artifact_type: specification
story: US-03-18-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-07T18:34:09Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-07T16:19:29Z, from: SPEC_REVIEW, key: changes_required }
  - at: 2026-12-07T17:05:47Z
    from: HUMAN_ACCEPTANCE
    comment: 'Option list styles: larger padding of the option list, a max-height for the list, and scroll inside it when options do not fit (now the list runs the full height of the page). Select must be Searchable: a search field appears automatically when the number of options is above a threshold; the threshold is not decided yet — the spec proposes it for the human to confirm at HUMAN_SPEC_APPROVAL. Short lists (statuses, priorities) stay without search.'
  - { at: 2026-12-07T17:17:58Z, from: SPEC_REVIEW, key: changes_required }
  - at: 2026-12-07T18:32:01Z
    from: HUMAN_ACCEPTANCE
    comment: 'Select restyle. Searchable lists only: width clamp(20rem, trigger width, 25rem) capped by available width, content never sets it; max height min(20rem, available). Short lists (Status, Priority) keep the current width. Search field keeps fieldSurface and field-focus; add an optional searchPlaceholder prop, "Search projects…" / "Пошук проєктів…" for both Project selects, aria-label the same. Options: selected = bg-primary-soft + trailing check (text-primary, shrink-0), selected+keyboard = primary-soft + focus-ring, rows items-start so long labels wrap; styles in Select, not popoverItem. No new tokens. Keep filtering, ARIA, keyboard and focus management'
---

# US-03-18-web — Open every select with Enter in all three browsers

## Summary

The shared `Select` is a `@radix-ui/react-select` listbox (D-03-46), so Enter opens it in Chrome,
Firefox and Safari (D-03-37, D-03-40); Create Goal Project and the three Goals List filters keep
every delivered behaviour. The open list has a capped height, own scroll, padding and search when
long (H1), restyled by H2 (P-11 to P-13).

## Settled values

H1 values approved at HUMAN_SPEC_APPROVAL (v4); H2 = the owner's comment of 2026-12-07T18:32Z.

- **P-1** `SELECT_SEARCH_THRESHOLD = 8`; search shows when `options.length > 8` (incl. "All …").
- **P-2** Status (3) and Priority (4) never search; Project filter from 8 Projects, Create Goal
  Project from 9.
- **P-3** Trimmed, case-insensitive (`toLowerCase()`) substring of the label, "(archived)"
  included; empty query lists all; "All …" filtered like any option.
- **P-4** No match → "No matches", value unchanged. **P-5** Query cleared on close.
- **P-6** Enter in the field: non-empty query → first listed match; empty query or no match → nothing.
- **P-7** Max height: searchable `min(20rem, available height)` (H2); short lists `min(18rem,
available height)` as v4 (3–4 rows never reach it). The field stays, the options scroll.
- **P-8** List `p-2`, rows `px-3 py-2`; `popoverItem` / `DropdownMenu` unchanged.
- **P-9** Visible scrollbar. **P-10** Field inside Radix's list, no new dependency (Open points).
- **P-11 Width (H2):** searchable = `min(clamp(20rem, trigger width, 25rem), available width)`, a
  fixed `width` (no `min-w`; option labels never widen it, they wrap); short lists keep v4: min the
  trigger width, max the available width.
- **P-12 Search placeholder (H2):** optional `searchPlaceholder` prop; `placeholder` and
  `aria-label` of the field both take it, else `fields.selectSearch`. Both Project selects pass
  "Search projects…" (Strings).
- **P-13 Option look (H2):** chosen = `bg-primary-soft` (also while highlighted: never
  `bg-muted`), trailing `Check` `text-primary shrink-0`; chosen + keyboard highlight =
  `primary-soft` + `focus-ring`; other highlighted = `bg-muted` + `focus-ring` (as v4); rows
  `items-start` (labels wrap from the top). Classes in `Select`, `popoverItem` unchanged. Pairs on
  `primary-soft` (`foreground`, `primary`, `ring`) are in `theme.spec.ts`: no new token.

## Acceptance criteria

- **AC-1** Given a closed select (Create Goal Project is the reference), when I press Enter,
  Shift+Enter or Alt+Enter, then its list opens and the form is not submitted; Space, Arrow Up and
  Arrow Down open it too; a held Enter opens it once and chooses nothing; a printable key never
  changes its value. _(D-03-37, D-03-40, C2; FR-051; NFR-005)_
- **AC-2** Given a closed Status, Project or Priority filter, when I press Enter, then its list
  opens and the URL and the Goals shown stay as they were until I choose a different option.
  _(D-03-37, D-03-40; NFR-005; FR-017, GOAL-AC-14)_
- **AC-3** Given an open list without search, when I move with the Arrow keys and press Enter or
  Space, then the select takes the highlighted option, the list closes, does not reopen, and the
  focus is on the select; Escape closes it without a change and keeps the focus; a filter then
  changes the URL and the list by one client navigation, as today. Typeahead moves the highlight,
  the Arrow keys stop at the first and last option, Home / End go to them, Tab / Shift+Tab close the
  list without a change and move the focus to the next / previous tabbable element.
  _(NFR-005; GOAL-AC-16, C2)_
- **AC-4** Given the Create Goal form, then Enter in Name moves the focus to the Project select
  (never to a hidden native control), Ctrl/Cmd+Enter on the focused select submits the form, and
  Enter in every other field follows FR-051 as today. The select shows no Project until one is
  chosen, keeps its required-Project error (cleared on change), and after `409 project_archived`
  shows the error at the Project with the remaining Active Projects and none selected, the other
  values kept and the focus on the select (D-03-38). _(FR-051, D36, D37; GOAL-AC-10; D-03-38, C4)_
- **AC-5** Given any width from 320 px, then the closed select and its open list fit the viewport
  with no horizontal page scroll: the list opens under the select (above it when there is no
  room), never wider than the viewport, sized per P-11 (H2 overrides the story's "at least as
  wide as the select" for a searchable list above 25rem), never taller than P-7, scrolls its options inside itself, has
  the P-8 padding, wraps long names and marks the chosen option per P-13 (check, not colour
  alone); a tap opens the same list and a tap outside closes it without a change; every option is
  reachable by keyboard and by touch; the select keeps its label, the field surface and the
  `field-focus` border with no ring. _(NFR-006; NFR-005; GOAL-AC-42; D-03-13, C1, C3, H1, H2)_
- **AC-6** Given a select whose value comes from the URL or the form, then the server HTML already
  shows that option's label before hydration; the Project filter keeps "(archived)"; the "All …"
  option of each filter stays a listed, real choice that clears its filter; the Create Goal
  placeholder is muted and is not a listed option. _(FR-017, GOAL-AC-10, GOAL-AC-16; D-03-46)_
- **AC-7** Given a select with more options than P-1, when its list opens, then a search field
  labelled per P-12 ("Search projects…" on both Project selects) is on top of it and, on a
  keyboard or mouse open, has the focus, and keeps it while the query changes, also when the chosen
  option is filtered out and comes back; typing narrows the options per P-3, P-4 shows when none
  match, Arrow Down moves to the first listed option and Arrow Up from it back to the field, P-6
  applies, choosing a listed option behaves as AC-3 (a filter navigates once), Escape and Tab
  behave as AC-3, and P-5 holds. Given P-1 or fewer options, then no search field is shown.
  _(H1, H2; NFR-005; FR-051; GOAL-AC-16)_

## Out of scope

- Runbook re-run of GF-7, GL-4, GL-5 and changed rows (US-03-19-ops).
- Design README Forms / Filters, patterns 10a and 04: rewritten at HUMAN_ACCEPTANCE (D-03-40
  Promote), with the search field and P-1.
- US-00-21-web artifacts; automated browser tests (D-03-01 item 6).
- Met by unchanged code: FR-016, GF-01 step 2, D-03-36, D-03-39; ADR-001 / ADR-003 bind new code.

## Design — web

### Route

No route or Next.js API change; the closed select is server-rendered (AC-6).

### Components

(`apps/web/src/…`; v4 parts kept as implemented; **H2** marks this round's changes)

- `components/ui/select.tsx` — Radix `Select`, UI only; search field when `isSearchable(options)`.
  **H2:** `searchPlaceholder` prop passed to the field; searchable Content width (P-11) and max
  height (P-7); option classes (P-13).
- `components/ui/select-search-field.tsx` — **H2:** takes the label (`searchPlaceholder ??
fields.selectSearch`) for `placeholder` and `aria-label`; `fieldSurface` (with `field-focus`),
  `h-10`, `pl-9`, `Search` icon kept.
- Unchanged in H2: `hooks/use-select.ts`, `lib/utils/` `select-search`, `select-trigger`,
  `form-enter-keydown`, `next-form-field`, `is-ime-composing`, `visible-label-text`;
  `select-no-matches.tsx`, `popover-surface.ts`, `dropdown-menu.tsx`. `select-enter-keydown.ts`
  and its spec deleted (D-03-40).
- `features/goals/components/goal-fields.tsx`, `goal-filter-bar.tsx` — **H2:** the Project select
  passes `searchPlaceholder` (Strings); Status / Priority pass none. `use-create-goal-form.ts` as v4.
- `features/i18n/messages/en.json`, `uk.json` — **H2:** two keys (Strings).
- `package.json`, `pnpm-lock.yaml` — `@radix-ui/react-select` pinned exactly (2.4.3).

`Select` API: `options: { value: string; label: string }[]`, `value: string` (`''` = no choice or
the `''` option), `onValueChange(value)`, `placeholder?`, **`searchPlaceholder?: string`** (H2);
the rest of the `button` props (`ref`, `id`, `aria-*`, `data-filter`, `className`, `disabled`,
`required`) go to the trigger; no `name`.

- **Empty value (D-03-46):** an `''` option is a sentinel inside `Select` only; muting is
  `data-[placeholder]:`.
- **Server HTML:** `Select.Value` gets the chosen option's label as children (AC-6).
- **Closed look:** `<button type="button">`, `fieldSurface`, `h-10`, `pr-9`, truncated label,
  `ChevronDown` (`field-icon right-3`); `field-focus` border, no `focus-ring` (C1).
- **Open list:** `Portal` › `Content position="popper" side="bottom" align="start"`, `sideOffset`,
  `collisionPadding` (flips above); `popoverSurface` + `flex flex-col p-2`. Short:
  `min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-popper-available-width)]`,
  `max-h-[min(18rem,…available-height)]`. Searchable (H2):
  `w-[min(clamp(20rem,var(--radix-select-trigger-width),25rem),var(--radix-popper-available-width))]`,
  `max-h-[min(20rem,var(--radix-select-content-available-height))]`, no `min-w`. Then, when
  searchable, the field (not scrolling), then the `Viewport` `min-h-0 flex-1 overflow-y-auto`,
  visible scrollbar (P-9).
- **Item:** `popoverItem` + `px-3 py-2 items-start justify-between` (H2); `ItemText` label
  `wrap-anywhere`; chosen by `data-[state=checked]`, beating `data-[highlighted]:bg-muted`
  deterministically (stacked variants or muted scoped to unchecked; PLANNING picks);
  `ItemIndicator` › `Check` `size-4 shrink-0 text-primary`; `aria-selected` from `value`.
  Excluded: `hidden` + `disabled` (F8); none listed → P-4 (`role="status"`).

### Keyboard (`useSelect`) — unchanged in H2

Radix keeps its keys; an override's `preventDefault()` makes Radix skip its own.

- Closed: Enter / Shift+Enter / Alt+Enter, Space, ↑ ↓ open (repeat Enter prevented);
  Ctrl/Cmd+Enter bubbles to the form, which submits; a printable key is prevented (C2).
- Open: held Enter chooses nothing; option Enter / Space choose, close, focus the trigger;
  Escape / tap outside close, no change; Tab / Shift+Tab close, no change, `onCloseAutoFocus` →
  `adjacentTabbable(trigger, dir)`.
- Field: editing keys stay in the query (`stopPropagation()`); Enter (also Ctrl/Cmd; IME → nothing)
  is P-6; ↓ → first listed option; ↑ prevented. First option ↑ and an option's printable key →
  back to the field.

Focus: keyboard / mouse open → the field after Radix's first focus; touch open → not. **F8:** no
`Item` mounts or unmounts while open (excluded = `hidden` + `disabled`).

### Form

As v4: `Controller name="projectId"`, `field.ref` → trigger (`setFocus`), change →
`clearErrors` then `field.onChange`; placeholder `goals.form.projectPlaceholder`; a bare
`register('projectId')` keeps the first-error order; the rest unchanged. **H2:** `searchPlaceholder={goals.form.projectSearch}`.

### Filters

As v4: "All …" (`''`) first, "(archived)", `onValueChange` → `handleSelect` (pattern 04),
`data-filter` on the trigger; only a choice fires `onValueChange`. **H2:** the Project filter passes
`searchPlaceholder={goals.list.filters.projectSearch}`.

### UI states

Closed: muted placeholder or label; focused `field-focus`; invalid red border + `Field` error;
disabled 60 %. Open: chosen `bg-primary-soft` + check, highlighted chosen + `focus-ring`, other
highlighted `bg-muted` + `focus-ring` (P-13, D-03-13); options scroll under the fixed field; no
match → P-4.

### Design

Closed look per `06-create-goal.html`, `01-goals-list.html`. Open list: no mockup,
`DropdownMenu` surface (A1) + P-7, P-8, P-11, P-13; existing tokens only (`primary-soft`,
`primary`, `muted`, `ring`). README "native `select`" superseded (D-03-40).

### Strings

- v4: `fields.selectSearch` "Search" / "Пошук" (default); `fields.selectNoMatches`.
- **H2** `goals.form.projectSearch`: en "Search projects…", uk "Пошук проєктів…".
- **H2** `goals.list.filters.projectSearch`: en "Search projects…", uk "Пошук проєктів…".

One key per screen namespace, as `project` / `projectLabel` already are; `…` is U+2026. BR-032;
`uk` parity test.

### BFF and data

None changed; Create Goal's submit outcomes unchanged.

### Accessibility

Trigger `role="combobox"`, `aria-expanded`, `aria-controls`, labelled, `aria-haspopup="dialog"`
when searchable; options `role="option"` + `aria-selected`; chosen = check + `aria-selected` +
fill, not colour alone. With search: Content `role="dialog"` named by the label, `Viewport`
`role="listbox"`, the field `aria-controls` it, named per P-12. Radix's hidden `select` is skipped
by `nextFormField` and `adjacentTabbable`. Targets:
trigger and field 40 px, options ≥ 36 px (WCAG 2.5.8).

## Verification

- **AC-1** `select.spec.tsx` (Enter / Shift / Alt open, no submit, repeat; Space; a letter keeps
  the value and the list closed), `create-goal-form.spec.tsx`; **MC-1**.
- **AC-2** `goal-filter-bar.spec.tsx` (Enter opens; no `router.push` until a different option).
- **AC-3** `select.spec.tsx` (choose with Enter / Space, no reopen, focus, Escape, Tab / Shift+Tab,
  Home / End, ends, typeahead); `goal-filter-bar.spec.tsx` (one navigation, `data-filter` focus).
- **AC-4** `form-enter-keydown.spec.tsx`, `next-form-field.spec.ts`, `select-trigger.spec.ts`,
  `create-goal-form.spec.tsx` (validation; Project focused before Priority; `409
project_archived`).
- **AC-5** `select.spec.tsx` (H2): short Content keeps `min-w-[…trigger-width]`, `max-w-`,
  `max-h-[min(18rem,…)]`; searchable has `w-[min(clamp(20rem,…),…)]`, `max-h-[min(20rem,…)]`, no
  `min-w-`; `p-2`; Viewport `overflow-y-auto`; options `px-3 py-2 items-start`, `wrap-anywhere`;
  chosen keeps the P-13 class, also highlighted; check `text-primary shrink-0`; `popoverItem` and
  the `dropdown-menu` spec unchanged; **MC-2**.
- **AC-6** `renderToString` + `hydrateRoot` in `goals/create/page.spec.tsx`,
  `goals/(list)/page.spec.tsx`; "(archived)", "All …", placeholder not an option.
- **AC-7** v4 cases in `select-search.spec.ts`, `select.spec.tsx`, `goal-filter-bar.spec.tsx`
  kept; **H2:** `select.spec.tsx` field placeholder and `aria-label` = `searchPlaceholder`, "Search"
  without it; `goal-fields.spec.tsx`, `goal-filter-bar.spec.tsx` field named "Search projects…";
  `select-search-strings.spec.ts` the two new keys in en and uk.
- **MC-1 (manual):** Chrome, Firefox, Safari, keyboard only, ≥ 9 Projects, Create Goal Project
  and the three filters: Enter opens, nothing sent; choose / Escape return the focus; Tab leaves;
  search filters, caret kept; chosen row `primary-soft` + check, with the ring when highlighted.
  Evidence: one row per browser in `tests.md`.
- **MC-2 (manual):** 320 px, real touch (Android Chrome, iOS Safari): tap opens, tap outside
  closes; a searchable list stops at 20rem, is no wider than the viewport, scrolls with a visible
  scrollbar; long names wrap from the top; no horizontal scroll; flips above near the bottom;
  tapping the field raises the virtual keyboard **and the list stays open**. Evidence: notes or
  screenshots.
- Pattern 12 `userEvent` setup, role queries (ADR-001); specs never weakened.

## Open points

- PLANNING confirms Radix 2.4.3 popper mode sets no inline `min-width` (its `minWidth` writes are
  item-aligned only), so P-11 holds, and the P-9 override still wins.
- Radix closes the list on window `resize`. If the virtual keyboard fires it (MC-2), P-10 fails:
  BLOCKED with a dependency question (e.g. a Popover combobox), never a silent deviation.

## Feedback addressed

HUMAN_ACCEPTANCE comment of 2026-12-07T18:32:01Z (H2):

- Searchable width → P-11, Open list, AC-5 (story's "at least as wide" overridden above 25rem),
  Verification, MC-2, Open points. Short lists keep width → P-11.
- Max height 20rem → P-7, searchable only as the comment scopes it; short lists keep 18rem.
- Search field → `fieldSurface` + `field-focus` kept; `searchPlaceholder` (P-12, API), Strings,
  Form, Filters, AC-7.
- Options → P-13, Item, UI states, MC-1; `popoverItem` unchanged.
- No new tokens → Design. Filtering, ARIA, keyboard, focus → unchanged (Keyboard).
