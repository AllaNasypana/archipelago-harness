---
artifact_type: implementation_plan
story: US-07-03-api
layer: api
version: 1
status: APPROVED
updated_at: 2026-12-23T11:30:05Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-07/US-07-03-api/story.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-api/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-03-api/spec-review.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-api/spec.md, version: 1 }
---

# US-07-03-api — Plan

## Approach

One pure function in the `analytics` domain turns one version's figures and the week's tracked
minutes into its ordered list of at most four insights. `GetDashboard` calls it for each non-null
version on values it already holds, so there is no new read, port, provider or module dependency.
Four response DTOs and a discriminated `oneOf` publish the union; the client types are regenerated.

## Changes

Paths are under `apps/api/src/modules/analytics/` unless they start with `packages/`.

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `domain/insights.ts` (create) | `type DashboardInsight`: the four shapes of spec → Response DTO, told apart by `kind`. `MAX_INSIGHTS = 4`. `insightsOf(trackedMinutes: number, version: VersionFigures): DashboardInsight[]`, rules of spec → Domain rules; `VersionFigures` from `week-attention.js`, the deviation value from `deviationOf`. Notes below the table | AC-1–AC-5 |
| 2 | `application/get-dashboard.ts` (modify) | `DashboardVersionRead` gains `insights: DashboardInsight[]`. The mapper that `focusGoalsOf` answers gives each version its insights: add `trackedMinutes: number` (from `attention`) to the input of `focusGoalsOf` and update its comment. No new query or constructor argument, so `analytics.module.ts` does not change | AC-1–AC-5 |
| 3 | `presentation/insight.response.dto.ts` (create) | `MissingActivityInsightResponseDto`, `UnderallocatedPlanInsightResponseDto`, `UnplannedAttentionInsightResponseDto`, `DeviationInsightResponseDto`: fields, types and bounds of spec → Response DTO, each `kind` a string `enum` of its one value | AC-1–AC-4 |
| 4 | `presentation/dashboard.response.dto.ts` (modify) | `DashboardVersionResponseDto.insights`: the union of the four DTOs, `maxItems: MAX_INSIGHTS`, `oneOf` + discriminator, the four registered with `ApiExtraModels` on this class. `dashboardVersionOf` passes `version.insights` unchanged. `versionOf` and `VersionAttentionResponseDto` stay | AC-5 |
| 5 | `presentation/analytics.controller.ts` (modify) | The `getDashboard` description names the insights (FR-037, BR-027) | AC-5 |
| 6 | `packages/api-client/openapi.json`, `packages/api-client/src/generated/**` (regenerate) | `pnpm --filter @archipelago/api openapi:generate` | AC-5 |

Notes for #1:

- A deviation needs `trackedMinutes > 0` as its own condition: at 0 the threshold reads `0 >= 0`
  and every Goal would qualify.
- Filter and sort the Goals by the integer distance, then map to insights: the response passes the
  items through, so a `distance` key left on one would reach the body.
- Equal distance: `goalId` compared with `<`, written here; `mostMinutesFirst` sorts by minutes and
  is not reused or changed.
- The cap is applied last, over all kinds.
- `actual` and `unplanned` are typed `number | null` and are numbers whenever tracked minutes are
  above 0. Narrow with a non-null assertion, as `get-dashboard.ts` does; no branch or fallback value.

## Impact

- Both versions of `GET /analytics/dashboard` gain a required field; no present field changes. No web
  code reads the Dashboard types yet, so no consumer breaks.
- Unchanged: `WeekAttention.of`, `GET /analytics/weeks/{week}/attention` (its exact-keys case of
  `week-attention.response.dto.spec.ts` holds), `focus`, the module wiring, errors, authorization.
- Queries: the same number. New work is in memory, over at most 100 Goals per version (BR-019).
- No write, lock or new transaction step.
- `get-dashboard.spec.ts` needs no change (partial matches), nor do the other cases of
  `analytics-dashboard.e2e-spec.ts` (partial matches, no-plan bodies, a before/after comparison).
- Acceptance note: the `analytics` row of the module map says "US-07-03-api extends it"; rewrite it.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| --- | --- | --- |
| 3 | Test levels and files | Rules as a database-free unit spec beside #1; wiring, HTTP body and OpenAPI in e2e |
| 4 | Project-wide conventions | ADR-011: no ID accepted, Workspace from the caller as today (#2); no new convention |
| 7 | HTTP pipeline and errors | Contract from decorators; `openapi.json` and generated types committed together; no new error (#3, #4, #6) |

## Migration

None.

## Decisions

- **Union in OpenAPI:** `oneOf` with a discriminator on `kind` (clarification Q1 as the spec records it,
  C1), for this field only; not a project-wide convention.
- **Where `ApiExtraModels` sits:** on `DashboardVersionResponseDto`. The installed `@nestjs/swagger`
  12.1.1 reads class-level extra models while exploring a model's schema
  (`services/schema-object-factory.js`, `extractPropertiesFromType`), so the controller does not need it.
- **A new DTO file** (#3): the four classes are used by `getSchemaPath` when the version class is
  declared, and the Dashboard DTO file stays readable.
- No new library or dependency. `apps/api` neither imports nor depends on `@archipelago/api-client`:
  the generated-types tests read its files and run its generator.

## AC → test matrix

Unit file: `apps/api/src/modules/analytics/domain/insights.spec.ts`; it may build a version with
`weekAttentionOf`, so minutes and shares cannot disagree. E2e files are under `apps/api/test/`.

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | unit | insights.spec.ts | 0 tracked, plan under 100 → exactly `missing_activity`, `underallocated_plan`; 0 tracked, plan 100 → only `missing_activity`; a Goal at 0 minutes in a tracked week → no `missing_activity`, its Planned ≥10 gives a `deviation` with `actual` 0 |
| AC-2 | unit | insights.spec.ts | 40+30+20 → `unallocated` 10; total 100 → none; minutes outside the Goals → `unplanned_attention` with the share; 0 unplanned → none |
| AC-3 | unit | insights.spec.ts | +10 and −10 pp exactly → given, with `goalId`, `plannedAttention`, `actual`, signed `deviation`; 4001 of 10000 against Planned 50 → none |
| AC-4 | unit | insights.spec.ts | more than four: Planned 40/30/20, Actual 0/0/55%, 45% outside → `underallocated_plan` 10, `unplanned_attention` 45, −40, +35 (−30 left out); tie the float breaks: 30 tracked, smaller ID 5 min / Planned 30, larger ID 10 min / Planned 20, input larger first → smaller ID first |
| AC-5 | unit | insights.spec.ts | plan 100, all time on its Goals, every distance under 10 pp → `[]` |
| AC-2, AC-3, AC-5 | e2e | update analytics-dashboard.e2e-spec.ts, "compares the same Tracked Time … with deviations (AC-2)" | exact body: Original `underallocated_plan` 10, `unplanned_attention`, the −20 `deviation`; Current `underallocated_plan` 40, `unplanned_attention`, its Goal's `deviation`; items with only their own keys, values equal to the version's and its Goal row's |
| AC-1 | e2e | update analytics-dashboard.e2e-spec.ts, "gives each Planned value and null shares … (AC-3)" | exact body: both versions `missing_activity`, `underallocated_plan` 60 |
| AC-3, AC-5 | e2e | update analytics-dashboard.e2e-spec.ts, "answers the new values after a Contribution of the previous week is edited (AC-5)" | Current `insights` before: `underallocated_plan` 60, `unplanned_attention` 75, `deviation` −15; after: 60, 50, +10 |
| AC-5 | e2e, existing | analytics-dashboard.e2e-spec.ts, "answers 200 no-store for no period, current and previous … (AC-1)" | no confirmed plan → `original`, `current` `null`; green before the code |
| AC-2–AC-5 (contract) | e2e | openapi.e2e-spec.ts | `insights` required, `maxItems` 4, `oneOf` of the four `$ref`s, discriminator `kind` with its mapping; each schema requires exactly its fields, none nullable, one `kind`; `unallocated` 1–99, `plannedAttention` 1–100, no bounds on shares or `deviation` (spec-review F2); `VersionAttentionResponseDto` has no `insights`; the drift check passes |
| AC-2–AC-5 (contract) | e2e | openapi.e2e-spec.ts, generated types are current | the pinned generator on the committed `openapi.json` into a fresh temporary directory (removed after) gives the committed `types.gen.ts` unchanged and the same exported names in `index.ts` (import extension aside); green before the code |
| AC-2–AC-5 (contract) | e2e | openapi.e2e-spec.ts, generated union | committed `types.gen.ts`: `insights` of `DashboardVersionResponseDto` is a required array of exactly the four types, each `kind` its one literal, not `string`; `index.ts` exports the four |

For "generated types are current": run `openapi-ts -i openapi.json -o <tmp>` through
`pnpm --filter @archipelago/api-client exec` (that package's directory and config), and give the test
its own timeout: a generator run can pass Vitest's 5 s default.

## Checks

- `pnpm --filter @archipelago/api test:e2e` (needs `pnpm db:up`); CI does not run it.
- `pnpm --filter @archipelago/api openapi:generate` leaves no further diff.
- `pnpm turbo run lint typecheck test --filter=@archipelago/api --filter=@archipelago/api-client --filter=@archipelago/web`.
