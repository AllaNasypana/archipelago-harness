---
artifact_type: implementation
story: US-00-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-13T15:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-03-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-01/decisions.md, version: 8 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 045b378da44d }
---

# US-00-03-web — Implementation

## Changes

| File | Change | AC |
| ---- | ------ | -- |
| `apps/web/package.json`, `pnpm-lock.yaml` | exact `lucide-react` 1.72.0, `clsx` 2.1.1, `tailwind-merge` 3.7.0, `class-variance-authority` 0.7.1 | AC-2, AC-4 |
| `src/styles/theme.css` | `--primary`, `--ring` -> `#c2410c`, comments updated | AC-4, AC-6 |
| `src/lib/utils/cn.ts` | `cn()` = twMerge(clsx) | AC-3, AC-4 |
| `src/hooks/use-password-visibility.ts` | stub replaced | AC-2 |
| `src/features/i18n/messages/{en,uk}.json` | `common.loading`, `fields.showPassword/hidePassword` | AC-7 |
| `src/components/ui/{label,input,button,field,password-input}.tsx` | stubs replaced | AC-2..AC-6 |
| `src/components/layout/{logo,auth-layout}.tsx` | stubs replaced | AC-1, AC-5 |
| `src/app/[locale]/(auth)/layout.tsx` | stub replaced | AC-1 |
| three `.gitkeep` (ui, layout, (auth)) | deleted | n/a |

## Deviations from the plan

None. The "*" in `Field` renders as `" *"` inside the label (leading space) so it reads separated.

## Green run

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @archipelago/web lint` | 0 | clean |
| `pnpm --filter @archipelago/web typecheck` | 0 | clean |
| `pnpm --filter @archipelago/web test` | 0 | 26 files, 257 tests passed |
| `pnpm --filter @archipelago/web build` | 0 | built |
| `grep -rli f15a24 apps/web/src` | - | no match |
| `grep -rnE "useMemo\|useCallback\|React.memo" components hooks` | - | no match |

## Notes for review

- Test files untouched (hashes in `tests.md`).
- AC-5 manual 360 px check not performed (class assertions only; no render route yet).
- `prettier --check` still flags pre-existing/test files that were not modified by this stage.
