---
artifact_type: specification
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:20:04Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-29-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-27-web/spec.md, version: 1 }
risk: normal
---

# US-00-29-web — Give each Auth component its own folder

## Summary

The 32 component files and 22 specs of `apps/web/src/features/auth/components` move into 20
kebab-case top-level folders (main in `index.tsx`, its spec in `index.spec.tsx`, single-owner
parts flat beside it), per D-04-35 and D-04-40. The folder guard of US-00-27-web gains the root.
Only import paths change; nothing visible changes and callers keep the same public paths.

## Acceptance criteria

- **AC-1** Given `src/features/auth/components` after the move, then it holds exactly the 20
  folders of Design → Move table and no other entry; each has the main in `index.tsx`, its spec
  (where one exists) in `index.spec.tsx`, and the listed parts with their specs flat beside it
  under their current file names; no nested sub-folder. _(D-04-35, D-04-40, context Move table)_
- **AC-2** Given a `.tsx` file (component or spec) directly in `src/features/auth/components`,
  then `src/components/component-folders.spec.ts` fails and its message names it as
  `features/auth/components/<file>`; the real root passes. _(D-04-35)_
- **AC-3** Given sign in, registration, the password pages, Continue with Google and the session
  pages, then nothing visible changes: every existing test passes with the expectations it had,
  changed only in import paths (moved specs and the guard's root list, comment and title), and
  `pnpm --filter @archipelago/web lint typecheck test build` pass with no new warning. _(D-04-35,
  NFR-005, C2)_
- **AC-4** Given a caller outside `features/auth/components` (`features/auth/index.ts`, `app/`
  specs, `features/goals` and `features/projects` specs), then its import and `vi.mock` text is
  byte-for-byte the same as before and resolves to the moved `index.tsx`. _(D-04-35, context R6)_

## Out of scope

- `lib/auth`, `app/api`, the feature's `hooks/`, `utils/`, `requests/`, `schemas/`, `actions/`,
  `types.ts`, `constants.ts`, `server.ts`, `index.ts` (clarification Out of scope, D-04-39): no
  file there changes. `auth/components` has no flat `.ts`, so D-04-37 moves nothing (context R1).
- Any behaviour, string, class or visible change; renaming any part.
- Edits to pattern 08, `web-patterns.md` or the module map (context R8; pattern 08 already states
  the feature rule).
- A manual browser pass (C2).
- `features/projects`, `features/goals` (US-00-30-web, US-00-31-web; D-04-36 item 1).
- Context Sources NFR-005 Forms/Menus, FR-051, NFR-006, NFR-007: no markup, key handling or
  style changes, so they stay met by the unchanged specs; nothing to design.

## Design — web

### Route

None: no `app/` file changes. `<name>` → `<name>/index.tsx` comes from `apps/web/tsconfig.json`
(`moduleResolution: "bundler"`, `paths "@/*"`) and Vitest tsconfig paths, not from Next.js;
folders outside `app/` are the project's
(`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` →
"Store project files outside of `app`"; US-00-27-web spec → Route).

### Move table

All paths under `apps/web/src/features/auth/components/`. `git mv` so Git shows renames. Main:
`<n>.tsx` → `<n>/index.tsx`, `<n>.spec.tsx` → `<n>/index.spec.tsx`. Part: `<p>.tsx` (+ `<p>.spec.tsx`)
→ `<owner>/<p>.tsx` (+ `<owner>/<p>.spec.tsx`).

| Folder (main)            | Spec | Parts flat inside (spec)                           | Top level because                                 |
| ------------------------ | ---- | -------------------------------------------------- | ------------------------------------------------- |
| `account-email-fallback` | yes  | —                                                  | `index.ts`                                        |
| `account-email-gate`     | yes  | `account-email` (yes), `resend-verification` (yes) | `index.ts`                                        |
| `forgot-password`        | yes  | `check-inbox`, `forgot-password-form`              | `index.ts`                                        |
| `google-sign-in`         | yes  | `google-button`, `google-consent`, `or-divider`    | `index.ts`, `session-recovery`                    |
| `google-sign-in-alert`   | yes  | —                                                  | `index.ts`, `session-recovery`                    |
| `login-notice`           | yes  | —                                                  | `index.ts`                                        |
| `new-tab-link`           | no   | —                                                  | `google-consent`, `terms-consent`                 |
| `password-checklist`     | yes  | —                                                  | `register-form`, `reset-password-form`            |
| `register-form`          | yes  | `registration-incomplete`, `terms-consent`         | `index.ts`                                        |
| `reset-password`         | yes  | `reset-password-form`                              | `index.ts`                                        |
| `session-gate`           | yes  | —                                                  | `index.ts`                                        |
| `session-recovery`       | yes  | —                                                  | `index.ts`                                        |
| `shell-profile`          | yes  | —                                                  | `index.ts`                                        |
| `shell-profile-menu`     | yes  | —                                                  | `index.ts`, `shell-profile`, goals/projects specs |
| `sign-in-form`           | yes  | —                                                  | `index.ts`                                        |
| `signed-out-listener`    | no   | —                                                  | `index.ts`                                        |
| `unverified-banner-gate` | yes  | `unverified-banner` (yes)                          | `index.ts`                                        |
| `verify-email-fallback`  | yes  | —                                                  | `index.ts`                                        |
| `verify-email-gate`      | yes  | `verify-email` (yes)                               | `index.ts`                                        |
| `welcome-feature`        | yes  | —                                                  | `index.ts`                                        |

Totals: 20 mains + 12 parts = 32 `.tsx`; 18 `index.spec.tsx` + 4 part specs = 22. Parts with no
spec: `check-inbox`, `forgot-password-form`, `google-button`, `google-consent`, `or-divider`,
`registration-incomplete`, `terms-consent`, `reset-password-form`.

### Import rules after the move

| Importer → target                                                        | Form                                                  |
| ------------------------------------------------------------------------ | ----------------------------------------------------- |
| File → a part in the same folder                                         | `./<p>` (unchanged text)                              |
| Spec in a folder → its own main                                          | `./index`                                             |
| File in a folder → another top-level folder                              | `../<folder>`                                         |
| File in a folder → `hooks/`, `utils/`, `requests/`, `types`, `constants` | `../../<role>/…` (was `../<role>/…`), incl. `vi.mock` |
| Anything outside `features/auth/components`                              | unchanged (AC-4)                                      |

Imports that change (graph at 3bd01bc):

- Every `../hooks/`, `../utils/`, `../requests/`, `../types`, `../constants` import and
  `vi.mock` in a moved file → `../../…`.
- Spec self-imports of the 18 mains (e.g. `./account-email-gate` → `./index`).
- To a sibling folder: `session-recovery/index.tsx` → `../google-sign-in`,
  `../google-sign-in-alert`, `../sign-in-form`; `shell-profile/index.tsx` and its spec →
  `../shell-profile-menu`; `register-form/index.tsx` and `reset-password/reset-password-form.tsx`
  → `../password-checklist`; `google-sign-in/google-consent.tsx` and
  `register-form/terms-consent.tsx` → `../new-tab-link`; `google-sign-in/index.spec.tsx` →
  `../register-form`, `../sign-in-form`; `google-sign-in-alert/index.spec.tsx` → `../sign-in-form`.
- Unchanged text: imports of parts from their owner (`./account-email`, `./resend-verification`,
  `./check-inbox`, …) and the relative `vi.mock('./account-email')`, `vi.mock('./unverified-banner')`,
  `vi.mock('./verify-email')` in the gate specs: the part sits in the same folder, so the module id
  still matches the import of `index.tsx`.
- `features/auth/index.ts` lines `./components/<name>` and the outside deep imports and `vi.mock`
  of `@/features/auth/components/<name>` (context → Existing code) stay byte-for-byte: every
  target is a top-level folder.

### Tests

| File                                       | Change                                                                                                                                                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/component-folders.spec.ts` | Append `'features/auth/components'` to `GUARDED_ROOTS`; add it to the root comment; add `US-00-29-web` to the `describe` title. No new fixture: the existing feature-root fixture already proves a feature root names its file (AC-2) |
| 22 moved specs                             | Import paths only, per the rules above; expectations, cases and mocks' shapes unchanged (AC-3)                                                                                                                                        |

Scanners (`session-gating.spec.ts`, `intl-scan.spec.ts`, `server-entries.spec.ts`,
`theme.spec.ts`) hold no literal path into `features/auth/components`: unchanged (context →
Existing code). No config, doc or test outside `src/` names an auth component path (grep at
3bd01bc).

### Components

No component added or changed beyond import lines; each file keeps its role (pattern 08).
`'use client'` stays as it is in each of the 23 files that have it.

### Form, UI states, BFF and data

None: no form, state, request, route handler, cookie or session change (C1).

### Design

None: no visible change, no token or class added; no mockup.

### Strings

None: no `en` / `uk` key added or changed.

### Accessibility

Unchanged; carried by the moved specs of `sign-in-form`, `register-form`, `forgot-password`,
`reset-password`, `shell-profile-menu`, `google-sign-in` (NFR-005, FR-051).

## Open points

- AC-1 evidence: the guard (AC-2), typecheck and build resolving every import, and the test run;
  `git diff -M --stat 3bd01bc` shows the 54 files as renames into the 20 folders of the Move
  table (as US-00-27-web and US-04-22-web; no extra listing test).
- Size exception (story Notes): the diff is a mass rename; reviewers read it with rename detection.
- Promote at HUMAN_ACCEPTANCE: nothing new (context R8).
