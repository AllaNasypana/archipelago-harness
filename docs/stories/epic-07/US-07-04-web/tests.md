---
artifact_type: test_report
story: US-07-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:16:19Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
---

# US-07-04-web — Tests

## Tests

Paths under `apps/web/`; `C/` is `src/features/contributions/`. "Link spec" is
`e2e/add-contribution-link.browser-spec.ts`; "ACD spec" is
`C/components/contribution-form-gate/add-contribution-dialog.spec.tsx`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `C/utils/add-contribution-href.spec.ts` | keeps the %s prefix and asks for the Add Contribution dialog (en, uk) | unit |
| AC-1, AC-3 | `C/schemas/add-contribution-link-schema.spec.ts` | accepts the value…; gives no value for %s (another value, another case, empty, repeated key, none) | unit |
| AC-1 | ACD spec | opens the empty form with the focus on Project, removes the parameter, and opens again on the next use | component |
| AC-1 | ACD spec | leaves the dialog open in Strict Mode… | component |
| AC-1 | ACD spec | keeps the parameter while the slot waits, then opens the dialog and removes it | component |
| AC-2 | ACD spec | gives the focus to the page title after a link opening, also after an earlier use of the button | component |
| AC-2 | ACD spec | opens nothing and rewrites nothing once a filter change dropped the parameter; a new use opens | component |
| AC-3 | ACD spec | opens nothing for %s, removes only the parameter and leaves the focus (unknown value, no Goal, failed read) | component |
| AC-4 | `C/components/add-contribution/index.spec.tsx` | closes an unchanged dialog when the page is hidden; the button opens it again | component, update (new case) |
| AC-4 | `C/components/goal-contributions/goal-add-contribution.spec.tsx` | the same name, Goal Details owner | component |
| AC-1, AC-2 | Link spec | the link followed inside the application opens the dialog once (with Tab, re-read, Back, Forward, reload) | browser |
| AC-1, AC-2 | Link spec | the opened address of the link opens the dialog once | browser |
| AC-1 | Link spec | the link opens the dialog on a page visited before without a Goal | browser |
| AC-2 | Link spec | a save from the link opening keeps the filter and the saved line | browser |
| AC-3 | Link spec | %s leaves the filtered list without a dialog (unknown value, no Goal) | browser |
| AC-4 | Link spec | an unchanged dialog opened by the link is closed after Back and Forward | browser |
| AC-4 | Link spec | an unchanged dialog opened by the button is closed after Back and Forward | browser |
| AC-4 | Link spec | a changed dialog opened by the link asks before Back and stays closed after Discard | browser |
| AC-1 (NFR-006) | `e2e/no-horizontal-scroll.browser-spec.ts` | Add Contribution opened by the link has no horizontal scroll at 320 px (en, uk) | browser, update (new cases) |
| setup | `C/components/add-contribution/index.spec.tsx`, `C/components/contribution-form/index.spec.tsx`, `C/hooks/use-contribution-form.spec.tsx`, `C/hooks/use-contribution-form-saved.spec.tsx` | `next/navigation` mock gets `useSearchParams`; no expectation changed (plan → Impact) | component, update |

The plan's "existing" rows (closing, Saving, Failed save, Back with a changed form, session ended,
no cookie) are delivered tests, not changed here.

## Stubs

| File | Stub |
| --- | --- |
| `C/utils/add-contribution-href.ts` | `addContributionHref(locale)` throws `not implemented` |
| `C/schemas/add-contribution-link-schema.ts` | `addContributionLinkSchema` throws `not implemented` on parse |

## Red run

`pnpm --filter @archipelago/web test` (from `apps/web`: `pnpm test`): exit 1, 18 failed, 14056
passed. The 18 are the new cases:

| Failing tests | Fails at |
| --- | --- |
| href, `en` and `uk` (2) | stub: `not implemented: en` / `uk` |
| schema, all 6 | stub: `not implemented` |
| ACD spec: first, Strict Mode, focus, both suspended-slot cases (5) | no dialog "Add Contribution" |
| ACD spec: the 3 "opens nothing" cases | address: `dialog` still in the query |
| both "page is hidden" cases (2) | the dialog is still open after hide and show (expected `null`) |

`pnpm test:browser add-contribution-link`: exit 1, all 27 (9 tests, 3 browsers) fail:

| Failing tests | Fails at |
| --- | --- |
| by navigation, by address, visited before, saved, unchanged by link, changed | the dialog is not visible after the link |
| unknown value, no Goal | URL still holds `dialog=…` |
| unchanged by the button | after Forward the dialog is open again (`toHaveCount(0)`) |

`pnpm test:browser no-horizontal-scroll -g "opened by the link"`: exit 1, 6 failed, the dialog is
not visible.

## Notes

- Browser baseline (plan → Checks): WebKit, `dashboard`, `no-horizontal-scroll`,
  `offline-actions` without the new cases: 29 passed. Clicks were not refused.
- The browser steps behind the first failing line were probed with a temporary spec (deleted) on the
  delivered button opening, 3 browsers: locators, Tab loop, re-read by `focus`, saved line, leave
  and return all passed. The link opening itself is unobserved until the code exists.
- `reread()` in the Link spec waits 1 s after the re-read's answer, so the router has applied it
  before anything is asserted.
- "No parameter" alone passes without the code, so its case ends with a new use of the link, which
  is what fails now.
- `pnpm --filter @archipelago/web typecheck` and `node scripts/pattern-check.mjs --gate` pass; lint:
  0 errors, 3 warnings in files this story does not touch.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/e2e/no-horizontal-scroll.browser-spec.ts` | `da9f8f669bf2f1584f6a1294dbeab7f61d961632f70ff330fb57f7e39e56ef70` |
| `apps/web/src/features/contributions/components/add-contribution/index.spec.tsx` | `876a46a1a7da5be1e96452c84352cbf535c0410101733cfd70ed9973a6004dc2` |
| `apps/web/src/features/contributions/components/contribution-form/index.spec.tsx` | `209430a5054d7118049cbc705e0087b67db6c56c13a1f34351dedb61a788d27f` |
| `apps/web/src/features/contributions/hooks/use-contribution-form-saved.spec.tsx` | `85141bb3245284cd63b42ea94a854810e49cdba0ea3e00855f872cfd56d83c98` |
| `apps/web/src/features/contributions/hooks/use-contribution-form.spec.tsx` | `451412b844fdede7f8040ca91a41f24cdcadfa1cb232d6788492feb98a7b0fc8` |
| `apps/web/e2e/add-contribution-link.browser-spec.ts` | `05ef9948f6817ea2b43d60a31959524f9549017d237994c465724713f71f0554` |
| `apps/web/src/features/contributions/components/contribution-form-gate/add-contribution-dialog.spec.tsx` | `f9338d4a7eeb6d78afc975ac61db2b2f4d31a6377e5150f1e653cc30318e838c` |
| `apps/web/src/features/contributions/components/goal-contributions/goal-add-contribution.spec.tsx` | `899e3dbbdafe670bd823c783d9f7f0c5b45fbba193aa42112bb2b71ac558e722` |
| `apps/web/src/features/contributions/schemas/add-contribution-link-schema.spec.ts` | `9e4682c5d01f51104d0bf99e663f10d59ee327dbcae1ef4d46702509d74e9717` |
| `apps/web/src/features/contributions/utils/add-contribution-href.spec.ts` | `60415adddaf3f827b90667e6eb1d5f5f21d93bd4390ddd31339c9c00e0544e48` |
