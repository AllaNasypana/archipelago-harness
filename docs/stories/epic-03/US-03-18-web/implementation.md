---
artifact_type: implementation_report
story: US-03-18-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-07T19:04:06Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-03/US-03-18-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/context.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-18-web/spec.md, version: 5 }
  - { path: docs/stories/epic-03/US-03-18-web/plan.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-18-web/tests.md, version: 3 }
feedback:
  - at: 2026-12-07T19:01:03Z
    from: HUMAN_ACCEPTANCE
    comment: 'Select style (browser, Goals, Project filter): 1) search input text overlaps the search icon, pl-9 has no effect; 2) a long chosen label in the closed trigger wraps and spills out of the field; show it on one line with text-overflow: ellipsis (spec: truncated label).'
---

# US-03-18-web — Implementation (spec v5, acceptance fixes)

Paths under `apps/web/src/`. Plan rows #1–#10 (v1, H1, H2) are in the tree and unchanged, except
for the two fixes below. This round fixes two cases where CSS the spec requires never took effect.
No spec, plan or test change.

## Changes

| File                                    | Change                                                                                                                                                                                                                  | AC                                         |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `components/ui/select-search-field.tsx` | Input class `h-10 pl-9` → `h-10 pl-9 focus-visible:pl-[calc(2.25rem-1px)]`, with a one-line comment.                                                                                                                    | AC-7 (spec Components: `pl-9`, icon kept)  |
| `components/ui/select.tsx`              | Trigger: `SelectPrimitive.Value` is wrapped in `<span className="block truncate">`, and the `className` on `Value` is removed. One-line comment says why. `placeholder` and `children` (`chosen?.label`) are unchanged. | AC-5 (spec Closed look: "truncated label") |

## Feedback addressed

1. **Placeholder under the icon.** Cause: `fieldSurface` includes the `field-focus` utility, which
   sets `padding-left: calc(.75rem - 1px)` on `:focus-visible`. A text input always matches
   `:focus-visible` when focused, and the field takes focus on open (AC-7), so this rule beat
   `pl-9`. Fix: a `focus-visible:` padding of `2.25rem - 1px` on the field only. The −1px offsets
   the 2px focus border, the same way `field-focus` does it, so the text does not jump.
   `field-focus` stays as it is, because it is shared and `theme.spec.ts` asserts it.
   - Build evidence (`.next/static/chunks/44wivrbddxutx.css`):
     `.field-focus:focus-visible{…padding-left:calc(.75rem - 1px)}` is at offset 22800, and
     `.focus-visible\:pl-\[calc\(2\.25rem-1px\)\]:focus-visible{padding-left:calc(2.25rem - 1px)}`
     is at offset 31783. The specificity is equal (0,2,0), so the later rule wins. The
     `group-has-[button:focus-visible]` branch has higher specificity, but it cannot match here:
     the field is in the portal and no `.group` ancestor holds a focused button.
2. **Long label wraps out of the trigger.** Cause: Radix 2.4.3 `SelectValue`
   (`dist/index.mjs:258`) takes `className` and `style` out of its props and never renders them,
   so `block truncate` never reached the DOM. Fix: our own wrapper `span` truncates.
   - The placeholder and the label truncate the same way. `pr-9` keeps the ellipsis clear of the
     chevron.
   - `Value` still has `children` exactly when an option is chosen. So `hasChildren`, the
     server-rendered label (AC-6) and the ItemText portal (`index.mjs:990`) behave as before.
   - Width check (AC-5, 320 px): the filter wrappers are flex items with an explicit `sm:w-44` /
     `sm:w-56` and stack in a column below `sm`. Create Goal's `Field` is a column. In both
     cases the `w-full` trigger cannot grow with the label, so no `min-w-0` was needed.

## Deviations from the plan

None. Both lines carry out what spec v5 already states (`pl-9`, "truncated label").

## Green run

| Command (in `apps/web`)                          | Result                                                                        |
| ------------------------------------------------ | ----------------------------------------------------------------------------- |
| `pnpm --filter @archipelago/web prisma:generate` | done                                                                          |
| `pnpm lint`                                      | exit 0, 0 errors, 3 warnings (files not touched)                              |
| `pnpm typecheck`                                 | exit 0                                                                        |
| `pnpm test`                                      | 415 files, 7263 tests, all pass                                               |
| `pnpm build`                                     | completed (route table printed); the CSS evidence above comes from this build |
| `pnpm format:check` (root)                       | all files formatted                                                           |

## Test repairs

None. No test file changed this round, so the `tests.md` v3 hashes still hold.

## Notes for review

- **No automated test covers these two fixes.** jsdom applies no Tailwind CSS and runs no
  cascade. The tests are hashed contracts, so this stage added none. A class-level guard is
  possible (the trigger's label has a `truncate` ancestor; the field has a
  `focus-visible:pl-[…]` class). If the reviewer or the owner wants one, it belongs to a
  TEST_FIRST round.
- Not checked in a browser (this stage has no browser tool). For the human at acceptance:
  - Goals List → Project filter, open it: the "Search projects…" placeholder and typed text
    start right of the icon, while focused and after blur.
  - Choose a Project with a long name: the closed trigger shows one line ending in "…", inside
    the field, at 320 px and at desktop width.
  - Repeat both on Create Goal → Project.
- MC-1 and MC-2 stay `not met` (`tests.md`). The pattern self-check of v3 still holds.
  - 09: no `!`, no hex, no `style`; each new class is used once.
  - 08: both changes are in `components/ui`.
  - 01: no memo hooks.
