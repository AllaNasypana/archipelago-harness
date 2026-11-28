---
artifact_type: implementation_report
story: US-00-08-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T19:50:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-08-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-08-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-08-web/tests.md, version: 1 }
---

# US-00-08-web — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `apps/web/src/components/ui/error-toast.tsx` | `tone` union adds `'success'`; `TONES.success` (`CircleCheck`, `border-success bg-success-soft text-foreground`, icon `text-success`) | AC-2, AC-3 |
| `apps/web/src/components/ui/toaster.tsx` | `position="top-right"`; `offset` and `mobileOffset` share one `OFFSET = { top: '4rem', right: '1rem' }` | AC-1, AC-4 |
| `apps/web/docs/patterns/07-bff-errors.md` | "Error toasts" bullet: top right below header, `success` tone documented | AC-1, AC-2 |

Spec files were already changed by TEST_FIRST; not touched.

## Deviations from the plan

None. The two offsets use one shared constant instead of two literals (same values).

## Green run

- `pnpm --filter @archipelago/web test` (run in `apps/web`): exit 0, 186 files, 2833 passed, 0 failed.
- `pnpm lint`: exit 0, 0 errors, 1 warning in `features/projects/components/priority-field.tsx` (existing, unrelated, left as is).
- `pnpm typecheck`: exit 0.
- `grep top-center` in `apps/web/src` and `docs`: only none left after the doc edit (the one match was the pattern bullet, now changed).
- Prettier run on the two changed source files.

## Test repairs

None.

## Notes for review

- Manual check M1 (AC-1 visual, AC-4) not made: no real browser available here. Status stays `not met`; the human makes it at HUMAN_ACCEPTANCE.
- Open point carried from spec: if M1 shows the 24rem box overflowing the right edge, return to SPECIFICATION; no fix picked here.
- `pnpm build` and `format:check` not run in this stage.
