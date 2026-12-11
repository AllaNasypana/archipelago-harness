---
artifact_type: test_report
story: US-04-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-10T14:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/spec.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
---

# US-04-19-web — Tests

Paths under `apps/web/src/`; `F/` = `features/contributions/`. `update` = an existing file whose
expectations changed for a contract change named in the plan.

## Tests

| AC      | Test file                                         | Cases                                                                          | Level     |
| ------- | ------------------------------------------------- | ------------------------------------------------------------------------------ | --------- |
| 1, 2    | F/utils/saved-outside-reason.spec.ts              | week default, from+to, lone bound, bounds, reversed, mismatches, D-04-06, case | unit      |
| 1, 3, 6 | F/utils/to-saved-contribution.spec.ts             | full, no week, one week key, non-strings, `{ id }`, non-objects                | unit      |
| 3       | F/utils/saved-week-href.spec.ts                   | current week bare, other week `?from&to`, `en`/`uk`                            | unit      |
| 1–3     | F/requests/post-create-contribution.spec.ts       | `saved` for 201/200, no week, `saved: null` cases (**update**)                 | unit      |
| 1–5     | F/hooks/use-contribution-saved-line.spec.tsx      | texts, link, modified click, replace, URL change, Close                        | hook      |
| 1, 3, 4 | F/components/contribution-saved-line.spec.tsx     | texts, link, no link, Close, no toast, Close focus                             | component |
| 4       | F/components/contribution-saved-region.spec.tsx   | `role="status"` div, Suspense around the gate, never hidden                    | component |
| 1, 4    | F/components/contribution-saved-gate.spec.tsx     | passes the week, or `null`                                                     | component |
| 4       | (list)/layout.spec.tsx                            | region placement (**update**)                                                  | layout    |
| 1, 2, 4 | F/hooks/use-contribution-form-saved.spec.tsx      | form reports the entry and URL, old body, focus                                | hook      |
| 5       | F/hooks/use-saved-contribution-state.spec.tsx     | stamp, replace, clear, throws outside                                          | hook      |
| 5       | F/components/saved-contribution-activity.spec.tsx | hidden → visible stays empty                                                   | component |
| 1, 3    | features/i18n/messages/saved-strings.spec.ts      | three keys `en`/`uk`, key set                                                  | unit      |
| 4       | styles/theme.spec.ts                              | two pairs on `success-soft` (**update**)                                       | unit      |
| 6       | lib/api/get-week-of.spec.ts                       | request, encoding, failures, malformed, no log                                 | unit      |
| 6       | lib/api/create-contribution.spec.ts               | four fields, missing field → unexpected (**update**)                           | unit      |
| 6       | app/api/contributions/route.spec.ts               | answer with week, api's date, week failures (**update**)                       | route     |
| 6       | app/api/contributions/route.int-spec.ts           | answer shape, session kept (**update**)                                        | integr.   |
| 1, 3, 4 | manual                                            | M1–M3                                                                          | manual    |

Plan deviations: form-hook cases are a new file, `use-contribution-form-saved.spec.tsx` (the existing
spec is unchanged); Close focus is tested in the hook and the component spec; the shared render
helper is `test/saved-contribution-harness.tsx`.

## Manual checks

All `not met`; no hash.

- **M1** At 320 px add a Contribution dated outside the dates: the box wraps, no horizontal scroll, no gap above the range line while the gate streams (AC-4). Evidence: screenshot.
- **M2** Keyboard: focus on Add Contribution after the save; Tab to "Show that week", then Close; Enter on the link focuses From, on Close focuses Add (AC-3, AC-4). Evidence: note per step.
- **M3** VoiceOver or NVDA announces the line in the always-mounted `role="status"` (AC-4, NFR-005). Evidence: note.

## Stubs

- Throw `not implemented`: `F/utils/{to-saved-contribution,saved-outside-reason,saved-week-href}.ts`, `F/hooks/{use-saved-contribution-state,use-saved-contribution,use-contribution-saved-line}.ts`, `F/components/{contribution-saved-line,contribution-saved-gate,contribution-saved-region}.tsx`, `lib/api/get-week-of.ts`.
- Complete as planned (#6): `F/components/saved-contribution-context.ts`.
- Existing files touched: `F/types.ts` (three new types only; `created` outcome unchanged), `F/index.ts` (export `ContributionSavedRegion`).
- Their unused `_args` give `no-unused-vars` warnings until filled; none is in a test file.

## Red run

`pnpm --filter @archipelago/web test`: exit 1, 164 failed, 8534 passed, 16 of 496 files fail; all failures are new or `update` tests. `test:int`: exit 1, 2 failed (`route.int-spec.ts`), 301 passed. `typecheck`: exit 0. `lint`: 0 errors, warnings only in stubs and two older specs.

- utils specs (51: 30, 16, 5), `get-week-of` (28), hook, region, gate, activity, Reporter-based line specs (24+6+5+12+3+2+4): fail at the stub call.
- `post-create-contribution` (7): `{ kind: 'created' }` → `{ kind: 'created', saved }`.
- `create-contribution` (6): `{ id }` → four fields; missing field → `ok: true` instead of unexpected.
- `route.spec` (10), `route.int-spec` (2): `{ id }` → `{ id, date, goalId, projectId, weekStart, weekEnd }` (or without week).
- `layout.spec` (2): region absent, `[]` → length 1. `saved-strings` (4): `undefined` → the string.
- `use-contribution-form-saved` fails at the stub; the arrange was checked with the probe stubbed out (the submit reaches the stamp assertion: `null` → entry).

## Green on entry

Not a re-entry; these pass now and cannot be red:

- `theme.spec.ts`, two pairs: the tokens exist (spec: `primary` 4.69); a guard against a token change.
- `saved-strings.spec.ts` → `contributions.form.close`: the key exists.
- `route.spec.ts` → "does not read the week" for a 400, 409 and 500 (3): negative cases.

## Test file hashes

| Test file                                                                           | SHA-256                                                          |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| apps/web/src/features/contributions/utils/saved-outside-reason.spec.ts              | 77c7ac1425023ddff0bfa2643fb3f18a1b8f662c3d67135cb3a89dc519b8d9c6 |
| apps/web/src/features/contributions/utils/to-saved-contribution.spec.ts             | 29967464cf24724384f66e0d7a1e60c924c815c0356b2a619efe2ebc428936a0 |
| apps/web/src/features/contributions/utils/saved-week-href.spec.ts                   | 8a1e292fb026a59691d668760d7f21ddb24c37a468a2acd05743b582a914cc7f |
| apps/web/src/features/contributions/requests/post-create-contribution.spec.ts       | 7b544686acd273c671641765027377304cc0a96ab10b205ab7d7ec05f2ef0654 |
| apps/web/src/features/contributions/hooks/use-contribution-saved-line.spec.tsx      | 48b687b4cf0b308d5af995a05cd6c0aaffea63f7160ef7cd183aea7eed65c375 |
| apps/web/src/features/contributions/hooks/use-saved-contribution-state.spec.tsx     | 79b3b0f8cf2a0703d98c721bd5fc140f65e7b58c667ab9dd50b168dcadd443ce |
| apps/web/src/features/contributions/hooks/use-contribution-form-saved.spec.tsx      | 8607a81f2b7c6b21b6206a5d561770f64cc27a640d9a875d8c56c8d6020ccd6e |
| apps/web/src/features/contributions/components/contribution-saved-line.spec.tsx     | 3554e9095c55aa662cdfd55e9a7bc385dd328579c02635340da41f13a6de1d1d |
| apps/web/src/features/contributions/components/contribution-saved-gate.spec.tsx     | d4d75a10783d50465f8a2b4cb8017eeb7b4891a9c1d7d459303237650b912287 |
| apps/web/src/features/contributions/components/contribution-saved-region.spec.tsx   | a9a0d62143612083ff210be376b76b12371dd65fccf97fe37a1b64437ca3367d |
| apps/web/src/features/contributions/components/saved-contribution-activity.spec.tsx | 2ab491975189196bee5e6aaa279ea184da15a5162ef9c24a9bfff44eda134807 |
| apps/web/src/app/[locale]/(protected)/contributions/(list)/layout.spec.tsx          | 8c2bce134f1815dbcc82c2dcb0171d0a00de0ef43ce02cfaa3ae72aa6c5a2205 |
| apps/web/src/features/i18n/messages/saved-strings.spec.ts                           | 8f23d43c470bad894f30f033127f790c3ae756401ba59aea44a0dc089c7cd698 |
| apps/web/src/styles/theme.spec.ts                                                   | dd3138d9d84ff1a690fdd164741acf1798996d2c3f5a8f6a15511307fbe52a7b |
| apps/web/src/lib/api/get-week-of.spec.ts                                            | da9fb6e4de7668c685126f4686913d5337a9fcf863982d6e1855b495f3c1c400 |
| apps/web/src/lib/api/create-contribution.spec.ts                                    | 083b9bbe547063b92dfaf1f82f7084e73d52d322d4e797740fbf1a26830e902b |
| apps/web/src/app/api/contributions/route.spec.ts                                    | b02a3f5b70ddb78fb77890e238071f0c0749e083717609fce02b30705fb5b726 |
| apps/web/src/app/api/contributions/route.int-spec.ts                                | dd0745bfcc1b9414dba11f61126e493881d65fdb35f0cefbbd49c44d75dab951 |
| apps/web/src/test/saved-contribution-harness.tsx                                    | 39068e8de898a063f663a615ad56d0f8360df09f6599faa06cfa2cfe5779a13d |
