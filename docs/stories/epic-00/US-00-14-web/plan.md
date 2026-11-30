---
artifact_type: implementation_plan
story: US-00-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-30T09:25:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-14-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-14-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-14-web/spec-review.md, version: 3 }
feedback:
  - { at: 2026-11-30T09:02:38Z, from: REVIEW, key: specification_gap }
---

# US-00-14-web — Plan

## Approach

Two pure helpers in `lib/utils/` plus one `onKeyDown` on the `<form>` of the two Project forms, exactly as spec "Components" (bubbling handler: `Field`'s render prop and RHF `register` are untouched). `nextFormField` finds the next stop; `handleFormEnterKeyDown` runs the six ordered steps and calls `requestSubmit()` for Ctrl/Cmd+Enter, so each hook's `onSubmit` lock and Zod validation apply. The hidden-ancestor test is shared with `adjacentTabbable` (a second real use). The actions row of both forms becomes the one shared class `.form-actions` in `components.css` (`flex flex-col gap-3 sm:flex-row sm:justify-end`, Cancel drawn first at every width, C6, AC-6, web-patterns §9), so neither form repeats the utility set. No hook, state, string, route, BFF or dependency; no memoization (ADR-003). Simplest because it is stateless and opt-in: forms that do not set `onKeyDown` (auth) are not touched (AC-5).

## Changes

Order: utils → styles → components (web-patterns §8). Roles per 08-file-roles: util = pure function without React hooks, tested without rendering; the handler is a pure event function (type-only React import), so it is a util too (precedent `lib/utils/focus-first-control.ts`, §10a).

Row format: # — file — what and why — AC.

- 1 — `apps/web/src/lib/utils/is-hidden.ts` (create) — `isHidden(element: HTMLElement): boolean`: true when the element or any ancestor has `hidden` or computed `display: none` (the loop now inline in `adjacent-tabbable.ts`) — AC-1, AC-2
- 2 — `apps/web/src/lib/utils/adjacent-tabbable.ts` (modify) — `isTabbable` calls `isHidden`; behaviour unchanged, its spec stays green — none (refactor)
- 3 — `apps/web/src/lib/utils/next-form-field.ts` (create) — `nextFormField(from: HTMLElement): HTMLElement \| null`: rules of spec "Components" (C2): candidates `input`/`select`/`textarea` of `from.form` in DOM order; skip button-type and `hidden` inputs, `:disabled`, `readOnly`, `isHidden`; a radio group (same non-empty `name` in the form) is one stop at its first enabled member, target = checked radio else first enabled; from a radio its own group is skipped; `null` after the last — AC-1, AC-2
- 4 — `apps/web/src/lib/utils/form-enter-keydown.ts` (create) — `handleFormEnterKeyDown(event: KeyboardEvent<HTMLFormElement>): void` (`import type { KeyboardEvent } from 'react'`): steps 1 to 6 of spec "Components"; the form's first submit button (`button` of type `submit`/no type, or `input[type=submit]`) found via `querySelector` on `event.currentTarget`; Ctrl/Cmd → `target.form?.requestSubmit()` — AC-1 to AC-4
- 5 — `apps/web/src/styles/components.css` (modify) — inside `@layer components` add `.form-actions { @apply flex flex-col gap-3 sm:flex-row sm:justify-end; }` with a one-line comment (file's existing `@apply` style); no other class changes — AC-6
- 6 — `apps/web/src/features/projects/components/create-project-form.tsx` (modify) — `<form onKeyDown={handleFormEnterKeyDown}>`; actions row `className="form-actions"` (the copied utility string is removed); DOM order unchanged (Cancel, Submit) — AC-1, 3, 4, 6
- 7 — `apps/web/src/features/projects/components/edit-project-form.tsx` (modify) — same two edits as #6 — AC-1, 3, 4, 6

`project-fields.tsx`, `priority-field.tsx`, hooks, `components/ui/*` and auth forms are not touched. Tests are listed in the matrix (TEST_FIRST writes them, including rewriting the old Enter tests).

## Impact

- `adjacent-tabbable.ts` is used by its callers (menus, dialogs); the refactor keeps its exact semantics (`hidden` or `display: none` on the element or an ancestor). `adjacent-tabbable.spec.ts` must pass unchanged.
- `create-project-form.spec.tsx`: `submits on Enter in Name (AC-2)` (line 203) and the `'A{Enter}'` trigger (line 207) assert the behaviour FR-051 removes; they are rewritten to a click or Ctrl+Enter (not hiding a defect, AGENTS §6). Grep found no other Enter-based submit in `features/projects` (specs of the hooks and `edit-project-form.spec.tsx` have none; `{Enter}` hits in archive/state-actions specs are on dialog buttons, unaffected).
- Auth specs (`sign-in-form.spec.tsx`, `register-form.spec.tsx`, `forgot-password.spec.tsx`, `reset-password.spec.tsx`) are the AC-5 guard; no change.
- Visual: below `sm` Cancel is drawn above Submit (C6); from `sm` the picture is unchanged. `confirm-dialog.tsx` keeps its own row (another set); only the two Project forms use `.form-actions` now, later create/edit forms reuse it. Mockups differ below `sm` by decision C6 (spec-review N2: README/mockup correction is for HUMAN_ACCEPTANCE with the §10a promotion).
- Known, not planned (spec-review N3, N4): a held Enter from a radio lands repeats in Description; `file`/`color` inputs. Both go to US-00-18-ops / a later story.

## Migration

None (no Prisma, no `bff` change).

## Decisions

- **Helper placement:** `lib/utils/` (not `components/ui`, not a hook): both functions are pure, stateless, no React hooks (spec "Components", §8, §10a). Rejected: a `useEnterNavigation` hook (needs no state; ADR-003/§1 add nothing) and per-field handlers (touch `Field`/`register`, Q4).
- **Hidden check:** extract `isHidden` (two real uses: `adjacentTabbable`, `nextFormField`) rather than duplicate; `adjacentTabbable` itself is not reused (counts links, buttons and the whole document).
- **Safari IME (spec Open point 2).** `KeyboardEvent.isComposing` is true during composition; Safari fires `compositionend` before the final `keydown`, so `isComposing` is already `false` there and the event carries `keyCode 229`. Sources: MDN, `KeyboardEvent.isComposing` (note on Safari) and `KeyboardEvent.keyCode` (229 = IME process key); UI Events spec, "Keyboard events during composition". Not a Next.js API; step 1 checks both. Real browser proof: US-00-18-ops.
- **jsdom / user-event proof (spec Open point 2).** `@testing-library/user-event` `behavior.keypress` (`node_modules/@testing-library/user-event/dist/esm/event/behavior/keypress.js`, lines 9 to 22) dispatches `click` on the form's first submit button for Enter in any `input` (radio included), and jsdom 31's submit-button click submits the form. So "not submitted" tests fail before the change. Once a `keydown` is `preventDefault`ed, user-event skips the keypress behaviour, so the handler's `preventDefault()` in step 6 is what stops the submit in jsdom. TEST_FIRST confirms by running them red first.
- **Held Enter (spec Open point 3).** In jsdom `fireEvent.keyDown` does not click; the test asserts `defaultPrevented` (true for a repeated Enter on Submit, false for a fresh one). In a real browser, `preventDefault()` on `keydown` cancels button activation by Enter; US-00-18-ops makes the real-browser pass. No Next.js API used, so no `next/dist/docs` citation applies.
- **Busy Submit:** natively `disabled` `isLoading` button: `:disabled` check before `.focus()`; the focus stays (C5).
- No new dependency, no ADR needed (context "Needs an ADR": none).

## AC → test matrix

All paths under `apps/web/src/`. Vitest + Testing Library, `userEvent` for real flows, `fireEvent.keyDown` for `repeat`, `isComposing`, `keyCode: 229`. Test-only forms live in the spec file. Each "not submitted" case is proved red on the old behaviour first.

Row format: AC — level — test file — cases.

- AC-1, AC-2 — unit — `lib/utils/next-form-field.spec.ts` — text to text; text to date; text to select; text to textarea; text to radio group (checked, none checked → first enabled, first radio disabled → next enabled); radio to after the group (not next radio); radios with no `name` are separate stops; skips disabled, `readOnly`, `hidden` attribute (on field and on ancestor), `display: none`, `type=hidden`, button-type input, button, link; disabled fieldset; last field → `null`; field of another form ignored
- AC-1 to AC-4 — unit — `lib/utils/form-enter-keydown.spec.tsx` — forms (a) text, radio group, Submit; (b) ends in a radio group; (c) ends in text with disabled Submit. Enter, Shift+Enter, Alt+Enter move focus, `onSubmit` not called; Enter in last field focuses Submit; Enter on Submit submits; busy Submit keeps focus and nothing submitted; Ctrl+Enter and Cmd+Enter call `onSubmit` once from text, radio, `select`, `textarea`; plain Enter untouched (`defaultPrevented` false) in textarea, select, button, link, `isComposing: true`, `keyCode: 229`; Ctrl+Enter on button/link untouched; held Enter: repeated keydown on Submit is `defaultPrevented` and sends nothing, fresh one not prevented, `repeat: true` in a text field moves once; checkbox and `type`-less button handled per steps 2 to 3; form without the handler still submits on Enter
- AC-1, 3, 4, 6 — component — `features/projects/components/create-project-form.spec.tsx` (modify) — Enter, Shift+Enter, Alt+Enter in Name → first radio (none checked by the move, PRJ-AC-005), no validation message, no request; Enter in a radio → Description; `{Enter}` in Description adds a line; Ctrl+Enter and Cmd+Enter in Description with empty Name show the Name error and focus Name; valid Ctrl+Enter sends one request even pressed twice; old Enter-submit test and `'A{Enter}'` trigger rewritten to click / Ctrl+Enter; Cancel before Submit in DOM, actions row has class `form-actions` (no raw utility assertions), `user.tab() from Description reaches Cancel then Submit
- AC-1, 3, 4, 6 — component — `features/projects/components/edit-project-form.spec.tsx` (modify) — same Enter, Ctrl/Cmd+Enter and Tab-order cases; Enter in Name focuses the checked radio; one request on a doubled Ctrl+Enter
- AC-5 — component — `features/auth/components/{sign-in-form,register-form,forgot-password,reset-password}.spec.tsx` (unchanged) — existing Enter-submits specs pass as they are
- (refactor) — unit — `lib/utils/adjacent-tabbable.spec.ts` (unchanged) — passes as is

Manual checks: none in this story (Chrome/Safari/Firefox Enter, `:focus-visible` on Submit, IME → US-00-18-ops, D-03-02).

## Checks

Beyond baseline (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format:check` on `apps/web`; run `pnpm --filter @archipelago/web prisma:generate` first):

- `pnpm --filter @archipelago/web exec vitest run src/lib/utils src/features/projects src/features/auth` (the AC-5 and `adjacent-tabbable` guards).
- `grep -rn "flex-col-reverse\|flex flex-col gap-3 sm:flex-row sm:justify-end" apps/web/src/features/projects` returns nothing (the set lives only in `components.css`).
- `git diff --stat -- apps/web/src/features/auth apps/web/src/components/ui` is empty.

## Feedback addressed

- **F1** (REVIEW, `specification_gap`: copied actions-row class set): new Changes row 5 adds `.form-actions` to `components.css`; rows 6 and 7 use it in both forms; Approach, Impact, the two AC-6 matrix rows and the grep check follow it (tests assert the class, DOM and Tab order, not raw utilities). Promotion text is the spec's, at HUMAN_ACCEPTANCE.
