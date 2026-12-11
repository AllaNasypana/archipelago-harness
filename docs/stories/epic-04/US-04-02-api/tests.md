---
artifact_type: test_report
story: US-04-02-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-08T11:29:36Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-04/US-04-02-api/story.md, version: 2 }
  - { path: docs/stories/epic-04/US-04-02-api/spec.md, version: 1 }
  - { path: docs/stories/epic-04/US-04-02-api/plan.md, version: 2 }
feedback:
  - { at: 2026-12-08T11:24:40Z, from: TEST_FIRST, key: plan_gap }
---

# US-04-02-api — Tests

## Tests

`weeks/` = `apps/api/src/modules/weeks/`, `test/` = `apps/api/test/`. All new unless marked.

| AC      | Test file                                                  | Test name (summary)                                                                                                              | Level |
| ------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1       | `weeks/domain/week.spec.ts` (add `describe weekEndOf`)     | Sunday of 9 Mondays (month, year, Feb 29, DST, 0001-01-01, 9999-12-20); RangeError for 6 non-Monday or invalid values           | unit  |
| 1, 4, 6 | `weeks/application/get-today.spec.ts`                      | 4 days incl. Monday/Sunday/month end; three keys; one UoW, same tx; every `WEEK_VECTORS` row; Kyiv DST; no entry; no Workspace  | unit  |
| 2, 6    | `weeks/application/get-week-of-date.spec.ts`               | 8 dates incl. future, before first entry, 0001-01-01, 9999-12-26; two keys; clock-independent; tx, no write; no entry; no Workspace | unit  |
| 3       | `weeks/presentation/week-of.query.dto.spec.ts`             | `deadlineVectors` accept (`<= 9999-12-26`) and reject sets; accept vectors above max reject; 9999-12-26 ok, 9999-12-27/31, 0000-01-01 reject; missing, undefined, array, number; unknown param `whitelist_validation` | unit  |
| 3       | `src/common/calendar-date.validator.spec.ts` (moved, new)  | Old `IsCalendarDate` cases unchanged; `max`: equal/below accepted, above rejected with `calendarDate`, invalid still rejected, no `max` no bound | unit  |
| 1, 4, 5, 6 | `test/weeks-today.e2e-spec.ts`                          | exact 3-key body (midweek/Mon/Sun); 6 zone boundaries (New York, Tokyo, Kyiv DST); 401 x2; two Workspaces; no-store; 500 and no week row | e2e   |
| 2, 3, 5, 6 | `test/weeks-of.e2e-spec.ts`                             | exact 2-key body (7 dates); 10 invalid `date` forms to `[calendar_date]`; `timeZone` to `[whitelist_validation]`; 401 x3; no-store; 500 and no week row | e2e   |
| 5       | `test/openapi.e2e-spec.ts` (unchanged)                     | Drift test: not new; fails after IMPLEMENTATION only if the client is not regenerated (checked in IMPLEMENTATION, plan Checks)   | e2e   |

Support (not tests): `test/support/week-use-case-fakes.ts` (real `WeekCalendar` and `CallerWorkspace` over in-memory fakes), `test/support/week-e2e.ts` (user with chosen timezone entries, signed in at the current `FakeClock`).

The old `goals/presentation/goal-field.validators.spec.ts` is left as is: IMPLEMENTATION deletes it with
`goal-field.validators.ts` (plan #3, moved to `common/`).

## Stubs

- `weeks/domain/week.ts`: `weekEndOf` appended, throws `not implemented`.
- `src/common/calendar-date.validator.ts`: `IsCalendarDate(options?)` throws `not implemented`.
- `weeks/application/get-today.ts`, `get-week-of-date.ts`: classes with the planned constructor and `execute`, reject `not implemented`.
- `weeks/presentation/week-of.query.dto.ts`: `WeekOfQueryDto { date }`, no decorator.

No controller stub: the e2e routes answer `404` until it exists.

## Plan gap

Resolved by plan v2 (#0 narrows the ADR-014 override); no test path moved, all hashes unchanged and re-verified.

## Red run

- `pnpm exec vitest run` (api unit), exit 1: 128 failed, 2147 passed; every failure is in the 5 new unit files, none elsewhere (goals specs green).
  - `week.spec.ts`: 15 `weekEndOf` cases, `not implemented`; the non-Monday cases expect `RangeError`.
  - `get-today.spec.ts` (20), `get-week-of-date.spec.ts` (13): `not implemented`; the no-Workspace cases expect `MembershipMissingError`.
  - `calendar-date.validator.spec.ts` (44): `not implemented` at decoration.
  - `week-of.query.dto.spec.ts` (32): undecorated `date` is refused as `whitelist_validation`, so no accept and no `calendar_date` case matches.
- `pnpm --filter @archipelago/api test:e2e` (DB up), exit 1: 39 failed, all in the 2 new weeks e2e files, the other 671 pass; routes answer `404` instead of `200`, `400`, `401` or `500`.
- `pnpm typecheck`: exit 0. `prettier --check` on the new files: clean.
- `pnpm lint`: exit 1, 4 `no-restricted-imports` errors on the use-case files and specs; cleared by plan #0 (IMPLEMENTATION), no other finding.

## Test file hashes

| Test file                                                        | SHA-256                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/api/src/modules/weeks/domain/week.spec.ts`                 | b0df19c42206aac5cb447fce9ecb441598de89daddd3c81c16fe770c6f23f1bc   |
| `apps/api/src/common/calendar-date.validator.spec.ts`            | 774d89b8a92f24f619db06afc358ee758087e4ef5c2bc377d984c6e086ddb23a   |
| `apps/api/src/modules/weeks/presentation/week-of.query.dto.spec.ts` | 21caf87caed4a2d945b8eca53c0aece2538b869bac255f1942862a4a6cebcb1d |
| `apps/api/src/modules/weeks/application/get-today.spec.ts`       | 3f576428ebbe0a0cbc3c9342d10668ebe89411566f50b1a131f5850a20f3b648   |
| `apps/api/src/modules/weeks/application/get-week-of-date.spec.ts` | 68026908df7ccfd41159d714e7fa8147438ca5afc7cb033a4e2e23f003adcd7a  |
| `apps/api/test/weeks-today.e2e-spec.ts`                          | 2c48d2b26c55cd3b85e84080d241bb63a946e6780703311bea064fa16b70f298   |
| `apps/api/test/weeks-of.e2e-spec.ts`                             | 02cda460f191edcab869d6cd28173258f15f6e77c8fbe927564217a0aeb10b4a   |
| `apps/api/test/support/week-e2e.ts`                              | b944c8b006a9a8c87006eae2a2ad180041e2e49b19a2cec82b3331f18e16b6d1   |
| `apps/api/test/support/week-use-case-fakes.ts`                   | 0f8a3609db6994c1fc66efca2227ace667ecb9eec0f9bd24a7de890ee70f5700   |
