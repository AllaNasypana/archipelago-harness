---
artifact_type: specification
story: US-02-06-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T21:29:25Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-06-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-11-26T21:27:01Z, from: SPEC_REVIEW, key: changes_required }
---

# US-02-06-web — Align the Create Project page with the approved mockup

## Summary

The Create Project page moves onto the shared left-aligned page column (`max-w-6xl`, card
`max-w-3xl`), gets a "Projects" back link above its title, and loses the divider above the form
actions. Behavior, validation, strings and the BFF are untouched. The column gets one home for
the whole `projects` segment (see Design → Route).

## Acceptance criteria

- **AC-1** Given `/<locale>/projects/create` on a viewport ≥ 1440 px, when the page renders, then
  the title starts at the same left edge as on `/<locale>/projects/<id>`, and the form card is
  at most `max-w-3xl` wide, left-aligned in the column. _(design README Page column; C1)_
  Manual at HUMAN_ACCEPTANCE (screenshot, next to Details and mockup 02 Default).
- **AC-2** Given the page, when it renders in `en` or `uk`, then a link named "Projects" /
  "Проєкти" sits above the title and has `href` `/<locale>/projects`; it is reachable by keyboard
  with the visible focus of the `link` utility. _(NFR-005, BR-032, R1–R3)_ Automated: page spec
  in both locales (the page's wiring) and header component spec (role, name, `href`, DOM order).
- **AC-3** Given the form, when it renders, then the actions container has no `border-t` and
  Cancel precedes Create Project in DOM order. _(design README Create and Edit, R6, C1)_
  Automated: one structural class assertion (accepted ADR-001 exception, C1).
- **AC-4** Given everything US-02-01-web delivered, when this story is done, then fields,
  validation, submit, duplicate and failure handling and navigation behave as before and no
  string changes. _(PRJ-AC-005, PRJ-AC-007, FR-012, D-02-13)_ Automated: the existing create
  specs stay green unchanged.
- **AC-5** Given a 360 px viewport, when the page renders, then there is no horizontal page
  scroll. _(NFR-006, design README Mobile)_ Manual at HUMAN_ACCEPTANCE (screenshot).

## Out of scope

- Behavior, validation, submit or api change (AC-4); Edit page and the EPIC-06 onboarding step
  (they inherit the divider removal, R5, and build their own page header).
- The Projects list page the link opens (US-02-02-web, R2); the stale toast line in the design
  README (drift); Dashboard and Account columns.
- Not binding, per context: D-02-05 (no NestJS read here), D-02-06/07/08/12, ADR-004, ADR-015,
  ADR-016 §6 (unchanged by AC-4).

## Design — web

**Route** (`src/app/[locale]/(protected)/projects/`)

| Item                         | Change                                                                                                                                                                                                                                                                                                               |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout.tsx` (new)           | Segment layout owning the page column `mx-auto flex w-full max-w-6xl flex-col gap-6` around `{children}`; typed `LayoutProps<'/[locale]/projects'>`; cite `next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`. Keeps the one-line comment: it wraps the segment's pages and their `not-found.tsx` |
| `[id]/layout.tsx`            | Deleted: its only content moves up, so the class string has one home (pattern 09) and the future list page (US-02-02-web) inherits it. Details and its `not-found.tsx` keep the same column (pattern 06)                                                                                                             |
| `create/page.tsx`            | Drops its inline column. Returns a fragment (so the layout's `gap-6` spaces its two children): `ProjectPageHeader` (back link, title, subtitle), then `<div className="card w-full max-w-3xl p-6 sm:p-8"><CreateProjectForm /></div>`; `generateMetadata` unchanged                                                  |
| `create/page.spec.tsx` (new) | Page-level test for AC-2 (see Verification)                                                                                                                                                                                                                                                                          |

Server Component, still `async` with `resolveLocale(params)`; no read, static frame (pattern 06,
D-02-05). Back link: `backHref` `/${locale}/projects`, `backLabel`
`getMessages(locale).appShell.nav.projects`.

**Components** (`features/projects/`, roles per pattern 08)

| File                                            | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/project-page-header.tsx`            | Wrap the `h1` in one `<div className="min-w-0">` (as `ui.pageHeader` in `_shared/mockup.js` and today's Create page), the header's second item after the link. Add optional prop `subtitle?: string`, rendered as `<p className="page-subtitle">` after the `h1` inside that wrapper (title-to-subtitle gap 4px from `page-subtitle`, not the header's `gap-3`). Without `subtitle` no `p` renders; Details, NotFound and LoadError pass none and look unchanged (a block wrapper around the `h1` only) |
| `index.ts`                                      | Export `ProjectPageHeader` (the page needs it)                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `components/create-project-form.tsx`            | Actions div: remove `border-t border-border pt-6`; keep `flex flex-col-reverse gap-3 sm:flex-row sm:justify-end`. The form renders no surface (pattern 08)                                                                                                                                                                                                                                                                                                                                              |
| `components/project-page-header.spec.tsx` (new) | Tests for AC-2 and the subtitle slot                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `components/create-project-form.spec.tsx`       | One added test for AC-3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Reused: `Link`, `link` utility, `ArrowLeft` `aria-hidden`, `page-title`, `page-subtitle`, `card`.
**New class, component or style: none.** The one shared-code change needing approval at the
spec gate is the move of the column into `projects/layout.tsx` with `[id]/layout.tsx` deleted
(alternative: keep both and copy the class string, rejected by pattern 09).

**Form** — unchanged (fields, Zod schema, submit, vectors).

**UI states** — unchanged (Default, Validation, Duplicate, Loading, Error per mockup 02 as built).
The header and card are static in every state.

**Design** — `02-create-project.html` Default (column, back link, subtitle, card, no divider);
`foundations/index.html` (Page column, Page header, Form template); `03-project-details.html`
(same left edge). Content area only; app shell untouched (D17).

**Strings** — none new. Back link reuses `appShell.nav.projects` ("Projects" / "Проєкти", R1);
`projects.create.heading` / `subtitle` unchanged.

**BFF and data** — none; no route handler, api client call or session effect.

**Accessibility** — back link is a real link in tab order before the `h1` (`tabIndex={-1}` kept),
visible 2px ring from `link`, icon `aria-hidden`, label is the accessible name (NFR-005). Below
`sm` one column, no horizontal page scroll at 360 px (NFR-006); `min-w-0`/`break-words` already
on the header.

## Verification

| AC   | Method                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | Manual: `/en/projects/create` at ≥ 1440 px beside `/en/projects/<id>` and mockup 02 Default; screenshots                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| AC-2 | `create/page.spec.tsx`, after `dashboard/page.spec.tsx`: await `CreateProjectPage(params(locale))` and walk the returned element tree without rendering it (`CreateProjectForm` is never rendered; `vi.mock('@/features/projects')` is allowed). `it.each(en, uk)`: one `ProjectPageHeader` element with `backLabel` "Projects" / "Проєкти", `backHref` `/<locale>/projects`, `title` and `subtitle` from `projects.create.heading` / `subtitle`; the card `div` (`card w-full max-w-3xl p-6 sm:p-8`) wraps `CreateProjectForm` and follows the header; no element carries the column class. `project-page-header.spec.tsx`: `it.each(en, uk)` `getByRole('link', { name })` with that `href`; link precedes `h1` (`compareDocumentPosition`); subtitle in the same wrapper as the `h1` when given, no `p` otherwise |
| AC-3 | `create-project-form.spec.tsx`: the Cancel link's parent has no `border-t` class and Cancel precedes the submit button                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| AC-4 | Existing create specs (form, hook, schema, request, utils, fields) and Details/NotFound/LoadError specs unchanged and green; `pnpm lint`, `typecheck`, `test` for `@archipelago/web`. Manual at HUMAN_ACCEPTANCE: `/en/projects/<missing id>` shows NotFound in the same column (layout move)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| AC-5 | Manual: 360 px, screenshot of `/en/projects/create`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Open points

- Pattern 06 says the column shared by a page and its `not-found.tsx` "lives in the segment
  `layout.tsx`"; after this story it lives in the parent `projects/layout.tsx`. Wording change
  to promote at HUMAN_ACCEPTANCE: "in the nearest segment `layout.tsx` that covers them".
- Edit (US-02-04-web) will reuse `ProjectPageHeader` with `subtitle`; Details keeps its own
  header without one.

## Feedback addressed

| Finding           | Change                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| F1 (blocking)     | Components → `project-page-header.tsx`: one `div.min-w-0` wraps the `h1` and the optional subtitle                                          |
| F2 (blocking)     | New `create/page.spec.tsx` per `dashboard/page.spec.tsx` (label, `href`, title, subtitle, card wraps form) in en and uk; Open point removed |
| F3 (non-blocking) | Pattern 06 wording under Open points; layout comment kept; page returns a fragment                                                          |
| F4 (non-blocking) | Flag kept; Verification AC-4 adds the manual NotFound column check                                                                          |
