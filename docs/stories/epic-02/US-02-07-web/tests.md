---
artifact_type: test_report
story: US-02-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T15:45:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-07-web/spec.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-07-web/plan.md, version: 1 }
---

# US-02-07-web — Tests

Paths under `apps/web/src/`. 103 new tests, 1 changed.

## Tests

| AC | Test file | Test name (summary) | Level |
|---|---|---|---|
| 1, 6, 7 | `lib/utils/history-sentinel.spec.ts` (new) | push keeps Next keys; isOnSentinel for 5 states | unit |
| 1, 4 | `lib/utils/leave-listeners.spec.ts` (new) | beforeunload prevented only while attached; popstate to onBack; remover idempotent | unit |
| 2 | `lib/utils/restore-focus.spec.tsx` (new) | origin; removed, null, body, disabled to h1 | unit |
| 1-3, 5-7 | `hooks/use-leave-guard-state.spec.tsx` (new) | request unarmed/armed; Stay (no history, focus origin or h1); Discard order (D1); one sentinel; leave, 500 ms fallback, arm during leave (D2); disarm; Back, Stay, Discard | unit |
| 1, 5, 7 | `hooks/use-unsaved-changes-guard.spec.tsx` (new) | dirty arms; back to clean leaves once; clean mount leaves (D3); no re-arm on new closure; Activity hide only disarms | unit |
| 1, 2 | `hooks/use-guarded-navigate.spec.tsx` (new) | unarmed nothing; armed preventDefault and request(push) | unit |
| all | `hooks/use-leave-guard.spec.tsx` (new) | value inside; exact error without Provider | unit |
| 1, 2 | `components/ui/unsaved-changes-dialog.spec.tsx` (new) | en/uk texts; Stay first outline, Discard default, no Save; focus on Stay; Esc/outside = onStay; onCloseAutoFocus | component |
| 1 | `components/ui/guarded-link.spec.tsx` (new) | held while armed; Ctrl/Meta/Shift/middle none then plain click asks | component |
| 1-3 | `providers/leave-guard-provider.spec.tsx` (new) | one dialog; uk; Stay and Esc return focus; Discard order; GuardedLink held until Discard | component |
| 1, A4 | `components/layout/brand-link.spec.tsx`, `sidebar-nav.spec.tsx`, `nav-drawer.spec.tsx` (mod) | armed click asks; onNavigate before request; drawer closed before dialog, stays closed on Stay | component |
| 1 | `features/projects/components/project-page-header.spec.tsx` (mod) | armed back link asks | component |
| 3 | `features/i18n/hooks/use-locale-toggle.spec.tsx` (new) | no cookie, no push until the request runs; same locale not asked | unit |
| 3, 5 | `features/auth/hooks/use-log-out.spec.tsx` (mod) | held until action; Stay asks again; Discard: signs out, no beforeunload, broadcast; failure toast | unit |
| 5 | `hooks/use-session-ended-redirect.spec.tsx`, `features/auth/hooks/use-signed-out-listener.spec.tsx` (mod) | disarm before replace, no request/leave; ignored input untouched | unit |
| 1, 5-7 | `features/projects/hooks/use-create-project-form.spec.tsx` (mod) | arms on raw change; back to opening leaves; success leaves before navigation/onCreated; Cancel leave then push; submit in flight untouched | unit |
| 1-3, 5-7 | `features/projects/components/create-project-form.spec.tsx` (mod) | back link, sidebar, logo, toggle, Log out ask (untouched: none); Stay keeps values/errors/focus; Discard then hide resets; Cancel, changed back, create pop the sentinel; Cancel then Create then Back (F6); Log out then Stay usable (F5) | component |
| 1, 2 | `features/i18n/messages/success-toast-strings.spec.ts` (mod) | four `unsavedChanges` keys, en and uk | unit |
| all | `app/[locale]/layout.spec.tsx` (mod) | LeaveGuardProvider inside I18nProvider around Query and Toaster; Toaster test reads its children | unit |
| 4 | manual M1 | see Manual checks | manual |
| 1, 5-7 | manual M2 | see Manual checks | manual |

## Test wiring (no behavior)

- New helpers: `test/fake-leave-guard.tsx` (`fakeLeaveGuard`, `guardWrapper`: spies, for specs of a hook that only calls the guard). `test/render-with-i18n.tsx` now exports `TestProviders` and wraps in `LeaveGuardProvider` (plan row 23).
- 17 existing specs that build their own `I18nProvider` got a `LeaveGuardProvider` inside it (auth, projects, locale-toggle). 
- Specs that stub `window.location` and run a real guard need `href` on the stub (`pushSentinel` reads `location.href`): done in `use-log-out` and `use-create-project-form` specs.
- jsdom has no traversal: `history.back` is spied; specs dispatch `popstate`.

## Stubs

Production files added or changed only so the tests compile:

- Throw `not implemented`: `lib/utils/history-sentinel.ts`, `leave-listeners.ts`, `restore-focus.ts`; `hooks/use-leave-guard-state.ts`, `use-leave-guard.ts`, `use-unsaved-changes-guard.ts`, `use-guarded-navigate.ts`; `components/ui/unsaved-changes-dialog.tsx`, `guarded-link.tsx`.
- Real but minimal: `providers/leave-guard-context.ts` (type and null context, final); `providers/leave-guard-provider.tsx` renders only `children` (keeps the whole suite green until filled).
- `features/projects/hooks/use-create-project-form.ts`: `handleCancel` returned, throws `not implemented`.

## Red run

`pnpm --filter @archipelago/web test`: exit 1. Baseline before any edit: 263 files, 3859 passed. Now 274 files, 3962 tests: 104 failed, 3858 passed. The 104 = 103 new + 1 changed (layout Toaster test). No new test is green.

- 62 tests, `not implemented` from a stub: every test of history-sentinel, leave-listeners, restore-focus, use-leave-guard-state, use-unsaved-changes-guard, use-guarded-navigate, unsaved-changes-dialog, guarded-link, leave-guard-provider, and 1 of use-leave-guard.
- 1 test, use-leave-guard: error message is `not implemented`, not the named one.
- 4 tests, 3 of use-log-out and 1 of nav-drawer: `not implemented` from `useLeaveGuard` in the probe.
- 19 tests, the changed code never calls the guard (`request`/`arm`/`disarm`/`leave` 0 calls): brand-link 1, sidebar-nav 1, project-page-header 1, use-locale-toggle 2, use-log-out 1, use-session-ended-redirect 4, use-signed-out-listener 2, use-create-project-form 7.
- 12 tests, create-project-form: no dialog, no `push`/`history.back` on Cancel, create or changed-back, no `beforeunload` prevention.
- 4 tests, strings: `unsavedChanges` missing in en.json and uk.json. 2 tests, layout.spec: no `LeaveGuardProvider` in the layout.

Checks: `typecheck` exit 0; `prettier --check` clean; `lint` 0 errors, 10 warnings (stub parameters, pre-existing).

## Green on entry

None.

## Manual checks

| Id | AC | Steps | Evidence | Status |
|---|---|---|---|---|
| M1 | 4 | Chrome and Safari, Create Project with a changed field: close the tab, reload, type another URL, click an external link. Then repeat with an untouched form, after Cancel, after a create. | Note per browser: prompt for the dirty exits, none for clean ones | not met |
| M2 | 1, 5, 6, 7 | Chrome and Safari, from a page before Create: (a) change, Back, dialog, Stay, Back, Discard: previous page. (b) change, change back, Back once: previous page, no dialog. (c) Cancel, create, Discard, then Back: page before Create. (d) Cancel, Create again, change, Back: dialog. (e) change, reload (confirm), Back. (f) session ended while changed, then Back (D5: one extra step). Check Back neither reloads nor remounts the page (D6). | Note per case with the pages visited | not met |

## Test file hashes

| Test file (under `apps/web/src/`) | SHA-256 |
|---|---|
| `app/[locale]/layout.spec.tsx` | ffd1afb49de62841c2eaba5ebd2fe01249e3edf839057b809981b7a839f3d8cd |
| `components/layout/brand-link.spec.tsx` | d571f19854e2c42d70617ac2744939f0184f81d94354b4baced193f4f9b6f944 |
| `components/layout/nav-drawer.spec.tsx` | a29d37217315bf7c27215d52fad44cb149d7a4a641651ef5b7c77721e961524d |
| `components/layout/sidebar-nav.spec.tsx` | 2a11e92788381cfef0a432ca7693231079d66fb69a4e786755578515529baa56 |
| `components/ui/guarded-link.spec.tsx` | 0af8a754e203a01676b08d69ef66ebb6efa410d36c87d4823515b1760c8698e2 |
| `components/ui/unsaved-changes-dialog.spec.tsx` | afb935a7cd0b1ab23cd3cef43f05dcf73a520d8d0ed107a5585a23b8947f6952 |
| `features/auth/components/account-email.spec.tsx` | 292dd587ab32402c56aba127c3f36290aa3ccecbab8e32e510d75d2fc1dd1f33 |
| `features/auth/components/log-out-button.spec.tsx` | cc6bfc9c05830ad308737fe90ae65adf4af1b38ee35f7bdbc7c6f128e6bc8117 |
| `features/auth/components/resend-verification.spec.tsx` | 8a615d53faca9cc1645137683188f536b997a289a6322d2fbd6e3d1394ee8dc7 |
| `features/auth/components/session-recovery.spec.tsx` | b2f2c14820c827db28a1aba7b0cca81fe54e921d836ef4fcfa0ee6b295ecef94 |
| `features/auth/components/unverified-banner.spec.tsx` | 75c0643d328d4c091bbbc6db89218f1095f4a0dc646a1c616378f7f45dd9d919 |
| `features/auth/hooks/use-log-out.spec.tsx` | 01071bc2dd0acd805362373d1341e4a28e8fad67d107c689b6ead74a2efa6846 |
| `features/auth/hooks/use-resend-verification.spec.tsx` | 52029523a96df7e8ad7139392ef0a85191e88bec282624f1f0d720359a5f2df1 |
| `features/auth/hooks/use-signed-out-listener.spec.tsx` | 08d2ae28fd541a8177f104fcc744cf45bbc8de18ee8ed5c536f917edf7562ac0 |
| `features/auth/hooks/use-unverified-banner.spec.tsx` | fd54b667f4b70bfe9a5f47e49d4fab004601fb0a4481331c594f1aebb6a8c252 |
| `features/i18n/components/locale-toggle.spec.tsx` | 498f585758a37c34c726c779808f565a72ff5b709ab58df64681131b12ab3b24 |
| `features/i18n/hooks/use-locale-toggle.spec.tsx` | 6a95bd569312b22f2eef6b59d719c14914a835e174053327bb2378793e8d39f6 |
| `features/i18n/messages/success-toast-strings.spec.ts` | 9e762f9c1e19ecf19f6cec02ba6cbb73e136edfe6a4753817970312652220045 |
| `features/projects/components/create-project-form.spec.tsx` | 0ed63f0d32bb77e1c42c3595e29a740239e96c13ef481c337a2dfa3c91353e26 |
| `features/projects/components/edit-project-form.spec.tsx` | 5a0e6912f462998efea340d704f8dbfcbe6d9521ca62f0542e2c82cdfea43bc6 |
| `features/projects/components/edit-project.spec.tsx` | 37329814da3d8320433d99be7bf1609f52b7307b640d7279ef7ed0ec28144d75 |
| `features/projects/components/project-details.spec.tsx` | 3837f72bbb5bcbf99c549d0ce6cb06cce8a3c3bc36f451155d413de10192d7b1 |
| `features/projects/components/project-page-header.spec.tsx` | 6efc43de57a2ade22ae318dc8ec6cae55186d25b2ab2c2e1dd84bb6f54cd9b55 |
| `features/projects/components/project-state-actions.spec.tsx` | f4ce2156243748d3907dd69034a04e9b813f60521dbde42ac5e45d64f1435bba |
| `features/projects/hooks/use-create-project-form.spec.tsx` | 48303ba606eeefc44940455aa9e535e235d5cac82f07685294365ad400ead27f |
| `features/projects/hooks/use-edit-project-form.spec.tsx` | dfdf746fd222fc8449498f39569b20f8bb628ce3183d76b0899883629b271628 |
| `features/projects/hooks/use-edit-project.spec.tsx` | 5e507f207a234dfb6043137586a5baf50a2085d8f4a5c5192498be51147b653e |
| `features/projects/hooks/use-project-state.spec.tsx` | 6bc56f9fb96b1efd0e2ec196567960664edc1250e27b00ed37c0fe108e260c3c |
| `hooks/use-guarded-navigate.spec.tsx` | 59daa8d9d31be4ef909b76ccd19c009b6b90806159faab121e10a3df8830324a |
| `hooks/use-leave-guard-state.spec.tsx` | d1d84e65416655815aa4ef408d3800892703c442738080a82833c7ea2c4dab04 |
| `hooks/use-leave-guard.spec.tsx` | a236b22d30bf8a3a9f6b0abbcc641cc290619e36aa01995f509f9cc0b4af561c |
| `hooks/use-session-ended-redirect.spec.tsx` | 1d23c8439736784740435bd8595f79e016c662a2a1aa4be7e2cb9e6d5a603386 |
| `hooks/use-unsaved-changes-guard.spec.tsx` | 26cf16e5188ae7cdd7eb740c7d96ac7bb318d382c1fe79db159cd68a2d449d34 |
| `lib/utils/history-sentinel.spec.ts` | 04c48e749a65659d04549ef244d692806ff067c4d50c36824e189d6660bf4e02 |
| `lib/utils/leave-listeners.spec.ts` | 58fba87ef447c4fbe3faf295ed5100613297764298fb9f5bca37ec5ba48217fa |
| `lib/utils/restore-focus.spec.tsx` | b65aa75121ab77857487879be8748aa3b96c808898b4512d4efab94ab30239d3 |
| `providers/leave-guard-provider.spec.tsx` | 6e0d1efd99af0fee88e9867d72b8964ac80a0d942f02b846c745e311e1cbbb6d |
| `test/fake-leave-guard.tsx` | 110a62cf48367f5850500d3890be58117dab29b06dba42d4541b10e55b9428f6 |
| `test/render-with-i18n.tsx` | d6290467f23985009d6e513956f3f051f0ffe7b3e3f915b228db425c14de15aa |
