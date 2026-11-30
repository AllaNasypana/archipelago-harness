---
artifact_type: implementation_report
story: US-00-16-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-11-30T14:50:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-16-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-16-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-16-web/plan.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-16-web/tests.md, version: 2 }
feedback:
  - { at: 2026-11-30T13:20:24Z, from: IMPLEMENTATION, key: partial }
  - {
      at: 2026-11-30T13:42:31Z,
      from: HUMAN_ACCEPTANCE,
      comment: 'B-4, B-6: горизонтальний скрол на 320 px',
    }
  - { at: 2026-11-30T14:22:16Z, from: IMPLEMENTATION, key: REWORK }
---

# US-00-16-web — Implementation

## Feedback addressed

- **B-6 Edit Project, S1 fails, 320 px** — reproduced and fixed. Cause: Edit opened from Project Details labels the back link with `project.name`; the text is an anonymous flex item of the `inline-flex` link and cannot shrink below its min-content (100 unbroken chars = 948 px, page `scrollWidth` 964). Fix: `wrap-anywhere` on the back link in `ProjectPageHeader` (plan row 3) + `toHaveClass` test (plan row 4). After: `scrollWidth` 320 in `en` and `uk`.
- **B-4 Create Project, S1 fails** — not reproduced in the measured states (see Measurement); no class fix invented without a cause. Round 3 (AC-8) removes the header logo padding below `sm`, the likely cause. The human re-checks B-4 and, if it persists, names the state and locale (e.g. 100-char name typed, after Edit with a long name, toast open).
- **REWORK (size)** — this report shortened; no code change.

## Round 3: AC-8 (header logo link padding)

`apps/web/src/components/layout/brand-link.tsx`: `px-1` → `px-0`; `sm:px-2`, `text-xl`, `font-semibold` and the ghost variant kept (plan v2). The spec case "has no horizontal padding below sm and the built one from sm (US-00-16 AC-8)" in `brand-link.spec.tsx` passes. Nothing changes from `sm` up (AC-6). Layout specs: 126 passed.

## Changes

| File (`apps/web/src/…`)                                     | Change                                                                 | AC         |
| ----------------------------------------------------------- | ---------------------------------------------------------------------- | ---------- |
| `components/ui/confirm-dialog.tsx`                          | `wrap-anywhere` on `Dialog.Title`, `Dialog.Description` (round 1)      | AC-3, AC-5 |
| `components/ui/confirm-dialog.spec.tsx`                     | TEST_FIRST case, unchanged                                             | AC-3       |
| `features/projects/components/project-page-header.tsx`      | `wrap-anywhere` on the back `GuardedLink` (B-6)                        | AC-3, AC-5 |
| `features/projects/components/project-page-header.spec.tsx` | new case "wraps an unbroken back-link label at 320 px (US-00-16 AC-3)" | AC-3       |
| `components/layout/brand-link.tsx`                          | `px-1` → `px-0` (round 3)                                              | AC-8       |
| `components/layout/brand-link.spec.tsx`                     | TEST_FIRST case, unchanged                                             | AC-8       |

`ProjectPageHeader` is the projects page header, not the app header (R4), so it is in scope under plan row 3. `wrap-anywhere` changes nothing while a label fits, so 360 px and up are unchanged (AC-6); it also covers the "Projects" back links of Details and Create.

## Measurement (evidence for B-4 / B-6)

Not the Chrome device toolbar of `tests.md` (its rows stay with the human). Real components (`ProjectPageHeader`, `CreateProjectForm`, `EditProject`, `LeaveGuardProvider` with the Unsaved Changes dialog) rendered to HTML in a throw-away Vitest file (deleted before the green run), wrapped in the AppShell `main` (`min-w-0 flex-1 p-4`) and `.page-column`, styled with the current build CSS, loaded in headless Chrome in a 320 px iframe; recorded `scrollWidth`/`clientWidth`. Not covered: app header, sidebar, real fonts, toast.

`scrollWidth / clientWidth`, `en` and `uk`, before → after fix:

- Create default; Create validation errors; Create Unsaved Changes dialog (100-char name): 320/320 → 320/320
- Create loading (100-char name, pending): not measured → 320/320
- Edit from list (back link "Projects"), 100-char name: 320/320 → 320/320
- Edit from Details (back link = 100-char name): **964/320** → 320/320

Duplicate-name, error and changed-elsewhere texts take no `{name}` (in `en.json` only `list.view`, `list.edit`, `details.archiveDialog.intro` do under `projects`), so they cannot carry a long name.

## Deviations from the plan

None.

## Green run (after round 3)

- `pnpm --filter @archipelago/web prisma:generate` — exit 0
- `pnpm --filter @archipelago/web lint` — exit 0, 0 errors, 2 warnings (legacy, untouched files)
- `pnpm --filter @archipelago/web typecheck` — exit 0
- `pnpm --filter @archipelago/web test` — 279 files, 4182 passed, 0 failed
- `git diff --stat 6e8712b -- apps/web/src/features/i18n/messages` — empty (AC-5)
- `prettier` on changed files — clean

Not run: `pnpm build`, repo-wide `format:check`.

## Test repairs

None.

## Manual checks

None made (no interactive browser in this stage); the headless measurement is supporting evidence only. Every `tests.md` row stays with the human at HUMAN_ACCEPTANCE, B-4 and B-6 first.

## Not fixed (AC-7)

- B-4: not reproduced; re-check after AC-8, name the failing state if it persists.
- Known by reading, not measured: the profile menu label truncates a long Full Name (header-owned, R4); B-7 confirms.
