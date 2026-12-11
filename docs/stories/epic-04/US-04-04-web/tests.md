---
artifact_type: test_report
story: US-04-04-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-09T23:22:52Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-04-web/story.md, version: 5 }
  - { path: docs/stories/epic-04/US-04-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-16-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-09T23:21:43Z, from: REVIEW, key: test_gap }
---

# US-04-04-web: tests

Paths under `apps/web/src/`. Every matrix row has a file; M-1 is manual.

## Tests

| AC | Test file | Level |
| -- | --------- | ----- |
| 1-4 | `app/[locale]/(protected)/contributions/(list)/layout.spec.tsx` | comp, update |
| 3,5 | `app/api/contributions/route.int-spec.ts` | int, update |
| 2-5 | `app/api/contributions/route.spec.ts` | route, update |
| 1 | `components/ui/description-field.spec.tsx` | comp, update |
| 1,6,7 | `components/ui/form-dialog.spec.tsx` | comp |
| 6 | `components/ui/unsaved-changes-dialog.spec.tsx` | comp, update |
| 1,4,6,7 | `features/contributions/components/add-contribution.spec.tsx` | comp |
| 1 | `features/contributions/components/contribution-add-action.spec.tsx` | comp |
| 1,4 | `features/contributions/components/contribution-form-gate.spec.tsx` | comp |
| 1,2,7 | `features/contributions/components/contribution-form.spec.tsx` | comp |
| 1 | `features/contributions/components/contribution-list-empty-gate.spec.tsx` | comp |
| 1 | `features/contributions/components/contribution-list-empty.spec.tsx` | comp, update |
| 1 | `features/contributions/components/contribution-list.spec.tsx` | comp, update |
| 1 | `features/contributions/components/contribution-no-goal.spec.tsx` | comp |
| 2-6 | `features/contributions/hooks/use-contribution-form.spec.tsx` | hook via UI |
| 3,5 | `features/contributions/requests/post-create-contribution.spec.ts` | unit |
| 2 | `features/contributions/schemas/contribution-form-schema.spec.ts` | unit |
| 2,4 | `features/contributions/utils/parse-create-contribution-body.spec.ts` | unit |
| 1,4 | `features/contributions/utils/require-contribution-form.spec.ts` | unit |
| 4 | `features/contributions/utils/to-create-contribution-outcome.spec.ts` | unit |
| 2 | `features/contributions/utils/to-duration-minutes.spec.ts` | unit |
| 1 | `features/contributions/utils/to-goal-options.spec.ts` | unit |
| all | `features/i18n/messages/contribution-form-strings.spec.ts` | unit |
| 6 | `hooks/use-leave-guard-state.spec.tsx` | hook, update |
| 6 | `hooks/use-unsaved-changes-guard.spec.tsx` | hook, update |
| 3-5 | `lib/api/create-contribution.spec.ts` | unit |
| 7 | `lib/utils/focus-first-field.spec.ts` | unit |
| 1,2 | `lib/utils/form-fields.spec.ts` | unit, update |
| 2 | `lib/utils/is-calendar-date.spec.ts` | unit, update (moved) |

Choices the plan left open:
- The hook is driven through the real form (`test/contribution-form-harness.tsx`: owner, trigger, dialog, real leave guard and query client; only `fetch` and `next/navigation` are faked); its return shape is not fixed.
- `['contributions']` is a literal (AC-3); `require-contribution-form.spec` mocks `@/features/goals` (D1).
- `is-calendar-date.spec.ts` moved to `lib/utils/`; the goals copy of the spec is deleted, its source stays for IMPLEMENTATION to move.
- Cases dropped as green on entry: empty block without action, default counter, page scope, default guard scope.

## Stubs

v1 stubs (throwing `not implemented` or rendering `null`/`children`, plus type-only and export changes) in the files of plan Changes 1, 3–10, 12–36; IMPLEMENTATION v1 filled all of them. None added in v2.

Contracts the tests fix (the plan left them open):
- `FormDialog` is uncontrolled; `FormDialogTrigger asChild`; `FormDialogContent({ title, closeLabel, isBusy?, onDismiss?, children })`; the close control, Escape and an outside click call `onDismiss` (the owner then closes through `useFormDialog().close()`), else they close.
- `AddContribution({ dialog, children })`, `AddContributionTrigger({ className? })`, `AddContributionDialog({ form })`, `ContributionForm({ form })` with `form: ContributionFormData | null`; gates take `{ locale }`; `ContributionList({ locale, empty })`; `ContributionListEmpty({ locale, action? })`; `ContributionNoGoal({ locale })`.
- `requireContributionForm(locale)` calls `requireGoals(locale, { view: 'active', status: 'active' })` and `requireToday(locale)`; `toGoalOptions(goals, template)`; `toDurationMinutes(hours, minutes)` returns `{ ok, minutes }` or `{ ok: false, code }`.
- The form schema reports the Duration error at `path[0] = 'durationMinutes'`; the BFF body schema reports `duration_range`, `goal_required`, `calendar_date` and the note codes; a `requestId` issue yields no `fieldErrors`. `toCreateContributionOutcome` drops `requestId` and unknown fields; a refusal code without `fieldErrors` is `unexpected`.

## Red run

Re-entry (v2): `pnpm exec vitest run` on `contribution-form-strings.spec.ts` and
`features/i18n/utils/messages.spec.ts` in `apps/web`: exit 0, 116 passed (see Green on entry);
`eslint` on the changed file: exit 0, no warning. Every other file is unchanged from v1.

v1: `pnpm --filter @archipelago/web test`: exit 1, 8122 tests, 449 fail, only in the files below (`session-gating.spec.ts`, `server-entries.spec.ts` pass). `test:int` on `route.int-spec.ts`: 3 fail, 4 pass. Per file (failed / passed):
- Stub call `not implemented`: create-contribution 36/0, form-schema 84/0, to-duration-minutes 28/0, to-create-contribution-outcome 23/0, parse-body 11/0, post-create-contribution 13/0 (9 at the stub, 4 resolve expectations), require-contribution-form 8/0, to-goal-options 4/0, focus-first-field 5/0, is-calendar-date 31/0, form-fields 23/59, route.spec POST 31/17, route.int-spec POST 3/4.
- Missing behaviour at the first `expect` or query (stub renders nothing or ignores its argument): form-dialog 14/0, description-field 2/6, unsaved-changes-dialog 2/11, use-unsaved-changes-guard 2/5, use-leave-guard-state 2/29, contribution-list 2/12, contribution-list-empty 1/3, contribution-no-goal 3/0, contribution-add-action 5/0, contribution-form-gate 4/0, contribution-list-empty-gate 6/0, layout 8/3, strings 26/0.
- Dialog flows (add-contribution 20/0, contribution-form 28/0, use-contribution-form 27/0): the trigger is not found (stub renders nothing).

## Green on entry

- Layout "header, page, list in a Suspense" (2 cases) and "notFound": unchanged behaviour kept in an updated file.
- v2, strings key-set test: both files already hold every spec key, and their key sets agree with
  a plural object as one key.

## Manual checks

| ID | AC | Steps | Evidence | Status |
| -- | -- | ----- | -------- | ------ |
| M-1 | 6, 7 | Real browser at 320 px: open Add Contribution; no horizontal page scroll, dialog scrolls inside with 16 px margins. Change a value, press browser Back: question appears, Discard completes Back, Stay keeps the form. Change a value, close the tab: browser confirmation. Esc over Unsaved Changes keeps the form. Safari: Add Contribution gets the focus back on close. | Browser name and version, one line per step, result | not met |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `app/[locale]/(protected)/contributions/(list)/layout.spec.tsx` | cc46fbcd97e8a7faf3b6294fbaaafd13b781652b714909f20980cdf630a1e62e |
| `app/api/contributions/route.int-spec.ts` | 0a975fd3ed6fcb630c57692cde3bb28841e86ab903c7ba12432f3ac5abe85964 |
| `app/api/contributions/route.spec.ts` | a6016c1fd603829d04321add4b046f222548e107e2e068f930f243474ff34c2c |
| `components/ui/description-field.spec.tsx` | 7ae25c87c62189f0ffb99036621ddab5a60cc0118bf8fda7361e4d862c5b7929 |
| `components/ui/form-dialog.spec.tsx` | b9030dd0255a46e96cc2586e3cc0f9737eb41155fbba00c720fd065d297e3380 |
| `components/ui/unsaved-changes-dialog.spec.tsx` | fdb1143c9166308cb61b51385b7f63bf686c26cf8862a8d1aa8485eb283bf911 |
| `features/contributions/components/add-contribution.spec.tsx` | c8b6dc605cc2012bcf96b2276432a35264312f5e7fc8525b21b26b26c175d352 |
| `features/contributions/components/contribution-add-action.spec.tsx` | 9df253c0601039f77cd4743db91774908ed5d7a2828ba0a864fa853f36eac0ac |
| `features/contributions/components/contribution-form-gate.spec.tsx` | 1a65001b981880d5f181f38efeb013214927f8b2fc3ed8e36498fb85fc6bebb7 |
| `features/contributions/components/contribution-form.spec.tsx` | 2334359fed7d99f930a27240f17cdf3d1ea6a96ac0f0cdb662fb615821926595 |
| `features/contributions/components/contribution-list-empty-gate.spec.tsx` | 0ccfe0742467ca1fa5f2fd86c8396793a360bcd02e246319667e86562b6b8fc3 |
| `features/contributions/components/contribution-list-empty.spec.tsx` | 4b47370308d54bcbe86658b400a35a342ffd61faee439bd78da7c360052b3a79 |
| `features/contributions/components/contribution-list.spec.tsx` | 8b77ef0823cd46578bcef81f422ebe0396a7b3914a42463bce090d062631df1c |
| `features/contributions/components/contribution-no-goal.spec.tsx` | b278ece15eb28ab1313925ce3a880a785f3d1df13c6cb18ef2c19a4ebafb18a8 |
| `features/contributions/hooks/use-contribution-form.spec.tsx` | bc112f2897cdcf33727ee7a32a4ad0ed9abccf935ba86539409c606a9aa50eb4 |
| `features/contributions/requests/post-create-contribution.spec.ts` | 4fc9a370b67e09979a125fb01b7780f164acf3548ade85994d48bfd0a41a27be |
| `features/contributions/schemas/contribution-form-schema.spec.ts` | 9dd115e6ce50339af376b3209f1a8a45ac6a988228f904656b395e854bfa8e9d |
| `features/contributions/utils/parse-create-contribution-body.spec.ts` | 715b43c6d69499507247a7cbe4ce4f175377314c70e4c4cb2f1891cadc89bc8e |
| `features/contributions/utils/require-contribution-form.spec.ts` | 08c9eb1dc188143c9304315b2bfcfe2cc7f3d723376aee73ab8e990b761d14d3 |
| `features/contributions/utils/to-create-contribution-outcome.spec.ts` | d7b0be3e78ed37a67e608162f2b0613a2fb09bc87f5a528964ba00347efd1cb9 |
| `features/contributions/utils/to-duration-minutes.spec.ts` | 2ad0116c236ffee6ff8dd68a857ba662876ea25e8f9ba6ad053a6ad329cbcebb |
| `features/contributions/utils/to-goal-options.spec.ts` | 2966f81fe6847f4f7afefb274468da2f941a1c8d892b367249c8436475f8b423 |
| `features/i18n/messages/contribution-form-strings.spec.ts` | bceb4779e8c926e400c786807e86d95d058744cfe0524b8df76328d912c3c135 |
| `hooks/use-leave-guard-state.spec.tsx` | a836bf1be6b7133a4cb886e523ff640e70ca5147735ee4b5e342f2c3e30b459b |
| `hooks/use-unsaved-changes-guard.spec.tsx` | 3bae979bb9b6df3455e15189b82d14d70ba6230b7e4c81f1c99751fe25bb402c |
| `lib/api/create-contribution.spec.ts` | bbfe5e5b565d6f91e47da31c7dbec457c840a56eb71de2bb8b1da36a9feb5b9c |
| `lib/utils/focus-first-field.spec.ts` | fb39320aa4960d869753bac22f2849c6b916ccb2a11c5cbdbb0ee377df8a18ac |
| `lib/utils/form-fields.spec.ts` | b5fb137cbc4978447ef9dae5f67e92e61af2e8d0c822196d2931ee0c7612f869 |
| `lib/utils/is-calendar-date.spec.ts` | a45d83c5c63d45d541cd568ccc613a856eb89f41e2229fcbc5a1b4d0e034b35b |
| `test/contribution-form-harness.tsx` | dfbf3a788489cafb85f6dbe4609dedee89d4dc867a0cd796c04559ebf35a737d |

The `add-contribution.spec.tsx` hash is the one after IMPLEMENTATION's recorded technical repair (`hidden: true` on the Hours query, accepted in `review.md` v1); its content is not changed here.

## Feedback addressed

Round REVIEW v1 (`test_gap`):

- **F1** `contribution-form-strings.spec.ts`: the key-set test now flattens both files with `messageKeys` (`features/i18n/utils/messages.ts`), which counts a plural object as one key (pattern 10), and asserts strict equality of the sorted sets plus that every spec key is in `en`. The `.few`/`.many` filter and the local `keysOf` are gone; nothing is excluded from the comparison. Green on entry.
- **F2–F6** (`implementation_issues`): production code, not TEST_FIRST's; no test changed for them. The `I18nProvider` wrap of `form-dialog.spec.tsx` that F5 allows is IMPLEMENTATION's technical repair to record.
