---
artifact_type: test_report
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T12:26:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-28-web/spec.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-28-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
---

# US-06-28-web — Tests

## Tests

Paths under `apps/web/src/`.

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1, AC-3 | `features/contributions/components/contribution-form-view/day-total-warning.spec.tsx` | gives the icon the shared box and the warning tone | component, update |
| AC-1, AC-3 | `features/focus/components/plan-form/plan-notice-line.spec.tsx` (new) | hides the %s icon, with the shared box and only its own tone (warning, success, destructive, neutral) | component |
| AC-1, AC-3 | `features/focus/components/plan-form/index.spec.tsx` | gives the retained warning icon the shared box and the warning tone | component, update |
| AC-1, AC-3 | `features/focus/components/week-tab-gate/plan-table.spec.tsx` | gives the icon of each reason line the shared box and the warning tone | component, update |
| AC-2 | `styles/theme.spec.ts` | defines .line-icon as the icon box alone, with no tone | unit, update |
| AC-2 | `styles/theme.spec.ts` | applies the box in no other rule of components.css | unit, update |
| AC-2 | `styles/theme.spec.ts` | keeps neither of the two replaced classes under src | unit, update |

`update` means a test added to an existing file; no existing expectation changed. AC-3's text,
status regions and field description are covered by the existing specs the plan's matrix names,
unchanged and passing.

## Stubs

None.

## Red run

`pnpm --filter @archipelago/web test`: exit 1; 5 files failed, 736 passed; 10 tests failed,
13829 passed. The 10 failures are the new tests (each file was also run on its own).

| Failing test | Where it fails |
| --- | --- |
| day total warning icon | `toHaveClass('line-icon', 'text-warning')`: icon has `notice-line-icon` |
| plan notice line, warning / success / destructive / neutral (4) | `toHaveClass('line-icon')`: icon has `notice-line-icon` |
| plan form retained warning icon | `toHaveClass('line-icon', 'text-warning')`: icon has `warning-icon` |
| plan table reason lines | `toHaveClass('line-icon', 'text-warning')`: icon has `warning-icon` |
| `.line-icon` body | `@apply mt-0.5 size-4 shrink-0;` expected, received `undefined` |
| box in no other rule | `['.line-icon']` expected, received the two old rules |
| replaced classes under src | `[]` expected, received 5 files (`components.css` and the four callers) |

Also run: `pnpm --filter @archipelago/web typecheck` passed; `lint` 0 errors, 3 warnings, none in
these files; `node scripts/pattern-check.mjs --gate` found nothing.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/features/contributions/components/contribution-form-view/day-total-warning.spec.tsx` | `a76a26aea3f13e192aea0ced6dca299d613559daa74459689e9a64efb314d97b` |
| `apps/web/src/features/focus/components/plan-form/plan-notice-line.spec.tsx` | `aaebcad30967eda6fac1667a67fe51d9c7747506f8ac37046587d7f38644e33b` |
| `apps/web/src/features/focus/components/plan-form/index.spec.tsx` | `8dc5167f6534486735d342842d298e46e9b55cc7048bbce2491e907793837688` |
| `apps/web/src/features/focus/components/week-tab-gate/plan-table.spec.tsx` | `1578b44f84db28ae26d784711392bc5f7102165e891d5200fee33dfd16fc28fd` |
| `apps/web/src/styles/theme.spec.ts` | `388068d050fd1f501e4e52e40a17a841ad69e1d8a1583a98bbf283c430989358` |
