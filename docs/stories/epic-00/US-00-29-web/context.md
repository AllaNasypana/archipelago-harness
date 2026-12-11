---
artifact_type: context
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:17:10Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 3bd01bc80b2e }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
---

# US-00-29-web — Context

## Story in one line

Move the 32 component files and 22 specs of `apps/web/src/features/auth/components` into one
kebab-case folder per top-level component (D-04-35, D-04-40), add the root to the folder guard of
US-00-27-web, rewrite only import paths; no behaviour, string or visible change; public paths
(`@/features/auth`, `@/features/auth/server`) unchanged.

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-35

> - **Decision:** Every component under `apps/web/src/components/ui`, `components/layout` and every
>   `features/<feature>/components` has its own kebab-case folder named after it (e.g.
>   `components/ui/date-picker/`): the main component in the folder's index file, the components
>   that belong only to it and their tests in the same folder. Import paths of the main component
>   stay as they are (`@/components/ui/date-picker` resolves to the folder). This supersedes, for
>   component folders only, the line "No `index.ts` inside subfolders" of web pattern 08: a
>   component folder's index file is the component, not a public API; the feature's `index.ts` /
>   `server.ts` stay its only public entries and files inside a feature still import each other
>   directly. No behaviour changes. Where a non-component file used by one component (a hook, a
>   variants or surface file, a context) goes is settled at the clarification of US-00-27-web and
>   promoted with the rule. Delivered area by area (D-04-36).

#### D-04-36 item 1

> 1. One web story per area (`story_rules.small`: one feature folder), each a move with import
>    rewrites and no visible change: `components/ui` first (US-00-27-web, it sets and promotes
>    the rule), then `features/contributions` (US-04-22-web) before the Project stories so they
>    are written in the new layout, then `components/layout` with `features/i18n`
>    (US-00-28-web; i18n has three components; replaced by US-00-32-web, which adds
>    `src/providers`, D-04-38), `features/auth` (US-00-29-web),
>    `features/projects` (US-00-30-web), `features/goals` (US-00-31-web). Foundation IDs except
>    `contributions`, which is this epic's feature.

#### D-04-37

> - **Decision:** A non-component file (a hook, a helper, a variants or surface file, a context)
>   used by one component only lives in that component's folder with its test (e.g.
>   `components/ui/date-picker/use-date-picker.ts`, `calendar-date.ts`), also when it lives in
>   `src/hooks` or `src/lib/utils` today. A non-component file shared by two or more components, or
>   imported from outside the area, stays where it is with its path unchanged (in `components/ui`:
>   `button-variants.ts`, `field-surface.ts`, `popover-surface.ts`, `field-label-id.ts`,
>   `toast-pause-context.ts`, flat). This replaces, for single-owner files, the lines "Hooks used
>   only by `components/layout` or `components/ui` live in `src/hooks`" and "A helper for
>   `components/ui`, `components/layout` or `src/hooks` lives in `src/lib/utils/`" of web pattern 08;
>   promoted with the rule of D-04-35 at US-00-27-web's HUMAN_ACCEPTANCE.

#### D-04-39

> - **Decision:** In `features/<feature>`, a hook or util used by one component only stays in the
>   feature's `hooks/` or `utils/` (pattern 08's feature tree), with its spec beside it; it does not
>   move into the component's folder. D-04-37's move of single-owner files concerns `src/hooks` and
>   `src/lib/utils` (code of `components/ui`, `components/layout`, `src/providers`), not a feature's
>   own role folders. The component folders of a feature hold components and their tests only.

#### D-04-40

> - **Decision:** Under `features/<feature>/components`, a component whose only importers are in one
>   component folder is a part of that folder and sits flat in it, also when it is a part of a
>   part (`goal-contributions/` holds its gate, view and table side by side): no nested
>   sub-folders. A component imported from two or more component folders gets its own top-level
>   folder (the `dialog-overlay` precedent of US-00-27-web). Test harnesses in `src/test/` do not
>   count as importers.

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 Forms, Menus

> - Forms: the Tab order follows the visual order; Enter follows FR-051.
> - Menus: arrow-key navigation as in FR-045.

#### FR-051 last AC

> - Sign in, registration and the password forms are not changed: Enter submits them.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

## Existing code

All paths under `apps/web/src/`. Import graph read at 3bd01bc (component dir last changed
53bf44b262fc).

| What                                   | Where                                                                                                                                                                                                                                                                                                                                                                                  | Use                                                                                                                                                                                                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Folder rule (promoted)                 | pattern 08, bullet "Every component of `components/ui`…"                                                                                                                                                                                                                                                                                                                               | binding layout: main in `index.tsx`, its spec `index.spec.tsx`, parts flat under their names                                                                                                                                                              |
| Folder guard                           | `components/component-folders.spec.ts`, `GUARDED_ROOTS` (5 roots, `src/`-relative)                                                                                                                                                                                                                                                                                                     | append `'features/auth/components'` (AC-2); the existing contributions and providers fixtures already cover a feature-style root; US-04-22-web and US-00-32-web each extended the root comment and the `describe` title. A new fixture is the spec's call |
| Dependency spec                        | `docs/stories/epic-00/US-00-27-web/spec.md`                                                                                                                                                                                                                                                                                                                                            | guard behaviour, rename-only diff, `git mv`, import-rule table; quoted nothing here                                                                                                                                                                       |
| Precedent, feature area                | `features/contributions/components/*/` (US-04-22-web)                                                                                                                                                                                                                                                                                                                                  | cross-folder `../<other>` and role folders as `../../hooks/…`, `../../utils/…`; spec self-import `./index`                                                                                                                                                |
| Public entries                         | `features/auth/index.ts` (18 components + utils), `server.ts` (no component)                                                                                                                                                                                                                                                                                                           | `index.ts` lines become `./components/<name>` → unchanged text (resolves to the folder); `server.ts` untouched                                                                                                                                            |
| Deep imports from outside (specs only) | `app/[locale]/(auth)/{login,register,forgot-password,session-expired}/page.spec.tsx`, `(auth)/layout.spec.tsx`, `(public)/{verify-email,reset-password}/page.spec.tsx`, `(onboarding)/welcome/page.spec.tsx` (`await import`), `features/goals/components/{create,edit}-goal-form.spec.tsx`, `features/projects/components/{create,edit}-project-form.spec.tsx` (`shell-profile-menu`) | every target is a top-level folder below, so `@/features/auth/components/<name>` and its `vi.mock` keep resolving byte-for-byte (AC-3, AC-4)                                                                                                              |
| Role-folder imports                    | 43 lines in components and specs importing `../hooks/`, `../utils/`, `../types`, `../constants`, `../requests/`                                                                                                                                                                                                                                                                        | become `../../…` (D-04-39: hooks, utils stay)                                                                                                                                                                                                             |
| Relative `vi.mock`                     | `account-email-gate.spec` → `./account-email`, `unverified-banner-gate.spec` → `./unverified-banner`, `verify-email-gate.spec` → `./verify-email`                                                                                                                                                                                                                                      | parts stay in the same folder: text unchanged, module id still matches the import of `index.tsx`                                                                                                                                                          |
| Scanners                               | `session-gating.spec.ts` (walks `features/auth` recursively), `intl-scan.spec.ts` (exception `features/auth/utils/browser-time-zone.ts`), `server-entries.spec.ts`, `theme.spec.ts`                                                                                                                                                                                                    | no literal path into `features/auth/components`; unchanged                                                                                                                                                                                                |
| `'use client'`                         | 23 of 32 component files                                                                                                                                                                                                                                                                                                                                                               | stays as it is in each moved file                                                                                                                                                                                                                         |

### Move table (from the import graph; D-04-40)

Top-level folder `<name>/index.tsx` (+ `index.spec.tsx` where a spec exists), 20:

| Folder                                                                                                                                           | Why top level                                                                     | Parts flat inside (spec beside, same name)                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `account-email-fallback`                                                                                                                         | `index.ts`                                                                        | —                                                                      |
| `account-email-gate`                                                                                                                             | `index.ts`                                                                        | `account-email` (+spec), `resend-verification` (+spec; part of a part) |
| `forgot-password`                                                                                                                                | `index.ts`                                                                        | `check-inbox`, `forgot-password-form`                                  |
| `google-sign-in`                                                                                                                                 | `index.ts`, `session-recovery`                                                    | `google-button`, `google-consent`, `or-divider`                        |
| `google-sign-in-alert`                                                                                                                           | `index.ts`, `session-recovery`                                                    | —                                                                      |
| `login-notice`                                                                                                                                   | `index.ts`                                                                        | —                                                                      |
| `new-tab-link` (no spec)                                                                                                                         | `google-consent` (in `google-sign-in/`) and `terms-consent` (in `register-form/`) | —                                                                      |
| `password-checklist`                                                                                                                             | `register-form` and `reset-password-form` (in `reset-password/`)                  | —                                                                      |
| `register-form`                                                                                                                                  | `index.ts`                                                                        | `registration-incomplete`, `terms-consent`                             |
| `reset-password`                                                                                                                                 | `index.ts`                                                                        | `reset-password-form`                                                  |
| `session-gate`, `session-recovery`, `shell-profile`, `sign-in-form`, `signed-out-listener` (no spec), `verify-email-fallback`, `welcome-feature` | `index.ts`                                                                        | —                                                                      |
| `shell-profile-menu`                                                                                                                             | `index.ts`, `shell-profile`, goals/projects specs                                 | —                                                                      |
| `unverified-banner-gate`                                                                                                                         | `index.ts`                                                                        | `unverified-banner` (+spec)                                            |
| `verify-email-gate`                                                                                                                              | `index.ts`                                                                        | `verify-email` (+spec)                                                 |

Totals: 20 mains + 12 parts = 32; specs: 18 `index.spec.tsx` + 4 part specs = 22.
`lib/api/verify-email.spec.ts` imports `lib/api/verify-email`, not the component.

## Answered by the repository

| #   | Question                                                                                                 | Answer                                                                                                                                                                                                                                                                      | Source                          |
| --- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| R1  | Do auth hooks / utils used by one component move into its folder?                                        | No; `hooks/`, `utils/`, `requests/`, `schemas/` stay; `auth/components` has no flat `.ts`, so D-04-37 moves nothing here                                                                                                                                                    | D-04-37, D-04-39, pattern 08    |
| R2  | Where do `new-tab-link` and `password-checklist` go?                                                     | Own top-level folders: imported from two component folders                                                                                                                                                                                                                  | D-04-40                         |
| R3  | Do specs of another folder (`google-sign-in.spec` → `register-form`, `sign-in-form`) count as importers? | Moot: every such target is top-level already                                                                                                                                                                                                                                | Move table                      |
| R4  | Name of a main's spec?                                                                                   | `index.spec.tsx`; part specs keep their names                                                                                                                                                                                                                               | pattern 08, US-04-22-web layout |
| R5  | How does a file import a sibling folder / a role folder?                                                 | `../<folder>` and `../../hooks/…`, as `features/contributions`                                                                                                                                                                                                              | US-04-22-web code               |
| R6  | Must outside deep imports change?                                                                        | No: all resolve to a top-level `index.tsx`                                                                                                                                                                                                                                  | Existing code                   |
| R7  | Is a Next.js API involved?                                                                               | No; `<name>` → `<name>/index.tsx` is TS `moduleResolution: "bundler"` + Vitest tsconfig paths; folders outside `app/` are the project's (`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` → "Store project files outside of `app`") | US-00-27-web spec → Route       |
| R8  | Docs edits (pattern 08, module map)?                                                                     | None needed: pattern 08 already covers feature components; the module map lists no auth file path                                                                                                                                                                           | pattern 08, module map          |
| R9  | Browser check?                                                                                           | ADR-021 is Proposed (not binding); no visible change, so no manual check: AC-3 is proven by the unchanged specs, typecheck and build                                                                                                                                        | ADR-021 status, AGENTS.md §10   |

## Questions for the human

### Q1 [scope] — non-blocking

- **Question:** Confirm `risk: normal`: the move includes `session-gate`, `account-email-gate`,
  `shell-profile-menu` (Log out) and `signed-out-listener`, whose files change only in import
  lines; `lib/auth`, `app/api`, `requests/`, `actions/` and `hooks/` are not touched.
- **Why it matters:** `high` would add the risk rules of the harness to REVIEW.
- **Recommended:** `normal`, as the story Notes state; the diff is rename-only plus import lines.

### Q2 [acceptance] — non-blocking

- **Question:** Is AC-3 "nothing visible changes" proven by the unchanged specs plus web
  `lint typecheck test build` alone, with no manual browser pass of the auth pages?
- **Why it matters:** a manual check would add a "Before accepting" row at HUMAN_ACCEPTANCE.
- **Recommended:** no manual check, as US-00-27-web and US-04-22-web; a wrong import fails
  typecheck or build.

## Needs an ADR

None.

## Drift

None.

## Mockups (web)

None: no visible change.
