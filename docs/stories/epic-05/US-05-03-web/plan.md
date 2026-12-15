---
artifact_type: implementation_plan
story: US-05-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-12T20:05:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-05/US-05-03-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-03-web/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-03-web/spec.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-web/spec-review.md, version: 4 }
  - { path: docs/stories/epic-05/US-05-03-api/spec.md, version: 2 }
---

# US-05-03-web — Plan

## Approach

The BFF adapter lets the four `409` codes through; the outcome mapper turns them into `stale` /
`locked`. `useUpdateProgressForm` keeps a `current` (`progress`, `version`) the dialog stands on and
one own `useTransition` for every `router.refresh()` re-read, tagged by kind (`answer`, `reload`,
`settle`). The refreshed `goal` prop (with a server-computed `canUpdate`) is judged at the edge
where the transition stops pending (spec → Dialog states). The form view only renders the states
(fieldset disabled, Banner with Reload, locked Note, Close-only). The leave guard gains
`remarkSentinel()` so Back keeps asking through a re-read. No BFF `GET`, no new route, no new
dependency (C1).

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/lib/api/update-goal-progress.ts` (modify) | `expected` gains `[409, 'stale_write']`, `[409, 'goal_completed']`, `[409, 'goal_archived']`, `[409, 'project_archived']`; `week_finalized` stays unexpected (spec → BFF and data) | 1, 3, 7 |
| 2 | `src/features/goals/types.ts` (modify) | `UpdateProgressGoal` + `canUpdate: boolean`; `UpdateGoalProgressOutcome` + `{ kind: 'stale' }`, `{ kind: 'locked' }`; a `ReReadKind = 'answer' \| 'reload' \| 'settle'` type | 1–3 |
| 3 | `src/features/goals/utils/to-update-goal-progress-outcome.ts` (modify) | by `code`: `stale_write` → `stale`; the three lifecycle codes → `locked`; else as today | 1, 3, 7 |
| 4 | `src/providers/leave-guard-provider/history-sentinel.ts` (modify) | `markSentinel(): void` (replaceState with the key, keeping Next's state keys); next to `pushSentinel` | 5 |
| 5 | `src/providers/leave-guard-context.ts` (modify) | `LeaveGuard.remarkSentinel: () => void` | 5 |
| 6 | `src/providers/leave-guard-provider/use-leave-guard-state.ts` (modify) | `remarkSentinel`: when armed and the current entry is the sentinel pushed last (a ref set by `activate`/`handleStay` push, cleared when popped), puts the marker back; else nothing; never pushes or goes back; added to `guard` | 5 |
| 7 | `src/test/fake-leave-guard.tsx` (modify) | `remarkSentinel: vi.fn()` spy | 5 |
| 8 | `src/components/ui/description-field/index.tsx` (modify) | optional `readOnly?: boolean` passed to `Textarea`; callers unchanged | 3 |
| 9 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | `goals.details.progressDialog.{stale.title, stale.text, outdated, reload, reloaded, locked.title, locked.text}` per spec → Strings | 4 |
| 10 | `src/features/goals/hooks/use-update-progress-form.ts` (modify) | state per spec → Dialog states: `current`, kind state + `useTransition`, an edge effect (`remarkSentinel`, `settle`, `canUpdate`, `version`), restart after `popstate` during a re-read, `locked` handling (`forgetOpener`, `await leave()`, plain refresh), `handleReload`, focus effect (stale → `reloadRef`, locked → `closeRef`, reloaded → slider), `isSameValue`/`hasChanges` against `current.progress`, guard `hasChanges && !isLocked`, body `version: current.version`; `onSettled` per spec (refresh for `updated`; kind `settle` for `unexpected`/`field_errors`; none for `stale`/`locked`). Returns `isStale`, `isLocked`, `isReloading`, `latestProgress`, `handleReload`, `reloadRef`, `closeRef`, `reloadedPercent` status. If the file passes ~250 lines, the re-read machinery moves to `use-progress-reread.ts` (one job: kind + transition + edge) | 1–7 |
| 11 | `src/features/goals/components/goal-details-gate/update-progress-form.tsx` (modify) | renders UI states (spec → UI states): struck-through current + Outdated badge, disabled `fieldset` around slider + field, `DescriptionField readOnly` when locked, Banner (stale with Reload action / locked), `sr-only role="status"`, Close-only actions when locked; Save `aria-disabled` while stale/reloading | 1–4, 6, 7 |
| 12 | `src/features/goals/components/goal-details-gate/goal-details.tsx` (modify) | dialog `goal` gets `canUpdate: canUpdateGoalProgress(goal)` | 3 |
| 13 | spec files listed in the matrix (modify / create cases) | TEST_FIRST; "update" rows below | all |

Order: 1 → 3 (types 2 first) → 4–8 → 9 → 10 → 11 → 12.

## Impact

- `update-progress-dialog.tsx` and `open-update-progress-form.tsx` unchanged (they pass `goal`).
  Existing specs that build an `UpdateProgressGoal` need `canUpdate: true` (setup only): hook spec,
  dialog spec, `goal-details.spec.tsx`, `update-progress-trigger.spec.tsx` if it builds one.
- Existing tests whose expectation moves: the `update` rows of the matrix (spec → Changed existing
  tests).
- `LeaveGuard` consumers that build a literal guard (grep `LeaveGuard =`; specs using
  `fakeLeaveGuard` are covered by #7) get the new member as setup.
- Behavior that must not change: `dropSentinel` and its callers; `FormDialog` focus rules;
  success path (`updated`: invalidate, `leave()`, close); `session_ended` path; a `409` never ends
  the session; no retry anywhere (ADR-016 §6).
- Pattern 07/08 wording (`useStaleEdit` `reread`, `dropSentinel` first) and the README Conflict
  sentence are Promote points at acceptance (spec-review F9), not plan work.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 01 | React Compiler | no manual memo; refs read in effects/handlers only: #6, #10 |
| 03 | URL dialogs | local `FormDialog`, no route/URL change: #10–12 |
| 07 | BFF errors | codes mapped once in the adapter, outcome by `code` never status: #1, #3 |
| 08 | File roles | types in `types.ts`; logic in the hook (split if long), view only renders; guard helper in `history-sentinel.ts`; `remarkSentinel` in `src/providers`: #2, #4–6, #10, #11 |
| 09, 09a | Styles, interactive | no new class: reuse `badge-warning`, `inline-row`, `form-actions`, `Button keepFocus`/`isLoading`, `Banner action`: #11 |
| 10, 10a | Localization, form primitives | both locale files; percent by `formatPercent` + `formatMessage`; `DescriptionField` extended, not forked: #8, #9, #11 |
| 11 | BFF session | route unchanged, `409` keeps the session: #1 |
| 12 | Tests | levels per matrix; queries by role/name; guard spec at provider level: matrix |
| 13 | Browser navigation | `router.refresh()` for the re-read in a transition; Back handled by `remarkSentinel` + restart: #6, #10 |

## Migration

None (no Prisma, no `bff` schema change, no OpenAPI or client change).

## Decisions

- Re-read = `router.refresh()` in the hook's own `useTransition`, not `useStaleEdit` with `reread`
  and not a BFF `GET` (clarification C1 as amended by owner 1/F8). Guide:
  `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`.
  Next internals the spec cites (`HistoryUpdater`, `preserveCustomHistoryState: false`,
  `app-router-instance.js` restore) are read by the implementor in `node_modules/next/dist/client/components/`
  before writing #6 and #10; no config flag.
- No new library; no ADR needed (ADR-012, ADR-016 §6, ADR-020 bind).
- ADR-004: no mirrored rule added, no vector set.

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| 1, 3, 7 | route handler / unit | `src/lib/api/update-goal-progress.spec.ts` | update: "returns the 409 %s as is" (`stale_write`, `goal_completed`, `goal_archived`, `project_archived`); `409 week_finalized` joins unexpected list |
| 1, 3, 7 | route handler | `src/app/api/goals/[id]/progress/route.spec.ts` | update: four `409 { code }` answered, session kept; `409 week_finalized` → `500 unexpected` |
| 1, 3, 7 | integration | `src/app/api/goals/[id]/progress/route.int-spec.ts` | update: four `409` pass through with session kept; `week_finalized` → 500 |
| 1, 3 | unit | `src/features/goals/requests/patch-update-goal-progress.spec.ts` | update: the `409` rows map to `stale` / `locked`; unknown 409 code → unexpected |
| 1, 3 | unit | `src/features/goals/utils/to-update-goal-progress-outcome.spec.ts` | update: same rows; non-record body |
| 3 | component | `src/components/ui/description-field/index.spec.tsx` | `readOnly`: text kept, focusable, not editable; default editable |
| 5 | unit | `src/providers/leave-guard-provider/history-sentinel.spec.ts` | `markSentinel` keeps Next's keys, adds marker |
| 5 | unit | `src/providers/leave-guard-provider/use-leave-guard-state.spec.tsx` | `describe('remarkSentinel')`: marks a stripped sentinel again; nothing after a Back popped it; not armed; already marked; never pushes |
| 1–3, 5, 6, 7 | unit (`renderHook`) | `src/features/goals/hooks/use-update-progress-form.spec.tsx` | update: drop the `a 409` row of "after %s flags the failure…". New: stale answer → busy while re-read, then stale with `latestProgress`; one PATCH; stale when page already re-read earlier; same `version` after re-read → unexpected, guard armed; `canUpdate` false at the answer edge → locked; lifecycle codes → locked, `forgetOpener` called, refresh still runs; Reload → reloading (only Reload pending, Cancel closes) → reloaded (`current` swapped, Note kept, stale cleared); Reload finds not updatable → locked; next save sends the new `version`; same value as reloaded blocked; `hasChanges` baseline after Reload, non-empty Note counts; guard disarmed when locked; "after %s the page re-read marks the sentinel again" (`updated`, `unexpected`, `field_errors`); `settle` blocks nothing; `popstate` during a re-read restarts the same kind; focus targets |
| 1–7 | component | `src/features/goals/components/goal-details-gate/update-progress-dialog.spec.tsx` | update: drop the `a 409` row of "keeps the dialog open… after %s". New: stale state content (Banner with percent, Outdated, struck-through, slider/field disabled with typed value, Note editable, Save `aria-disabled`); Reload pending label kept, then reloaded status text and slider focus; Reload focus on stale; lifecycle 409 → locked (Banner, Note read-only with text, Close only, focus on Close); Close before the re-read ends → focus on page title and `router.refresh` called; "Ctrl+Enter from the locked Note sends nothing"; locked closes by Esc/outside/close control with no question; stale asks Stay/Discard when changed, none when unchanged; after Reload asks only with a Note or a changed value; Cancel never asks; "browser Back asks while the stale answer is re-read", "…while Reloading", "Stay after a Back during the re-read reads the page again", "…while stale and after a Reload with a kept Note"; `week_finalized`, timeout, network, `5xx` → `saveFailed`, input kept, no stale/locked, one call each; `uk` words for stale and locked |
| 3 | component | `src/features/goals/components/goal-details-gate/goal-details.spec.tsx` | after refresh with a Completed/archived Goal no Update Progress trigger renders; `canUpdate` follows `canUpdateGoalProgress` |
| 4 | unit | `src/features/i18n/messages/progress-dialog-strings.spec.ts` | the seven new keys exist in `en` and `uk`, `{percent}` placeholders present, texts as in spec → Strings |
| 4 | manual, deferred | — | Chrome, Firefox, Safari: focus on Reload (stale), slider (reloaded), Close (locked), page title after Close; Back during re-read and Reload asks; Cancel after `saveFailed` then one Back leaves; locked Note copy; no horizontal scroll at 320 px. Evidence: runbook rows (US-05-07-ops, D-05-06) |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` before typecheck/test.
- `pnpm turbo run lint typecheck test --filter=@archipelago/web`; `pnpm --filter @archipelago/web test:int` (route int-spec, needs DB + `apps/web/.env`).
- `node scripts/pattern-check.mjs --gate`; `pnpm format:check` on changed files.
