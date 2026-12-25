---
artifact_type: implementation_report
story: US-07-04-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T18:25:14Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-07/US-07-04-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-04-web/plan.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-04-web/tests.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-03-web/spec.md, version: 3 }
---

# US-07-04-web — Implementation

## Changes

Paths under `apps/web/src/features/contributions/`.

| File | Change | AC |
| --- | --- | --- |
| `constants.ts` | name and value of the `dialog=add` parameter | 1, 3 |
| `utils/add-contribution-href.ts` | `addContributionHref(locale)`, replaces the stub | 1 |
| `schemas/add-contribution-link-schema.ts` | Zod schema with `.catch(undefined)`, replaces the stub | 3 |
| `hooks/use-add-contribution-link.ts` (new) | opens the dialog when the value is valid and a Goal exists; removes the parameter in every case | 1, 2, 3 |
| `hooks/use-add-contribution-dialog.ts` (new) | dialog state that closes when the owner is hidden | 4 |
| `hooks/use-add-contribution-state.ts` (new) | dialog state and saved entry for the list owner | 4 |
| `components/contribution-form-gate/add-contribution-dialog.tsx` | calls the link hook | 1, 2, 3 |
| `components/add-contribution/index.tsx` | passes the closing state to `FormDialog`; doc comment | 4 |
| `components/goal-contributions/goal-add-contribution.tsx` | the same for Goal Details | 4 |
| `index.ts` | exports `addContributionHref` for the Dashboard stories | 1 |

Both stubs of `tests.md` are removed. No route, BFF call, string, style, markup or dependency is added.

## Deviations from the plan

None.

## Green run

All after the last edit, against the already running `pnpm dev` and database.

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 762 files, 14074 tests passed; lint 0 errors, 3 warnings in untouched files |
| `pnpm --filter @archipelago/web test:int` | 22 files, 379 tests passed |
| `pnpm --filter @archipelago/web test:browser` (Chromium, Firefox, WebKit) | 120 passed |
| `pnpm turbo run build --filter=@archipelago/web` | 3 tasks successful |
| `node scripts/pattern-check.mjs` and `--gate` | 0 lines to fix |

The two risks of the plan did not occur: "by address" (effect during hydration) and "page visited
before" (page revealed by Activity) pass in all three browsers.

## Test repairs

None. The test file hashes equal those of `tests.md`.

## Notes for review

- `hooks/use-add-contribution-link.ts` passes `null`, not `window.history.state`, to
  `replaceState`: the departure from web pattern 13 that spec → Design → Opening names.
- `useEffectEvent` in `use-add-contribution-dialog.ts` keeps `close` out of the layout effect's
  dependencies, so the cleanup runs on hide or unmount only (plan D1).
- For acceptance (spec → Open points): the wording of web pattern 13 and the `contributions` web row
  of the module map. Neither is changed here.
