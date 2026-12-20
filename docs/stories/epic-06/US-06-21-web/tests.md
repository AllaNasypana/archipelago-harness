---
artifact_type: test_report
story: US-06-21-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T12:44:40Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-21-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-21-api/spec.md, version: 2 }
---

# US-06-21-web — Tests

Paths are under `apps/web/src/`. Network is mocked at `fetch` only; the dialogs, hook and request run for real.

## Tests

| AC | Test file | Test name (prefix) | Level |
| --- | --- | --- | --- |
| AC-1, AC-2 | `features/i18n/utils/format-list.spec.ts` (new) | formatList: `en`/`uk` for 1, 2, 3, 5 items; plain spaces | unit |
| AC-1, AC-2 | `features/goals/utils/goal-impact-lines.spec.ts` (new) | goalImpactLines archive / completion: lines, order, 1/2/5 Weeks, year-crossing | unit |
| AC-1, AC-2 | `features/i18n/utils/messages.spec.ts` | **update** plural check "all `{count}` or none"; mixed object fails; new keys en/uk, Goal `weeklyFocus` gone, Project's kept | unit, update |
| AC-1, AC-2 | `features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx` | **update** content (3 bullets / 1, 2, 5 Weeks, `en`, `uk`, cross-year) | component, update |
| AC-3 | same | loading line, `aria-disabled` confirm, no `onConfirm`, reopen reads again, focus never moved | component, update |
| AC-4 | same | failed (500, 403, 404, unreadable 200, network), Try again: busy, focus kept, success → Cancel, repeat failure, focus moved away | component, update |
| AC-5 | same | Cancel and Esc while loading / failed | component, update |
| AC-2 | `.../complete-goal-dialog.spec.tsx` | **update** stays × weeks (4 combos × `en`/`uk`), 1/5 Weeks, plain stays bullet (no icon, no warning) | component, update |
| AC-3, AC-4, AC-5 | same | loading, failed, retry, close, as the Archive spec | component, update |
| AC-3, AC-4 | `features/goals/hooks/use-goal-impact.spec.tsx` (new) | read per kind and locale; closed reads nothing; reopen shows loading only; failures; `goOffline`; retry once per click; `session_*` stays `loading` + clear redirect | hook |
| AC-1..4 | `features/goals/requests/get-goal-impact.spec.ts` (new) | paths, id encoded, shape checks, archive → `staysInCurrentWeek: false`, `session_ended`, never rejects | unit |
| AC-1..4 | `lib/api/affected-weeks.spec.ts`, `get-goal-archive-impact.spec.ts`, `get-goal-completion-impact.spec.ts` (new) | `parseAffectedWeeks`; URL, Bearer, `no-store`, timeout, mapping, codes, unreadable 200, no log | unit |
| AC-1..4 | `app/api/focus/impact/goal-archive/[goalId]/route.spec.ts`, `goal-completion/[goalId]/route.spec.ts` (new) | `200` body only the fields + `no-store`; `401` no cookie / no row deleted; `403`, `404` through `bffErrorResponse`; throw → `500` | route handler |
| AC-3, AC-5, AC-6 | `goal-details-gate/goal-state-actions.spec.tsx` | **update** setup: impact reads answered apart from `fetchMock`, `QUERY_DEFAULTS`, `ready()` after each opening (18 sites); new: one read, one POST, no second read; second opening reads again; Cancel / Esc / outside × loading / failed × Archive / Complete → no POST, focus back; network-error POST keeps dialog and alert, no toast | component, update |
| AC-6 | `features/goals/hooks/use-goal-state.spec.tsx` | unchanged: the four refusal tests the spec names stay green | unit (existing) |

Shared fixture `test/fixtures/goal-impact.ts` (new): the five Weeks, their `en`/`uk` ranges (from Node 24 ICU) and the spec's Strings, so no case is copied. `goal-details.spec.tsx`, `goal-details-can-update.spec.tsx` and `index.spec.tsx` already mount a `QueryClientProvider` and the leave guard (`useSessionEndedRedirect`): not changed; they pass now and must stay green.

## Stubs

Only so the tests compile; each throws `not implemented` (IMPLEMENTATION fills them):

- `lib/api/affected-weeks.ts`, `get-goal-archive-impact.ts`, `get-goal-completion-impact.ts`
- `app/api/focus/impact/goal-archive/[goalId]/route.ts`, `goal-completion/[goalId]/route.ts`
- `features/i18n/utils/format-list.ts` and its export line in `features/i18n/index.ts`
- `features/goals/requests/get-goal-impact.ts`, `utils/goal-impact-lines.ts`, `hooks/use-goal-impact.ts`
- `features/goals/types.ts`: `GoalImpactKind`, `GoalImpact`, `GoalImpactOutcome` (types as in the spec)

## Red run

`pnpm exec vitest run` on the new and touched files (`goal-details-gate` folder, hook, request, utils, i18n, `lib/api`, routes): exit 1; 243 failed, 542 passed (the passes are the untouched specs of the folder and old cases).

- Stub specs (affected-weeks 13, adapters 48, format-list 10, `goal-impact-lines` 17, `get-goal-impact` 27, hook 21, routes 26): fail at the call of the stub, `Error: not implemented`.
- `messages.spec.ts` (11): new keys are `undefined` (`archiveDialog.weeks`, `completeDialog.weeks`, `staysInCurrentWeek`, `impact.loading`, `impact.error`), and `weeklyFocus` of both Goal dialogs is still a string.
- Archive dialog (27) and Complete dialog (26): the list items differ from the expected lines (the old `weeklyFocus` bullet, no weeks / stays line); `fetch` is never called (expected 1); the confirm is not `aria-disabled`; no `role="alert"` appears after a failing read.
- `goal-state-actions.spec.tsx` (17 new): the impact path is never requested (`impactMock` called 0 times); the Cancel / Esc / outside cases stop at the wait for the read (`impactMock` call, or the `alert`) that does not come.

## Green on entry

These pass now, by design: they pin behavior the story must keep or that holds with no read yet.

- Both dialog specs: "renders nothing while closed, and reads nothing" (Complete; no read happens at all today), "confirms once the read is ready", "is operable by keyboard once ready", hasError alert cases, busy cases, "asks to close on Cancel / Esc when idle".
- `messages.spec.ts`: the narrowed plural check and its mixed-object case (the current plurals all hold `{count}`).
- `goal-state-actions.spec.tsx`: all 61 old cases, with the new setup.
- `goal-details.spec.tsx`, `goal-details-can-update.spec.tsx`, `index.spec.tsx`.

## Type check

`tsc --noEmit` reports only `goalId` unknown on `ArchiveGoalDialog` and `CompleteGoalDialog` in the two dialog specs; IMPLEMENTATION adds the prop. Lint on the changed files: no finding. `node scripts/pattern-check.mjs --gate`: nothing found.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-3, AC-4 | In a real browser open Goal Details of an Active Goal. Make the impact read fail (stop the api or block `/api/focus/impact/*` in DevTools), click Archive. Press Tab until Try again is focused. Re-enable the network, press Enter. Repeat with Mark as Completed. | Focus opens on Cancel; the alert and Try again show; the confirm is not activated by Enter; Try again shows a visible focus ring and Enter retries; on success the alert goes and focus moves to Cancel; the weeks lines appear. | Short screen recording or screenshots of the focus ring on Try again and of Cancel focused after the retry, per dialog. |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/features/goals/components/goal-details-gate/archive-goal-dialog.spec.tsx` | 35109488ec61ea5dde6074f5b31cda358768e46fc7d349ea2faaa93581f870d5 |
| `src/features/goals/components/goal-details-gate/complete-goal-dialog.spec.tsx` | b41e4972fb3c322ec98249d7d775be140957f14bf4121256cb0fe3d011158288 |
| `src/features/goals/components/goal-details-gate/goal-state-actions.spec.tsx` | 0106a4b362e8117dbbd2e54ee625c099be859a89c594f70bc7a34c59e0f19cc5 |
| `src/features/i18n/utils/messages.spec.ts` | 04568391d73b31240650e22e2f29141561f7b9baff3fd80cff9c94130a160bce |
| `src/features/goals/hooks/use-goal-impact.spec.tsx` | fee3fed8e43af5d8fdc8cfb29a686f2bf364230cb149f9ac821b86b4515bec51 |
| `src/features/goals/requests/get-goal-impact.spec.ts` | 56f1d2d31ee091ef9c2583d6b419004da855addf32c5620b92e842f670ff02b5 |
| `src/features/goals/utils/goal-impact-lines.spec.ts` | d002695b8f4e4e17dae14feeaa65f3650cf809c0ae6af8ce08a6b5476b205a58 |
| `src/features/i18n/utils/format-list.spec.ts` | 51d255c26973985f1b392bab122b18d9175e5960fddd123e697dd64d6de0607f |
| `src/lib/api/affected-weeks.spec.ts` | f85ed272c1d2ee3286ea9ea826f5c37efccc7fba5dee06888a22bcea67df2d89 |
| `src/lib/api/get-goal-archive-impact.spec.ts` | fe7aa926a726c415849c118d9376be8306c9c5cb74d21a5529e8348ba860a250 |
| `src/lib/api/get-goal-completion-impact.spec.ts` | 730847b73b4f17a87f0be4db7c9e7bd4558b5b95ec917e654dee91fb6c7636fd |
| `src/test/fixtures/goal-impact.ts` | 75d17897167e4a8e8f745db5422a0c088edee0ddddb2cb31472a63dc31f90fff |
| `src/app/api/focus/impact/goal-archive/[goalId]/route.spec.ts` | fd858b12498f37c6a899589f3aaf6d3dd15ab44f0899495dc6bcd9953e81a1dd |
| `src/app/api/focus/impact/goal-completion/[goalId]/route.spec.ts` | 82ac48caf50b144647caf9b07bfc62a95e2b5c2708f7dc29c70f1198c7528677 |
