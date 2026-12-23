---
artifact_type: test_report
story: US-07-02-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-23T16:29:39Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T16:03:09Z, from: REVIEW, key: test_gap }
  - { at: 2026-12-23T16:26:47Z, from: HUMAN_ACCEPTANCE, comment: "Власник (1): \"Ще в таблиці Attention Comparison в останьому рядку там де total заміни align-top на align-middle (<tr className=\"bg-muted align-middle\">), в заголрвку другої колонки затеди v№ залиш просто Planned\". Власник (2), відповідь на spec-review F5 і тексти: \"для  Original варіат a, тексти затверди, внеси правки\". Пояснення оркестратора до (2): варіант (a) з spec-review F5 — сторінка, відкрита через понеділок 00:00, скидає вибір на Current для нового тижня (секції з ключем за weekStart, як у Weekly Focus); випадок (b), повернення з Weekly Focus, лишається як є; українські тексти noPlan.withoutTime, noTime.previous, noPlan.previous затверджено без змін. Заголовок \"Planned\" без номера версії і скидання за weekStart відступають від spec.md (Table: Planned (v‹n›); Route → What happens to the choice; Open points) — записати як відступи за рішенням власника; тест AC-1 на заголовки з номером версії змінити відповідно." }
---

# US-07-02-web — Tests

Paths are under `apps/web/`; `an/` = `src/features/analytics/`, `dg/` = `an/components/dashboard-gate/`,
`ui/` = `src/components/ui/`. AC numbers are those of `spec.md`; a moved file keeps its test names.

## Feedback addressed

| Owner's comment | Change |
| --- | --- |
| Second column head without the version number | `dg/comparison-table.spec.tsx`: the four headers now expect "Planned" / "Заплановано". `dg/dashboard-sections.spec.tsx`: the three checks of the number in the head are removed, because the head no longer depends on the version; rows, Planned values and pills still prove the switch |
| `spec-review.md` F5, option (a) | `dg/dashboard-sections.spec.tsx`: new case "returns to Current when a re-read brings a new week (AC-3)". The existing case "keeps Original over a re-read…" stays: the same week keeps the choice |
| F5, case (b): return from Weekly Focus | stays as it is; no test |
| Total row: `align-middle` instead of `align-top` | styling only, no automated test (no class-name assertions, AGENTS.md §5.2) |
| The three Ukrainian texts are approved | no change; `app-shell-messages.spec.ts` already expects them |

### Deviations from `spec.md` v2, by the owner's decision

For these points the tests follow the owner's decision of 2026-12-23T16:26:47Z, not the spec; this is not a `test_gap`.

| Spec | Now |
| --- | --- |
| Table → Columns "Planned (v‹n›)"; AC-3 "the Planned column and its number"; Tests rows "AC-1: rows" and "AC-3: choice" (column number) | the head is "Planned" / "Заплановано" for either version; the pills keep their numbers |
| Route → What happens to the choice; Open points, F5 (also `plan.md` → Impact, F5) | a re-read that brings another `weekStart` returns to Current, also with the same period |

### For IMPLEMENTATION

- Head: Dashboard table only. Weekly Focus → Comparison keeps "Planned (v2)", `focus.comparison.plannedColumn` and
  its specs. Both locales already have the text as `focus.plan.form.planned`; a new key under `dashboard` would
  break the exact object in `app-shell-messages.spec.ts`.
- Total row in `dg/comparison-table.tsx`: `<tr className="bg-muted align-middle">`.
- New week: key the sections by `weekStart`, as `comparison-body.tsx` of Weekly Focus does.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| 1, 2, 4 | dg/comparison-table.spec.tsx | "ComparisonTable rows", "… Unplanned Attention and Total", "… without tracked time" (32) | component, update |
| 3, 4 | dg/dashboard-sections.spec.tsx | "DashboardSections version choice" (6), through `DashboardGate` | component, update |
| 1, 5, 7 | dg/index.spec.tsx | moved `summary-gate` cases; "section order", "without a plan", "failed read shows one error block" (27) | component, update |
| 7 | dg/dashboard-load-error.spec.tsx | moved (4) | component, update |
| 7 | an/components/dashboard-fallback/index.spec.tsx | moved from `summary-fallback`: three cards, then the section skeleton (2) | component, update |
| 6 | an/components/plan-link-gate/index.spec.tsx | "PlanLinkGate" (6) | component |
| 6, 7 | src/app/[locale]/(protected)/dashboard/page.spec.tsx | gates renamed; "puts the plan link in the header actions…" | component, update |
| 1 | an/utils/deviation-tone.spec.ts | "deviationTone" (10) | unit |
| 1 | src/features/i18n/utils/format-number.spec.ts | "formatPercentagePoints" (8) | unit, update |
| 1–6 | src/features/i18n/utils/app-shell-messages.spec.ts | expects `viewPlan` and `comparison` | unit, update |
| 1 | src/styles/theme.spec.ts | `info`, `warning-text` on `card`, `muted` (4) | unit, update |
| 5 | ui/pill-button/index.spec.tsx | "is natively disabled when asked…" | component, update |
| 1, 3, 4 | src/lib/api/get-dashboard.spec.ts | both versions mapped, listed fields only, new refusals (16 new or changed) | unit, update |
| 2 | ui/rounding-info/{index,use-tap-tooltip}.spec.tsx | moved (14) | component, unit, update |
| 1 | ui/{goal-state-badge,needs-review-badge,plan-goal-cell}/index.spec.tsx | moved (10) | component, update |
| 1, 3 | src/hooks/use-compared-version.spec.tsx; src/lib/utils/{plan-goal-state,planned-total-of}.spec.ts | moved (17) | unit, update |
| 3 | e2e/dashboard.browser-spec.ts | "Original stays chosen over a re-read…", "a change of the period returns to the Current Plan" | browser |
| 1, 6 | e2e/dashboard.browser-spec.ts | "keyboard path through the plan link, the pills and the table" | browser |
| 1, 2, 5 | e2e/no-horizontal-scroll.browser-spec.ts | two versions at 320 and 768 px (page scroll and the table inside its card, for both; the rounding bubble inside the viewport); no plan with and without time; `en`, `uk` | browser |

Existing and unchanged, as the matrix names them (all pass): `period-boundary/index.spec.tsx` (AC-3),
`require-dashboard.spec.ts` (AC-6, 7), Weekly Focus `comparison-table.spec.tsx` and
`week-comparison.spec.tsx`, the Dashboard states of the 320 px file.

Setup only: `src/test/fixtures/dashboard-week.ts`, `e2e/dashboard-data.ts`.

## Stubs

None added in this round. All stubs of the first run have been filled by IMPLEMENTATION since.

## Red run

`pnpm --filter @archipelago/web test`: exit 1; 3 failed, 14021 passed. Same failures with each changed file alone.

| Test | Fails at |
| --- | --- |
| `dg/comparison-table.spec.tsx`, "is named by the h2 with its four columns and the description of the week in en (AC-1)" | the headers: expected "Planned", received "Planned (v2)" |
| the same in `uk` | the headers: expected "Заплановано", received "Заплановано (v2)" |
| `dg/dashboard-sections.spec.tsx`, "returns to Current when a re-read brings a new week (AC-3)" | after the re-read, Current Plan v2 `aria-pressed`: expected "true", received "false" |

Other checks: `node scripts/pattern-check.mjs --gate` nothing found; web `lint` 0 errors, 3 warnings in files
this story does not touch; web `typecheck` exit 0. The browser suite was not run again: no browser spec changed
and none reads the column number.

## Green on entry

None in this round: the three new or changed expectations fail.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| 7 | Run `pnpm db:up` and `pnpm dev`; sign in with an account that has a confirmed plan this week. Set the window to 320 px wide. Stop only the api and reload `/en/dashboard`. Repeat on `/uk/dashboard`. Same block as the row of `US-07-01-web/tests.md`. | One Load error (title, text, Try again) in place of cards and comparison; no table, pill or plan link; no horizontal scroll. After the api is back, Try again shows cards and comparison. | A screenshot per locale, before and after |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| e2e/dashboard-data.ts | d49e52eaf5cc10dae3604fb7ece90649d8808541c0c9e76ba052c45bb25d6014 |
| e2e/dashboard.browser-spec.ts | fafe424c087ba2ea2dc4e111aa5da34df54d5f48e057e633364f7a76fdb47f54 |
| e2e/no-horizontal-scroll.browser-spec.ts | cdec26df9100e76c6b9f81130fe66a7f49a1d817802baad0ec456606aa4d45a4 |
| src/app/[locale]/(protected)/dashboard/page.spec.tsx | f7daf97e2e60b25ba9ea1454a54588da2bdf4c16cbb801a22119c4ff0a1d6132 |
| src/components/ui/goal-state-badge/index.spec.tsx | 1936295f330003749cc65324995f0eba0fa52a9ec64c542cb0a82139fa7b6007 |
| src/components/ui/needs-review-badge/index.spec.tsx | 97da0c537400955188f2dd6e05a92019f98be5f40762d8d61e9d481aee05d756 |
| src/components/ui/pill-button/index.spec.tsx | 578d2b98e3a3b43d00beff104fb566d370d1e787df76f1436549c8dd94c24061 |
| src/components/ui/plan-goal-cell/index.spec.tsx | cce96b4c24be65437c7cb9fa0b021227039df8f3320008019af9d0f70218da9c |
| src/components/ui/rounding-info/index.spec.tsx | 776299e6a126783c8d0cf7896f79415f600784a0f21f5cf90ac65669232e843c |
| src/components/ui/rounding-info/use-tap-tooltip.spec.tsx | f319606e1fc6d844ffaa981251ab9fe398a9dcf8af8235746adb73d90c89b08d |
| src/features/analytics/components/dashboard-fallback/index.spec.tsx | 3a8d1b9c25d66235330ffdf78ed25710f89e7035b467331e102b6ac54e4a4ba0 |
| src/features/analytics/components/dashboard-gate/comparison-table.spec.tsx | f1cfa89e3113b774f848287175c3b93cbea93a7682c4b44786acfccd242b28ed |
| src/features/analytics/components/dashboard-gate/dashboard-load-error.spec.tsx | fbf11a446832c6a7142724f97d4c3018376cde4efbf3539ec0232a95754faff9 |
| src/features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx | becf2a614b674170c15bd374a47f8933636913e5a79d17c55529a658a25ecf6a |
| src/features/analytics/components/dashboard-gate/index.spec.tsx | 66b8fa6c13bb96812fc3d08a6a4b7d9ed206762db404a82243061a756d774963 |
| src/features/analytics/components/plan-link-gate/index.spec.tsx | a53aa407f623a9a25ee5789a481904c1361ea79eee1cfbb01825dc88a6d33544 |
| src/features/analytics/utils/deviation-tone.spec.ts | b97758f2778b36953d63d81dd81fd8d9e7b0bacafe52b91303d7f53e3122e4c3 |
| src/features/i18n/utils/app-shell-messages.spec.ts | 44ec1f77389a982ea63ed8f9340724bbb798f69233e2817094c68c62d8ab82d5 |
| src/features/i18n/utils/format-number.spec.ts | 7a62b559dd1cff1f56d364722aa5393ae8f31ba9f959c71a41269a7ab1770185 |
| src/hooks/use-compared-version.spec.tsx | 45f2165b6fed6102e97c293d8cb0306de3b4ad2e889e037fbcb4ec9111768f8f |
| src/lib/api/get-dashboard.spec.ts | 1f8131f95b2705ac7365675a41a18a4036c5e35180b6cde223d413138ab91193 |
| src/lib/utils/plan-goal-state.spec.ts | ff5bade420090014b73d3c9e2411757cc914b84885febf9f00a3a4bd473d5bcc |
| src/lib/utils/planned-total-of.spec.ts | 0cd26f2f5ece0f1c0c66a0b9544df3b2ad96e31692aa35d412d3761da5623e16 |
| src/styles/theme.spec.ts | 60610c7b8dcc44c49f67512dbc07350fe478cde210aba831740b1b8e2b3f3af9 |
| src/test/fixtures/dashboard-week.ts | bd9af0dbe8e64586ca472deccc759a13831a69153f9031f04efb81371f0d04db |
