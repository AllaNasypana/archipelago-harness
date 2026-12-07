---
artifact_type: implementation_report
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T21:05:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/tests.md, version: 1 }
---

# US-00-20-web — Implementation

## Changes

Paths under `apps/web/src/features/i18n/`.

| File                                | Change                                                                                              | AC   |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- | ---- |
| `types.ts`                          | `LocaleControl`, `LocaleFocusTarget` (already final from TEST_FIRST)                                | 1-4  |
| `utils/pending-locale-focus.ts`     | Stub replaced: one module variable; `markLocaleFocus`, `takeLocaleFocus` (once, kind + locale), `clearLocaleFocus` | 1-5  |
| `hooks/use-locale-focus.ts`         | Stub replaced: `useRef` + `useMountEffect`; takes the mark and focuses its element                  | 1-4  |
| `hooks/use-locale-toggle.ts`        | `useLocaleToggle(kind)`; `select` marks after the cookie, before `router.push`; returns `focusRef`  | 1-5  |
| `components/locale-toggle.tsx`      | `useLocaleToggle('toggle')`; `ref` on the active option button                                      | 3, 4 |
| `components/locale-menu.tsx`        | `useLocaleToggle('menu')`; `ref` on the trigger `Button`                                            | 1, 2 |

Stubs of `tests.md` removed (both). Leave guard, `restoreFocus`, `useDropdownMenu` untouched (AC-5).

## Deviations from the plan

None.

## Green run

| Command (repo root unless noted)                                                         | Result                     |
| ---------------------------------------------------------------------------------------- | -------------------------- |
| `vitest run src/features/i18n src/hooks/use-leave-guard-state.spec.tsx` (apps/web)       | exit 0, 172 passed, 0 failed |
| `pnpm --filter @archipelago/web test`                                                    | exit 0, 4210 passed (281 files) |
| `pnpm --filter @archipelago/web typecheck`                                               | exit 0                     |
| `pnpm --filter @archipelago/web lint`                                                    | exit 0, 0 errors, 2 warnings in files not touched |
| `prettier --check` on `features/i18n`, `src/test`                                        | clean                      |

`pnpm build` not run (before a PR).

## Test repairs

None.

## Notes for review

- Manual rows M-4, M-5, M-9, D-7c of `tests.md` stay `not met`: no browser here; for the human at HUMAN_ACCEPTANCE.
- Mark is written only in the `select` handler and read only in a mount effect, never in render (ADR-003).
