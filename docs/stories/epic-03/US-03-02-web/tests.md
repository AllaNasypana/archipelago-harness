---
artifact_type: test_report
story: US-03-02-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T12:26:44Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/spec.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-02-api/spec.md, version: 1 }
---

# US-03-02-web — Tests

Paths are under `apps/web/src/`. Moved specs are new files at the new home; the old spec beside the old code stays until IMPLEMENTATION moves the code and deletes it (`project-page-header.spec.tsx`, `hooks/use-retry-project-load.spec.tsx`, `utils/priority-badge-class.spec.ts` in `features/projects/`).

## Tests

| AC | Test file | Test name (summary) | Level |
| --- | --- | --- | --- |
| 1, 4 | `lib/api/get-goal.spec.ts` | request shape, UI fields only, null deadline/description, bad body (progress 101/-1/1.5, deadline `2026-1-5`, no `project`, bad priority/status), 401x2/403/404/400 `id`, thrown fetch, timeout, no logs | unit |
| 4 | `features/goals/utils/require-goal.spec.ts` | ok, session redirect x3, `notFound` x2, `forbidden`, `null`, code over status | unit |
| 2, 3 | `features/goals/utils/goal-view-state.spec.ts` | `progressHint` and `bannerKind` over status x archived x project.archived x 99/100 | unit |
| 1, 2 | `features/goals/components/goal-status-badge.spec.tsx` | Active success badge; Completed info badge with check icon; en/uk | component |
| 1, 2, 5 | `features/goals/components/goal-progress.spec.tsx` | 0/72/100 text, `<progress>` value/max/`aria-hidden`; at-max hint; no hint at 99, archived, archived Project; locked hint with icon; en/uk | component |
| 3 | `features/goals/components/goal-banner.spec.tsx` | none; info (no link); warning with Project name and link; both; icons hidden; en/uk | component |
| 1-3, 5 | `features/goals/components/goal-details.spec.tsx` | back link, h1 `page-title` with badges, all Details rows, `dl`, muted no description/deadline, long Project name wraps, Progress and Contributions, no button/tab/Activity/Delete, Completed, archived Goal, archived Project, both; en/uk | component |
| 4 | `features/goals/components/goal-load-error.spec.tsx` | h1/h2/text/back link/Try again, retry click, pending busy, no data | component |
| 4 | `features/goals/components/goal-not-found.spec.tsx` | h1/h2/text, only the back link, en/uk | component |
| 4 | `features/goals/components/goal-details-fallback.spec.tsx` | polite loading status, busy skeleton, no heading/control | component |
| 1, 4 | `features/goals/components/goal-details-gate.spec.tsx` | locale and id from params, `GoalDetails` or `GoalLoadError`, propagates redirect | component |
| 1, 4, 5 | `app/[locale]/(protected)/goals/[id]/page.spec.tsx` | tab title en/uk; not async, gate in `Suspense` with fallback | component |
| 4 | `app/[locale]/(protected)/goals/[id]/not-found.spec.tsx` | in-shell Not Found block en/uk | component |
| 3, 5 | `components/ui/banner.spec.tsx` (edit) | `action` after the description in `mt-2`; no wrapper without it; title and text `wrap-anywhere` | component |
| 1 | `components/ui/progress-bar.spec.tsx` | `max=100`, value, `aria-hidden`, class `progress-bar`, no inline style | component |
| 5 | `features/i18n/utils/format-date.spec.ts` | `2026-11-23` en/uk, `2026-01-05`, `2026-12-31`, three process time zones | unit |
| 5 | `features/i18n/utils/format-number.spec.ts` | 0, 72, 100 in en and uk | unit |
| 6 | `features/i18n/utils/intl-scan.spec.ts` | pattern self-check, no hit outside `features/i18n` except `browser-time-zone.ts`, exception still matches, formatters found in `features/i18n` | unit |
| 5, 7 | `features/i18n/utils/messages.spec.ts` (edit) | every `goals.details.*` and `priorityOptions.*` non-empty in en and uk; `projects.form.priorityOptions` gone; placeholders kept | unit |
| 7 | `components/ui/page-header.spec.tsx` (moved) | the `project-page-header` cases unchanged, plus `PAGE_TITLE_ID` is `page-title` on the h1 | component |
| 7 | `hooks/use-retry-load.spec.tsx` (moved) | idle, one `router.refresh` per retry | hook |
| 7 | `lib/utils/priority-badge-class.spec.ts` (moved) | P1/P2/P3 classes | unit |
| 7 | Projects specs (edited, ids/imports only) | `project-details`, `use-project-state`, `project-state-actions` expect `page-title`; `project-table(-fallback)` use `PAGE_TITLE_ID`; `create/edit-project-form`, `projects/page`, `projects/create/page` use `PageHeader`; `project-load-error`, `project-list-error` mock `@/hooks/use-retry-load` | component |
| 5 | **Manual** (below) | 320-1440 px, en/uk, long names, `<progress>` in Chrome and Safari | manual |

### Manual check (AC-5), status `not met`, no hash

Steps (human, at acceptance), with 120-character unbroken Goal and Project names: open `/en|uk/goals/{id}` for each mockup 09 state (Active, Active at 100%, Completed, Archived, Project archived, Goal and Project archived, Loading, Error) at 320, 360, 640, 1024, 1440 px.
Evidence: one screenshot per state at 320 px and one at 1440 px; the result "no horizontal scroll" per width; `<progress>` compared with mockup 09 in Chrome and Safari.

## Stubs

Created only so the tests compile; each throws `not implemented`. IMPLEMENTATION fills or replaces them (the moved ones by `git mv` of the real code).

- `types/priority.ts` (real type, final), `components/ui/page-header.tsx` (also `PAGE_TITLE_ID = 'page-title'`), `components/ui/progress-bar.tsx`, `lib/utils/priority-badge-class.ts`, `hooks/use-retry-load.ts`
- `features/i18n/utils/format-date.ts`, `format-number.ts` (not yet exported from `features/i18n/index.ts`)
- `lib/api/get-goal.ts` (with the final `Goal` type), `features/goals/utils/goal-view-state.ts`, `require-goal.ts`
- `features/goals/components/`: `goal-status-badge`, `goal-progress`, `goal-banner`, `goal-details`, `goal-load-error`, `goal-not-found`, `goal-details-fallback`, `goal-details-gate`; `features/goals/index.ts`
- `app/[locale]/(protected)/goals/[id]/page.tsx`, `not-found.tsx`
- `components/ui/banner.tsx`: only the `action?: ReactNode` prop type was added; it is not rendered yet.

## Red run

`pnpm --filter @archipelago/web exec vitest run` — exit 1; 286 failed, 4160 passed (301 files, 33 failed). `pnpm typecheck` and eslint on every touched file: clean.

- All new Goal specs, `format-date`, `format-number`, `progress-bar`, `use-retry-load`, `priority-badge-class`, `page-header`, goal pages: `Error: not implemented` (stub).
- `banner.spec` (2): no `action` rendered; title and text lack `wrap-anywhere`.
- `messages.spec` (38): `goals.details.*` and top-level `priorityOptions` missing; `projects.form.priorityOptions` still present.
- `intl-scan.spec` (1): `format-date.ts` and `format-number.ts` do not call `Intl` yet (positive control).
- `project-details` (1), `use-project-state` (6), `project-state-actions` (4): the title id is still `project-title`.
- `project-table` (2), `project-table-fallback` (2): table `aria-labelledby` is still `project-title`, not `PAGE_TITLE_ID`.
- `create-project-form` (12), `edit-project-form` (18), `projects/page` (3), `projects/create/page` (3): they use `PageHeader` (stub throws, or the page still renders `ProjectPageHeader`).
- `project-load-error` (2), `project-list-error` (5): the components still call the old retry hook, so the mocked `useRetryLoad` is unused.

## Green on entry

Not a re-entry. Passing on entry, kept as guards: `banner.spec` "no action wrapper without action"; `intl-scan.spec` four cases (the repository already has no `Intl` call outside `features/i18n`, so AC-6 holds today and the scan locks it).

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `src/app/[locale]/(protected)/projects/create/page.spec.tsx` | bf4cc9a602a7512bc147a73222dce5e08a8f991d6ded522cc97de85ebd9622fe |
| `src/app/[locale]/(protected)/projects/page.spec.tsx` | 83c7432765c9428456a044d7982d289591018b78cbf0e8e9dbfcc0cf0dfe008c |
| `src/components/ui/banner.spec.tsx` | 11db6ba7bddd4458d7b8842b6ca4852157c51e1be1fc53f17689bf983ba331d1 |
| `src/features/i18n/utils/messages.spec.ts` | ef25e7313f2779e27061b2681f8e4868cd1e78687414aa486eff15a4f3dadadc |
| `src/features/projects/components/create-project-form.spec.tsx` | 86a25d999b265a72a9b1d5d48c36917ef18903f9f9edf512e2021139b2b5dd83 |
| `src/features/projects/components/edit-project-form.spec.tsx` | fc6554c57685e47335b54ad661d5a81e9beee5e6daf8f9dbc8e9bdcbe42b9bd6 |
| `src/features/projects/components/project-details.spec.tsx` | 15dce4ccdf8bed843a468dc00d470f4bbe049656787549c8a4d74067fdcd8fa5 |
| `src/features/projects/components/project-list-error.spec.tsx` | e34eaf7a929ea0482262241a255203554f1b9f32930f941d018f5fda6362ff18 |
| `src/features/projects/components/project-load-error.spec.tsx` | 7f25bda0c0ce596282c485e1082efb579b048fd2cd46c8b13828e1c91cf6b300 |
| `src/features/projects/components/project-state-actions.spec.tsx` | bb5d1547b619db946cdc09a3195279492445a3aa9eab7ff25b7b38cd504b0144 |
| `src/features/projects/components/project-table-fallback.spec.tsx` | c5dc7be676cccde51c5a670853ae3cc978c032f92e6ed09f7e0d6db3f5812947 |
| `src/features/projects/components/project-table.spec.tsx` | bdb1e6e551e1c4a09501490092de95e4080e9dbd89368494a5408ecfd9fe6eaa |
| `src/features/projects/hooks/use-project-state.spec.tsx` | 2d22be5c8d9798bedf82496e2e435d4cf7d14dd36f9a718bdd8b3fb20359be75 |
| `src/app/[locale]/(protected)/goals/[id]/not-found.spec.tsx` | 5c27599a6167968902a61af169766f3b4aac4365838e420fa0b50d9b5f77c28a |
| `src/app/[locale]/(protected)/goals/[id]/page.spec.tsx` | ce2bde32802fffe19cd79fe46334584b5a1f9ea36dba5bbfcb58e33b35fca532 |
| `src/components/ui/page-header.spec.tsx` | 0b14e1a8a54157eb025e5a42d5b57b1c338b5a8804e87a21203988af400e3f17 |
| `src/components/ui/progress-bar.spec.tsx` | fcb333b306137326ad0c5eec739c2913bdff87a09f8c35671c3eac41abe8bebc |
| `src/features/goals/components/goal-banner.spec.tsx` | f2af963d38a871cfc5ece308d768f4982c525cb2f32d9e326e8e3e9a7093cdd3 |
| `src/features/goals/components/goal-details-fallback.spec.tsx` | 558e3ecd41787ed1239bdc501c843321e1e2bc32f507868d8bc3834bdd6681cb |
| `src/features/goals/components/goal-details-gate.spec.tsx` | c9b432350eea1229add23b17fe42d90091dbd4ae9a40176f92b50891f3643aea |
| `src/features/goals/components/goal-details.spec.tsx` | 9846c5a16e3386aec80bc4f135980de55088572cffc55f2a2350f0ed7ec07b82 |
| `src/features/goals/components/goal-load-error.spec.tsx` | 55dcf6e59cba4bd772bfa12db0a6d2f52dbdc098a68146e2b658878919370663 |
| `src/features/goals/components/goal-not-found.spec.tsx` | e463ab2360353b5cf435db1d0ed12a0b541573805c8867b650ac36d0ff151b38 |
| `src/features/goals/components/goal-progress.spec.tsx` | bc6dbbd2c4dd2b44b2a90bbf3349249ec2d6c916776703b50129f4a49216b477 |
| `src/features/goals/components/goal-status-badge.spec.tsx` | 92741bea08d631526ed97f2573d2fd0a7990c398d89a86b7756dd6911b93b34f |
| `src/features/goals/utils/goal-view-state.spec.ts` | abdceb9b54b8b02f7bcbbc7a0ea229abd5935fa2fa1494abe3f666de2707fb32 |
| `src/features/goals/utils/require-goal.spec.ts` | 3fe91fe8461afc6b55ee25c9ed77268d08cf3cac53ba2413c405c151fb31ba7c |
| `src/features/i18n/utils/format-date.spec.ts` | 4696fda938269b2d3333d816c9740b00af170f852a4c9d619bae5b207a543da2 |
| `src/features/i18n/utils/format-number.spec.ts` | 429a14908b64561bb3ea04097815aeb35335c02d952ab381b18e9c40f1d480e7 |
| `src/features/i18n/utils/intl-scan.spec.ts` | a64031c56b7ce77e11bbb36a7d185286058db25cd8a53fcc6c3b7b7c74d69b4c |
| `src/hooks/use-retry-load.spec.tsx` | 415c7a71de4c2404438ac86fabcb0df5a4c40560eec6faf0d5b07e890757d427 |
| `src/lib/api/get-goal.spec.ts` | ba6790b108af520bdb3f83dbb96127762c9fab29f12db2af5af751672833ed0e |
| `src/lib/utils/priority-badge-class.spec.ts` | 1741f57dc6de67879bbed1df61b28a08b9090bb0d46aec89223a0f8d03449c89 |
