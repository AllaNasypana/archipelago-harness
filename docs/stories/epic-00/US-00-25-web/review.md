---
artifact_type: review
story: US-00-25-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T12:59:41Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/context.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-25-web/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-25-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-25-web/implementation.md, version: 2 }
verdict: PASS
---

# US-00-25-web — Review

## Verdict

PASS — every check passes, every spec AC has a passing test, and the four blocking findings of
v1 are resolved; the manual browser checks M-1 and M-2 are left for the human (Before accepting).

## Previous findings (v1)

- **F1 resolved:** `date-picker-calendar.tsx:37-40` `DAY_BUTTON` = `buttonVariants` ghost `icon` plus today / selected modifiers only.
- **F2 resolved:** `DayPicker lang={locale}`; `date-picker.spec.tsx:268-269` asserts no `lang="en-US"`, grid root `lang="uk"`.
- **F3 resolved:** `isoYear` in `lib/utils/calendar-date.ts`, unit cases added.
- **F4 resolved:** `date-picker-day.tsx`, `-month-caption.tsx`, `-weekdays.tsx`, one component each.
- **F5 resolved:** no lint warning in a file the story added (`edit-goal.spec.tsx:41` predates it).
- **F6 still open, non-blocking:** selected hover / active use `primary-hover` / `primary-active`; real-pointer look stays with M-1. **F7:** no change needed.

## Checks

| Command                                           | Exit | Result                                                                                                            |
| ------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm db:up`                                      | 0    | postgres, mailpit healthy                                                                                         |
| `pnpm --filter @archipelago/api prisma:generate`  | 0    | generated                                                                                                         |
| `pnpm --filter @archipelago/web prisma:generate`  | 0    | generated                                                                                                         |
| `pnpm format:check`                               | 0    | all files Prettier style                                                                                          |
| `pnpm turbo run lint typecheck test build`        | 0    | 12/12 tasks (web all cache miss); api 2243 passed; web 425 files, 7462 passed; lint 0 errors                      |
| `pnpm --filter @archipelago/web test:int`         | 0    | 16 files, 293 passed                                                                                              |
| `pnpm install --frozen-lockfile` (plan)           | 0    | lockfile in sync; popover 1.3.3 and select 2.4.3 share dismissable-layer 1.2.3                                    |
| `grep date-fns` / `badInput\|goalResolver` (plan) | —    | `date-fns` only in the guard spec; no `badInput` / `goalResolver`; `deadlineValue` hits are unrelated local names |

Test repairs: 17 of 21 hashes match `tests.md`. `create-goal-form.spec.tsx`,
`edit-goal-form.spec.tsx` (v1-verified technical repairs: `today` prop, `hidden: true` on the
submit query) and `date-picker.spec.tsx`, `calendar-date.spec.ts` (round-2 additions v1 asked
for, listed in `implementation.md` → Test repairs). Both are untracked (no byte-diff),
but counts reconcile: `date-picker.spec` 57 = 55 + 2 guard cases (the calendar and caption files now exist);
`calendar-date.spec` 27 = 23 + 4 `isoYear`; no `.skip` / `.only` / `.todo`. Only
assertions were added (`lang`, `isoYear`). `implementation.md` still calls `edit-goal.spec.tsx`
untouched in its lint line (its warning predates the story). `goals/create/page.spec.tsx` gets only a `require-today` mock (listed).

## AC coverage

| AC    | Test                                                                                                                                                                              | Passing        |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| AC-1  | `date-picker.spec.tsx` (closed field, calendar, uk + `lang`, clock guard, 2 zones), `calendar-date.spec.ts`, `format-date.spec.ts`, `field.spec.tsx`, `edit-goal-strings.spec.ts` | yes            |
| AC-2  | `require-today.spec.ts`, `create-goal-gate.spec.tsx`, `edit-goal-gate.spec.tsx`                                                                                                   | yes            |
| AC-3  | `date-picker.spec.tsx` (choosing, open-calendar keys, closed-field keys), `use-date-picker.spec.tsx`; browsers: M-1 not made                                                      | yes (jsdom)    |
| AC-3a | `date-picker.spec.tsx` → modal dialog (name, initial focus, Tab wrap, `aria-hidden`, pull-back, focus return)                                                                     | yes            |
| AC-4  | `next-form-field.spec.ts`, `form-enter-keydown.spec.tsx`, `date-picker-trigger.spec.ts`, `date-picker.spec.tsx`                                                                   | yes            |
| AC-5  | `date-picker.spec.tsx` (Clear, min / max, past date), `date-picker-caption.spec.tsx`                                                                                              | yes            |
| AC-6  | `goal-fields`, `create-goal-form`, `edit-goal-form`, `edit-goal`, both form-hook specs, both schema specs                                                                         | yes            |
| AC-7  | `date-picker.spec.tsx` class contract; real layout: M-2 not made                                                                                                                  | yes (contract) |

## Findings

- **F8 — non-blocking — Manual** — `tests.md` M-1, M-2 have no browser evidence (contract → Manual checks); jsdom tests cover the same ACs. **Fix:** the human makes them (For the human).
- **F9 — non-blocking — Robustness** — `hooks/use-date-picker.ts:55-60`: initial focus targets `[data-day=<value or today>] button`; if that day is outside `min` / `max` (a later caller), nothing inside gets focus. Unreachable for the Deadline. **Fix:** a later caller with limits asserts focus lands inside; fall back to the first enabled day if not.
- **F10 — non-blocking — Test guard** — `date-picker.spec.tsx:609-615`: the clock / `date-fns` guard lists 5 files, not the 3 override files; they read no clock today. **Fix:** add them when next touched.

Pass with no finding: boundaries and security (today read only on the server via `server-only`
`getToday()`, no token or session data in client code, no logging, no secrets); framework (no new
Next.js API, file convention or flag; `cache` is React's as in `require-goal.ts`); patterns §1, §6,
§7, §8 (one component per file, helpers in `lib/utils`), §9, §9a (day states from `buttonVariants`;
caption `ghost iconSm` per spec), §10 (7 keys in both files, every calendar text from
`features/i18n`), §10a (`Controller` + bare `register('deadline')` slot), §12 (dialog bullet);
scope (only `apps/web` and the lockfile).

## Promote

- **P1** — `apps/web/docs/patterns/10a-form-primitives.md` → Fields: replace the bullet "A date is
  `Input type="date"` … (US-03-01-web)" with:

  > - A date is the shared `DatePicker` (`components/ui/date-picker.tsx`, D-03-50): a field-surface button that opens a modal Radix Popover holding `react-day-picker`. The value is `''` or `YYYY-MM-DD`. `today` is a prop read on the server through `getToday()` (D-04-16), never from the browser clock. Options: `min` / `max`, `clearable`, `yearSpan`. A form joins it through a `Controller` and keeps a bare `register(name)` slot. `isDatePickerTrigger` makes the trigger a form field: Enter opens it, Ctrl/Cmd+Enter submits. All calendar text comes from `features/i18n` styles or messages. (US-00-25-web)

  Index line in `web-patterns.md` §10a: unchanged.

- **P2** — `apps/web/docs/patterns/03-url-dialogs.md`, the bullet "each `@radix-ui/*` package is
  pinned exact": append
  > Radix packages whose layers nest (a `Select` inside a `Popover`) resolve one `@radix-ui/react-dismissable-layer` version and are upgraded together; otherwise one Esc closes both. (US-00-25-web)
- **P3** — `docs/design/README.md` → Foundations → Dates: remove "Not built yet: a `US-00` web
  story at the start of EPIC-04 builds it and moves the Deadline of the Goal forms to it." (story
  Notes).
- **Module map** — `docs/architecture/module-map.md`, web row `goals`: after "Edit Goal page (…,
  `stale_write` banner)", insert "; Create and Edit Goal read the api's today on the server
  (`requireToday`, D-04-16) for the Deadline `DatePicker`". Status stays `delivered`; the rest of
  the row is unchanged.

## For the human

**Before accepting** (manual checks of `tests.md`, no evidence yet):

- **M-1:** Chrome, Safari, Firefox; `en` and `uk`; Create and Edit Goal:
  - Tab order Name … Deadline, Cancel, Save.
  - Enter, Space, Arrow Down on the field open the calendar on the chosen day, else today.
  - Arrows, Page Up / Page Down, Home / End move the focus; Enter or Space chooses.
  - Esc closes; focus returns to the field; Ctrl/Cmd+Enter submits.
  - Tab wraps inside the open panel; hovering the chosen day keeps it filled (F6).

  Record browser versions and pass / fail per key.

- **M-2:** at 320 px, `en` and `uk`, field closed and calendar open: no horizontal page scroll,
  panel inside the viewport; one screenshot per language.

Also:

- **In the diff:** `use-date-picker.ts` → `handleOpenAutoFocus` (focus via `[data-day]`, F9) and
  `handlePanelKeyDown` (stops only Enter, deviation D5); trigger name = `aria-labelledby` + own
  `aria-label` (deviation D7).
- **Follow-up:** popover pinned to 1.3.3 to share Select's dismissable layer (P2); upgrade both
  together.
- **Follow-up:** US-04-15-ops re-runs runbook rows GF-1, GF-2, GF-6 (D-04-11).
