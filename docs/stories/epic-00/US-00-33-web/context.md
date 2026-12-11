---
artifact_type: context
story: US-00-33-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T23:13:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-00/US-00-33-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: apps/web/AGENTS.md, commit: 87090850634c }
  - { path: apps/web/docs/web-patterns.md, commit: 3bd01bc80b2e }
  - { path: docs/architecture/module-map.md, commit: 50121c065dd6 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: c4bf11163a90 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: c2a999781b2d }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-00-33-web — Context

## Story in one line

A pure move with import rewrites, no behaviour change: the three shared class-string files
(`field-surface.ts`, `popover-surface.ts`, `button-variants.ts`) go from `src/components/ui` to
`src/styles`, the shared helper `field-label-id.ts` to `src/lib/utils`; `toast-pause-context.ts`
stays as the only flat file of `components/ui` (D-04-46, amending D-04-37).

## Sources

### docs/stories/epic-04/decisions.md

#### D-04-46 — Decision

> - **Decision:** The flat non-component files leave `apps/web/src/components/ui`:
>   1. Styles: `field-surface.ts` (`fieldSurface`), `popover-surface.ts` (`popoverSurface`,
>      `popoverItem`) and `button-variants.ts` (`buttonVariants`, `cva`) move as they are to
>      `apps/web/src/styles/`, as `.ts` files next to the CSS; only import paths change.
>   2. Functions: `field-label-id.ts` (`fieldLabelId`) moves to `apps/web/src/lib/utils/`.
>   3. `toast-pause-context.ts` stays flat in `components/ui`, as the contexts of `src/providers`
>      do (D-04-38).
>   4. No behaviour change. Delivered by US-00-33-web, a foundation web story.

#### D-04-46 — Amends

> - **Amends:** D-04-37 ("a shared non-component file stays flat in `components/ui`") and the lines
>   of web patterns 08 and 09 that name these paths; the lines of 09a, 10a and `apps/web/AGENTS.md`
>   that name them are promoted with them at US-00-33-web's HUMAN_ACCEPTANCE (its Notes; 09a,
>   10a and `apps/web/AGENTS.md`: placement by backlog-sync, to be confirmed at
>   HUMAN_BACKLOG_APPROVAL).

#### D-04-37 — Decision

> - **Decision:** A non-component file (a hook, a helper, a variants or surface file, a context)
>   used by one component only lives in that component's folder with its test (e.g.
>   `components/ui/date-picker/use-date-picker.ts`, `calendar-date.ts`), also when it lives in
>   `src/hooks` or `src/lib/utils` today. A non-component file shared by two or more components, or
>   imported from outside the area, stays where it is with its path unchanged (in `components/ui`:
>   `button-variants.ts`, `field-surface.ts`, `popover-surface.ts`, `field-label-id.ts`,
>   `toast-pause-context.ts`, flat).

#### D-04-37 — Amended

> - **Amended:** by D-04-46 (owner, 2026-12-12): of the flat files listed above, only
>   `toast-pause-context.ts` stays in `components/ui`; `button-variants.ts`, `field-surface.ts`
>   and `popover-surface.ts` move to `src/styles/`, `field-label-id.ts` to `src/lib/utils/`
>   (US-00-33-web).

#### D-04-38 — Decision (contexts stay flat)

> The non-component files
> there (`form-dialog-context.ts`, `leave-guard-context.ts`) follow D-04-37.

#### D-04-35 — No behaviour changes

> No behaviour changes.

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/adr/ADR-001-web-testing.md

#### Decision 1

> 1. **Vitest + Testing Library** for unit, hook and component tests in `apps/web`.

### docs/design/README.md

#### HTML mockups — shared copies

> - `mockups/_shared/mockup.js` holds the app shell and copies of the shared class strings
>   (`button-variants.ts`, `field-surface.ts`, `utilities.css`, `components.css`). Stories never
>   write `docs/design/` (`stage-map.yaml` → `write_paths`), so the copies are brought in line with
>   `apps/web` when the next epic's mockups are prepared (step 1 below).

## Existing code

All paths under `apps/web/src/`; counts at `eabcdfb` (match story Notes).

| What                                            | Where                                              | Importers (code and specs)                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `buttonVariants` (`cva`, directive-free)        | `components/ui/button-variants.ts`                 | 24: `components/ui` (`button`, `button/index.spec`, `button-link`, `error-toast`, `date-picker/date-picker-calendar`), `components/layout` (`app-error-page`, `brand-link`), `features/auth` (`account-email-gate/resend-verification`), `features/i18n` (`locale-toggle`), specs of `goals` (6), `projects` (7), `contributions` (2) |
| `fieldSurface`                                  | `components/ui/field-surface.ts`                   | 8: `date-picker`, `input` + spec, `select` + spec, `select/select-search-field`, `textarea` + spec                                                                                                                                                                                                                                    |
| `popoverSurface`, `popoverItem`                 | `components/ui/popover-surface.ts`                 | 3: `date-picker`, `dropdown-menu`, `select`                                                                                                                                                                                                                                                                                           |
| `fieldLabelId`                                  | `components/ui/field-label-id.ts`                  | 4: `date-picker`, `field` + spec, `features/contributions/components/contribution-filter-gate/contribution-filter-bar.tsx`                                                                                                                                                                                                            |
| `ToastPauseContext`, `useIsToastPaused` (stays) | `components/ui/toast-pause-context.ts`             | 3: `toaster`, `error-toast/use-toast-lifetime` + spec                                                                                                                                                                                                                                                                                 |
| Folder guard (flat `.tsx` only, 8 roots)        | `components/component-folders.spec.ts`             | unchanged by the story; does not check flat `.ts`                                                                                                                                                                                                                                                                                     |
| `accent-bright` users list                      | `styles/theme.spec.ts` (`sourceFiles`, recursive)  | none of the four files contains `accent-bright`: list unchanged                                                                                                                                                                                                                                                                       |
| DatePicker source guards                        | `components/ui/date-picker/index.spec.tsx` `FILES` | five date-picker files, none of the moved ones: unchanged                                                                                                                                                                                                                                                                             |
| Server-entry guard                              | `features/server-entries.spec.ts`                  | flags `'use client'` and feature `components/`/`hooks/`; none of the moved files has a directive                                                                                                                                                                                                                                      |
| Tailwind entry                                  | `app/globals.css`                                  | imports `tailwindcss` and the three `styles/*.css`; no `@source` line                                                                                                                                                                                                                                                                 |
| Alias                                           | `tsconfig.json` `paths "@/*": ["./src/*"]`         | `@/styles/<name>` and `@/lib/utils/field-label-id` resolve with no config change                                                                                                                                                                                                                                                      |

No dependency spec contract is consumed: US-00-27-web (spec, Move table → "Stay flat") is the
move that left these five files flat; this story moves four of them on. Its "Import rules after
the move" table applies to the new paths: a file in a `components/ui` folder imports
`@/styles/<name>` / `@/lib/utils/field-label-id`, never a relative path out of its folder.

## Answered by the repository

| #   | Question                                                     | Answer                                                                                                                                                                                                                                                                                             | Source                                                                                                                            |
| --- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| R0  | Which epic AC, flow, PRD line or other ADR binds?            | None: Contributions behaviour is unchanged; no api call, date, ID, error, name or formatting; ADR-021 is `Proposed`, not binding                                                                                                                                                                   | D-04-46 item 4, ADR-021 Status                                                                                                    |
| R1  | Do the moved files change content?                           | No: moved as they are, only import paths change (Git renames)                                                                                                                                                                                                                                      | D-04-46 items 1, 2, 4                                                                                                             |
| R2  | Does `toast-pause-context.ts` move?                          | No; it stays flat, its 3 importers are untouched                                                                                                                                                                                                                                                   | D-04-46 item 3, D-04-38                                                                                                           |
| R3  | Is a re-export left at an old path?                          | No: nothing remains at the four old paths                                                                                                                                                                                                                                                          | story AC-3                                                                                                                        |
| R4  | Does any file name the four paths other than an import line? | No (grep of `src` at `eabcdfb`): no spec reads them by literal path                                                                                                                                                                                                                                | Existing code                                                                                                                     |
| R5  | Does the folder guard need a change?                         | No: it checks flat `.tsx`; the files are `.ts`                                                                                                                                                                                                                                                     | `component-folders.spec.ts`, story Notes                                                                                          |
| R6  | Do server code paths still work?                             | Yes: none of the four has `'use client'`; `buttonVariants` stays directive-free for Server Components                                                                                                                                                                                              | pattern 09 (`ButtonLink` bullet), files                                                                                           |
| R7  | Who edits the docs that name the old paths?                  | Nobody in the story stages: promoted at HUMAN_ACCEPTANCE (patterns 08, 09, 09a, 10a; `apps/web/AGENTS.md` tree `styles/` line and Styling paragraph)                                                                                                                                               | D-04-46 Amends, story Notes                                                                                                       |
| R8  | Does the design README or `mockup.js` go stale?              | No: it names the files by file name only; stories never write `docs/design/`                                                                                                                                                                                                                       | design README quote above                                                                                                         |
| R9  | Any Next.js API or convention involved?                      | No: plain project files outside `app/`                                                                                                                                                                                                                                                             | `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/02-project-structure.md` → "Store project files outside of `app`" |
| R10 | Does Tailwind still generate the moved class strings?        | Yes, expected: they are found today by automatic source detection in `src/components/ui/*.ts`; `src/styles/*.ts` is under the same `src/` root, not git-ignored, and no `@source` / `@source not` line exists. The plan may add one spot check of the built CSS (jsdom cannot see a missing class) | `app/globals.css`, `styles/*.css`, root `.gitignore` (ignores only `apps/web/src/generated/` under `src`)                         |
| R11 | Any string, token, class or mockup change?                   | No                                                                                                                                                                                                                                                                                                 | story ("UI: no visible change. Strings: none.")                                                                                   |

## Questions for the human

### Q1 [acceptance] — non-blocking

- **Question:** How is AC-3 ("the only flat file of `components/ui` is `toast-pause-context.ts`;
  nothing left at the four old paths") proven: by a new assertion in
  `component-folders.spec.ts` that the flat files of `components/ui` are exactly
  `['toast-pause-context.ts']`, or by typecheck/build plus the review's file listing only?
- **Why it matters:** the story Notes say the guard "checks flat `.tsx` only and needs no
  change" (R5); kept that way, AC-3 has no automated proof (typecheck only shows that no import
  points at an old path) and a later shared `.ts` could reappear there unnoticed. Adding the
  assertion deliberately goes beyond that Note.
- **Recommended:** one assertion in the existing guard (no new file), since D-04-46 states the
  end layout; otherwise AC-3 is proven by the review's file listing.

## Needs an ADR

None.

## Drift

- Rule files vs D-04-46: pattern 08 (component-folder bullet "stays flat as `.ts`
  (`button-variants.ts`)"), pattern 09 (table row "An interactive element… `src/components/ui`
  (variants via `cva`)", the `popoverSurface` and `buttonVariants` bullets), 09a (Button row),
  10a (`fieldSurface` bullet) and `apps/web/AGENTS.md` (Styling paragraph, `styles/` tree line)
  still name the old paths. D-04-46 is the owner's later decision and explicitly amends them; the
  text is updated at this story's HUMAN_ACCEPTANCE (R7). Later stages follow D-04-46 for these
  four paths and the rule files for everything else.

## Mockups (web)

None: no visible change.
