---
artifact_type: test_report
story: US-07-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T22:57:53Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
---

# US-07-08-web — Tests

Paths under `apps/web/src/` (`e2e/` under `apps/web/`); `an/` = `features/analytics/`.

## Tests

| AC | Test file | Test name (`describe` or case) | Level |
| --- | --- | --- | --- |
| 2, 3 | `an/utils/week-snapshot.spec.ts` | weekSnapshot | unit |
| 2–5 | `an/utils/dashboard-read-store.spec.ts` | the line and the saves (with the Strict Mode release) | unit |
| 5, 6 | same | values on screen | unit |
| 1, 4 | same | the outdated read (restored, used up, dated by a save) | unit |
| 1 | `an/hooks/use-dashboard-read.spec.tsx` | the re-read of an outdated read | unit (hook) |
| 2, 4 | `an/components/updated-notice/index.spec.tsx` | the line; the end of the line; in Strict Mode | component |
| 5 | `an/components/dashboard-gate/dashboard-rereads.spec.tsx` | the body after a save whose read fails | component |
| 6 | same | the body on a failed background re-read | component |
| 5, 6 | same | only the next-step read fails; only the eligible Goals fail | component |
| 6 | `an/components/{week-range,plan-link,past-week-badge}-gate/index.spec.tsx` | {gate} on a failed re-read | component |
| 6 | same three files | "shows nothing on a failed read", "renders nothing …" | component, update |
| 6 | `an/components/dashboard-gate/dashboard-sections.spec.tsx` | keeps the table and Original over a failed re-read and a later success | component, update |
| 2 | `features/i18n/utils/app-shell-messages.spec.ts` | has the spec texts in en, uk | unit, update |
| 2 | `app/[locale]/(protected)/dashboard/page.spec.tsx` | draws the Updated region after the pills and before the body | component, update |
| 1, 2 | `features/contributions/hooks/use-contribution-form.spec.tsx` | the save signal of the Dashboard | unit (hook), update |
| 1, 2 | `features/contributions/hooks/use-edit-contribution-form.spec.tsx` | the save signal (with `deleted`) | unit (hook), update |
| 1, 2 | `features/contributions/hooks/use-delete-contribution.spec.tsx` | the save signal of the Delete owner (with Activity) | unit (hook), update |
| 1, 2 | `features/focus/hooks/use-plan-form.spec.tsx` | the save signal (Confirm and Save Changes) | unit (hook), update |
| 1, 2 | `features/goals/hooks/use-update-progress-form.spec.tsx` | the save signal | unit (hook), update |
| 1, 2 | `e2e/dashboard-updated.browser-spec.ts` | sidebar link; Back | browser |
| 1, 4 | same | an older entry reached by Back, no second line | browser |
| 3 | same | no line after a save made elsewhere, or after a reload | browser |
| 2 | same | 320 px, en and uk | browser |

## Stubs

Each export throws `not implemented`; IMPLEMENTATION fills them. Nothing wires them into a page,
gate or hook.

| File | Exports |
| --- | --- |
| `lib/utils/dashboard-save-store.ts` | the four functions of plan #3 |
| `an/utils/dashboard-read-store.ts` | the seven functions of plan #4 |
| `an/utils/week-snapshot.ts` | `weekSnapshot` |
| `an/hooks/use-dashboard-read.ts` | `useDashboardRead` |
| `an/components/dashboard-gate/dashboard-read-reporter.tsx` | `DashboardReadReporter` |
| `an/components/updated-notice/index.tsx` | `UpdatedNotice` |

Also changed: `an/types.ts` (`DashboardRead`, final) and `an/index.ts` (export of `UpdatedNotice`).

## Red run

`pnpm --filter @archipelago/web test`: exit 1; 115 failed, 14201 passed (16 files failed). Every
failure is a case of this story.

| File | Failed | Where it fails |
| --- | --- | --- |
| `week-snapshot`, `dashboard-read-store`, `use-dashboard-read` specs | 19, 29, 5 | stub call |
| `updated-notice/index`, `dashboard-rereads` specs | 10, 11 | stub call (a stub component or store) |
| the three gate specs, "on a failed re-read" | 4, 5, 5 | stub call `showDashboardRead` |
| five mutation hook specs, "save signal" | contribution 3, edit 4, delete 4, plan 8, progress 4 | stub call `getDashboardSaves` |
| `dashboard-sections.spec` | 1 | after the failed re-read: the table "Attention Comparison" is not found |
| `app-shell-messages.spec` | 2 | `dashboard` lacks `updated` (en, uk) |
| `dashboard/page.spec` | 1 | `UpdatedNotice` expected 1 time, found 0 |

`pnpm exec playwright test dashboard-updated` against the running `pnpm dev`: 18 failed of 18 (6
cases in Chromium, Firefox, WebKit).

| Case | Where it fails |
| --- | --- |
| Back; 320 px `en`, `uk` | Tracked Time expected `1 h` / `1 год`, received `0 min` / `0 хв` (the stale value, AC-1) |
| sidebar link; older entry; no line elsewhere | at the first line locator: `dashboard.updated` is missing from the messages (`TypeError … 'title'`) |

`tsc --noEmit` reports two errors, both `dashboard.updated` in the browser spec; they end with plan
#13. Web lint: 0 errors, no warning in a file of this story. `pattern-check --gate`: nothing found.

**Expectations checked against throwaway code.** Before the red run, temporary implementations were
written, then removed (stubs and production files restored): the vitest run over `features/analytics`,
the three mutation hook areas, the dashboard page and `features/i18n` passed (1416 tests), and the
browser spec passed 18 of 18.

## Green on entry

Three updated expectations cannot be red: "shows nothing on a failed read" (week range), "renders
nothing without a plan / on a failed read" (plan link) and "renders nothing for …" (past badge, three
cases). They move from the gate returning `null` to an empty render (plan matrix, `update`), which
holds before and after. The new "on a failed re-read" cases of the same files are red.

## Notes for IMPLEMENTATION

- Component and browser specs expect the line as `Updated.`, a space, then the text, as
  `dashboard.js` → `updatedNotice` draws it; the `role="status"` region holds nothing else.
- The notice stands before the body in the component specs, as the page draws it.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `app/[locale]/(protected)/dashboard/page.spec.tsx` | `68d8f5a75d73a03d285563dd45000cd7317ee8e535a64e5b6250b52f52f32b55` |
| `features/analytics/components/dashboard-gate/dashboard-sections.spec.tsx` | `76ce4891cb5a6bb331807e24de5f34394f522c387f3b6ca782da6368bca5a8b6` |
| `features/analytics/components/past-week-badge-gate/index.spec.tsx` | `151769d5ea71c1fccc432257ae9e1d3f6a3e577835de3eb69ef2634031a3ed3c` |
| `features/analytics/components/plan-link-gate/index.spec.tsx` | `da6ce7681fd7a2994571097f1530c52458481da2cc853dcf4957df4a310963f0` |
| `features/analytics/components/week-range-gate/index.spec.tsx` | `c5699bf52f4c3206d45f14881713c52035381b911a26310ecd8fd351a4902849` |
| `features/contributions/hooks/use-contribution-form.spec.tsx` | `925afad729df560df801c14ebde59150b2793f297e06f0cf36567fcb9fae8443` |
| `features/contributions/hooks/use-delete-contribution.spec.tsx` | `f62a7ea4e988b2ad27291376723fe6adf4c44abe6a78f7d105e44400fe3017d7` |
| `features/contributions/hooks/use-edit-contribution-form.spec.tsx` | `5a4032e228a90c9eff805308527ce229380c1887b38b4ec56303374d4183742a` |
| `features/focus/hooks/use-plan-form.spec.tsx` | `149f319870c03d5704e6f92269a9fff0cff9ef70222bfcd5df823829efaaba2e` |
| `features/goals/hooks/use-update-progress-form.spec.tsx` | `161c3e8d6e87b057a8ed6941807d1b2887bfc347c91a3fc4aa7a49fb1209d46f` |
| `features/i18n/utils/app-shell-messages.spec.ts` | `04df839eff7aaf28b6ea2a8d41e18c59bc115c37c41506f9a1c7c706c1b716da` |
| `e2e/dashboard-updated.browser-spec.ts` | `3a5f8fd074f99c2fe6e56e7ed53b0a1a504faef15e67d10acd64491b3c95b104` |
| `features/analytics/components/dashboard-gate/dashboard-rereads.spec.tsx` | `5ce9910fc54891aca4027954fb9cc63cf30ba44318dacd9287ebd21e238d91a1` |
| `features/analytics/components/updated-notice/index.spec.tsx` | `5b66b18eee972ff4ddbbd4c3b2835284a2b980b9b73c13b0f0a2f4193a66ebcb` |
| `features/analytics/hooks/use-dashboard-read.spec.tsx` | `c2df66185277feec8afdd2754fbc228509e8a2c1663c11826f0d5644aae8bea2` |
| `features/analytics/utils/dashboard-read-store.spec.ts` | `4c916198fcca0b556d20e942840df4ac1790acbd7617c2f05c5390f59a409add` |
| `features/analytics/utils/week-snapshot.spec.ts` | `a04f1760feaca4f6d9ea2ed37b37663a23535e520becd3b2217404e4743e449e` |
