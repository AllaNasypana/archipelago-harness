---
artifact_type: test_report
story: US-04-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T08:22:28Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-04/US-04-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-05-api/spec.md, version: 1 }
---

# US-04-14-web — Tests

Paths under `apps/web/src/`; `F/` = `F/`. `update` = existing file changed.

## Tests

| AC      | Test file                                                     | Cases                                                       | Level     |
| ------- | ------------------------------------------------------------- | ----------------------------------------------------------- | --------- |
| 1, 2, 6 | `F/utils/contribution-restriction.spec.ts`                    | none, goal, project, both, finalized wins                   | unit      |
| 3, 4, 5 | `F/requests/post-restore-goal.spec.ts`                        | URL, 200, 409 code, 401 x4, other failures                  | unit      |
| 3, 4, 5 | `F/requests/post-restore-project.spec.ts`                     | same; 409 is unexpected                                     | unit      |
| 3, 4, 5 | `F/hooks/use-restore-contribution-state.spec.tsx`             | through the owner: lock, pending, 3 keys, toasts, focus     | hook      |
| 3       | `F/hooks/use-restore-contribution.spec.tsx`                   | value in owner; throws outside                              | hook      |
| 1, 2, 3 | `F/components/contribution-restore-action.spec.tsx`           | names en/uk, click, spinner only on rowId + target          | component |
| 1, 2, 6 | `F/components/contribution-row-restriction.spec.tsx`          | badges, one button, finalized only, uk                      | component |
| 1, 2, 6 | `F/components/contribution-table.spec.tsx`                    | `update` archived cases; new Restore block                  | component |
| 2, 3, 4 | `F/components/restore-contribution.spec.tsx`, harness         | live list: Project then Goal, warning, error toast, spinner | component |
| 1-4     | `features/i18n/messages/contribution-restore-strings.spec.ts` | 8 keys en/uk, parity                                        | unit      |
| 2, 3, 4 | `lib/api/list-contributions.spec.ts`                          | `update`: project.id kept; bad id is unexpected             | unit      |
| 2, 3, 4 | `F/requests/get-contribution-list-page.spec.ts`               | `update`: bad project.id is failed                          | unit      |
| 2, 3, 4 | `app/api/contributions/route.spec.ts`, `route.int-spec.ts`    | `update`: body project gains `id: 'p-1'`                    | route     |
| 2, 3    | `F/components/contribution-list.spec.tsx`                     | `update`: fixture id only                                   | component |
| 1, 3, 6 | manual                                                        | keyboard, focus after success, 320 px wrap (below)          | manual    |

Fixture-only `update` (`project.id`): `contribution-delete-action.spec.tsx`, `use-edit-contribution-reload.spec.tsx`, `use-contribution-list.spec.tsx`, `to-reloaded-row.spec.ts`, `to-latest-contributions.spec.ts`, `test/edit-contribution-harness.tsx`.

**Manual check (not met):** on `/en/contributions` with an archived Goal row and an archived Project row in an open week: (1) Tab reaches the Goal link then the Restore button; Enter and Space restore; (2) after success the focus is on the page title and no toast shows; (3) at 320 px the badge and button wrap under the Goal name with no horizontal page scroll. Evidence: notes (and a screenshot at 320 px). Browsers: US-04-15-ops. Status: **not met**.

## Stubs

Throw `not implemented` (or are the planned context); IMPLEMENTATION fills them. All under `apps/web/src/features/contributions/`:
`utils/contribution-restriction.ts`, `requests/post-restore-goal.ts`, `requests/post-restore-project.ts`, `hooks/use-restore-contribution-state.ts`, `hooks/use-restore-contribution.ts`, `F/components/restore-contribution.tsx`, `components/contribution-restore-action.tsx`, `components/contribution-row-restriction.tsx`, `components/restore-contribution-context.ts` (final). `types.ts` gains the four planned types (final).
The state hook is tested through the owner and `useRestoreContribution()`, so its return shape stays the implementor's.

## Red run

`pnpm --filter @archipelago/web test` → exit 1; 100 failed, 9630 passed (13 files). Lint: no warning in my files. Failures:

- `contribution-restriction.spec`, `post-restore-goal.spec`, `post-restore-project.spec`, `use-restore-contribution.spec`, `use-restore-contribution-state.spec`, `restore-contribution.spec`, `contribution-restore-action.spec`, `contribution-row-restriction.spec`: the call of a stub that throws `not implemented`.
- `contribution-table.spec` (9): no badge / Restore button yet (text and role not found); the four narrowed Edit / Delete cases fail on the badge and Restore assertions.
- `contribution-restore-strings.spec` (9): keys missing in `en.json` / `uk.json` (undefined → expected text); key parity.
- `list-contributions.spec` (4): `toRow` drops `project.id` (expected `id: 'p-1'`; the two bad-id rows return data instead of `unexpected`).
- `get-contribution-list-page.spec` (2): a Project without a string id gives `page`, expected `failed`.
- `app/api/contributions/route.spec` (1): the body lacks `project.id`.

## Green on entry

- `contribution-table.spec` → "keeps only the Finalized badge, no Restore, no action, on a finalized row whatever is archived" (AC-6): the table already shows Finalized only; a guard for the new row part.
- `contribution-list.spec`, `use-contribution-list.spec`, `contribution-delete-action.spec`, `use-edit-contribution-reload.spec`, `to-reloaded-row.spec`, `to-latest-contributions.spec`: fixture `project.id` only, behavior unchanged.
- `route.int-spec.ts` (needs DB + `apps/web/.env`): edited like `route.spec.ts`, **not run** here.

## Typecheck

`pnpm --filter @archipelago/web typecheck` is red until IMPLEMENTATION adds `id: string` to `ContributionRow.project` (`lib/api/list-contributions.ts`, Changes #1): every error is the fixtures' `project.id` (TS2353 / TS2339), none other. I did not change that production type.

## Test file hashes

| Test file                                                     | SHA-256                                                          |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `app/api/contributions/route.int-spec.ts`                     | 36054d05d66d9566ea2a4272d7075131b7f0d166b747916d82b729044d7edf78 |
| `app/api/contributions/route.spec.ts`                         | 1269a4b782f85604359e1907c31b17fec6933b705b475472750b0cf5bc17e308 |
| `F/components/contribution-delete-action.spec.tsx`            | 712534e564bc4ef4f4f914b4bb6abb859200e2c46da2bd38fb1729c55cef99df |
| `F/components/contribution-list.spec.tsx`                     | 14869b741421200b700a68b413dca34b1c618410308d135ebfa05e3222b87dae |
| `F/components/contribution-table.spec.tsx`                    | 82987af701eb18f2b166259a17bff58fdbd473f81c85347b5e72e6bfd50cbb11 |
| `F/hooks/use-contribution-list.spec.tsx`                      | f876f717be4ea8b189d153b2c24bc6eed53179922c0462918bc52f53f364b239 |
| `F/hooks/use-edit-contribution-reload.spec.tsx`               | 9e83f2315a7b23e2b9dfdf669321268da0b6c45b59dbc23666ce101978d9a232 |
| `F/requests/get-contribution-list-page.spec.ts`               | f288856d883e04815a63a58812289d1cbd4ad98b66240bc0af0da3a82ced7e6f |
| `F/utils/to-latest-contributions.spec.ts`                     | b48574c7ea9f47bb9914378156dd0e1cc79e72e53517eefb0b60a3b00b8cf808 |
| `F/utils/to-reloaded-row.spec.ts`                             | abff40a12b45454036dcad6bf0233fd8519817463990a8ddd97ca8734e8d9f7b |
| `lib/api/list-contributions.spec.ts`                          | aad8c0211f9e5dd653288bebd1e3da9050a284e39f09d556af2f9ed478a12858 |
| `test/edit-contribution-harness.tsx`                          | d86fefc96b80869a2b3361108a523bdd2c9fe67e93cf50a46fc431a46f62a86a |
| `F/components/contribution-restore-action.spec.tsx`           | bd33d5eb80ecfbf7eb02e448819a33b2ce86c016c72dc23579e09d9a913b67a3 |
| `F/components/contribution-row-restriction.spec.tsx`          | 6c098a6bafeb647811d5c97fa1722daa64d4ec109836d71fa51cf5a8b5e669b7 |
| `F/components/restore-contribution.spec.tsx`                  | 1718c25a0dd275c1a04cdf9a1f1e808194bad193b6cd52cd1b38d803389f600e |
| `F/hooks/use-restore-contribution-state.spec.tsx`             | 54905a765d368126a4f489ebb7f615d965aab10675b8a9fd7db4084e08a3f5ce |
| `F/hooks/use-restore-contribution.spec.tsx`                   | 2d5585403777339a811c9c4c4097c5f8db88edb08bac3cccec929eef526814d5 |
| `F/requests/post-restore-goal.spec.ts`                        | 02fd8536ff718e33570791c7fc6867157df016b18230d717e959ee5c1bddc8e9 |
| `F/requests/post-restore-project.spec.ts`                     | fadb878636d55ce869fc58ea43490562b998337a7185869f92c2aa6acc78ae68 |
| `F/utils/contribution-restriction.spec.ts`                    | a4302bd0b9815605237882b6c24ac830befed069b0e02634d4c808c3ea72091b |
| `features/i18n/messages/contribution-restore-strings.spec.ts` | f540032a90a6688f59f91ad347b360b74c3fe87788d8725927c09d6a20713682 |
| `test/restore-contribution-harness.tsx`                       | 85d044c3a1048df16b58c99c6e9b837d7287c015ad3cf2ee5f4c92a3a2c47ba6 |
