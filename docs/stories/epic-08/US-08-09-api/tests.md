---
artifact_type: test_report
story: US-08-09-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-26T18:55:58Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-08/US-08-09-api/story.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-09-api/spec.md, version: 3 }
  - { path: docs/stories/epic-08/US-08-09-api/plan.md, version: 2 }
  - { path: docs/stories/epic-08/US-08-08-api/spec.md, version: 2 }
---

# US-08-09-api — Test report

Paths are under `apps/api/`. **CONF** = `test/reflections-week-finalize-confirmation.e2e-spec.ts` (new),
**RACE** = `src/workflows/week-finalization/week-finalization.race.int-spec.ts` (new),
**INT** = `…/week-finalization.int-spec.ts`, **FIN** = `test/reflections-week-finalize.e2e-spec.ts`,
**REV** = `test/reflections-week-review.e2e-spec.ts`, **OAPI** = `test/openapi.e2e-spec.ts`,
**UNIT** = `src/modules/reflections/application/get-week-review.spec.ts`.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | CONF | `refuses a confirmation once %s` (11 shown changes) | e2e |
| AC-1 | CONF | `…once a Progress Event adds a Goal to the review` | e2e |
| AC-1 | CONF | `refuses a confirmation read before %s and keeps the answers` (first save, same text) | e2e |
| AC-1 | CONF | `stores nothing with a refusal, a week row included` | e2e |
| AC-1 | CONF | `finalizes after a change in another user's same week` | e2e |
| AC-2 | CONF | `finalizes with the versions read again, never with the old ones` | e2e |
| AC-2 | CONF | `gives two reads of an unchanged week the same reviewVersion` | e2e |
| AC-3 | RACE | `refuses Finalize when %s first` (6 changes) | integration |
| AC-3 | RACE | `refuses the change when %s while Finalize holds the week` (6) | integration |
| AC-4 | RACE | `refuses Finalize after the end of the week when a progress update … commits first` | integration |
| AC-4 | RACE | `refuses a progress update of the week while Finalize holds it` | integration |
| AC-4 | FIN | `changes no Goal, Progress Event, Contribution, plan or answers row` | e2e, update (setup) |
| AC-5 | RACE | `refuses Finalize when a save of the answers commits first` | integration |
| AC-5 | RACE | `keeps the confirmed answers when a save arrives while Finalize holds the week` | integration |
| AC-6 | CONF | `finalizes with the first confirmation after %s` (4 unshown changes) | e2e |
| AC-6 | CONF | `finalizes a week with no plan, time, Event or answers` | e2e |
| AC-7 | CONF | `answers 400 validation_failed for %s and stores nothing` (11 bodies) | e2e |
| AC-7 | CONF | `…without fieldErrors for an array as body` | e2e |
| AC-7 | CONF | `asks a finalized week for a well-formed confirmation and does not compare it` | e2e |
| AC-7 | CONF | `validates the confirmation before the week` | e2e |
| AC-7 | FIN | `refuses a confirmation with an unknown field and stores nothing` (replaces `does not read a JSON body that is sent`) | e2e, update |
| AC-7 (E5, E2, E7) | FIN | `refuses %s and stores nothing`, the finalized week before the first one, the `500` case: now send `ANY_CONFIRMATION` | e2e, update (setup) |
| AC-7 (two calls) | INT | `gives two calls at once the first time, with %s`; the second call is not current | integration, update |
| AC-1, AC-5 of US-08-08 | INT, FIN | the other success cases now send a current confirmation; expectations unchanged | update (setup) |
| AC-2 | REV | the three `toEqual` with `PENDING_PAST`, which gains `reviewVersion` | e2e, update |
| AC-1, AC-7 | OAPI | `describes finalizing a week: a required week and confirmation, …` | e2e, update |
| AC-2 | OAPI | `describes the week review …`: requires `reviewVersion` | e2e, update |
| — | UNIT | wiring only: `GetWeekReview` gets a `WeekReview` of the same fakes | unit, update (setup) |

E1 is the existing FIN case `answers 401 session_invalid before the week is validated` (no body,
unchanged).

Support: `test/support/week-e2e.ts` (`confirmationOf`, `ANY_CONFIRMATION`),
`test/support/week-finalization-test-module.ts` (`weekFinalizationOf`, new),
`test/support/lock-wait.ts` (`holdAfter`).

## Stubs

Written for the red run; IMPLEMENTATION has since filled the two `not implemented` stubs.

| File | Stub |
| --- | --- |
| `src/modules/reflections/application/week-review.ts` | new; `WeekReview.of` throws `not implemented`; the read types are still imported from `get-week-review.ts` |
| `src/modules/reflections/application/week-confirmation.ts` | new; `ReviewConfirmation`, `WeekConfirmation.assertCurrent` throws `not implemented` |
| `src/modules/reflections/domain/errors.ts` | `WeekReviewChangedError` added (complete) |
| `src/modules/reflections/contracts/index.ts` | exports that error only |

## Red run

Recorded at version 1, before IMPLEMENTATION; its counts include the case removed since. In
`apps/api`, after `pnpm db:up`, one after the other:

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm test` | 1 | 9 failed, 3984 passed |
| `pnpm test:int` | 1 | 21 failed, 1116 passed |
| `pnpm test:e2e` | 1 | 49 failed, 1485 passed |

| Failing tests | Where |
| --- | --- |
| UNIT, 9 cases that read a review or refuse a week | stub `WeekReview.of`: `not implemented` |
| INT, all 5 cases; RACE, all 16 | stub `WeekReview.of`, at `confirmationOf` |
| CONF, the success, refusal and AC-7 body cases that read a confirmation; FIN, `answers the finalized week…`, `changes no Goal…`, unknown field, bare week, repeat, `only the caller's week` | `confirmationOf`: `reviewVersion` expected a 64-hex string, received `undefined` |
| CONF, array body; finalized week | expected `400`, received `200` |
| CONF, `validates the confirmation before the week` | expected `fieldErrors.reviewVersion`, received the `week` error |
| REV, 3 whole-body cases | expected body with `reviewVersion`, received without |
| OAPI, week review | `required` lacks `reviewVersion` |
| OAPI, finalize | `requestBody.required`: expected `true`, received `undefined` |

**Arrange steps checked.** Most cases stop at the confirmation read, so one temporary run made both
`confirmationOf` helpers return a well-formed dummy (then reverted, before the run above): every CONF
refusal case, and the AC-2 re-read case at its first refusal, reached "expected 409, received 200";
every CONF AC-7 case "expected 400" (or the
`fieldErrors`); every RACE "change first" case waited for the lock and failed on
`WeekReviewChangedError` (Finalize resolved). After it, one statement of the CONF Goal change was
scoped to its Workspace and that case alone was re-run the same way (409 expected, 200 received).

**Behaviour already there.** In that run the RACE "Finalize holds the week" cases (8), the CONF AC-6
cases, `finalizes after a change in another user's same week`, `gives two reads of an unchanged week…`
(its arrange step only: the dummy is constant) and the existing INT cases passed: the week lock of US-08-08-api already refuses the writers,
and nothing is compared yet. They are red now only at the confirmation read; they guard AC-3 to AC-6
once the comparison exists.

**Unchanged expectations, still green:** FIN `refuses %s and stores nothing` (5), the finalized week
before the first one, both `401` cases and the `500` case.

## Green on entry

Rerun for spec v3 and plan v2 (owner, 2026-12-26: a Contribution's Goal is no named change). The
one change to the tests is that CONF no longer has the SQL case `the Goal of a Contribution
changes`. No case was added and no expectation changed. The production code of this story is in the
working tree, so every test passes on entry; none is new and none is expected to be red.

| Command (in `apps/api`, one after the other) | Exit | Result |
| --- | --- | --- |
| `pnpm test` | 0 | 3993 passed |
| `pnpm test:int` | 0 | 1137 passed |
| `pnpm test:e2e` | 0 | 1533 passed (one less than before: the removed case) |

`pnpm lint`, `pnpm typecheck` (api) and `node scripts/pattern-check.mjs --gate` are clean.

## Test file hashes

| Test file (under `apps/api/`) | SHA-256 |
| --- | --- |
| `src/modules/reflections/application/get-week-review.spec.ts` | `cc07490fc2068b7a5869a675badae5c35b2c622f0e7b90c8705a655a7513779f` |
| `src/workflows/week-finalization/week-finalization.int-spec.ts` | `3be660bc7254b228568f24df9c310b8005b352155b61d50252a5f2cd3d9e1313` |
| `test/openapi.e2e-spec.ts` | `667c388306068364bb4faf038edaf315381838b7bb89986b4d066546040f5c3d` |
| `test/reflections-week-finalize.e2e-spec.ts` | `78c9931a50be406e44e759ca300e78fb535aaf2b192139e696c78b5b94645940` |
| `test/reflections-week-review.e2e-spec.ts` | `3462bdcd9e1fffa152d0342ad7091c00c5f476acb55b2320840e5faeda37ddad` |
| `test/support/lock-wait.ts` | `cbec12d16e9d037c2147cf070822970c3d3cb0a48fcb57ba78548ef82e408a15` |
| `test/support/week-e2e.ts` | `918f15366e6122f7b645a493ea891e66718257f846111c6606d67073a5cc9eed` |
| `src/workflows/week-finalization/week-finalization.race.int-spec.ts` | `eab2520301e18ceb9b53064d32fc642c0140c50842012bb610472bd2e48d922f` |
| `test/reflections-week-finalize-confirmation.e2e-spec.ts` | `4c780f1d39c9505fefc0ffb4dbf8da31b032a93ec8e738d0f4c7512d626217bd` |
| `test/support/week-finalization-test-module.ts` | `ef16df392a4d2eb6e3a68826b293d50b789ca1ddfd6cc1f7b6764e2ce92dbb71` |
