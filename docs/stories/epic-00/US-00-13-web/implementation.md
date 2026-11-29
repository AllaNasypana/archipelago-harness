---
artifact_type: implementation_report
story: US-00-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-29T21:00:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-13-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/tests.md, version: 1 }
---

# US-00-13-web — Implementation

Paths under `apps/web/` unless stated.

## Changes

| File                                                                 | Change                                                                                                         | AC      |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------- |
| `package.json`, `/pnpm-lock.yaml`                                    | `@radix-ui/react-dropdown-menu` `2.2.1`, exact (D-03-01 item 1)                                                | 1,3     |
| `src/styles/theme.css`                                               | `--breakpoint-xs: 22.5rem`                                                                                     | 3,5     |
| `src/features/i18n/messages/{en,uk}.json`                            | `localeToggle.menu`                                                                                            | 3       |
| `src/lib/utils/adjacent-tabbable.ts`                                 | stub replaced: next/previous tabbable in document order (skips disabled, `tabindex<0`, `hidden`, `display:none`) | 1       |
| `src/hooks/use-dropdown-menu.ts` (new)                               | open state, trigger ref, pending close action, first-item focus, Tab handler, one `onCloseAutoFocus` (rules 1–4) | 1,4     |
| `src/components/ui/dropdown-menu.tsx`                                | stub replaced: modal Radix primitive, eight parts, context from the hook, styles per §9a                       | 1–4     |
| `src/features/i18n/hooks/use-locale-toggle.ts`                       | additive `activeLabel`, `menuName`                                                                             | 3       |
| `src/features/i18n/components/locale-menu.tsx`, `index.ts`           | `LocaleMenu` on the primitive; exported                                                                        | 3,4     |
| `src/components/layout/profile-menu.tsx`                             | `ProfileMenu({ fullName, onLogOut })` on the primitive; `px-0 sm:px-1`                                         | 2,4,5   |
| `src/hooks/use-profile-menu.ts`                                      | deleted                                                                                                        | 1       |
| `src/features/auth/components/shell-profile-menu.tsx`                | stub replaced: one `useLogOut()` above the menu                                                                | 2,4     |
| `src/features/auth/components/shell-profile.tsx`, `index.ts`         | render `ShellProfileMenu`; `LogOutButton` export removed                                                       | 2       |
| `src/features/auth/components/log-out-button.tsx` + spec             | deleted                                                                                                        | 4       |
| `src/app/[locale]/(protected)/layout.tsx`                            | fallback `<ShellProfileMenu fullName={null} />`                                                                | 2       |
| `src/components/layout/app-header.tsx`                               | `px-2 sm:px-4`; toggle in `hidden xs:flex`, `LocaleMenu` in `xs:hidden`                                        | 3,5     |
| `src/components/layout/brand-link.tsx`, `nav-drawer.tsx`             | logo `px-1 sm:px-2`; Menu button `shrink-0`                                                                    | 5       |

All TEST_FIRST stubs (`tests.md` → Stubs) are removed. `src/test/setup.ts` needed no jsdom stub (plan row 21).

## Deviations from the plan

- `DropdownMenuContent` passes `onOpenAutoFocus` by spread (`{...openFocus}`): Radix dropdown-menu 2.2.1 forwards it to the menu at runtime but omits it from its props type, so a direct prop fails `tsc`. Behavior is as specified (rule 1).
- Index hygiene: I ran `git rm --cached` and then `git reset -q` on the two deleted files by mistake (Git writes are not allowed). The index is back to its starting state; nothing was committed.

## Green run

| Command (in `apps/web`)                                         | Result                                      |
| --------------------------------------------------------------- | ------------------------------------------- |
| `pnpm test`                                                     | exit 0; 277 files, 4069 passed, 0 failed    |
| `pnpm lint`                                                     | exit 0; 0 errors, 2 warnings (older files, not touched) |
| `pnpm typecheck`                                                | exit 0                                      |
| `pnpm format:check` (root)                                      | exit 0                                      |
| `grep -rn "LogOutButton\|useProfileMenu" src`                   | empty                                       |

`pnpm build` not run (not needed to prove the tests; left for REVIEW). Manual check (`tests.md`): not made, no browser available; stays `not met`.

## Test repairs

- `src/app/[locale]/(protected)/layout.spec.tsx`: removed the `LogOutButton: () => null` entry of the `@/features/auth` mock. Technical: the export no longer exists and `tests.md` (Stubs) names this line as to be dropped with the swap. No expectation changed.

## Notes for review

- Modal menu (Radix default): an outside click only closes the menu; jsdom cannot hit-test, so "no control under the pointer is clicked" is covered by the manual check.
- `ShellProfileMenu` stays mounted above the Radix Root, so the Log out lock and toast survive closes (C5); `isPending` is no longer used.
- Promotion at acceptance (not done here): menu rule to `09a-interactive-elements.md`; §8 line widened to `LocaleMenu`.
