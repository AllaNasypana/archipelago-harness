---
artifact_type: review
story: US-04-04-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-09T23:52:17Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-web/context.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/implementation.md, version: 4 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-09T23:46:47Z, from: HUMAN_ACCEPTANCE, comment: "Fix four items: F11 DURATION_ERROR_KEY to constants.ts; F9 one Hours/Minutes block; bump react-dropdown-menu and react-tooltip to one react-dismissable-layer (1.2.3); REFUSAL_CODES built from constants.ts." }
verdict: PASS
---

# US-04-04-web: review

Paths are under `apps/web/src/`, and `FC/` = `features/contributions/`.

## Verdict

PASS. Every check passes and every AC has a passing test. All four of the human's items are done. Two things are still open, and neither blocks: the manual check M-1, and one inaccurate line about the lockfile in `implementation.md` (F12).

## Feedback addressed

These are the human's items from the HUMAN_ACCEPTANCE comment. The previous review (v3) had no blocking findings.

| Item | Status | Evidence |
| ---- | ------ | -------- |
| 1 · F11 `DURATION_ERROR_KEY` | resolved | It is now declared in `FC/constants.ts:33`. `to-error-key.ts` and `use-contribution-form.ts` import it from there. The `to-error-key.spec.ts` repair changes only the import, which is a technical change. |
| 2 · F9 one Hours/Minutes block | resolved | `FC/components/contribution-form.tsx:46-49,113-130` maps a single Label + Input block over `durationInputs`. The ARIA attributes, `inputMode`, `maxLength` and the classes are unchanged. |
| 3 · one `react-dismissable-layer` | resolved | `react-dialog` is now 1.3.3, `react-dropdown-menu` 2.2.3 and `react-tooltip` 1.4.3 (`apps/web/package.json`). `pnpm-lock.yaml` contains only `react-dismissable-layer@1.2.3`, and the duplicated Radix leaves are gone. The menu and tooltip specs pass inside the full web suite. |
| 4 · `REFUSAL_CODES` from constants | resolved | `FC/utils/to-create-contribution-outcome.ts:4-8` builds it as `'validation_failed'` + `DATE_REFUSAL_CODES` + `GOAL_REFUSAL_CODES`. `lib/api/create-contribution.ts` keeps its own lists because `lib/` may not import a feature (pattern 08). |
| F9, F11 (v3) | resolved | Same as items 2 and 1. |

The files changed since v3 are `apps/web/package.json`, `pnpm-lock.yaml`, `FC/constants.ts`, `FC/utils/to-error-key(.spec).ts`, `FC/utils/to-create-contribution-outcome.ts`, `FC/components/contribution-form.tsx` and `FC/hooks/use-contribution-form.ts`. Everything else in the diff is what v2 and v3 reviewed, and their conclusions still hold for it.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres and mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files match |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. Every web task was a cache miss and ran fresh; the api tasks were cache hits because api is unchanged. Web: 463 files, 8130 tests passed. Api: 122 files, 2762 tests passed. |
| web lint warnings | n/a | 3 warnings, none on a line the story changed: `priority-field.tsx:37` (the story changed only lines 21–22), `edit-goal.spec.tsx:41` and `edit-project.spec.tsx:36`. |
| `pnpm --filter @archipelago/web test:int` | 0 | 17 files, 300 tests passed |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `contribution-form`, `add-contribution`, `contribution-add-action`, `contribution-list-empty-gate`, `contribution-no-goal`, `contribution-list(-empty)`, `to-goal-options`, `require-contribution-form`, `description-field` | yes |
| AC-2 | `to-duration-minutes`, `contribution-form-schema` (both iterate the vectors), `contribution-form`, `form-fields`, `to-error-key` | yes |
| AC-3 | `use-contribution-form.spec.tsx` (201 and 200, invalidation, `requestId` per opening, double submit), `post-create-contribution`, `create-contribution`, `route.spec`, `route.int-spec` | yes |
| AC-4 | `use-contribution-form.spec.tsx` (Date refusals, five Goal refusals with re-read, 400, banner cases), `to-create-contribution-outcome`, `parse-create-contribution-body`, `is-goal-refusal`, `add-contribution.spec.tsx` (N2) | yes |
| AC-5 | `use-contribution-form.spec.tsx` (three `session_*` codes), `post-create-contribution`, `route.int-spec` | yes |
| AC-6 | `add-contribution.spec.tsx`, plus the `use-leave-guard-state`, `use-unsaved-changes-guard`, `unsaved-changes-dialog` and `form-dialog` specs. Real Back and tab close: M-1 | yes (M-1 not made) |
| AC-7 | `contribution-form.spec.tsx`, `form-dialog.spec.tsx` (pattern 12 dialog checks, 320 px class set), `focus-first-field`. Real 320 px: M-1 | yes (M-1 not made) |

Test hashes: 29 of the 30 files in `tests.md` v2 match. `components/ui/form-dialog.spec.tsx` differs; this is the recorded technical repair accepted earlier, and the file has not changed since v3. `to-error-key.spec.ts` is not listed in `tests.md`. Its only change is the import repair recorded in `implementation.md`, and its expectations are unchanged.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | -------- | --------- | ------- | --- |
| F7 | non-blocking | Correctness | `tests.md` M-1 | The manual check was not made because no browser was available. Automated tests cover the logic of AC-6 and AC-7. | The human makes it at acceptance (see "For the human"). |
| F8 | non-blocking | Scope | `hooks/use-leave-guard-state.ts:63-119` | D-4 changes the shared guard: `disarm()` changes `version` only while something is armed or queued, and `leave()` always does. All existing guard specs pass. | Promote with P2. |
| F12 | non-blocking | Scope | `implementation.md` Notes; `pnpm-lock.yaml` | The notes say the `@vitest/*` and resolver strings are "back as in `d5360a1`". They are not. The peer string of `@vitest/coverage-v8@4.1.12(vitest@4.1.12)` still moves from `@types/node@20.19.43` to `24.19.2`, and the `eslint-import-resolver-typescript` / `eslint-plugin-import` / `eslint-module-utils` peer strings are still re-resolved. No version changes, and every check passes. | Accept these as lockfile peer-context churn, or revert those hunks before the commit. |

Boundaries, security, contract, patterns and framework: no finding. The delta adds no logic, only moves and one mapped block. `FC/constants.ts` holds the typed key (§8); `contribution-form.tsx` adds no logic and no copied class set (§8, §9).

## Promote

Apply these once the story is accepted. They are unchanged from v3.

- **P1:** `apps/web/docs/patterns/03-url-dialogs.md`, after the `ConfirmDialog` line:
  > "A form dialog (Add / Edit Contribution, Update Progress) is `FormDialog` (`components/ui/form-dialog.tsx`, state in `hooks/use-form-dialog*.ts`): one owner per page, placed above every trigger and the content, so a `router.refresh()` swaps triggers, never the open form. On close the focus returns to the opener, else to the page title. `isBusy` blocks every close, and `onDismiss` takes Esc, outside click and close. The form mounts per opening. (US-04-04-web)"
- **P2:** `10a-form-primitives.md` → Forms under Activity, new bullet:
  > "A form in a dialog arms the guard with `useUnsavedChangesGuard(hasChanges, close, 'dialog')`. The question then reads `unsavedChanges.dialogDescription`, Esc, an outside click and close go through `request(close)`, and Cancel awaits `leave()` then closes. `disarm()` cancels only an armed or queued guard; `leave()` always does. (US-04-04-web)"
- **P3:** `07-bff-errors.md`, change the "Forms" bullet's last clause to:
  > "a `code` without fields is an error toast, never a form-level alert. In a form dialog it is a `Banner tone="destructive"` above `.form-actions`, cleared at the next submit (D-04-27, US-04-04-web)."
- **P4:** `10a-form-primitives.md` → Fields, append to the `DescriptionField` bullet:
  > "`boundedTextField(max)` is the trimmed bounded text (Description 1000, Note 500); `DescriptionField` takes `max`. Client-only codes a form adds before the api (`goal_required`, `duration_range`, `minutes_range`) are also produced by the adapter for the api's `400` on the same field. (US-04-04-web)"
- **P5:** `09-styles.md`, after the `.form-actions`/form-card bullet:
  > "A fieldset of related controls (Priority, Duration) uses `.field-group` and its legend `.field-group-legend` (`components.css`). (US-04-04-web)"
- **Module map:** `docs/architecture/module-map.md` web features, replace the `contributions` row with:
  > `| \`contributions\` | Contributions List page (TanStack \`useInfiniteQuery\` through \`usePagedList\` over BFF \`GET /api/contributions\`: current week, 25 rows with Load More, key \`['contributions','list',{}]\`, list in the \`(list)\` group layout, Loading, Error with Try again and "No contributions this week" states, Finalized badge and no actions on a finalized week's row, columns by width down to 320 px); Add Contribution (\`AddContribution\` owner of a \`FormDialog\` in the \`(list)\` layout, gates for the header action, the empty block with Add or the no-Goal block, and the dialog over \`requireContributionForm\` = \`requireToday\` + \`requireGoals\` from \`goals\`; BFF \`POST /api/contributions\` with a \`requestId\` per opening, refusals as \`fieldErrors\` under Date or Goal, other failures in the dialog, invalidates \`['contributions']\`); filters, range and total line, Edit, Delete, Restore: later EPIC-04 stories | delivered | EPIC-04 |`

## For the human

**Before accepting** (M-1 has no evidence yet). In a real browser at 320 px:

1. Open Add Contribution. Check that the page does not scroll horizontally and that the dialog scrolls inside with 16 px margins.
2. Change a value and press browser Back. The Unsaved Changes question should appear; Discard should complete the Back, and Stay should keep the form.
3. Change a value and close the tab. The browser should ask for confirmation.
4. Press Esc while the Unsaved Changes question is open. The form should stay.
5. In Safari, close the dialog. The focus should return to Add Contribution.
6. Open the Goal list or the calendar inside the dialog and press Esc. Only the list or calendar should close; the form should stay. With the single `react-dismissable-layer` this should now hold in a real browser, but jsdom only shows that the list closes.
7. Since the Radix bump, open a dropdown menu (for example the user menu) and a sidebar tooltip, and check that each opens and closes with Esc and with an outside click.

Record the browser and its version, and one line per step.

- **Lockfile (F12):** in `pnpm-lock.yaml`, apart from the Radix bump, only peer strings are re-resolved, with no version change: `prisma` / `@prisma/client`, the `@types/node` string of `@vitest/coverage-v8`, and the eslint import-resolver strings. You can keep them or revert them.
- **Git index:** an earlier round's `git mv` staged the `is-calendar-date.ts` rename, so the index is not clean.
- **Risk:** a later `goals → contributions` import (US-04-12-web) would create an `index.ts` cycle (plan Impact). If the gate read fails, Add Contribution is hidden with no message (spec Open points).
