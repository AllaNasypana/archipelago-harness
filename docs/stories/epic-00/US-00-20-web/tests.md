---
artifact_type: test_report
story: US-00-20-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T20:58:42Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-20-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-20-web/plan.md, version: 1 }
---

# US-00-20-web — Tests

Paths are under `apps/web/src/`. Every AC-1..AC-4 spec runs through `test/locale-switch-harness.tsx`:
one tree per locale, the old one hidden by React `<Activity>`, focus on a hidden element a no-op and
a blur of a hidden focused element (as a browser does). The `push` mock calls the harness `pushToLocale`.

## Tests

| AC      | Test file                                         | Test name (short)                                                              | Level     |
| ------- | ------------------------------------------------- | ------------------------------------------------------------------------------ | --------- |
| 1, 5    | `features/i18n/components/locale-menu.spec.tsx`   | focuses the menu button of the new page after Enter on УКР                     | component |
| 2, 5    | same                                              | focuses the menu button after Space on EN in uk, then again on a revisited one | component |
| 3, 5    | `features/i18n/components/locale-toggle.spec.tsx` | focuses the chosen option after Enter on УКР, then Space on EN                 | component |
| 4, 5    | same                                              | focuses the chosen option, not the title or body, after Discard Changes        | component |
| 5       | same                                              | returns the focus to the toggle on Stay on Page and marks nothing              | component |
| 1-4     | `features/i18n/hooks/use-locale-toggle.spec.tsx`  | marks `{ kind, locale: next }` after cookie, before push (`it.each` toggle, menu) | hook  |
| 1-4     | same                                              | marks the target when saving the cookie fails                                  | hook      |
| 1-4     | same                                              | marks nothing and does not navigate for the active locale                      | hook      |
| 1-4     | `features/i18n/hooks/use-locale-focus.spec.tsx`   | focuses on mount for the marked kind and locale and takes the mark             | hook      |
| 1-4     | same                                              | other kind / other locale: not focused, mark kept (`it.each`)                  | hook      |
| 1-4     | same                                              | nothing marked: not focused                                                    | hook      |
| 1-5     | `features/i18n/utils/pending-locale-focus.spec.ts`| take once; none marked; other kind / locale keeps; overwrite; clear (6 cases)  | unit      |
| 5       | `hooks/use-leave-guard-state.spec.tsx` (existing) | "returns focus to the control that started the exit", D-02-25 regression       | unchanged |
| 1-5     | manual, runbook `docs/runbooks/keyboard-verification.md` | below                                                                   | manual    |

Existing specs updated: `use-locale-toggle.spec.tsx` (`renderToggle` takes `kind`, default `toggle`;
`clearLocaleFocus` in `beforeEach`); `locale-menu.spec.tsx`, `locale-toggle.spec.tsx` (only
`clearLocaleFocus` / mark spy in `beforeEach`). No assertion weakened.

### Manual checks (browser-only, D-03-09 (6)): all `not met`

Steps are those of the runbook rows; evidence: the pass line per browser (Chrome, Firefox, Safari with
Tab-to-links on) in `implementation.md` / at HUMAN_ACCEPTANCE.

| Row  | Steps (keyboard only)                                                                   | Expected                                                | Status |
| ---- | --------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------ |
| M-4  | 320 px, `en`: open the languages menu, ArrowDown to УКР, Enter                          | page `uk`, focus on "Мова: УКР" button                   | not met |
| M-5  | 320 px, `uk`: open the menu, Space on EN                                                | page `en`, focus on "Language: EN" button                | not met |
| M-9  | 360 px+: Enter on УКР, then Space on EN                                                 | each time the switched option has the focus             | not met |
| D-7c | change a form, choose the other language, Discard Changes                               | locale switched, focus on the chosen option, not title  | not met |

## Stubs

Only so the specs compile and fail on assertions, not on a missing module. No-ops (not `throw`), so
`clearLocaleFocus()` in `beforeEach` does not turn the existing specs red for the wrong reason.

| File                                                  | Stub                                                                    |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| `features/i18n/utils/pending-locale-focus.ts`         | `markLocaleFocus` no-op; `takeLocaleFocus` returns `false`; `clearLocaleFocus` no-op |
| `features/i18n/hooks/use-locale-focus.ts`             | `useLocaleFocus(kind)` returns an unused `useRef` (never focuses)       |
| `features/i18n/types.ts`                              | final: `LocaleControl`, `LocaleFocusTarget` (plan row 1)                |
| `test/locale-switch-harness.tsx`                      | final test support (plan row 7), not a stub                             |

`useLocaleToggle` is not stubbed: `use-locale-toggle.spec.tsx` passes `kind` to a zero-argument
function, so `tsc --noEmit` reports one TS2554 there until IMPLEMENTATION adds the parameter (vitest
does not typecheck). `pnpm exec eslint src/features/i18n src/test`: clean.

## Red run

`pnpm exec vitest run src/features/i18n src/hooks/use-leave-guard-state.spec.tsx` (apps/web): exit 1,
14 failed, 158 passed.

| Failing test                                                              | Reason                                                          |
| ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| menu: Enter on УКР (AC-1)                                                 | new "Мова: УКР" button not focused (focus lost, as in browser)  |
| menu: Space on EN in uk, revisited (AC-2)                                 | new "Language: EN" button not focused                           |
| toggle: Enter on УКР, Space on EN (AC-3)                                  | chosen option not focused after the switch                      |
| toggle: Discard Changes (AC-4)                                            | chosen option not focused (past `LEAVE_FALLBACK_MS`)            |
| use-locale-toggle: marks, `toggle` and `menu` (2), cookie fails (1)       | `markLocaleFocus` never called                                  |
| use-locale-focus: three focus/keep-mark cases                             | stub never focuses, `takeLocaleFocus` false                     |
| pending-locale-focus: take once, other kind, other locale, overwrite (4)  | stub `takeLocaleFocus` returns `false` after a mark             |

Harness proof (spec Open point A1): the AC-1..AC-4 specs fail on today's code and pass (172 of 172)
with a throwaway implementation of plan rows 2-6, which was then reverted (files restored byte for
byte; only the stubs above remain).

## Green on entry

By design, not a defect: AC-5 Stay on Page (behavior exists, regression guard), "marks nothing for
the active locale", "nothing marked: not focused", `use-leave-guard-state.spec.tsx`, and every existing
spec of the three files.

## Test file hashes

| Test file                                                         | SHA-256                                                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/features/i18n/components/locale-menu.spec.tsx`      | 40290901d50886e43d0bd6174d49da568a3d9fcadfa8f2019f04eb447591f565 |
| `apps/web/src/features/i18n/components/locale-toggle.spec.tsx`    | 0698cfa0acfb4463a647031a0107969000e2a2cff49277aec19a015754b1c5d6 |
| `apps/web/src/features/i18n/hooks/use-locale-toggle.spec.tsx`     | 55839c0367d321e8a7beecdfcc1d015a48a898729b9469702b460b77d36fb478 |
| `apps/web/src/features/i18n/hooks/use-locale-focus.spec.tsx`      | 3f4a734412cf7f0227630a40be8d52fca17208219eddeca8e1b2102d17b28da4 |
| `apps/web/src/features/i18n/utils/pending-locale-focus.spec.ts`   | dabc941fd10bd6d8a870151227ac8481fc5efa910957db863ce91a1fed320bf3 |
| `apps/web/src/test/locale-switch-harness.tsx`                     | 28fd0a830b2e0407bcc5c07e2127d8c164f74f7a1e3c004f0b552b0b19b21f00 |
