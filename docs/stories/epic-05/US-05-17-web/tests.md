---
artifact_type: test_report
story: US-05-17-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-14T20:11:01Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-05/US-05-17-web/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-17-web/spec.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-17-web/plan.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-14-api/spec.md, version: 2 }
---

# US-05-17-web — Tests

Paths under `apps/web/src/`; `F/` = `features/contributions/`, `C/` = `F/components/`, `U/` = `F/utils/`.
Level `update` = existing file changed (D-05-16, or a new case beside the old).

## Tests

| AC | Test file | Test name (new or changed cases) | Level |
| --- | --- | --- | --- |
| 1 | `U/is-editable-contribution.spec.ts` | false for a Completed Goal row, true once reopened | unit, update |
| 1, 4 | `U/contribution-restriction.spec.ts` | Completed only → `goal-completed`; + finalized / Goal / Project / both archived → stronger kind | unit, update |
| 5 | `U/lock-reason-of.spec.ts` | Completed only → `goal_completed`; + finalized or archived, or not Completed → `other` | unit, new |
| 5 | `U/to-reloaded-row.spec.ts` | Completed row with a new version → `locked` | unit, update |
| 2 | `U/to-update-contribution-outcome.spec.ts` | `goal_completed` → `{ kind: 'goal_completed' }` | unit, update |
| 3 | `U/to-delete-contribution-outcome.spec.ts` | `goal_completed` → `{ kind: 'goal_completed' }` | unit, update |
| 2 | `F/requests/patch-update-contribution.spec.ts` | BFF 409 `goal_completed` → outcome | unit, update |
| 3 | `F/requests/delete-remove-contribution.spec.ts` | BFF 409 `goal_completed` → outcome | unit, update |
| 5 | `F/hooks/use-edit-contribution-reload.spec.tsx` | `lockReason` null at start; stale re-read Completed-only → `goal_completed`, finalized+Completed → `other`; `lock(reason)`; `handleWeekFinalized` Completed-only → `locked` / `goal_completed`, other → `other` | hook, update |
| 1 | `C/contribution-list/contribution-row-restriction.spec.tsx` | Completed badge en / uk, `badge-info`, in `.data-table-tags`, no button | component, update |
| 1, 4 | `C/contribution-list/contribution-row-restriction.spec.tsx` | archived Completed: one archived badge + Restore; finalized Completed: Finalized only | component, update |
| 1, 4 | `C/contribution-list/contribution-table.spec.tsx` | Completed row en / uk: badge under Goal, no button; reopened: Edit + Delete, no badge; finalized / archived Completed: one badge | component, update |
| 1 | `C/contribution-list/contribution-delete-action.spec.tsx` | renders nothing for a Completed row, shows once reopened | component, update |
| 1 | `components/ui/goal-status-badge/index.spec.tsx` | the four existing badge cases at the new path | component, new |
| 4 | `C/restore-contribution/index.spec.tsx` | Restore Goal on an archived Completed row → Completed, no button, title focused | component, update |
| 2 | `C/contribution-edit-gate/edit-contribution-states.spec.tsx` | 409 `goal_completed`: one alert, Completed text, fields disabled, values kept, Close only and focused, no toast; uk; `goal_archived` keeps `lockedText` | component, update |
| 5 | `C/contribution-edit-gate/edit-contribution-states.spec.tsx` | stale / date `week_finalized` with a Completed-only re-read row → Completed text; finalized+Completed → `lockedText` | component, update |
| 3 | `C/delete-contribution/delete-contribution-states.spec.tsx` | 409 `goal_completed` en / uk: one warning, Completed text, Delete gone, Cancel focused, re-read, no toast, row stays; other codes keep `lockedText` | component, update |
| 5 | `C/delete-contribution/delete-contribution-states.spec.tsx` | `stale_write` re-read Completed-only → Completed text; finalized+Completed → `lockedText` | component, update |
| 2 | `features/i18n/messages/contribution-edit-strings.spec.ts` | `contributions.edit.locked.completedText` en + uk | unit, update |
| 3 | `features/i18n/messages/contribution-delete-strings.spec.ts` | `contributions.delete.locked.completedText` en + uk | unit, update |
| 6 | `lib/api/update-contribution.spec.ts`, `lib/api/delete-contribution.spec.ts` | NestJS 409 `goal_completed` → `{ code }` only | unit, update |
| 6 | `lib/api/list-contributions.spec.ts` | exact goal `{ id, name, archived, completed }`; missing / non-boolean `completed` → page `unexpected` | unit, update |
| 6 | `app/api/contributions/route.spec.ts` | list row carries `goal.completed` | route, update |
| 6 | `app/api/contributions/[id]/route.spec.ts` | PATCH and DELETE 409 `goal_completed` → 409 `{ code }`, no cookie write, session kept | route, update |

Fixture-only updates (`completed: false`, no expectation change): `route.int-spec.ts`, `latest/route.spec.ts`,
`get-contribution-list-page`, `to-latest-contributions`, `use-contribution-list`, `use-restore-contribution-state`,
`contribution-list/index`, `contribution-restore-action`, `delete-contribution-dialog`, `edit-contribution-dialog`
specs, `test/edit-contribution-harness.tsx`, `test/restore-contribution-harness.tsx` (`restoreRow` gains `goalCompleted`).

## Stubs

- `components/ui/goal-status-badge/index.tsx`: `GoalStatusBadge({ status })` throws `not implemented`;
  IMPLEMENTATION replaces it with the badge moved from `features/goals` and deletes the old pair
  (its old spec stays until then).
- `F/utils/lock-reason-of.ts`: `lockReasonOf(row)` throws `not implemented`.

## Red run

`pnpm exec vitest run` in `apps/web`: exit 1, 45 failed | 10832 passed (23 files failed). Typecheck fails on the
new types (`completed`, `lockReason`, `'goal-completed'`) until they exist.
Each group fails at the missing behavior:

- `is-editable-contribution`: true → false; `contribution-restriction`: null → `goal-completed`; `to-reloaded-row`: `fresh` → `locked`.
- `lock-reason-of` (8), `goal-status-badge` (4): stub throws `not implemented`.
- both `to-*-outcome`, `patch-update-contribution`, `delete-remove-contribution`: `unexpected` → `goal_completed`.
- `use-edit-contribution-reload` (8): `lockReason` undefined → expected; `under_date` → `locked` for Completed-only.
- `lib/api/update-contribution`, `delete-contribution`, `[id]/route.spec`: 500 → 409.
- `list-contributions` (4), `route.spec` (list): `completed` dropped; missing / non-boolean guard returns ok instead of `unexpected`.
- strings specs (4): `completedText` undefined; key-set check lists the new key.
- `contribution-row-restriction` (2), `contribution-table` (2): no Completed text; `contribution-delete-action`: button rendered.
- `restore-contribution/index`: no "Completed" text after Restore Goal.
- `edit-contribution-states` (4): the locked title never appears (`goal_completed` is today the save-failed banner; Completed re-read row is not locked).
- `delete-contribution-states` (3): alert lacks `completedText`.

## Green on entry

Regression cases that pass now by design: reopened row keeps Edit and Delete;
finalized or archived Completed row shows the stronger badge only; Completed plus another
restriction, and `goal_archived` / `week_finalized` refusals, keep `lockedText`.

## Test file hashes

Paths under `apps/web/src/`.

| Test file | SHA-256 |
| --- | --- |
| `app/api/contributions/[id]/route.spec.ts` | 648aa5f2baaa0fb914c73aff7e3df08e6bb033b40e02467778088aced7582f1a |
| `app/api/contributions/latest/route.spec.ts` | 59786d79158284bb695cf85369496d6d022064ac62c21446aa93b0efbcf0508e |
| `app/api/contributions/route.int-spec.ts` | 4f7b8eefc316e74019c9676ddfb6f574691e97f7302bdc2403b3ccdb9e2a1f97 |
| `app/api/contributions/route.spec.ts` | 7dd14dfc0ebc7bab3af8bc8ba1e1e27e8d8ea62f19a16307da5fdc3e1ed52fb4 |
| `components/ui/goal-status-badge/index.spec.tsx` | 7171263294a615db1c4bf983feea5171418ce7ae03120ecfbea334e10e2de408 |
| `features/contributions/components/contribution-edit-gate/edit-contribution-dialog.spec.tsx` | 105572a2e9c2199bc99adcecbf5332ff38d4d3336cbbc99ea4d3baa4ff72d5c6 |
| `features/contributions/components/contribution-edit-gate/edit-contribution-states.spec.tsx` | a7cae6ec8456a1e73c7c8ca3a904d7920fe31d158c2b1643e45779c37177a173 |
| `features/contributions/components/contribution-list/contribution-delete-action.spec.tsx` | 75dfce85bed561192775083e560a78dab94b306110661007609696e88202d7ef |
| `features/contributions/components/contribution-list/contribution-restore-action.spec.tsx` | 1a7e163830d64044bb3bc5a383c45eff3452393cb647eb05a53288039532c331 |
| `features/contributions/components/contribution-list/contribution-row-restriction.spec.tsx` | 176a40555276c6e6a670e3502c454f882671f6dec9b174c10e92e3f04b4e13c6 |
| `features/contributions/components/contribution-list/contribution-table.spec.tsx` | b7cba3b79249fd8d766ba507ea645c09a576b808027bb0ee98ada3ab0e3d78d8 |
| `features/contributions/components/contribution-list/index.spec.tsx` | 2747e78e9e929940c57f455b6b6a16dde8e8879c244592e90cb21fb030afd547 |
| `features/contributions/components/delete-contribution/delete-contribution-dialog.spec.tsx` | 2c229df3ecb935dda9933e368558fa90fd63a2c10ab2635929b08072ca1d37fd |
| `features/contributions/components/delete-contribution/delete-contribution-states.spec.tsx` | 6be9145105b39af9bf597eb934e971935b699d263ed0bf66738631e9f28825d3 |
| `features/contributions/components/restore-contribution/index.spec.tsx` | 1e69965bea9ea8fab4ebb0c8b7d580db1def1bc0efb079050e2ccaa7896c2212 |
| `features/contributions/hooks/use-contribution-list.spec.tsx` | 9da54e7b6dcb0c85259fb940df2bd1f3fee82bfa0f54e5ea62229bba8184b1a4 |
| `features/contributions/hooks/use-edit-contribution-reload.spec.tsx` | 9cf8ecd0f8bd133c6989c2c0d8223f2f2485e776660e061a314dc7cec0b7955f |
| `features/contributions/hooks/use-restore-contribution-state.spec.tsx` | 901f876dcbd096521c911877419f7bfd00daf01947102a7aa412a97c18a5756b |
| `features/contributions/requests/delete-remove-contribution.spec.ts` | 5f06b06285638ef072393b677c8c1d95e606b7a6dd45886ef563da0acccb4723 |
| `features/contributions/requests/get-contribution-list-page.spec.ts` | 777df39290e42392bc103a23bed1a67b6c1033c75264f27a4096647be8c6155c |
| `features/contributions/requests/patch-update-contribution.spec.ts` | f4b219e493ad350659125e47d3d4f134673a5ebc75a15695037a1eb0a5e8b0b2 |
| `features/contributions/utils/contribution-restriction.spec.ts` | d9ffe448842383f2f7a26ba3c967bbffba20eb0530deb26fec48da044801755e |
| `features/contributions/utils/is-editable-contribution.spec.ts` | 6007edd45bbfd7f422586daf0dc520f3c1cd251c256efc5e99055f709ff4cd95 |
| `features/contributions/utils/lock-reason-of.spec.ts` | 888578b151091ed3589e0f9616279701ba2a6beceb8ead571dcad9ba6043ee66 |
| `features/contributions/utils/to-delete-contribution-outcome.spec.ts` | 4e986056d85ce20cb1db3b88be249f428d00cfa5378d95ef3ac616b92aefe8ad |
| `features/contributions/utils/to-latest-contributions.spec.ts` | e08a0b44c20be4b421dddf096b1e37b9834b4d5c72128a06caa71fa694d285b3 |
| `features/contributions/utils/to-reloaded-row.spec.ts` | 0625d6c99409b340b882c83e99151bafa72f9d279fbbe2bffc32cbb000261be9 |
| `features/contributions/utils/to-update-contribution-outcome.spec.ts` | b162ba4399e39546adc92d254c5a97bee2f5ccb657e2cf38bb5502e9d91820c1 |
| `features/i18n/messages/contribution-delete-strings.spec.ts` | 040ffd829107ffd58679248a61ca201caa1bc548ecf5a972b0dcfffb9c4887a7 |
| `features/i18n/messages/contribution-edit-strings.spec.ts` | e8302f08ca37cfaeb149db00b926e6fd6cd2f2c94455c688fa5875af0d1fecf8 |
| `lib/api/delete-contribution.spec.ts` | 4bde490c89bc6bd47cdd569b3cf0632e4ce3792d11a0ecb6ddbe63dd5e3a0cc5 |
| `lib/api/list-contributions.spec.ts` | 25d6572d768b3169b98833f463d0620fcfe2b8208049f7a4c77ca60842e3126a |
| `lib/api/update-contribution.spec.ts` | cc2708829e783bcc7a7209c220542a3d70f5e8fe58e39c964760a7069219803e |
| `test/edit-contribution-harness.tsx` | fe79701305e7e7a493decaba6af37933c7816c574c9574b8b64f053a38106252 |
| `test/restore-contribution-harness.tsx` | 82a4fab72d92a378e5f39202812f5ea0ceb793eda5e6b8c721a205258d23f020 |
