---
artifact_type: context
story: US-02-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T21:20:31Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 0867d14dc03c }
  - { path: apps/web/AGENTS.md, commit: 71854e74160a }
  - { path: apps/web/docs/web-patterns.md, commit: 4d99e96722d2 }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: d726fa601f57 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d726fa601f57 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 4d99e96722d2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 876a4643c716 }
---

# US-02-06-web — Context

## Story in one line

A layout-only correction of the Create Project page built by US-02-01-web. It moves the page
onto the shared left-aligned page column (`max-w-6xl`, with the card at `max-w-3xl`), adds a
"Projects" back link above the title, and removes the divider above the form actions, as the
approved EPIC-02 HTML mockup and the design README Foundations require. No behavior, validation,
BFF or api change (PRJ-AC-005/007 stay as delivered).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-012 — acceptance

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 360 px width; no screen has horizontal page scroll at 360 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-AC-005

> - **PRJ-AC-005:** Priority must be explicitly selected from P1/P2/P3; no default value is selected in Create.

#### PRJ-AC-007

> - **PRJ-AC-007:** A successful Create yields an Active Project and redirects to Project Details.

#### §4 — Create Project route

> | Create Project (Default / Validation / Duplicate / Loading / Error) | `/projects/create` | Success → `/projects/[id]`. |

#### §4 — locale prefix

> URLs in this epic are written without the locale prefix: every UI route lives under `/<locale>/` (`/en/projects`, `/uk/projects`; `apps/web/docs/web-patterns.md` §10, D-01-10).

#### Carried over from EPIC-01 — D-01-09

> | D-01-09 | The Create Project form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it: the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation. |

#### Mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 360 px width.

### docs/design/README.md

#### Foundations — Page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Templates (Form)

> Form: header, the form in `.card p-6 sm:p-8`, fields
> `gap-6`, the actions last with no divider line, Cancel left of the submit.

#### Foundations — Mobile

> - **Mobile.** One column below `sm`; no horizontal page scroll at 360 px (NFR-006).

#### EPIC-02 — Create and Edit

> - **Create and Edit.** One form; no divider line above the actions. Create as built in
>   US-02-01-web differs in three places and is brought in line by a follow-up story: the page column is left-aligned (`max-w-6xl`, card `max-w-3xl`) instead of a
>   centered `max-w-3xl` page, a back link to Projects sits above the title, and the divider above
>   the actions goes.

### docs/stories/epic-02/decisions.md

#### D-02-13 — Decision

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
>   a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8). Create
>   navigates to `/<locale>/projects/<id>` (PRJ-BR-021) even before US-02-03-web delivers the page;
>   US-02-01-web tests assert the target URL, and the end-to-end landing and list inclusion are
>   checked at the acceptance of US-02-03-web and US-02-02-web.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

> - components with behavior (validation messages, disabled states, empty/error states),
>   queried by role and accessible name, not by CSS class;

## Not binding (checked)

- **D-02-05** (session read inside `<Suspense>`): the Create page makes no NestJS read. Its
  frame is static and stays that way (pattern 06). This story adds no read.
- **D-02-06/07/08/12, ADR-004, ADR-015** (field rules, vectors): unchanged. They are covered by
  the existing schema specs and are a regression concern only (AC-4).
- **ADR-016 §6** (no automatic retry after a failure): behavior already delivered by US-02-01-web;
  unchanged (AC-4).
- The other ADRs (002, 003, 005–014, 017, 018) do not touch a layout-only page change.

## Existing code

| What                                           | Where                                                                                                                                                                                                                                                           | Use                                                                                                                                                                                                                                                                               |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Create page                                    | `apps/web/src/app/[locale]/(protected)/projects/create/page.tsx`                                                                                                                                                                                                | Inline `mx-auto flex w-full max-w-3xl flex-col gap-6` column; `h1.page-title tabIndex={-1}` + `p.page-subtitle` (`projects.create.heading` / `subtitle`); `.card p-6 sm:p-8` around `CreateProjectForm`. This page changes.                                                       |
| Details segment column (precedent)             | `apps/web/src/app/[locale]/(protected)/projects/[id]/layout.tsx`                                                                                                                                                                                                | `mx-auto flex w-full max-w-6xl flex-col gap-6`. It wraps the page and its `not-found.tsx` (pattern 06). There is no `projects/layout.tsx`; the list page (`projects/page.tsx`) is not delivered yet.                                                                              |
| `ProjectPageHeader`                            | `apps/web/src/features/projects/components/project-page-header.tsx`                                                                                                                                                                                             | Back link (`Link`, `link` utility, `ArrowLeft` `aria-hidden`, `self-start text-sm`) above `h1.page-title tabIndex={-1}` with a badge slot (`children`). It has **no subtitle slot** and is **not exported** from `features/projects/index.ts`. Reuse it or not: PLANNING decides. |
| Divider                                        | `apps/web/src/features/projects/components/create-project-form.tsx`                                                                                                                                                                                             | Actions div `flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end`. Remove `border-t border-border pt-6`. Cancel (`ButtonLink` outline) is already before the submit. The mockup's actions are the same minus the divider.                          |
| Form owns no surface                           | pattern 08 (US-02-01-web line)                                                                                                                                                                                                                                  | "A form that another page reuses renders no surface (`.card`)": `w-full max-w-3xl` goes on the page's card, not in the form (D-01-09 onboarding reuse).                                                                                                                           |
| Back-link label                                | `apps/web/src/features/i18n/messages/{en,uk}.json` → `appShell.nav.projects`                                                                                                                                                                                    | "Projects" / "Проєкти". Reused as the back label by `ProjectDetails` and `ProjectNotFound`.                                                                                                                                                                                       |
| Regression specs (AC-4)                        | `features/projects/components/create-project-form.spec.tsx`, `hooks/use-create-project-form.spec.tsx`, `schemas/create-project-schema.spec.ts`, `requests/post-create-project.spec.ts`, `utils/*.spec.ts`, `priority-field.spec.tsx`, `project-fields.spec.tsx` | Must stay green unchanged. None asserts the divider or the column. The Cancel href test (`create-project-form.spec.tsx`) is AC-1 of US-02-01-web.                                                                                                                                 |
| Back-link test precedent                       | `features/projects/components/project-details.spec.tsx`, `project-not-found.spec.tsx`                                                                                                                                                                           | `getByRole('link', { name: <en/uk label> })` + `toHaveAttribute('href', '/<locale>/projects')`.                                                                                                                                                                                   |
| Mockup class copies                            | `docs/design/mockups/_shared/mockup.js` (`ui.pageHeader`), `epic-02-projects/projects.js` (`form`)                                                                                                                                                              | Already show the target: back link, `h1` + subtitle wrapper, actions with no divider. Nothing to update unless a shared class string changes (design README).                                                                                                                     |
| App shell main                                 | `apps/web/src/components/layout/app-shell.tsx`                                                                                                                                                                                                                  | `<main className="min-w-0 flex-1 bg-background p-4 md:p-6">`; the page column sits inside it.                                                                                                                                                                                     |
| Next.js segment layout (if PLANNING picks one) | `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`                                                                                                                                                                    | The doc to cite for a `projects/layout.tsx` or `create/layout.tsx`.                                                                                                                                                                                                               |

Out of scope, noted so the story does not widen: Dashboard and Account (EPIC-01 pages) render
directly in `<main>` with no page column. Bringing them onto the Foundations column is not in
this story.

## Answered by the repository

| #   | Question                                                       | Answer                                                                                                                                                                                                                                                               | Source                                                          |
| --- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| R1  | Does the back link need new `en` / `uk` keys?                  | No. Reuse `appShell.nav.projects` ("Projects" / "Проєкти"), as Details and ProjectNotFound already do. No key is added, so AC-4's "no other string changes" holds. This overrides the story's "Strings: en + uk for the back link only".                             | `project-details.tsx`, `project-not-found.tsx`, story AC-2/AC-4 |
| R2  | How does AC-2 test "opens `/<locale>/projects`"?               | Assert the link's `href` per locale, because the list page is not built yet (US-02-02-web). The end-to-end landing is checked at that story's acceptance.                                                                                                            | D-02-13 precedent, `project-details.spec.tsx`                   |
| R3  | Where do the back link's keyboard and visible focus come from? | `Link` + the `link` utility (`focus-ring`, 2px `--ring`). Nothing custom. The `h1` keeps `tabIndex={-1}`.                                                                                                                                                            | pattern 09, 09a; `project-page-header.tsx`                      |
| R4  | Is the subtitle kept?                                          | Yes. The mockup's Default state shows it under the title, and the Foundations header has `p.page-subtitle`. The text is unchanged (`projects.create.subtitle`).                                                                                                      | `02-create-project.html`, design README Page header             |
| R5  | Does the divider removal also reach Edit and onboarding?       | Yes. It lives in `CreateProjectForm`, which Edit (US-02-04-web) and the EPIC-06 onboarding step reuse (D-01-09). No other caller exists yet.                                                                                                                         | `create-project-form.tsx`, story Notes                          |
| R6  | Does Cancel stay left of Create Project?                       | Yes. Cancel comes first in the DOM; `flex-col-reverse` puts submit on top below `sm`, and `sm:flex-row sm:justify-end` gives Cancel then Create Project. Only the divider classes go.                                                                                | `create-project-form.tsx`, `projects.js` `form`                 |
| R7  | Where does the column live?                                    | PLANNING decides (story Notes). Options: inline on the create page, a `create/layout.tsx` like `[id]/layout.tsx`, or one `projects/layout.tsx` for the whole segment. The last also covers the future list and edit pages; PLANNING picks one and cites `layout.md`. | story Notes, pattern 06, `[id]/layout.tsx`                      |

## Questions for the human

### Q1 [acceptance] — non-blocking for the spec, but answer first

- **Question:** AC-1 (left edge, card width), AC-3 (no divider) and AC-5 (no horizontal scroll at
  360 px) are layout facts. jsdom does not lay out, and ADR-001 says components are queried "by
  role and accessible name, not by CSS class". How are they verified?
- **Why it matters:** under the Manual checks rule, a manual check counts only with evidence.
  Without an automated test for the same AC it is a gap at REVIEW, so the spec and the plan's
  AC → test matrix must name the method for each AC.
- **Recommended:**
  - AC-2 and AC-4 are automated: a component test for the back link's role, name and `href` in
    both locales, plus the existing specs unchanged.
  - AC-1 and AC-5 are manual checks at HUMAN_ACCEPTANCE. Open `/en/projects/create` at a wide
    viewport (≥ 1440 px) next to `/en/projects/<id>` and compare against
    `02-create-project.html` Default, then at 360 px. Evidence: screenshots.
  - AC-3 is the human's choice: either the same manual check, or one structural assertion that
    the actions container carries no `border-t`. The second is a class check, so it is an
    accepted exception to ADR-001.

## Needs an ADR

None.

## Drift

- `docs/design/README.md` EPIC-02 "Toasts" says the built `Toaster` is top center and "moves
  with the same follow-up". It already moved in US-00-08-web (commit 28af2fe; D-02-14 is the
  newer decision). The README line is stale; toasts are out of scope for this story.
- Story "Strings: `en` + `uk` for the back link only" vs. repository: the label already exists
  (R1). AC-4 ("no other string changes") is the stronger statement, so no key is added.

## Mockups (web)

| File                                                           | Panel / state                                                                                                                                                 |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/mockups/epic-02-projects/02-create-project.html`  | **Default**: the target (column, back link, subtitle, card `max-w-3xl`, no divider). Validation, Duplicate name, Loading, Error: regression reference (AC-4). |
| `docs/design/mockups/foundations/index.html`                   | Page column, page header with back link, Form template.                                                                                                       |
| `docs/design/mockups/epic-02-projects/03-project-details.html` | Active: the delivered back-link precedent and the same left edge.                                                                                             |

Content area only; the app shell follows D17 (design README → App shell).
