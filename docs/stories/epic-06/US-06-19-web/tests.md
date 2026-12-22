---
artifact_type: test_report
story: US-06-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-16T14:37:40Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-19-web/spec.md, version: 4 }
  - { path: docs/stories/epic-06/US-06-19-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-18-api/spec.md, version: 1 }
---

# US-06-19-web — Tests

Paths are under `apps/web/src/`; `f/` = `features/focus/`. Names carry their AC. Texts are literal
(`en`/`uk`), because the `focus.page.*` keys do not exist yet. One difference from the spec: the
focus spec sits at `f/hooks/use-week-focus.spec.tsx` (plan matrix), not under `week-control/`.

## Tests

| AC | Test file | Cases | Level |
| --- | --- | --- | --- |
| AC-2, AC-6 | `f/schemas/weekly-focus-query-schema.spec.ts` | week absent / shape / not-date / repeated; tab each, unknown, repeated, absent | unit |
| AC-3, AC-6 | `f/utils/weekly-focus-href.spec.ts` | with/without week, `plan` drops `tab`, locale prefix | unit |
| AC-3 | `f/utils/week-step-hrefs.spec.ts` | past/current/future, last plannable, beyond, `null` neighbours, tab kept | unit |
| AC-5 | `f/utils/week-badge-kind.spec.ts` | five kinds | unit |
| AC-1, AC-2, AC-7 | `f/utils/require-week-view.spec.ts` | every table row: `undefined`, date, `null`, `9999-12-21`, `9999-12-27`, loop guard, session end, Load error, one read per args | unit |
| AC-7 | `f/utils/pending-week-focus.spec.ts` | take once, replace, other kind keeps the mark | unit |
| AC-1, AC-2, AC-7 | `lib/api/get-week-planning-state.spec.ts` | URL/headers/timeout, `timeZone` dropped, `null` kept, bad shapes, `400` (`calendar_date`, `monday`), `401`, 5xx, abort, no log | unit |
| AC-3, AC-4 | `f/components/week-control/index.spec.tsx` | hrefs per tab, Next/Previous `aria-disabled` + limit description, current-week link, range name, calendar day / shown-week day / This week pushes, dimmed days, beyond week month | component |
| AC-7 | `f/hooks/use-week-focus.spec.tsx` | focus after Previous / Next / range / current / tab; to the title; to Load error; marks; mount; no mark; modified click; selected tab | component |
| AC-4 | `ui/dp/index.spec.tsx` (update) | week mode: names, month, focus, week filled, today, icon order + `hidden xs:block`, dimmed and skipped days, beyond week + Next month limit, footer `choose` | component |
| AC-5 | `f/components/week-badge-gate/index.spec.tsx` | five kinds `en`/`uk`, tones, lock only when finalized, `null` | component |
| AC-5 | `f/components/week-banner-gate/index.spec.tsx` | past / finalized `en`/`uk`, none for current, future, beyond, `null` | component |
| AC-3, AC-7 | `f/components/week-control-gate/index.spec.tsx` | renders `WeekControl` with view + tab; nothing on `null` | component |
| AC-5, AC-6, AC-7 | `f/components/week-tab-gate/index.spec.tsx` | heading per tab `en`/`uk`, beyond block only on Plan with its link, Load error inside the card | component |
| AC-6 | `f/components/week-tabs/index.spec.tsx` | `nav` name, `aria-current`, unknown/repeated tab → Plan, hrefs keep `week`, no tablist | component |
| AC-7 | `f/components/week-load-error/index.spec.tsx` | texts `en`/`uk`, Try again, busy while pending | component |
| AC-7 | `f/components/week-tab-fallback/index.spec.tsx`, `week-control-fallback/index.spec.tsx`, `week-tabs-fallback/index.spec.tsx` | busy card + status, three skeletons, plain tab names | component |
| AC-7 | `app/[locale]/(protected)/weekly-focus/page.spec.tsx` | metadata `en`/`uk`; static title, subtitle, tabs; fallbacks while gates suspend | component |
| all | `components/component-folders.spec.ts` (update) | `GUARDED_ROOTS` adds `features/focus/components` | unit |

AC-1 (range button and badge name the week) is covered by the control, badge-gate and
`require-week-view` rows; refresh and Back are deferred below.

## Stubs

Each throws `not implemented` (a stub file has an eslint-disable line). IMPLEMENTATION replaces them.

- `lib/api/get-week-planning-state.ts` (with `PlanningState`); `f/schemas/weekly-focus-query-schema.ts`
  (a throwing `z.custom`); `f/utils/{weekly-focus-href,week-badge-kind,week-step-hrefs,pending-week-focus,require-week-view}.ts`;
  `f/hooks/{use-week-focus,use-week-calendar}.ts`.
- Components: `f/components/{week-badge-gate,week-banner-gate,week-control,week-control-gate,week-control-fallback,week-tabs,week-tabs-fallback,week-tab-gate,week-load-error,week-tab-fallback}/index.tsx`;
  `f/index.ts` (exports the gates, fallbacks and `WeekTabs`). Not stubbed: `week-step-link.tsx`.
- `app/[locale]/(protected)/weekly-focus/page.tsx` (`generateMetadata`, default page).
- `ui/dp/index.tsx`: optional `week` and `footer` types only, not read.
- Real content, not stubs: `f/types.ts`, `f/constants.ts`, `test/fixtures/week-view.ts` (plan #30).
- Not added (IMPLEMENTATION): messages `focus.page.*`, `.tab-link`, `use-week-calendar` spec (covered by the control spec).

## Red run

`pnpm --filter @archipelago/web test` (vitest, whole package): exit 1; 11307 tests, 243 failed, 11064 passed.
Every failure is in a file of this story; no other test file fails. `typecheck` exit 0; `lint` 0 errors,
no warning on a story file (3 old warnings elsewhere); `pattern-check --gate` 0 lines.

| File | Failing | Where it fails |
| --- | --- | --- |
| `get-week-planning-state.spec.ts` | 41 | stub call |
| `ui/dp/index.spec.tsx` | 14 | the trigger has no week name: `Unable to find ... name /^(Choose a week\|Вибір тижня):/` |
| `use-week-focus.spec.tsx` | 17 | stub call (`takeWeekFocus` in `beforeEach`) |
| `weekly-focus-query-schema` 23, `pending-week-focus` 8, `week-badge-kind` 5, `week-step-hrefs` 11, `weekly-focus-href` 8 | 55 | stub call |
| `require-week-view.spec.ts` | 23 | stub call (`rejects.toThrow('NEXT_REDIRECT')` got `not implemented`, or the call) |
| `page.spec.tsx` | 5 | stub call |
| `week-control` 30, `week-tabs` 16, `week-tab-gate` 13, `week-badge-gate` 9, `week-banner-gate` 8, `week-load-error` 5, `week-control-gate` 2, three fallbacks 5 | 88 | stub call (gate or component) |

The focus and control specs reach the stubs before their assertions; their logic (blur, rerender,
`document.activeElement`) is checked only by reading, so IMPLEMENTATION may need a technical repair.

## Green on entry

- `ui/dp/index.spec.tsx` → "keeps the plain names of the date field without a week (AC-4)": a guard
  that existing date fields stay unchanged; the 77 earlier cases stay green.
- `component-folders.spec.ts`: the new root has no flat `.tsx`, so it is a structural guard that is
  green by construction; no failure is contrived.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-1, AC-6 | Open `/en/weekly-focus`. Press Previous twice, open a tab, press browser Back three times, Forward once, refresh | URL, range button, badge and tab agree at each step; Back / Forward move no focus | per step: URL, range text, badge, tab |
| AC-2 | Open `/en/weekly-focus?week=<a Wednesday>&tab=history`, then press Back | URL shows the Monday of that week, History tab selected; Back leaves the page | URL before and after |
| AC-4 | Keyboard: open the calendar from the range button, arrows to a dimmed week, Esc, choose a day | dimmed days unreachable; focus back on the range button; focus ring visible | observation |
| AC-7 | Keyboard: Next to the last plannable week, Previous, a tab, a calendar Wednesday, Go to the current week | during: frame, tabs or their fallback, skeletons; focus on the control used while shown, else the document. After: title, Previous, selected tab, range button, title | per step: view and `document.activeElement` during and after |
| AC-3..AC-6 | 320 and 360 px, `en` and `uk`; current, finalized and beyond weeks | no page scroll; control stacks; range icon hidden at 320, shown at 360 | screenshot |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/components/component-folders.spec.ts` | `24f9b4357ca2cb1a2518908e1cdb8afacd24fdb3657d851ffdcf992d56753a61` |
| `src/components/ui/date-picker/index.spec.tsx` | `6c58804fcbe38e8dc24fd70f539bb5641c9bd4363060a304f57ff0c087482637` |
| `src/app/[locale]/(protected)/weekly-focus/page.spec.tsx` | `5ef00665c58fe3fe5c8456fe53413ca3e285955ebcbea3f1fb05dab39cdf12f7` |
| `src/features/focus/components/week-badge-gate/index.spec.tsx` | `20622d4bacb95dabe55a367c3901f340a9ef724d3c187dc50554e0160018416a` |
| `src/features/focus/components/week-banner-gate/index.spec.tsx` | `aa5c1afa4fc59a056fb0c4c36dc424ad1c8b00d4c8ee7d99b8585ee452d4bf81` |
| `src/features/focus/components/week-control-fallback/index.spec.tsx` | `93af42f8a79f50b6ae07a948fc7b5d1f2ab69799f50982a26189db81ee99f4ea` |
| `src/features/focus/components/week-control-gate/index.spec.tsx` | `a7d07c6391a046a2795ba9521f9aeca534daf1bfd141356dfc9ce7d67c7d9864` |
| `src/features/focus/components/week-control/index.spec.tsx` | `b5634d6c250785fd4757d592471bfbe1fbc7a41f74527d51518e2e59066dbf07` |
| `src/features/focus/components/week-load-error/index.spec.tsx` | `338af54dbbb558d2ede5343920bad07817ce157f43a483eec6ab888f97cc7f6d` |
| `src/features/focus/components/week-tab-fallback/index.spec.tsx` | `e4fcc464ab3edc4a0bea067aafb29391e97882d2ac1e9ec69b8d507525fcaf40` |
| `src/features/focus/components/week-tab-gate/index.spec.tsx` | `424149a5f4136f04b5a38a21af7954b1a1b5c193ce3adab7b8d3e01b08b8b90c` |
| `src/features/focus/components/week-tabs-fallback/index.spec.tsx` | `7a5ce1ccb48491ca0f77fe83b474b944e9e88e5058e867ab85d67c4c2e14ab2d` |
| `src/features/focus/components/week-tabs/index.spec.tsx` | `377b15af8eaddfde4464db45171bb33b633bb1e013642a959511ff61cd72f445` |
| `src/features/focus/hooks/use-week-focus.spec.tsx` | `a9e5afc1366e1ccdbf1fbe8a308f7ce4147648397cd03c4b4ff1ec320f05ffe3` |
| `src/features/focus/schemas/weekly-focus-query-schema.spec.ts` | `01c7666a2051f98a6fca670f5a5bc1e0ea587c87e52fb83c22b29142660b5d2e` |
| `src/features/focus/utils/pending-week-focus.spec.ts` | `798c92495bcddce0dd6fae4ccb665ed6ae23c7b66ea88f5c425bb9a6a611b0c0` |
| `src/features/focus/utils/require-week-view.spec.ts` | `71e93e7269f959fa9e429cf2351995edebcbe5c2331a7ee8bc9cbb3d9196a568` |
| `src/features/focus/utils/week-badge-kind.spec.ts` | `12a9192a36fe69dec573160bbe12d8b2e65974f6641b7b25560f9a7d6e6136b4` |
| `src/features/focus/utils/week-step-hrefs.spec.ts` | `c3ad4c7a2f2424f5e73cc328975a96c173ca94d13ee092279220193d1e054336` |
| `src/features/focus/utils/weekly-focus-href.spec.ts` | `8046cb5634f229f0869aa11aded232b1e6b66ffcc21baf983a5e4ca95147f1c7` |
| `src/lib/api/get-week-planning-state.spec.ts` | `d056026bca7188fd94312c0f0de9a9fb4045cdbffd591e31270ac2cedd7246da` |
| `src/test/fixtures/week-view.ts` | `d05bc834c4b68b89ba8eafa1506dffaaf4b269f10cf91588810d02c4d78f3ec5` |
