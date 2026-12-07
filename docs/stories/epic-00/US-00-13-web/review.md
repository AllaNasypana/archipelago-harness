---
artifact_type: review
story: US-00-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-29T20:51:26Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-13-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-13-web/implementation.md, version: 1 }
verdict: PASS
---

# US-00-13-web — Review

## Verdict

PASS. Every check passes, and every AC has a passing test. The one integration failure comes from the local environment, not from this story, and it passes once the origin matches (Checks, F1). No blocking findings.

## Checks

Base `28de411`. Diff: 26 tracked files plus 9 untracked, all in `apps/web` (and `pnpm-lock.yaml`).

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files use Prettier style |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks. web: 277 test files passed. api: 82 passed. web lint: 0 errors, 2 warnings, both in untouched files (`edit-project.spec.tsx`, `priority-field.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 1 | 7 of 257 fail, all in `src/app/api/account/verification-email/route.int-spec.ts` (`expected 403`). Cause: local `apps/web/.env` `APP_ORIGIN` is `https://…` since e894f1c, while the spec sends `Origin: http://localhost:3000`. No file of this story is involved (F1) |
| `APP_ORIGIN=http://localhost:3000 pnpm --filter @archipelago/web test:int` | 0 | 12 files, 257 passed. dotenv does not override a variable that is already set |
| plan Checks: `grep -rn "LogOutButton\|useProfileMenu" apps/web/src` | — | empty. `package.json` has `"@radix-ui/react-dropdown-menu": "2.2.1"` exact, and the installed version is 2.2.1 |
| Built CSS (`.next/static/chunks/*.css`) | — | `@media (min-width:22.5rem)` emits `.xs\:flex` and `.xs\:hidden`, so the `xs` breakpoint compiles from `@theme inline` |
| `git diff --cached --quiet` | 0 | the index is clean (see For the human) |

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `components/ui/dropdown-menu.spec.tsx`: open by Enter, Space, ArrowDown and click; ends without wrap; Home/End; typeahead; label skipped; Escape; outside click; modal `pointer-events`; Tab/Shift+Tab. `lib/utils/adjacent-tabbable.spec.ts`. `locale-menu.spec.tsx` (keys) | yes |
| AC-2 | `layout/profile-menu.spec.tsx` (rewritten), `auth/components/shell-profile.spec.tsx`, `(protected)/layout.spec.tsx` | yes |
| AC-3 | `i18n/components/locale-menu.spec.tsx`, `use-locale-toggle.spec.tsx`, `app-header.spec.tsx`, `theme.spec.ts` (pair + breakpoint) | yes |
| AC-4 | `auth/components/shell-profile-menu.spec.tsx` (armed, Stay → button, Discard, unarmed, pending, failure toast, unmount), `locale-menu.spec.tsx` (armed / unarmed), `create-project-form.spec.tsx`, `edit-project-form.spec.tsx` | yes |
| AC-5 | `app-header.spec.tsx`, `brand-link.spec.tsx`, `nav-drawer.spec.tsx`, `profile-menu.spec.tsx` (classes only). The real-width check is manual and has no evidence (For the human) | yes (classes) |

**Test repairs:** 13 of the 14 hashes match `tests.md`. `(protected)/layout.spec.tsx` differs only by the `LogOutButton: () => null` mock line, which is listed under Test repairs. The change is technical and no expectation changed.

**Deleted test file:** `log-out-button.spec.tsx` was deleted under plan row 15. Its cases are still covered:
- Destructive look: `dropdown-menu.spec` and `profile-menu.spec`.
- One request while pending: `shell-profile-menu.spec`.
- 204 → Login: `shell-profile-menu.spec` ("then Login").
- One toast after a second failure: `use-log-out.spec` ("dismisses the earlier toast").
- Unmount: `shell-profile-menu.spec`.
- `aria-disabled`/`aria-busy` while pending: dropped by design (spec C5, AC-4).

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Checks | `apps/web/src/app/api/account/verification-email/route.int-spec.ts:14` | Comes before this story. The spec hard-codes the `http://localhost:3000` origin, but the local `.env` uses `https` since e894f1c, so `withSameOrigin` returns 403. The REVIEW `test:int` check fails on this machine for every story | Follow-up web story: derive the origin from `APP_ORIGIN`, or pin `APP_ORIGIN` in `vitest.config.integration.ts` |
| F2 | non-blocking | Readability | `features/i18n/components/locale-menu.tsx:17` | `LocaleMenu` reads `locale` from `useI18n()` for the radio value, although `useLocaleToggle` already knows the current locale. This is allowed (it is a context hook, §8), but it is a second source of the same value | Optional: have the hook return `current`, as it does `activeLabel` |
| F3 | non-blocking | Readability | `components/ui/dropdown-menu.tsx:35` | `triggerRef as Ref<HTMLButtonElement>` casts a ref that already has that type | Drop the cast when this file is next touched |

No boundary or security issues:
- No BFF route, cookie, session or API change.
- `components/layout` imports only `@/features/i18n` (`LocaleMenu`, Promote P2).
- `src/hooks/use-dropdown-menu.ts` imports no feature.
- No raw colors, no `style={{}}`, no manual memoization.
- `en` and `uk` keys were added together.

Private local types (`MenuState`, `ChooseProps`, `CloseAction`) follow the precedent in `src/hooks` (`HeldRequest`, `Persist`).

## Promote

**P1** — `apps/web/docs/patterns/09a-interactive-elements.md`.
- Add this row to the Element table: `| Menu button, menu item | DropdownMenu parts (components/ui/dropdown-menu.tsx, Radix, modal): items take their states from the primitive; a choice is onChoose |`.
- Add this bullet after "Keyboard": "A header menu is a menu button (D38): opening focuses the first option; arrows stop at the ends; Home/End and typeahead work; Escape or an outside click returns the focus to the button; Tab closes the menu and moves on from the button. A choice runs after the menu closes, with the focus on the button, so the leave guard records the button. A list of links (the sidebar) is navigation, not a menu. (US-00-13-web)"

**P2** — `apps/web/docs/patterns/08-file-roles.md`, the `components/ui`/`components/layout` bullet. Replace "(`useI18n`) and `LocaleToggle`" with "(`useI18n`), `LocaleToggle` and `LocaleMenu`". Append "US-00-13-web" to its story list.

**P3** — `apps/web/docs/patterns/09-styles.md`, new bullet: "Below 360 px use `xs:` (`--breakpoint-xs: 22.5rem`, `theme.css`). The app header switches the language control at `xs` and uses its narrow paddings below `sm` (header `px-2`, logo `px-1`, profile `px-0`). The Menu button is `shrink-0`. (US-00-13-web)"

**P4** — `apps/web/docs/patterns/12-tests.md`, new bullet: "A spec of an open `DropdownMenu` (modal: `body` has `pointer-events: none`) clicks outside with `userEvent.setup({ pointerEventsCheck: 0 })`. It asserts the focus after a close with `waitFor`, because `onCloseAutoFocus` runs in a `setTimeout(0)`. Radix menus need no jsdom stub beyond `ResizeObserver`. (US-00-13-web)"

**Module map** — `docs/architecture/module-map.md`, `i18n` row: `| \`i18n\` | Locale routing, messages, the language toggle and the narrow-header language menu | delivered | EPIC-01 |`.

## For the human

**Before accepting.** This manual check has no evidence (`tests.md` → Manual check). Run it in a real browser while signed in:
1. At 320, 360, 374 and 375 px, the logo, the language control and the profile button sit on one row. There is no horizontal page scroll, and the Menu button is 36 px wide.
2. Below 360 px the language menu shows; from 360 px the EN / УКР toggle shows.
3. In each menu, Enter, Space, ArrowDown and a click open it with the first option focused. Check the arrows, Home/End, a typed letter, Escape, Tab and Shift+Tab against AC-1.
4. With the profile menu open, click a sidebar or header link. The menu should only close, with no navigation.

Also:
- **Stage-rule breach:** `implementation.md` says the implementor ran `git rm --cached` and `git reset -q`. Both are Git writes, which the stage rules forbid. The index is clean now and nothing was committed.
- **F1:** `test:int` fails locally until `verification-email/route.int-spec.ts` follows `APP_ORIGIN`. A small web follow-up fits the planned "web int test on mock fetch" foundation story.
- **Residual risk:** Tab order is measured from the trigger with computed `display` (`adjacentTabbable`). `visibility: hidden` is not checked; nothing in the header uses it today. US-00-18-ops repeats the keyboard pass in Chrome, Safari and Firefox.
