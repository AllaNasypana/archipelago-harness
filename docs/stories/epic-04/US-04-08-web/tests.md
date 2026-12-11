---
artifact_type: test_report
story: US-04-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T20:58:21Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-08-api/spec.md, version: 1 }
---

# US-04-08-web — Tests

`F/` = `apps/web/src/features/contributions/`, `W/` = `apps/web/src/`, `W/app/…/(list)/` =
`W/app/[locale]/(protected)/contributions/(list)/`. The request file is `delete-remove-contribution.ts`
(plan, spec-review F3). Test names carry their AC tag; the cells below summarize them.

## Tests

| AC  | Test file                                                      | Covers                                                                                                                                                                     | Level       |
| --- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | `F/components/contribution-delete-action.spec.tsx`             | name "Delete: duration, date, goal" (en, uk), ghost icon, hidden Trash2, `aria-haspopup`; none for finalized / archived Goal / Project; click → `open(row, event)`         | component   |
| 1   | `F/components/contribution-table.spec.tsx` (`update`)          | Delete after Edit; shown while Edit's `open` is `null`; no Delete on locked rows, badge kept; click goes to the Delete owner                                               | component   |
| 1   | `F/components/contribution-list.spec.tsx` (`update`)           | wrapper adds the Delete context (setup only)                                                                                                                               | component   |
| 1   | `W/app/…/(list)/layout.spec.tsx` (`update`)                    | gate child is `DeleteContribution` around only the list, inside the table Suspense and Add owner                                                                           | layout      |
| 1   | `F/hooks/use-delete-contribution.spec.tsx`                     | Provider value; throws without owner                                                                                                                                       | unit        |
| 2   | `F/components/delete-contribution.spec.tsx`                    | title, sentence, three consequences (en, uk); focus on Cancel; Tab wrap; outside `aria-hidden`, focus pulled back; Cancel / Esc / outside: no request, focus to row button | component   |
| 2   | `F/components/delete-contribution-dialog.spec.tsx`             | null row; long Goal name wraps; one alert per notice; no confirm when `locked`; Cancel first                                                                               | component   |
| 3   | `F/components/delete-contribution.spec.tsx`                    | destructive confirm with Trash2; pending: spinner, label, Cancel disabled, Esc / outside ignored; one request on double activation; busy through the re-read               | component   |
| 3   | `W/components/ui/button.spec.tsx`, `W/styles/theme.spec.ts`    | `destructive` classes, `shadow-sm` at size default; two contrast rows                                                                                                      | unit        |
| 4   | `F/components/delete-contribution.spec.tsx`                    | `204` / `404`: one DELETE, `['contributions']` invalidated, closes after re-read, row gone, no toast or banner, title focus                                                | component   |
| 5   | `F/components/delete-contribution-states.spec.tsx`             | three `409` codes: warning, confirm removed, Cancel focus, re-read; api wins; close focus (title or row button)                                                            | component   |
| 6   | `F/components/delete-contribution-states.spec.tsx`             | `stale_write`: gone / locked / fresh (sentence, warning, Delete kept, next confirm) / unchanged (failed banner)                                                            | component   |
| 7   | `F/components/delete-contribution-states.spec.tsx`             | 500, `403`, unknown code, unreadable, network, timeout: banner, Delete kept, no retry, repeat on demand; `401` ×3: redirect, no banner, no re-read                         | component   |
| 4–7 | `F/utils/to-delete-contribution-outcome.spec.ts`               | each Spec-table code; other input → `unexpected`                                                                                                                           | unit        |
| 4–7 | `F/requests/delete-remove-contribution.spec.ts`                | encoded id, DELETE, no body; mapping; `401` handled or not; never rejects                                                                                                  | unit        |
| 4–7 | `W/lib/api/delete-contribution.spec.ts`                        | URL, headers, timeout; `204`; expected codes; `400` → unexpected; no log                                                                                                   | unit        |
| 4–7 | `W/app/api/contributions/[id]/route.spec.ts`                   | `DELETE`: origin, forwarding, `204` empty, pass-through codes, `500`s, no context, session end, privacy                                                                    | route       |
| 4–7 | `W/app/api/contributions/[id]/route.int-spec.ts`               | `DELETE`: seeded session, stubbed `fetch`: `204`, `404` / `409`, `401` ends session                                                                                        | integration |
| 1–7 | `W/features/i18n/messages/contribution-delete-strings.spec.ts` | 13 keys, exact `en` / `uk`; same key set                                                                                                                                   | unit        |
| 2   | manual M-1                                                     | 320 px and keyboard pass                                                                                                                                                   | manual      |

New test support: `W/test/delete-contribution-harness.tsx` (real owner, action and dialog over a real
list query, `fetch` faked). Existing tests changed: `contribution-table.spec.tsx` wrapper and three
expectations that AC-1 changes (an open row has Delete while Edit is not offered; row buttons 1 → 2;
the "no Edit" case queries Edit buttons only); `contribution-list.spec.tsx` wrapper;
`layout.spec.tsx` one case; cases added to `route.spec.ts`, `route.int-spec.ts`, `button.spec.tsx`,
`theme.spec.ts`.

## Manual check (not met)

M-1 (story AC-2 / AC-5, ADR-021 is `Proposed`; made at HUMAN_ACCEPTANCE): `pnpm dev`, open
`/en/contributions` and `/uk/contributions` with a Goal named `W` × 80.

1. DevTools 320 px, open Delete. Evidence: screenshot with no horizontal page scroll, the name
   wrapped, actions stacked with Cancel last; repeat in `uk`.
2. Keyboard: Tab to the row's Delete, Enter (focus on Cancel), Esc (focus back on the row button),
   reopen, Tab to Delete, Enter (row gone, focus on the page title). Evidence: a note per step.

## Stubs

Real and final: `F/types.ts` (three types), `F/components/delete-contribution-context.ts`,
`F/index.ts` (export). Throw `not implemented`: `F/hooks/use-delete-contribution.ts`,
`use-delete-contribution-state.ts`, `F/components/delete-contribution.tsx`,
`delete-contribution-dialog.tsx`, `contribution-delete-action.tsx`,
`F/utils/to-delete-contribution-outcome.ts`, `F/requests/delete-remove-contribution.ts`,
`W/lib/api/delete-contribution.ts`, `DELETE` in `W/app/api/contributions/[id]/route.ts`.
`W/components/ui/button-variants.ts`: `destructive: ''` so the tests typecheck (plan #6 fills it).

## Red run

`pnpm --filter @archipelago/web test` → exit 1: 9566 tests, 180 failed, 9386 passed; only tests of this
story fail. `pnpm --filter @archipelago/web test:int` (`src/app/api/contributions/`) → exit 1: 7
failed, 19 passed. `tsc --noEmit` and `eslint` on the changed files: clean.

- Owner, dialog, states, action and hook specs (68): render or hook call reaches the stub.
- Outcome util (17), request (18), `lib/api` (28), route `DELETE` (21), int (7): the stub call throws.
- `contribution-table.spec.tsx` (10): no button "Delete: …" (8); buttons per row 1 → expected 2 (2).
- `layout.spec.tsx` (2): `DeleteContribution` count 0 → expected 1.
- `button.spec.tsx` (2): no `bg-destructive`; no `shadow-sm` on `destructive`.
- Strings spec (14): `contributions.delete.*` undefined → expected text (13); key set (1).
- Pass by design (guards, 6): three foreign-origin `DELETE` cases (`withSameOrigin` answers before
  the stub), two `theme.spec` rows (tokens exist), `button.spec` "default and danger unchanged".

Note: the Spec table maps `401` to `session_ended` in the util, plan #2 leaves it to the request;
tests pin the request only and feed no session code to the util.

## Test file hashes

| Test file                                                      | SHA-256                                                            |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| `W/app/…/(list)/layout.spec.tsx`                               | `74123b2e122de86fa9676038e6fa99678aded8f4efad75bd0195cc1ff7b6e177` |
| `W/app/api/contributions/[id]/route.int-spec.ts`               | `1c43e23c02a972b40c444a59affe6622838d2022b8efc9654350baee70ae6110` |
| `W/app/api/contributions/[id]/route.spec.ts`                   | `7f560bb57dda55e432eb6f27574cec334c33acceed88772d9b94dbf6490a44c7` |
| `W/components/ui/button.spec.tsx`                              | `caf54011019b3002419aeccf475441880da72404e6170802fc83af9734d84326` |
| `F/components/contribution-list.spec.tsx`                      | `42c285db166ca8c43c9cf9e61b141fb988a9199889c46e2ff545678bde88fd5b` |
| `F/components/contribution-table.spec.tsx`                     | `2e8b93cc2118d8194032269b1f19242d6a1f6badb49f1b2fd5ea1be6273ad631` |
| `W/styles/theme.spec.ts`                                       | `1a4a0b3f6eb601185401db3e1248c0ff5fa1abaac6c90ca8db0f17c6a38fbd9c` |
| `F/components/contribution-delete-action.spec.tsx`             | `f20005915653646868b1972c60966c4cdf31fdf9e593e3520dedd66195ef5f02` |
| `F/components/delete-contribution-dialog.spec.tsx`             | `34f3443e3792f4eb0081bc8ffbb5befc57fa10b7c2af56833756fed49bc45fd9` |
| `F/components/delete-contribution-states.spec.tsx`             | `fff610a81b76a680783a77bcd01139092fbe17fa0e437d498318d162f270206d` |
| `F/components/delete-contribution.spec.tsx`                    | `718d2febba1dd16ed4df23abbc5f2d77765c337bd52cd7e2b5cf18cc506202ed` |
| `F/hooks/use-delete-contribution.spec.tsx`                     | `7192e2b7dbaadfca8e84503db1c18ef06f2f55660a8d4b1078306b19322b927c` |
| `F/requests/delete-remove-contribution.spec.ts`                | `5b4512a4b5234878925fea5d848bbae81ef998275a9dcd05fba217b7a2367af2` |
| `F/utils/to-delete-contribution-outcome.spec.ts`               | `bfccac8c28553fb87326699e7a0ec1847297fe335ffbb2413afd6f4d244dedc4` |
| `W/features/i18n/messages/contribution-delete-strings.spec.ts` | `f3f0dba137730887e17e3aaa89bdf273d3745b25e42b028c62b298f6c40e798c` |
| `W/lib/api/delete-contribution.spec.ts`                        | `64b3134de81bcabd23d59c8d487f459ea383ec389ee584147ef21a87c0af95f9` |
| `W/test/delete-contribution-harness.tsx`                       | `cd26790ca51c32da72503764874981982ff065290940e94e2ba7b8cf973ecadb` |
