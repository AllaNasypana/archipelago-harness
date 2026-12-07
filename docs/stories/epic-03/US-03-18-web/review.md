---
artifact_type: review
story: US-03-18-web
layer: web
version: 5
status: APPROVED
updated_at: 2026-12-07T19:06:32Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-18-web/plan.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-18-web/tests.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-18-web/implementation.md, version: 4 }
verdict: PASS
---

# US-03-18-web — Review

Round 5 reviews the acceptance fixes (`implementation.md` v4) on top of the v1, H1 and H2 work that review v4 passed. The diff is `git diff 03e7e57 -- apps` plus untracked files. Since review v4, only two files changed (`find -newer review.md`, generated Prisma excluded):

- `select-search-field.tsx`: `focus-visible:pl-[calc(2.25rem-1px)]`
- `select.tsx`: the `block truncate` span around `Value`

The rest of the diff is the same as in v4.

## Previous blocking findings

Review v4 had none. F12 and F13 are still open and non-blocking.

## Verdict

PASS: every check passes, every AC has a passing jsdom test, and both fixes match spec v5 ("truncated label"; `pl-9` with the icon kept). Browser proof stays with the human (MC-1, MC-2 and the three fix steps).

## Checks

| Command | Exit | Result |
|---|---|---|
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. All four web tasks were cache misses and ran. api: 102 files / 2088 tests. web: 415 files / 7263 tests. web lint: 0 errors, 3 warnings, all in files this story does not touch |
| `pnpm --filter @archipelago/web test:int` | 0 | 15 files / 287 passed |
| plan: grep `showPicker\|select-enter-keydown\|plainEmpty\|selectOptions` | — | 0 matches |
| plan: `data-radix-select-viewport` | — | in `select.tsx` and two specs only |
| plan: pin | — | `"@radix-ui/react-select": "2.4.3"` |
| plan: `popover-surface.ts` / `dropdown-menu.tsx` | — | not changed since v4 |
| built CSS (`.next/static/chunks/44wivrbddxutx.css`, from this run's build) | — | Focused: `.field-focus:focus-visible` @22920, then `focus-visible:pl-[calc(2.25rem-1px)]:focus-visible` @31783, so the later rule wins. Unfocused: `.px-3` @24967, then `.pl-9` @25782, so `pl-9` wins. `.truncate` is emitted |
| Radix `SelectValue` (`dist/index.js`) | — | It destructures `className` and `style` and never renders them, which confirms the cause given for fix 2 |

## AC coverage

| AC | Test | Passing |
|---|---|---|
| AC-1 | `select.spec.tsx` (keyboard open); `use-select.spec.tsx`; `create-goal-form.spec.tsx` | yes |
| AC-2 | `goal-filter-bar.spec.tsx` (Enter opens, no push) | yes |
| AC-3 | `select.spec.tsx`; `use-select.spec.tsx`; `goal-filter-bar.spec.tsx` (one push, `data-filter` focus) | yes |
| AC-4 | `form-enter-keydown.spec.tsx`, `next-form-field.spec.ts`, `select-trigger.spec.ts`, `create-goal-form.spec.tsx` | yes |
| AC-5 | `select.spec.tsx` "short list and option look"; `select-search.spec.tsx` "searchable list size" and the chosen option. The trigger label truncation has no assertion (F14). Real 320 px and touch are MC-2, not made | yes (jsdom) |
| AC-6 | `goals/create/page.spec.tsx`, `goals/(list)/page.spec.tsx`, server HTML in `select.spec.tsx` | yes |
| AC-7 | `select-search.spec.tsx` "search placeholder"; `goal-fields.spec.tsx` (en and uk); `goal-filter-bar.spec.tsx`; `select-search-strings.spec.ts`. Real browsers are MC-1, not made | yes (jsdom) |

Test repairs: all 14 hashes in `tests.md` v3 match the tree, and `implementation.md` v4 lists no repairs.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
|---|---|---|---|---|---|
| F12 | non-blocking | Correctness | — | MC-1 and MC-2 were not made. Not covered: real browsers, real touch, the ring on the first and last rows (F16), and Radix closing the list on `resize` (P-10) | The human makes them (For the human) |
| F13 | non-blocking | Readability | `select.tsx:159-163` | The chosen classes are gated twice: by `option.value === value` in JS and by `data-[state=checked]:` in CSS. The deviation is justified in v3. The file is 179 lines, over the plan's split hint of ~170, but it is still readable | Optional: drop the JS guard the next time the file is touched |
| F14 | non-blocking | Test gap | `select.tsx:110-113`, `select-search-field.tsx:47` | Neither fix has an automated guard. No spec asserts `truncate` or `pl-9`, so the spec's "truncated label" (AC-5, Closed look) shipped untested, and a real defect got past that gap. A jsdom guard can cover fix 2 (the label has a `truncate` ancestor) but not the cascade of fix 1. The visible proof needs a browser, and it is in Before accepting | Follow-up: a TEST_FIRST guard for the label's `truncate` wrapper, in the next story that touches `Select` |
| F15 | non-blocking | Readability | `select-search-field.tsx:47` | `calc(2.25rem-1px)` copies the −1px offset from `field-focus`. If `field-focus` changes, this class must change with it. The comment explains why the class is there | Promote P5 records the pairing, so later fields with an icon follow it |

Patterns: the two fixes follow 08, 09 and 09a.

- 08: both changes are in `components/ui`.
- 09: no hex value, `!` or `style={{}}`, and each class is used once.
- 09a: the field keeps `field-focus` with no ring, and the trigger is unchanged.

The other topics are as in v4.

Security, boundaries, framework and scope: no change from v4. There is no BFF, session or logging change, no Next.js API is used, and every changed file is in `apps/web`.

## Promote

These are scheduled by D-03-40 and spec → Out of scope. Apply them verbatim at HUMAN_ACCEPTANCE. P1–P4 and P6 are unchanged from v4. P5 adds the field-icon padding pair.

- `P1`: `10a-form-primitives.md` → replace the `Select` line with: "A choice from a list is `Select` (`components/ui/select.tsx`, `@radix-ui/react-select`, D-03-46): `options`, `value`, `onValueChange`, optional `placeholder` (muted, never listed). An option with value `""` ("All …") is a real choice, mapped to a sentinel inside `Select`. With more than `SELECT_SEARCH_THRESHOLD` (8, `lib/utils/select-search.ts`) options, the list shows a search field: substring, case-insensitive, named by the optional `searchPlaceholder` (default `fields.selectSearch`). Trigger: `fieldSurface` + `field-focus`, label on one line with an ellipsis. List: `popoverSurface`. The chosen row is `bg-primary-soft` + a trailing check. (US-03-05-web, US-03-18-web)"
- `P2`: `10a` → the Enter rule on `Select`: "Enter, Shift+Enter and Alt+Enter on a closed `Select` open its list and never submit, in every browser (D-03-37). `useSelect` (`src/hooks`) prevents a held Enter, Ctrl/Cmd+Enter (it bubbles to `handleFormEnterKeyDown`, which submits) and a printable key on the closed trigger. Tab closes the list and moves on. Enter in the search field chooses the first match and never reaches the form; an IME Enter (`isImeComposing`, `lib/utils`) does nothing. `isSelectTrigger` makes the trigger a form field; Radix's hidden `select` is never a stop. (US-03-18-web)"
- `P3`: `10a` → Forms: replace "A registered `Select` with an opening value also gets `defaultValue={value ?? ''}`…" with: "A `Select` puts the chosen label in the server HTML itself. A form field joins through a `Controller`, and a bare `register(name)` in tab order keeps its slot for the first-error focus. (US-03-18-web)"
- `P4`: `04-url-filters.md` line 35: replace "A native select filter" with "A `Select` filter".
- `P5`: `09-styles.md`, new bullet: "A floating panel (menu, select list) uses `popoverSurface`, and its rows use `popoverItem` (`components/ui/popover-surface.ts`); each adds only its own sizing. An icon inside a field uses `field-icon` (`styles/utilities.css`) plus its side (`left-3` / `right-3`). A field with a leading icon pairs `pl-9` with `focus-visible:pl-[calc(2.25rem-1px)]`, because `field-focus` resets the left padding on focus. (US-03-18-web)"
- `P6`: `12-tests.md`, after the DropdownMenu bullet: "A `Select` spec uses `userEvent.setup({ pointerEventsCheck: 0 })`. Radix hides the rest of the page while the list is open, so the spec queries the trigger with `hidden: true`. Inside a `<form>`, option queries are scoped to the listbox, because Radix also renders native options. With more than 8 options the spec renders inside an `I18nProvider`. The jsdom stubs live in `src/test/setup.ts`. (US-03-18-web)"
- Module map: none (`Select` is a `components/ui` primitive).

## For the human

**Before accepting** (not made; `tests.md` MC-1, MC-2, and the v4 fixes):

1. **Fixes of this round** (Chrome, Firefox and Safari; at 320 px and at desktop width):
   - Goals List → Project filter, open it. The "Search projects…" placeholder and the typed text start right of the icon, both while the field is focused and after it loses focus.
   - Choose a Project with a long name. The closed trigger shows it on one line ending in "…", inside the field and clear of the chevron.
   - Repeat both on Create Goal → Project.
2. **MC-1:** current Chrome, Firefox and Safari, keyboard only, at least 9 Projects. Check the Create Goal Project select and the three filters.
   - Enter opens the list and sends nothing. Enter or Space chooses an option. Escape returns the focus to the select. Tab leaves the select.
   - Status and Priority show no search field.
   - Project: the "Search projects…" field has the focus, the caret stays while typing, and Enter chooses the first match.
   - The chosen row is `primary-soft` with a check. When it is highlighted, the ring shows on all four sides, also on the first and last rows (F16).
   - Safari: confirming an IME composition with Enter chooses nothing.
   - Record one row per browser.
3. **MC-2:** 320 px, real touch (Android Chrome, iOS Safari).
   - A tap opens the list with no keyboard, and a tap outside closes it.
   - The searchable list is at most 20rem tall, no wider than the viewport, and 20–25rem wide on a wide screen.
   - The scrollbar is visible, long names wrap from the top beside the check, nothing scrolls horizontally, and the list flips above the select near the bottom of the screen.
   - **Decision point (P-10):** tap the search field. The keyboard must rise and the list must stay open. If Radix closes the list on `resize`, the story goes BLOCKED with a dependency question. This is not a polish follow-up.

Also:

- Owner edits at HUMAN_ACCEPTANCE, outside the layer files:
  - design README → Foundations → Forms: replace "native `select`" with the shared `Select` and remove the Safari limitation.
  - design README → EPIC-03 → Filters: change "three native selects" to "three selects".
  - `decisions.md`: record the H1 + H2 decision (P-1…P-13, and the AC-5 override of "at least as wide" above 25rem).
- Follow-up F14: add a jsdom guard for the trigger label's `truncate` wrapper in the next story that touches `Select`.
- Git index: the deletion of `select-enter-keydown.ts` and its spec is staged (`D `). That Git write was made outside the orchestrator and does no harm.
