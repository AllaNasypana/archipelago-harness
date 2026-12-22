---
artifact_type: test_report
story: US-06-20-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T11:46:27Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
feedback:
  - { at: 2026-12-20T11:44:49Z, from: IMPLEMENTATION, key: test_gap }
---

# US-06-20-web — Tests

## Tests

Hash = SHA-256 (`shasum -a 256`, taken after the red run). Paths under `apps/web/src/`.

| File | Level | AC | Red (failing now) | Hash |
| - | - | - | - | - |
| `features/focus/components/week-tab-gate/plan-table.spec.tsx` | component, new + update | AC-1…AC-4 | 12 | `ebfec44177f736fdf535cfece4adc8ee1a42a025d1888dca7c64c24880d73e65` |
| `features/focus/components/week-tab-gate/plan-goal-cell.spec.tsx` | component, new | AC-1, AC-3 | 1 (the 2nd passes: no icon without the prop) | `8b07735f83fb8fde6210b8bb6cdc008dcefad00a32cafcc7700d87f7907f6e77` |
| `features/focus/components/week-tab-gate/weekly-plan-view.spec.tsx` | component, update | AC-1, AC-4 | 3 | `da5c970c92e961df0a9912e6f4b524d35ad55d4e77f7c4de916e1d23cb30096e` |
| `features/focus/components/week-tab-gate/version-history.spec.tsx` | component, update | AC-5 | 1 (the unallocated-only case already passes) | `066e5d014582481bea5caeb1ccb06d2aaed742b75c10808f3c1bfb04e727ec86` |
| `features/focus/components/week-tab-gate/index.spec.tsx` | component, update | AC-1, AC-3, AC-4 | 1 (AC-1 gate); the AC-3/AC-4 rewrite is green on entry | `aaae1c453cf8dfe7a104522f700fdb7d0d673be61359a4f137e05b187ee5845a` |
| `lib/api/get-weekly-plan.spec.ts` | unit, update | AC-6 | 16 (6 body cases + 10 `toReasons`) | `67bb0e1eb3599ddd35fa642b47ada9d5397635fae96e888e6a581cbcca610f78` |
| `lib/api/list-weekly-plan-versions.spec.ts` | unit, update | AC-5, AC-6 | 8 | `0cd3d45b7253c26d5b4aae43ea05e5cb1757df2a41f715260727d0ccb7cd691d` |
| `lib/api/get-carry-forward.spec.ts` | unit, update | AC-6 | 4 | `b4ce1e47b02cb656329d01904e090d5ef4a1fd4aa56c12fe8a39d178b645204a` |
| `lib/api/confirm-weekly-plan.spec.ts` | unit, update | AC-6 | 2 | `50fcaa56215cf7cccb2768f5cf7f9b439798b1b33a757c42affc79d85006edcc` |
| `lib/api/save-weekly-plan.spec.ts` | unit, update | AC-6 | 2 | `7ccb30eef63a440743abd061a943e91214ecf0d1136c505155dc85c77f5078f2` |
| `app/api/focus/plans/[week]/route.int-spec.ts` | route int, update (setup only) | AC-6 | not run (needs DB and apps/web/.env); bodies gain both fields, no new expectation | `6cbf61ae58817374c1c84f3324e28cda9b42663a577390d341c671dfbb717fac` |
| `app/api/focus/plans/[week]/route.spec.ts` | route, update (setup only; IMPLEMENTATION repair, see implementation.md → Test repairs) | AC-6 | n/a | `e30aaf27db53fd96dadeef9b358d9926ba0141ef108ba92b7cc750992f9977d4` |
| `test/fixtures/weekly-plan.ts` | fixture, update | all | n/a: `planGoal.causesNeedsReview: false`, `planVersion.needsReviewReasons: []`, `planHistoryItem` takes it, new `REVIEW_TEXT` (en/uk texts of the spec Strings) | `7695416d62532706e2644a65502888f1a1c136031c293f5dd02ca76a937e95e1` |

Run: `pnpm exec vitest run src/features/focus/components/week-tab-gate src/lib/api src/features/i18n` in `apps/web`: 50 failed | 2501 passed (2551). Each failure reaches its `expect` (or the `toReasons` stub): the old code shows the old hint, no highlight, no new fields, "Not allocated" from `needsReview`.

## AC → test

| AC | Tests |
| - | - |
| AC-1 | plan-table.spec "one inactive line…", "highlights the row…" (en/uk); index.spec gate (badge, line, no Not allocated); plan-goal-cell.spec (icon, sr-only label, order); weekly-plan-view.spec "shows the inactive line and the highlight" |
| AC-2 | plan-table.spec "unallocated line first, then inactive" and "no line for unallocated alone" (en/uk, formatted percent) |
| AC-3 | index.spec gate "shows the state badge and no warning line for a Goal the api does not mark"; plan-table.spec Completed Goal: badge only, no highlight, no icon, no line (en/uk); plan-goal-cell.spec without the prop |
| AC-4 | weekly-plan-view.spec (old hint and inactive line gone, en/uk); plan-table.spec "Not allocated" follows `unallocated` (5% with needsReview false; none at 0 with needsReview true); unmarked archived Goal shows nothing |
| AC-5 | version-history.spec: Current item snapshot has line and highlight, list row only the badge; `['unallocated']` item shows neither |
| AC-6 | get-weekly-plan.spec, list-weekly-plan-versions.spec (missing, non-array, unknown reason, missing or string `causesNeedsReview`, `toReasons` table), get-carry-forward, confirm, save specs |
| Strings | no new test: the existing parity test in `messages.spec.ts` covers the three keys (passes today; implementation must add them to both files); the en/uk texts are asserted through `REVIEW_TEXT` |
| F1 | theme.spec.ts unchanged (comment-only change, stays green) |

## Existing tests changed (spec "Existing expectations that change")

- index.spec (US-06-03-web) "shows the state badge and one warning line for an inactive Goal (AC-3)" becomes "…no warning line for a Goal the api does not mark (US-06-20-web AC-3, AC-4)": Completed Goal, `causesNeedsReview: false`, reasons `[]` → Completed badge visible, no `/no longer active/` text (old hint and inactive line), no "Needs review" row label.
- plan-table.spec: "shows the total the api states…" now expects "Not allocated: 23%" (follows `unallocated > 0`, AC-4; not named in the plan, follows from AC-4); "…only when needsReview" retitled and follows `unallocated`; "shows no Not allocated when needsReview is false…" inverted to "Not allocated: 5%" plus a new 0 / needsReview case; the snapshot cases drop `isSnapshot`.
- weekly-plan-view.spec: the two old hint tests replaced by the AC-4 case and an AC-1 case.
- version-history.spec: `rowsOf` drops `isSnapshot`.
- list-weekly-plan-versions.spec: the `not.toMatch(/needsReviewReasons|causesNeedsReview/)` is dropped, both fields mapped; fixture reason `'not_fully_allocated'` becomes `['unallocated','inactive_goals']`.
- Reader and route specs: bodies carry both fields; mapped shapes keep them.

## Stubs and types in production files (listed per the Skill)

- `lib/api/get-weekly-plan.ts`: `NeedsReviewReason` type, `causesNeedsReview` on `PlanGoal`, `needsReviewReasons` on `PlanVersion`, and `toReasons` that throws `not implemented`.
- `lib/api/list-weekly-plan-versions.ts`: `needsReviewReasons` on `PlanHistoryItem` (type only).
- `features/focus/components/week-tab-gate/plan-goal-cell.tsx`: optional `needsReviewLabel` prop in the type only.
- `pnpm typecheck` fails now on three missing properties in `toGoal`, `toPlan` and `toItem` (get-weekly-plan.ts:56, :81; list-weekly-plan-versions.ts:51): the implementation fills them. No other type error.

## Checks

- `node scripts/pattern-check.mjs --gate`: nothing found. ESLint on the changed files: no output. Prettier run on the changed files.
- Not written: a "TriangleAlert" colour class test (`text-warning-text`, spec Design) is not asserted, the spec fixes no test for the class; `bg-warning-soft` is.
- The old `.lucide-triangle-alert` class is used once to prove a Completed row has no warning icon (the Completed badge has its own svg).

## Green on entry

Re-entry (test_gap) run: `pnpm exec vitest run src/features/focus/components/week-tab-gate/index.spec.tsx` in `apps/web`: exit 0, 119 passed. Whole suite `pnpm exec vitest run`: exit 0, 12926 passed.

- index.spec "shows the state badge and no warning line for a Goal the api does not mark (US-06-20-web AC-3, AC-4)": IMPLEMENTATION already removed the web-derived hint (AC-4) and highlights only `causesNeedsReview` rows (AC-3).

## Feedback addressed

| Issue | Change |
| - | - |
| test_gap: index.spec "…one warning line for an inactive Goal (AC-3)" expects the old web-derived line | Rewritten to spec AC-3/AC-4 (Existing tests changed); hash re-recorded. ESLint on the file and `pattern-check --gate`: clean. Other test files unchanged; all hashes re-taken (equal). `route.spec.ts` added to the table with its hash (IMPLEMENTATION's recorded setup repair). |

## Deferred manual checks

None (plan → Checks).
