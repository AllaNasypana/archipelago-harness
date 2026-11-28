---
artifact_type: context
story: US-02-07-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-28T15:02:07Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-02/US-02-07-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 9092b42b4d98 }
  - { path: apps/web/AGENTS.md, commit: 5e4fe4e1f4bc }
  - { path: apps/web/docs/web-patterns.md, commit: 5e4fe4e1f4bc }
  - { path: docs/architecture/module-map.md, commit: f0b42627d429 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/05-context.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 0d5fa89999ae }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 7b1eab8a29ae }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: 837936b372a5 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 0d5fa89999ae }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: fb76df549286 }
---

# US-02-07-web — Context

## Story in one line

A reusable unsaved-changes guard (outside any feature) that, while the Create Project form differs
from its opening values, holds every user-started in-app exit (Link clicks incl. the back link,
sidebar, nav drawer and header logo; browser Back; the EN / УКР toggle; Log out) behind the Unsaved
Changes dialog (Stay on Page / Discard Changes, built on `ConfirmDialog`), arms the browser's own
`beforeunload` confirmation, and stays silent for Cancel, an unchanged form and a successful create
(FR-050, PRJ-BR-025, PRJ-AC-043…045, D-02-23). Edit Project is US-02-08-web.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-050 — Unsaved changes in create and edit forms

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042); forms in dialogs — see §14.

#### §14 — forms in dialogs (open)

> Open: whether closing a dialog form with changes (Contribution, Progress) asks about unsaved changes — FR-050 covers page forms; to be answered before EPIC-04 is sliced.

#### Q33 / D32

> - **Decision:** D32 — Leaving a changed create or edit form asks Stay on Page / Discard Changes; Cancel leaves without a question. Adds FR-050. Affects EPIC-02, EPIC-03.

#### FR-012 — Create Project

> - **Acceptance criteria:** Given valid Name/Priority, when created, then the Project is Active and the user lands on `/projects/[id]`; given a duplicate normalized name, then an inline error appears and values are kept.

#### FR-045 — Global navigation (exits in the shell)

> - Given a signed-in user clicks the logo or product name in the header, then the Dashboard opens (D28).
> - Given the user clicks the avatar/name in the header, then a dropdown opens with the user's name and "Personal Workspace" and a **Log out** action (FR-004) — the only logout entry point; it also offers shortcuts Account Settings, Security, Email (→ Account) and Preferences (→ Settings) per A9.

#### FR-004 — Sign out (what Discard → Log out performs)

> - **Acceptance criteria:** Given a signed-in user, when Log out is selected in the header profile menu (FR-045), then the server session is revoked, other tabs lose access, and Login shows "You have been signed out".

#### FR-009 — Switch interface language

> - Given the language toggle in the header or Settings, when changed, then all UI text switches without data changes; user content is not translated.

#### NFR-005 — Accessibility

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### BR-032 — Localization

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

### docs/epics/EPIC-02_Projects_Management.md

#### PRJ-BR-025

> | PRJ-BR-025 | Leaving Create or Edit Project with unsaved changes asks **Stay on Page** / **Discard Changes**; Cancel leaves without a question (BRD FR-050). |

#### PRJ-BR-021

> | PRJ-BR-021 | After Create Project, navigate to Project Details. |

#### PRJ-AC-043

> - **PRJ-AC-043:** Leaving Create or Edit Project with changed values by an in-app navigation (link, navigation, browser Back, language toggle, Log out) shows the Unsaved Changes dialog: Stay on Page keeps the edits, Discard Changes leaves.

#### PRJ-AC-044

> - **PRJ-AC-044:** Closing or reloading the tab with changed values shows the browser's confirmation.

#### PRJ-AC-045

> - **PRJ-AC-045:** Cancel, an unchanged form and a saved form leave without a question.

#### §11 QA row

> | Leave Create or Edit Project with changed values | Stay on Page / Discard Changes dialog; Cancel leaves without it |

#### UF-01 steps 1–2 (onboarding entry, opening values)

> 1. Authenticated user opens `/projects` and selects **Create Project**, or arrives from first-time onboarding.
> 2. Navigate to `/projects/create`; Name and Description are blank; Priority has no default selection.

#### Carried over from EPIC-01 — D-01-09

> | D-01-09 | The Create Project form is built so the onboarding wizard (delivered with EPIC-06, D-01-01) reuses it: the step wraps it with the progress indicator and Skip Setup, and a successful save continues to the next step instead of the form's own navigation. |

#### Localization release gate

> UI text must be externalized/localization-ready from initial implementation.

### docs/stories/epic-02/decisions.md

#### D-02-23 — Unsaved-changes guard on create and edit forms

> - **Decision:** A create or edit page form whose values differ from the ones it opened with asks
>   before an in-app exit (a link, the navigation, browser Back, the language toggle, Log out): the
>   Unsaved Changes dialog with **Stay on Page** (keeps the edits) and **Discard Changes** (leaves
>   and drops them), no Save action. Closing or reloading the tab shows the browser's own
>   confirmation. Cancel, an unchanged form and a just-saved form leave without a question. The
>   guard is one reusable piece outside any feature folder, built by US-02-07-web for Create
>   Project and reused by US-02-08-web (Edit Project) and the later create and edit page forms.
>   Forms in dialogs are not covered (BRD §14, open before EPIC-04).

#### D-02-23 — Hands off to

> - **Hands off to:** EPIC-03 (Create and Edit Goal reuse the guard); EPIC-06 (the Weekly Focus
>   dialog of FR-030 may reuse it; whether the onboarding Create step of D-01-09 is guarded is
>   asked at US-02-07-web CLARIFICATION C4)

#### D-02-24 — The Unsaved Changes dialog: copy, actions, closing, silent exits

> - **Decision:** The dialog of D-02-23 reads, en: "Unsaved changes" / "You have changes that are
>   not saved. If you leave this page, they will be lost." / **Stay on Page** / **Discard Changes**;
>   uk: "Незбережені зміни" / "Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде
>   втрачено." / **Залишитися на сторінці** / **Відхилити зміни**. Stay on Page is `outline`, comes
>   first and gets the initial focus; Discard Changes is the one `default` (primary) action. Escape
>   and a click outside count as Stay on Page. After Stay, focus returns to the control that started
>   the exit when it is still focusable, otherwise to the page title. The guard is silent (no
>   dialog, no browser confirmation) on an exit the application starts itself: the session-ended
>   redirect to Session Expired (D-02-05), the signed-out redirect from another tab, and the
>   navigation after a successful save.

#### D-02-13 — post-create navigation

> - **Decision:** Every TanStack Query key of the web `projects` feature starts with `['projects']`;
>   a Project mutation (Create, Edit, Archive, Restore) invalidates that prefix (epic §8). Create
>   navigates to `/<locale>/projects/<id>` (PRJ-BR-021) even before US-02-03-web delivers the page;

#### D-02-05 — session-ended redirect (the application's own exit)

> a `session_*` failure takes the same redirect as `requireAccount`
> (`/api/session/clear` → Session Expired with `reason` and `returnTo`, D-01-25);

#### D-02-22 — notifications (a Discard or Stay shows none)

> A success shows no notification: the result is the confirmation (the page
> opened after Save, the Active state after Restore, a closed dialog with refreshed data).

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — what a web story tests

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/design/README.md

#### EPIC-02 — Unsaved changes

> - **Unsaved changes** (BRD FR-050): leaving Create or Edit with changed values opens the Unsaved
>   Changes dialog (Stay on Page / Discard Changes); Cancel leaves without it. No mockup yet.

#### Foundations — Templates (Confirmation)

> Confirmation: a
> centered dialog (`max-w-md`) over a dimmed page, Cancel and one confirm action.

#### Foundations — Actions

> - **Actions.** One primary (`default`) action per page or dialog; other actions are `outline`;
>   icon actions in a table row are `ghost` `icon` links with an accessible name.

#### App shell — Header

> - **Header:** logo (left), which links to the Dashboard for a signed-in user (BRD FR-045, D28); language toggle and profile button (avatar initials + full name + chevron) on the right.

#### App shell — Profile dropdown

> - **Profile dropdown:** name + "Personal Workspace"; Account Settings, Security, Email, Preferences; **Log out** (the only logout entry point).

## Existing code

| What                                                                                                                                                                                                | Where                                                                                      | Use                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `ConfirmDialog` (Radix Dialog, `max-w-md`, `DialogOverlay`, `focusFirstControl` on open, `onCloseAutoFocus` prop, `isBusy` blocks Esc/outside)                                                      | `components/ui/confirm-dialog.tsx`; pattern §3                                             | the Unsaved Changes dialog; first DOM action gets focus on open                               |
| `ArchiveProjectDialog`: Cancel `outline` first, confirm `default` (`Button keepFocus`)                                                                                                              | `features/projects/components/archive-project-dialog.tsx`                                  | precedent for action order/variants (C1)                                                      |
| `CreateProjectForm` + `useCreateProjectForm`: RHF `defaultValues {name:'', description:''}`, Priority unset; `hasSucceeded` ref; success → `router.replace(/<locale>/projects/<id>)` or `onCreated` | `features/projects/components/create-project-form.tsx`, `hooks/use-create-project-form.ts` | first consumer; `hasSucceeded` marks "just saved" (AC-5)                                      |
| Cancel = `ButtonLink href=/<locale>/projects` (outline)                                                                                                                                             | `create-project-form.tsx`                                                                  | exempt exit (AC-5)                                                                            |
| Back link = `next/link` `href=/<locale>/projects` (same href as Cancel)                                                                                                                             | `features/projects/components/project-page-header.tsx`                                     | guarded exit; cannot be told from Cancel by href                                              |
| Draft kept while hidden by Activity; reset only after success (`useLayoutEffect` cleanup)                                                                                                           | `use-create-project-form.ts`; pattern §10a                                                 | Discard must also drop the entries (AC-2) — new behavior                                      |
| `BrandLink` (header logo → `/<locale>/dashboard`)                                                                                                                                                   | `components/layout/brand-link.tsx`                                                         | guarded exit                                                                                  |
| `SidebarNav` links (desktop sidebar and mobile `NavDrawer` Sheet, `onNavigate` closes the drawer)                                                                                                   | `components/layout/sidebar-nav.tsx`, `nav-drawer.tsx`, `hooks/use-nav-drawer.ts`           | guarded exits; the Sheet is a second Radix focus trap                                         |
| `LocaleToggle` → `useLocaleToggle`: awaits `setLocaleCookie(next)` then `router.push(swapLocale(...))`                                                                                              | `features/i18n/hooks/use-locale-toggle.ts`                                                 | the guard must hold it before the cookie write, else Stay still changes the remembered locale |
| `LogOutButton` → `useLogOut`: `postSignOut`, then `broadcastSignedOut()` + `window.location.replace(signedOutPath)`                                                                                 | `features/auth/hooks/use-log-out.ts`                                                       | guarded; `replace` fires `beforeunload`, so Discard must lift the guard first                 |
| `useSessionEndedRedirect`, `useSignedOutListener`: `window.location.replace(...)`                                                                                                                   | `hooks/use-session-ended-redirect.ts`, `features/auth/hooks/use-signed-out-listener.ts`    | app-initiated exits; also fire `beforeunload` (C2)                                            |
| `ProfileMenu` holds Log out only (no shortcuts built yet)                                                                                                                                           | `components/layout/profile-menu.tsx`                                                       | only Log out to guard there                                                                   |
| `AppShell` / protected layout (`AppHeader`, `AppSidebar`, `SignedOutListener`)                                                                                                                      | `components/layout/app-shell.tsx`, `app/[locale]/(protected)/layout.tsx`                   | where a guard Provider/store can reach every exit                                             |
| Next.js 16.4.5 `Link` `onNavigate(e)` with `e.preventDefault()`: SPA navigations only; not for modifier-click, external URLs, `download`                                                            | `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md` → `onNavigate` | intercepting Link clicks; no Next.js API blocks `router.push` or browser Back                 |
| Activity keeps hidden pages mounted; `useLayoutEffect` cleanups run on hide                                                                                                                         | `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`; pattern §10a        | a hidden Create page must not keep guarding                                                   |
| `en.json` / `uk.json` (no `unsaved*` keys yet), parity test                                                                                                                                         | `features/i18n/messages/`; pattern §10                                                     | new dialog keys in both files                                                                 |

## Answered by the repository

| #   | Question                                                     | Answer                                                                                                                                                                                                                    | Source                                                                |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| R1  | Where does the guard live?                                   | Outside `features/*`: hook in `src/hooks`, optional Provider in `src/providers` (cross-cutting client state), dialog on `components/ui/confirm-dialog`; `components/layout` and `src/hooks` import only `@/features/i18n` | D-02-23; patterns §5, §8                                              |
| R2  | Mockup for the dialog?                                       | None; Foundations Confirmation template + `ConfirmDialog`                                                                                                                                                                 | design README EPIC-02, Foundations                                    |
| R3  | Is the dialog a URL dialog?                                  | No, local state (a confirmation)                                                                                                                                                                                          | pattern §3                                                            |
| R4  | Cancel and the back link share `href`; how is Cancel exempt? | By the control (Cancel bypasses the guard), not by URL                                                                                                                                                                    | FR-050 bullet 3; `create-project-form.tsx`, `project-page-header.tsx` |
| R5  | Browser Back has no Next.js API                              | Needs `window.history` / `popstate` in a hook effect with cleanup; pattern §13 has no row for it — a new row is promoted at HUMAN_ACCEPTANCE (not an ADR)                                                                 | pattern §13; Next.js link.md                                          |
| R6  | Ctrl/Cmd-click or middle-click on a link                     | Not a leave (new tab, page stays); `onNavigate` does not fire; no dialog                                                                                                                                                  | link.md "Good to know"                                                |
| R7  | Success toast after Discard/Stay?                            | None (no notification on success)                                                                                                                                                                                         | D-02-22, FR-049                                                       |
| R8  | Does Discard change Log out or the locale switch?            | No: Discard performs the delivered action unchanged (session, cookie, broadcast)                                                                                                                                          | story AC-3, FR-004, FR-009; backlog note "normal risk"                |
| R9  | Edit Project, forms in dialogs                               | Out of scope: US-02-08-web; BRD §14                                                                                                                                                                                       | D-02-23                                                               |

## Questions for the human

### Q1 [copy] — blocking (story C1)

- **Question:** Dialog title, text and the two action labels in `en` and `uk`; which action is the `default` (primary) one and which comes first.
- **Why it matters:** message keys, test names by accessible name, initial focus (`ConfirmDialog` focuses the first action).
- **Recommended:** en — title "Unsaved changes", text "You have changes that are not saved. If you leave this page, they will be lost.", "Stay on Page", "Discard Changes"; uk — "Незбережені зміни", "Ви маєте незбережені зміни. Якщо ви залишите цю сторінку, їх буде втрачено.", "Залишитися на сторінці", "Відхилити зміни" (not "Скасувати", the form's Cancel label in `uk.json`). Stay is `outline` and first (safe default focus, like Cancel in `ArchiveProjectDialog`); Discard is the `default` primary (Foundations "Actions": one primary).

### Q2 [scope] — blocking (story C2)

- **Question:** Does the guard stay silent on exits the application makes itself: a session-ended redirect to Session Expired (D-02-05/D-01-25), the cross-tab signed-out redirect, and the success navigation to Details?
- **Why it matters:** all of these use `window.location.replace` (except success), which fires `beforeunload`; without an exemption the browser prompt appears on an ended session.
- **Recommended:** silent — FR-050 speaks of the user starting to leave; the guard is lifted before any app-initiated `window.location` change (also after Discard → Log out).

### Q3 [a11y] — blocking (story C3)

- **Question:** Where focus goes after Stay on Page, and whether Escape / outside click count as Stay.
- **Why it matters:** `onCloseAutoFocus`; after a mouse click or browser Back the previously focused element may be none or the body (NFR-005).
- **Recommended:** Escape and outside click = Stay; focus returns to the control that started the exit when it is still focusable, otherwise to the page title (`h1` with `tabIndex={-1}`).

### Q4 [scope] — non-blocking (story C4)

- **Question:** Does the onboarding Create step (D-01-09, EPIC-06) get the guard?
- **Why it matters:** `CreateProjectForm` takes `onCreated` for that step; the guard could be wired inside the form or by the page.
- **Recommended:** decided in EPIC-06; here the guard is wired by the Create page / form so the step can reuse or omit it; nothing built for onboarding now.

### Q5 [acceptance] — non-blocking

- **Question:** FR-050 bullet 2 also names "leaves the application" (typed URL, external link); story AC-4 names only close and reload. Widen AC-4?
- **Why it matters:** the same `beforeunload` covers it; the manual check at acceptance gains a step.
- **Recommended:** yes, AC-4 reads "close, reload or leave the application".

### Q6 [states] — non-blocking

- **Question:** "Differ from the opening values": raw field values or normalized (trimmed) ones? A typed space or a trailing space then removed.
- **Why it matters:** react-hook-form's dirty state compares raw values; a normalized compare needs own code.
- **Recommended:** raw values (RHF dirty state); changing back to the exact opening values clears it (AC-5).

### Q7 [states] — non-blocking

- **Question:** A sidebar link in the mobile nav drawer: does the drawer close before the dialog, and on Stay stay closed?
- **Why it matters:** two Radix focus traps (Sheet and Dialog); focus return target.
- **Recommended:** the drawer closes as today, the dialog opens; Stay leaves the drawer closed and focus follows Q3.

### Q8 [states] — non-blocking

- **Question:** While Create is submitting (button loading), does an exit still open the dialog, and what does Discard do with the in-flight request?
- **Why it matters:** the create may still succeed after the user left.
- **Recommended:** the dialog opens as usual; Discard leaves and drops the entries; a create that completes anyway is visible in the list (no extra handling, no toast).

## Needs an ADR

None. Intercepting browser Back with `window.history` is a pattern §13 row to promote at acceptance, not a project-wide convention.

## Drift

None. PRD §13 "UI states" lists unsaved changes; FR-050, PRJ-BR-025, D-02-23 agree.

## Mockups (web)

- `docs/design/mockups/epic-02-projects/02-create-project.html` — Default state: page header with back link, form, Cancel / Create actions (the exits).
- `docs/design/mockups/epic-02-projects/03-project-details.html` — Archive dialog state: the built `ConfirmDialog` look.
- `docs/design/mockups/foundations/index.html` — Templates (Confirmation) and Actions.
