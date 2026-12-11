---
artifact_type: review
story: US-04-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T19:38:20Z
produced_by: story-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-04/US-04-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/tests.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-13-web/implementation.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-07-api/spec.md, version: 2 }
---

# US-04-13-web — Review

Diff: `git diff a7e5d0d -- apps packages infra .github` (25 changed files) + 17 untracked; all in `apps/web/src`.

## Verdict

PASS — every check passes, each of AC-1 to AC-6 has a passing test, the test files match their `tests.md` hashes, and nothing blocks. The manual keyboard and 320 px check (M1) is left for the human.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 2856 tests passed, web 539 files / 9384 tests passed; build lists `ƒ /api/weeks/of` |
| web lint warnings | — | 3, all from before this story (`priority-field.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`); none in a file of the diff |
| `pnpm --filter @archipelago/web test:int` | 0 | 18 files / 312 tests passed |
| `node scripts/pattern-check.mjs a7e5d0d` | 0 | 0 lines to fix |
| plan Checks (Edit Goal / Edit Project specs) | 0 | inside the full web run, unchanged and passing |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `edit-contribution-states.spec.tsx` "the cross-week line" (4 + each); `use-cross-week-line.spec.tsx`; `get-week-of-date.spec.ts`; `week-of-query.spec.ts`; `is-date-shape.spec.ts`; `app/api/weeks/of/route.spec.ts` | yes |
| AC-2 | states spec "a 409 stale_write" (4); `use-edit-contribution-reload.spec.tsx`; `use-stale-edit.spec.tsx` (custom re-read); `to-reloaded-row.spec.ts` | yes |
| AC-3 | states spec "no longer editable" (`goal_archived`, `project_archived`, `week_finalized` + finalized row; reloaded locked row; line hidden; Close / Esc / outside / title close with no question; focus to opener or title; trap) | yes |
| AC-4 | states spec "a deleted contribution" (`404` and a stale re-read with no row; en and uk toast); `to-update-contribution-outcome.spec.ts` | yes |
| AC-5 | states spec "a refused Date of a week_finalized save" (open row, absent row A1) | yes |
| AC-6 | states spec "the notices above the actions" (order; stale and save-failed exclusive, cleared by a submit); `day-total-warning.spec.tsx` unchanged | yes |
| Strings | `contribution-edit-strings.spec.ts` (six keys, en + uk); parity `messages.spec.ts` | yes |
| M1 manual | `tests.md` → Manual check: not made, no evidence | no (non-blocking, see For the human) |

Test repairs: all 16 SHA-256 values in `tests.md` → Test file hashes match the working tree. No other test file changed, and `implementation.md` → Test repairs says "None", which is consistent.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Readability | `F/requests/get-week-of-date.ts:4-8`, `F/utils/is-date-shape.ts:1` | `toWeek` and the `YYYY-MM-DD` regex copy `isDate` / `toWeek` of `lib/api/get-week-of.ts:9-19`. The regex now has 4 copies; 3 of them were there before (`get-week-of.ts`, `get-today.ts`, `get-goal.ts`). Folding them means editing `lib/api` files outside this diff (and `lib` may not import a feature), so this is not a mechanical in-diff fix. | Follow-up: move `isDateShape` to `src/lib/utils/` and have the adapters and this request use it. |
| F2 | non-blocking | Readability | `F/hooks/use-url-contribution-filters.ts:10` | The new hook repeats the parse expression of `use-contribution-list.ts:19` and `use-contribution-range-total.ts:25`. The plan (#12) left those two copies in place on purpose. | Follow-up: switch both to `useUrlContributionFilters()`. |
| F3 | non-blocking | a11y | `F/components/contribution-form-view.tsx:144` | The `<fieldset disabled className="contents">` lock (plan D2) also wraps Add. It adds an unnamed `group` around Date, Duration and Note. No test fails, and screen readers usually skip unnamed groups. | Check during the M1 pass. If the extra group is announced, render the fieldset only when `isLocked !== undefined`. |
| F4 | non-blocking | Correctness | `F/hooks/use-edit-contribution-reload.ts:61-65` | Plan D4: after `week_finalized`, a row that is open but has an archived Goal or Project also locks. The spec names only `weekFinalized` for this case. The behaviour follows the design README → Edit ("stopped being editable"), and no AC contradicts it. | Owner to confirm at acceptance, together with A1 (a row filtered out after `stale_write` reads as deleted). |
| F5 | non-blocking | Manual | `tests.md` → M1 | The keyboard pass and the 320 px check were not made (there is no browser here). Automated tests cover the logic of AC-1 to AC-4. | Before accepting (below). |

Also checked, with no finding:

- **Boundaries and security.**
  - `GET /api/weeks/of` checks `date` before calling NestJS. It goes through the server-only `lib/api/get-week-of.ts`, sends `no-store`, answers failures with `bffErrorResponse` (never `sessionFailureResponse`), writes no cookie, logs nothing and has no `withSameOrigin` (GET, pattern 11).
  - The route imports the feature through `server.ts` (pattern 08).
  - The browser request never redirects or rejects (pattern 07, the D-04-28 exception).
- **Contract.** Codes are mapped by `code`, never by status, and match the Errors table of US-04-07-api. `forbidden` stays `unexpected` (R7).
- **ADR-012 / ADR-016 §6.**
  - There is no retry.
  - The re-read reads the active list key only after the mutation's `onSettled` invalidation has resolved (`mutateAsync` waits for it).
  - `dropSentinel()` runs before the re-read and `arm()` after an `unchanged` result (pattern 08).
- **Framework.** The doc paths cited in plan D6 exist: `03-file-conventions/route.md` and `04-functions/use-search-params.md`.
- **Patterns.**
  - §01: no `useMemo` / `useCallback`.
  - §09: the class set that appeared twice is now `.notice-line`, with tokens only.
  - §10: six keys in `en` + `uk`, dates through `formatCalendarRange`, no week computed in the browser.
  - §10a: no prop added to a form primitive.
  - §12: dialog focus, trap and focus after close are asserted.
- **Deviations.** The deviations listed in `implementation.md` are justified: `forgetOpener` is needed because the immutability lint rule forbids writing `openerRef.current` directly; focusing Date after a reset needs an effect; the remount from plan D1 is avoided as planned.

## Promote

- **P1** — `apps/web/docs/patterns/07-bff-errors.md`: append to the `409 stale_write` bullet, after "(US-03-06-web)":
  > A form dialog does not key its form, because a remount fires Radix's close auto-focus. Its hook calls `useStaleEdit(version, { reread, onUnchanged })`. `reread` runs after the mutation's `onSettled` invalidation: it reads the active list query from the cache by `id`, resets the same form to the fresh row, focuses its first field, and resolves `false` when it finds nothing new. `onUnchanged` shows the dialog's save-failed banner and arms the guard again. A row missing from the re-read list closes the dialog as a `404` does. (US-04-13-web)
- **P2** — `apps/web/docs/patterns/09-styles.md`: add after the `.hint-line` bullet:
  > A notice line above a form's actions (the day-total warning, the cross-week line) uses `.notice-line` (`components.css`: `flex items-start gap-3 rounded-lg border p-3 text-sm`). The caller adds the tone pair (`border-warning bg-warning-soft`, `border-info bg-info-soft`) and an icon, inside an always-mounted polite `role="status"` with `empty:-mt-5`. (US-04-13-web)
- **P3** — `apps/web/docs/patterns/03-url-dialogs.md`: append to the form-dialog paragraph, after "(US-04-07-web)":
  > When an outcome removes the opener's row (an entry deleted elsewhere), the owner calls `forgetOpener()` and then `close()`, so the focus goes to the page title. Its toast is a direct `showErrorToast` call (§7). (US-04-13-web)
- **P4** — `docs/architecture/module-map.md`, web `contributions` row (line 68, status `delivered`): replace the text from `BFF PATCH /api/contributions/[id] with` through `invalidates ['contributions']; no toast)` with:
  > BFF PATCH /api/contributions/[id] with `date`, `durationMinutes`, `note` and the current row's `version`; refused dates under Date; a cross-week status line from BFF GET /api/weeks/of (key ['weeks','of',<date>], no line on a failed read); `stale_write` re-reads the shown list and resets the form in place with the "changed somewhere else" banner; `goal_archived` / `project_archived` / `week_finalized` on a finalized row lock the dialog (fields disabled, Close only, no question); `contribution_not_found` or a row gone from the re-read closes the dialog with the error toast and focuses the title; every other failure is the dialog banner; invalidates `['contributions']`)

## For the human

**Before accepting** (M1, `tests.md`): in a real browser at 320 px, open Edit on an open-week row.

1. Choose a Date in another week. Check that the info line names both weeks.
2. Make the save stale: edit the same row in a second tab first, then save here. Check for the "changed somewhere else" banner and that the focus is on Date.
3. Archive the Goal in another tab, then save. Check that the dialog locks, the fields are disabled and Close is the only action and has the focus.
4. In each state, Tab through the dialog. Record the focus order (Date → Hours → Minutes → Note → actions; when locked, Close only), check that there is no horizontal scroll, and take a screenshot. Also check F3 (an unnamed group announced in Add).

Then:

- **Confirm:** A1 (a row moved outside the current filters reads as deleted) and F4 (a `week_finalized` answer on an archived row locks the dialog).
- **Where to look in the diff:** `use-edit-contribution-reload.ts` and the `custom` path of the shared `use-stale-edit.ts`. Edit Goal and Edit Project keep the old path.
- **Follow-ups:** F1 and F2.
