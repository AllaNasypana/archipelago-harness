---
artifact_type: specification
story: US-07-03-api
layer: api
version: 2
status: APPROVED
updated_at: 2026-12-23T11:08:34Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
feedback:
  - { at: 2026-12-23T11:07:35Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-03-api — Derive the Dashboard insights from fixed rules

## Summary

In the Dashboard read each of the two plan versions also lists at most four insights about the week:
which kind and with which values, by fixed rules and in a fixed order. They are derived from what the
read already holds: no write, no new route, parameter or query.

## Acceptance criteria

- **AC-1** Given a confirmed version and 0 tracked minutes, then its insights hold
  `missing_activity` and no `unplanned_attention` or `deviation`; given any tracked time, then no
  `missing_activity`, also when a Goal of the version has 0 minutes. _(AD-AC-38, AD-AC-40; BR-025,
  BR-027; R4)_
- **AC-2** Given a version whose Planned Attention totals less than 100, then it has
  `underallocated_plan` with 100 minus that total (40 + 30 + 20 → 10); given 100, then none. Given
  tracked minutes outside the version's Goals, then `unplanned_attention` with the version's
  unrounded Unplanned share; given none outside, then none. _(AD-AC-36, AD-AC-37, AD-AC-48; R5)_
- **AC-3** Given tracked time and a Goal of the version whose unrounded distance between Actual and
  Planned is at least 10 pp in either direction, then a `deviation` insight gives the Goal, Planned,
  Actual and the signed deviation; below 10 pp (9.99) there is none. A Goal with 0 minutes is judged
  alike, with Actual 0. _(AD-AC-39; FR-037; BR-027; R3, R8)_
- **AC-4** Given the valid insights of a version, then they are ordered Missing Activity →
  Underallocated Plan → Unplanned Attention → deviations by absolute value descending, equal ones by
  Goal ID ascending, and only the first four are given. _(AD-AC-45, AD-AC-46; AD-11; D55)_
- **AC-5** Given a different Original and Current, then each version has the insights of its own Goals
  and Planned values, and a read after a change of the data gives new ones; a version with nothing to
  say has an empty list; without a confirmed plan both versions are `null`, so there are none.
  _(AD-AC-35, AD-AC-41, AD-AC-42, AD-AC-43; BR-024; R1, R2, R10)_

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Texts, rounding, "<0.1%" (BR-026), links, the Insights section | US-07-05-web |
| `GET /analytics/weeks/{week}/attention`, `WeekAttention.of`, the `focus` module | unchanged (clarification) |
| Goal name, recorded minutes, `unplannedMinutes` inside an insight | already in the same version (R9, C1) |
| Storing or acknowledging insights | derived on each read (R10) |

## Design — api

### Endpoints

`GET /api/v1/analytics/dashboard` (`getDashboard`) as in the spec of US-07-02-api: same guard, `200`,
`no-store`. Only its answer grows.

### Request DTO

Unchanged.

### Response DTO

`DashboardVersionResponseDto` gains `insights`: required, never `null`, array of 0 to 4 items in
display order (`maxItems: 4`). Each item is one of four DTOs told apart by `kind` (C1); all fields of
each are required and non-null, and it has no other field.

| Schema | `kind` | Other fields |
| --- | --- | --- |
| `MissingActivityInsightResponseDto` | `missing_activity` | none |
| `UnderallocatedPlanInsightResponseDto` | `underallocated_plan` | `unallocated`: integer 1–99 |
| `UnplannedAttentionInsightResponseDto` | `unplanned_attention` | `unplanned`: number, >0 to 100, unrounded |
| `DeviationInsightResponseDto` | `deviation` | `goalId`: uuid; `plannedAttention`: integer 1–100; `actual`: number 0–100; `deviation`: signed number, pp |

- OpenAPI: `items` is `oneOf` the four `$ref`s with `discriminator` on `kind` and a `mapping` of the
  four values; each schema declares `kind` as a string `enum` of its one value; the four are registered
  as extra models (`ApiExtraModels`, `getSchemaPath` of `@nestjs/swagger`), since none is referenced by
  a property type. This is the first union in the api's contract.
- `openapi.json` and the regenerated types are committed (pattern 07). The generated item type must be
  the union of the four types, each with its literal `kind`. Checked in a scratch run of the pinned
  `@hey-api/openapi-ts`: `oneOf` with this discriminator gives `Array<A | B>` with literal kinds. The drift check of
  `openapi.e2e-spec.ts` reads only `openapi.json`, so the generated types have two Tests rows of
  their own.
- `unplanned` equals the version's `unplanned`; `plannedAttention`, `actual` and `deviation` equal
  those of the same Goal in that version's `goals`.
- `VersionAttentionResponseDto` and the other DTOs shared with the attention route do not change.

### Errors

No new error (R11). The rules run on values already read and refuse no input.

### Authorization

Unchanged (R11, NFR-002): the signed-in user's own Workspace; no ID is accepted.

### Domain rules

Pure functions in `analytics`' domain, no NestJS or Prisma, for one version at a time. Input: the
week's `trackedMinutes`; the version's `unplannedMinutes` and `unplanned`; per Goal `goalId`,
`plannedAttention`, `minutes`, `actual`. Output: the union above, as a domain type.

| Kind, in output order | Given when (rule IDs) |
| --- | --- |
| `missing_activity` | `trackedMinutes` = 0; never inferred from a Goal's share (AD-AC-38) |
| `underallocated_plan` | sum of the version's `plannedAttention` < 100; value 100 − sum, formed in `analytics` (AD-AC-37) |
| `unplanned_attention` | `unplannedMinutes` > 0 (AD-AC-36; epic §5 Rule 3) |
| `deviation`, one per qualifying Goal | `trackedMinutes` > 0 and distance ≥ `10 · trackedMinutes` (AD-AC-39, AD-AC-40) |

- Distance is the integer `|100 · minutes − plannedAttention · trackedMinutes|`. It decides both the
  threshold and the order of deviations (descending); the float `deviation` decides neither. Equal
  distance → `goalId` ascending, compared with `<` as `mostMinutesFirst` does (D55).
- The `deviation` value is `deviationOf(actual, plannedAttention)`, as the Goal row. Two insights
  with an equal distance may differ in the last float digits; neither is rounded.
- The cap of four applies after ordering, over all kinds.
- No input is a Goal's state, the period or the finalization, so Completed and archived Goals are
  judged alike (R6) and every week follows the same rules (R7); a 100% plan with an inactive Goal is
  not underallocated (R5).
- `GetDashboard` calls the rules for each non-null version with the figures of `WeekAttention.of`
  (D-06-23, D-07-01; no share is recomputed) and puts `insights` on `DashboardVersionRead`; the response maps
  them unchanged.

### Persistence

None: nothing stored, no new read, no migration. The work is in memory, over at most 100 Goals per
version (BR-019).

### Side effects

None.

### Shared vectors

None: no input is added.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1: no tracked time | unit | a version under 100 gives exactly `missing_activity`, then `underallocated_plan`; a 100 version gives only `missing_activity` |
| AC-1: a Goal at 0 minutes in a tracked week | unit | no `missing_activity`; the Goal with Planned ≥10 has a `deviation` with `actual` 0 (also AC-3) |
| AC-2: 40 + 30 + 20, and a total of 100 | unit | `unallocated` 10; none for 100 |
| AC-2: minutes outside the Goals, and none outside | unit | `unplanned_attention` with the given share; none at 0 unplanned minutes |
| AC-3: exactly 10 pp above and below, 9.99 pp | unit | +10 and −10 are given with their values; 4001 of 10000 minutes against Planned 50 gives none |
| AC-4: more than four valid | unit | Planned 40 / 30 / 20 with Actual 0, 0 and 55%, 45% outside: `underallocated_plan` 10, `unplanned_attention` 45, deviation −40, deviation +35; the −30 is left out (absolute value, not signed) |
| AC-4: tie the float breaks | unit | 30 tracked; the Goal with the smaller ID has 5 minutes and Planned 30, the other 10 minutes and Planned 20 (input in the other order): the smaller ID comes first |
| AC-5: empty list | unit | a 100 version, all time on its Goals, every distance under 10 pp: `[]` |
| AC-2, AC-3, AC-5: two versions | e2e, `analytics-dashboard.e2e-spec.ts`, "compares the same Tracked Time with the Original and the Current version, unrounded, with deviations (AC-2)" extended | exact body: Original has `underallocated_plan` 10, `unplanned_attention`, the −20 `deviation`; Current has `underallocated_plan` 40, `unplanned_attention`, its Goal's `deviation`; each item only its own keys, values equal to the version's and its Goal row's |
| AC-1: no tracked time, over HTTP | e2e, same file, "gives each Planned value and null shares, Actual and deviations, never 0, for a plan without Contributions in the week, the all-time minutes still given (AC-3)" extended | exact body: `missing_activity`, then `underallocated_plan` 60, in both versions |
| AC-5: a change of the data | e2e, same file, "answers the new values after a Contribution of the previous week is edited (AC-5)" extended | Current `insights` before: `underallocated_plan` 60, `unplanned_attention` 75, `deviation` −15; after the edit: 60, 50 and +10 (the 10 pp threshold over HTTP) |
| AC-5: no confirmed plan | e2e, existing, same file, "answers 200 no-store for no period, current and previous, each naming its week and finalization (AC-1)" | `original` and `current` are `null`; passes before the code |
| Response DTO: OpenAPI union | e2e (`openapi.e2e-spec.ts`) | `insights` is required with `maxItems` 4 and the `oneOf` and discriminator above; each of the four schemas requires exactly its fields, none nullable, with its one `kind`; `VersionAttentionResponseDto` has no `insights`; the drift check passes |
| Response DTO: generated types are current | e2e (`openapi.e2e-spec.ts`, beside the drift check) | the pinned generator of `packages/api-client`, run on the committed `openapi.json` into a temporary directory, gives the committed `src/generated/types.gen.ts` unchanged and an `index.ts` that exports the same names (import extension aside); passes before the code, fails when `openapi.json` is committed without regenerated types |
| Response DTO: generated union | e2e, same file | in the committed `types.gen.ts`, `insights` of `DashboardVersionResponseDto` is a required array of the union of exactly the four types, and the `kind` of each is its one literal from the table, not `string`; `index.ts` exports the four |

The attention route's version stays without `insights`: `week-attention.response.dto.spec.ts`, "has exactly the keys of the body, of a version and of each Goal row kind, no workspaceId and no
priority (AC-2)", asserts its exact version keys.

## Open points

- `apps/api` has no dependency on `@archipelago/api-client`, which AGENTS.md §4.1 defines as
  server-only for `apps/web`; the two generated-types rows read the files and run the generator. A run of the package's `openapi-ts` with `-i` and `-o`
  reproduced today's `types.gen.ts` exactly and did not write to `src/generated`. With `-o` the
  `index.ts` differs only in the import extension (`./types.gen`, not `./types.gen.js`), because `-o`
  drops the config's `importFileExtension`.
- For acceptance: the `analytics` row of the module map says "US-07-03-api extends it"; rewrite it
  with the insights.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Two Tests rows added, "generated types are current" and "generated union", with a note in Response DTO and one in Open points |
| F2 (non-blocking) | Design not changed in this round. The existing DTOs settle it, as the review says: `minimum` / `maximum` on the integers (`unallocated`, `plannedAttention`), none declared on the shares and `deviation` |
