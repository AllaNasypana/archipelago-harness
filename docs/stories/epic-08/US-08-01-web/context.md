---
artifact_type: context
story: US-08-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T07:06:46Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-01-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: 27fb866e4f49 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/02-proxy.md, commit: 71854e74160a }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: fd117210bc0b }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: b7d90680ec4f }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 397ad774cb9d }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-01-web — Context

## Story in one line

The page `/reflection`: a paged, newest-first table of the past weeks, each Pending Reflection or
Finalized and linked to its week, with the empty state of an account in its first week. It only
reads, and it is the first code of the web feature `reflections`.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Pending Reflection | A past, not-yet-finalized week | Current week | S8 D04 |
> | Finalized Week | Past week explicitly and irreversibly finalized; its historical data are immutable | Calendar-ended week | S8 |

#### BR-018

> - **Rule:** Week = [Monday 00:00, next Monday 00:00) in the week's snapshotted IANA timezone; profile timezone change applies from the next calendar week and never re-buckets history. Week ID = local Monday date.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule (cont., D61):** Contributions dated before the first week of use (BR-014 accepts such dates) stay outside Reflection: they exist and are listed, and their weeks are never reviewed or finalized.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.
>   - Given past weeks exist, then the overview lists all of them newest first, each with Pending Reflection or Finalized, and loads more as the other lists do (ADR-013) (D62).
>   - Given no past week exists yet (every account in its first week), then an empty state gives the date the first week ends and says that its reflection appears then; it offers no action (D59).
>   - Given a `week` value that is the current week, a future week, a week before the first week of use, a date that is not a Monday or not a date at all, then the overview is shown and the parameter is dropped from the URL; a non-Monday date is not rounded to its Monday (D60).

#### FR-049

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D59

> - **Decision:** D59 — Reflection with no past week: an empty state that gives the date the first week ends and says its reflection appears then. No action. Affects FR-040, EPIC-08.

#### D62

> - **Decision:** D62 — The Reflection overview lists all past weeks newest first, each with Pending Reflection or Finalized, loading more by ADR-013. Affects FR-040, EPIC-08.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D01, D03, D04, D25, D28

> | D01 | Reflection and finalization are available only after the calendar week has ended; the current week cannot be finalized. |

> | D03 | All past weeks, starting with the user's first week of app use (the calendar week containing account creation, in the registration timezone — A2), are available in the MVP. |

> | D04 | Unfinalized past weeks are marked **Pending Reflection**; they do not block work in later weeks. |

> | D25 | Historical week boundaries use that week's fixed timezone, not the current profile timezone. |

> | D28 | Past weeks may be finalized in any order; no prerequisite to finalize older pending weeks first. |

#### §4 — weeks and overview

> - A past week is **Pending Reflection** until explicitly finalized, then **Finalized**. The current week is not eligible for finalization.

> - **Weeks before the first week of use** (BRD D61; D03 is unchanged). Contributions may be dated before the first week of use — Create keeps accepting such dates — and they exist and are listed, but their weeks are outside Reflection: never offered in the overview, never reviewed, never finalized.

> - **Overview** (BRD D62). `/reflection` lists all past weeks from the first week of use, newest first, each with **Pending Reflection** or **Finalized**, loading more by ADR-013.

> - **No past week yet** (BRD D59). Every account is in this state during its first week: the overview shows an empty state that gives the date the first week ends and says its reflection appears then. It offers no action.

> - Canonical overview URL: `/reflection`. Selected-week URL: `/reflection?week=YYYY-MM-DD`, where the value is the Monday date for the week (e.g., `/reflection?week=2026-11-02`).

> - The selected week and its status must be derived from server-authoritative week data, not inferred from the client alone.

#### WR-01, WR-14

> | WR-01 | Open Weekly Reflection | Navigate to `/reflection`; see eligible past weeks and statuses, newest first (BRD D62); with no past week, the empty state of BRD D59. |

> | WR-14 | Finalize Weeks Out of Order | Select and finalize any eligible pending past week. |

#### WR-AC-01, 02, 04, 36, 46, 48, 49

> | WR-AC-01 | Reflection is accessible at `/reflection`. |

> | WR-AC-02 | All past weeks from the user's first week of use can be selected. |

> | WR-AC-04 | Past, unfinalized weeks display Pending Reflection. |

> | WR-AC-36 | Past weeks can be finalized in any order. |

> | WR-AC-46 | With no past week (an account in its first week), `/reflection` shows an empty state that gives the date the first week ends and says its reflection appears then; it offers no action (BRD D59). |

> | WR-AC-48 | A week before the first week of use is never listed, reviewed or finalized, also when it holds Contributions; those Contributions stay listed on `/contributions` (BRD D61). |

> | WR-AC-49 | The overview lists all past weeks from the first week of use, newest first, each with Pending Reflection or Finalized, and loads more by ADR-013 (BRD D62). |

#### Screens 01, 16

> | 01 | `/reflection` | Weekly Reflection | Pending Weeks Overview; statuses and historical week selection. All past weeks, newest first, Pending Reflection or Finalized, loading more by ADR-013 (BRD D62). |

> | 16 | `/reflection` | Weekly Reflection | Multiple Pending Weeks; any eligible past week may be finalized out of order. |

#### §10 — No past week; §10.1

> - **No past week** on `/reflection`: the empty state of BRD D59 (§4) — the date the first week ends, a line that its reflection appears then, no action.

> - Do not fabricate analytics: use actual saved data, or clearly show unavailable/empty states.

> - A Finalized status must always be server-confirmed; do not optimistically display permanent success. A success shows no notification (BRD FR-049): the Finalized page state is the confirmation.

> - The "History" tab shown in mockups has no approved content and is not an MVP requirement; past weeks are reached through `/reflection` (A7).

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> - **Decision:** Proposed placement. The browser checks and the manual pass need an account with past
>   weeks that hold a plan, Contributions and progress. The application cannot make one: a new account
>   starts in the current week (A2, D61), a plan is never made for a past week (BR-020) and a progress
>   update is never backdated (BR-017). US-00-41-api adds a command that moves an account's data back
>   by whole weeks, on a local database only, never as an endpoint and never in the production build.
>   `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4). The runbook
>   uses it for past weeks, where earlier passes made their data through the application only
>   (US-07-01-ops AC-4) or by the owner's own SQL; the data are still made through the application
>   first and only then moved. The owner approves that departure with this decision.

#### D-08-10

> - **Decision:** The Reflection read models name the status of a past week `pending` (Pending
>   Reflection) or `finalized`, with the time of finalization `null` while pending. The Dashboard keeps
>   `not_finalized` / `finalized` / `outside_reflection`.

### docs/design/README.md

#### Foundations — Page column, Page header

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.
> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

#### Foundations — Badges

> - **Badges.** Priority: P1 `badge-accent`, P2 `badge-warning`, P3 `badge-neutral`. Status:
>   Active `badge-success`, Archived `badge-neutral`. The label carries the meaning, never the
>   color alone.

#### Foundations — Messages, Mobile

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-08 — status badges, Overview

> - **The title of a week page is the week**, with the status badge **Pending Reflection**
>   (`badge-warning`, hourglass) or **Finalized** (`badge-neutral`, lock) and a back link to the
>   overview. There is no "Ready to Finalize" status.

> - **Overview.** A table of Week, Status and the time of finalization; no Pending / Finalized
>   filter and no figures of the week; 25 weeks, then Load more (ADR-013).

### docs/adr/ADR-001-web-testing.md

#### Decision 2

> 2. **What must be tested in a `web` story:**
>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;
>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;
>    - BFF route handlers: request mapping and error mapping, with the NestJS client mocked.

### docs/adr/ADR-006-date-time-handling.md

#### Decision — web

> - `apps/web` formats instants for display in the user's locale and timezone; it sends and
>   receives the wire formats above.

### docs/adr/ADR-013-pagination.md

#### Decision — Cursor, Web

> - **Cursor.** The base64url encoding of the last returned row's sort tuple. It is opaque to
>   clients, valid only with the same filters and sort, and carries nothing secret. An undecodable
>   cursor is `400 validation_failed` with `fieldErrors.cursor`.

> - **Web.** A paged list is a TanStack `useInfiniteQuery`; the cursor is query state, not a URL
>   parameter. Filters and sorting stay in the URL (web-patterns §4), and a filter change starts
>   from the first page. The control is **Load More** (or Next), without page numbers. Rows are
>   not loaded on scroll and a list is not virtualized (owner, 2026-12-05).

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-019-list-reads.md

#### Decision

> - **TanStack Query** — a list that is paged (Load More), or that must change in place after a
>   mutation made on the same page without a navigation (a dialog that adds, edits or deletes a
>   row): Contributions (EPIC-04), Progress History (EPIC-05). The parsed filters go into the
>   query key, a filter change runs in `useTransition`, and a mutation invalidates the list's keys.
> - **One list, one place.** A list is never read in both; a page may hold a gate-read part and a
>   TanStack part when they are different data.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.
> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

> - **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
>   state: those come from the api (ADR-014). Formatting is display only.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

## Existing code

Paths without a root are under `apps/web/`.

| What | Where | Use |
| --- | --- | --- |
| `GET /api/v1/reflections/weeks` (`listPastWeeks`): `limit`, `cursor` → `items` (`weekStart`, `weekEnd`, `timeZone`, `status`, `finalizedAt`), `nextCursor`, `firstWeekEnd` (on every page); errors `400 validation_failed` (`cursor`), `401 session_*` | dependency spec → Design; types `ListPastWeeksData`, `PastWeekPageResponseDto`, `PastWeekResponseDto` in `packages/api-client` | consume; the client is already generated. No shared vector set applies |
| Closest template, a paged list without filters: adapter, BFF route, request, query options, hook | `src/lib/api/list-goal-progress-events.ts`; `src/app/api/goals/[id]/progress-events/route.ts`; `src/features/goals/` `requests/get-goal-progress-events-page.ts`, `utils/goal-progress-events-query.ts`, `hooks/use-goal-progress-history.ts` | follow its shape |
| `usePagedList`, `PagedListPage`, `PagedList` | `src/hooks/use-paged-list.ts`, `src/types/paged-list.ts` | reuse: views, Load more, no second press, rows kept on failure, focus on the first new row after the last page. **Gap:** it hands on `items`, `nextCursor` and `totalCount` only, so `firstWeekEnd` does not reach the empty state; PLANNING decides how it does |
| `parseListCursor`, `searchParamsRecord`, `bffErrorResponse`, `getLiveAccessToken`, `apiFailure`, `isCalendarDate` | `src/lib/utils`, `src/lib/api` | reuse |
| `useSessionClearRedirect` | `src/hooks` | reuse for an ended session in the read |
| `LoadMore` (needs the list's own `failed` text), `StateBlock`, `PageHeader` + `PAGE_TITLE_ID`, `Button` | `src/components/ui` | reuse |
| `FinalizedBadge` (lock, `common.finalized`) | `src/components/ui/finalized-badge` | reuse; there is no Pending Reflection badge yet (`badge-warning` with an hourglass) |
| `formatCalendarRange` (week), `formatDateTime(locale, instant, timeZone)` (finalization), `formatCalendarDate` (end of the first week) | `src/features/i18n` | reuse; no new format is needed |
| `data-table*`, `page-column`, `hint-line`, `line-icon`, `skeleton`, `link`, `numeric` | `src/styles` | reuse |
| Page, table frame, fallback and error block of a list | `src/app/[locale]/(protected)/projects/(list)/`, `src/features/projects/components/project-list/`, `src/features/goals/components/goal-table-frame/` | follow; the route-group layout there serves filter navigations, which this page does not have |
| Sidebar item Reflection → `/reflection` with en/uk labels | `src/components/layout/sidebar-nav/nav-items.ts` | exists; the URL falls to `[...rest]` (Not Found) today, so only the page is missing |
| `weeklyFocusHref` | `src/features/focus/utils/weekly-focus-href.ts` | model for the href of a week; US-08-11-web and US-08-12-web will link to the same URL |
| `PageRereadListener` | `(protected)/layout.tsx` | already re-reads every query on return and on a changed revision; nothing to add |
| `signUp(page)`, `bffCall`, `dashboardData` | `e2e/sign-up.ts`, `e2e/dashboard-data.ts` | reuse. **Gap:** `signUp` returns `void` and keeps its random email to itself, and the command below needs it |
| `pnpm --silent --filter @archipelago/api test-account:move-back <email> <weeks>` (1–52 weeks; refuses an account with a finalized week, or one that would keep a plan in the current or a later week) | `apps/api/scripts/move-test-account-back.ts`, `apps/api/README.md` → Past weeks | makes real pending weeks, also more than 25. No web check calls it yet. D-08-04 is the approved departure from "never a seed or a table write" of web-patterns §12 |
| `page.route` stubs of a BFF call | `e2e/sign-up-failure.browser-spec.ts` | precedent. The web has no Finalize yet, so a browser check gets no real Finalized row; the list is a browser `fetch`, so its answer can be stubbed (also for a slow or a failed page) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Server gate or TanStack Query? | TanStack Query through a BFF `GET` with `Cache-Control: no-store` and no `withSameOrigin` | ADR-019, web-patterns §4, §7, §11 |
| R2 | Page size, and who sets it? | 25, fixed in the BFF; the browser sends only `cursor` | design README → EPIC-08 Overview; web-patterns §4 |
| R3 | What does `/reflection?week=…` show in this story? | The same overview, the parameter ignored. The week page and dropping an invalid value are US-08-02-web | story Notes; US-08-02-web AC-1, AC-5 |
| R4 | Which timezone for the time of finalization? | `timeZone` of the item, never the browser's | ADR-020; mockup note |
| R5 | Which date ends the first week? | `firstWeekEnd` (a Sunday) as the api gives it; the web computes none | dependency spec AC-3; ADR-014 |
| R6 | What names the table? | `aria-labelledby` the page title, as the other lists | Foundations → Tables; `goal-table-frame` |
| R7 | Filter, count or figures of the week? | None | design README → EPIC-08 Overview |
| R8 | Toast on a failed read? | No: the error block, or the alert above Load more | Foundations → Messages; mockup |
| R9 | Where do hidden columns go? | Below 640 px the status, below 768 px the time of finalization stand under the week. A pending week has "—" with a hidden "Not finalized" in the Finalized column and no time line under the week | mockup 01 |
| R10 | Is the route protected? | Yes, by default: `proxy.ts` needs no change | web-patterns §2 |

## Questions for the human

### Q1 [states] — blocking

- **Question:** When is the line "Weeks can be finalized in any order. A pending week does not block
  your current week." shown: whenever the table has rows, or only with several pending weeks?
- **Why it matters:** AC-4 says "given several pending weeks"; the approved mockup draws the line
  above every loaded table, also with Load more. The list is paged and the api gives no count of
  pending weeks, so the web knows only the loaded rows: a conditional line could appear after Load
  more, and exact knowledge would need an api change.
- **Recommended:** whenever the table has rows, as the mockup draws it. It covers AC-4, is true for
  one pending week too, and needs no condition.

### Q2 [copy] — not blocking

- **Question:** Do the texts follow the mockup or the wording of the delivered lists where they
  differ? Load error: "The weeks could not be loaded" / "Не вдалося завантажити тижні" against the
  "Couldn't load …" pattern in `en`. Retry in `uk`: "Спробувати знову" against the delivered
  "Спробувати ще раз". Loading: "Loading the weeks" against the shared "Loading…".
- **Why it matters:** the spec fixes the `en` and `uk` strings, and tests assert them.
- **Recommended:** the delivered wording for these three ("Couldn't load the weeks", "Спробувати ще
  раз", the shared "Loading…"), so one situation reads the same on every list; every other text as in
  the mockup. The rest of the `uk` load error differs only by "знову" / "ще раз" and the apostrophe
  (most delivered texts use ʼ): the delivered form.

## Needs an ADR

None.

## Drift

- Mockup 01 names the table with `aria-label="Past weeks"`; Foundations → Tables asks for
  `aria-labelledby` the heading. The design README wins over a mockup (R6).
- The story names Foundations → Dates. That entry is about the `DatePicker` field, which this page
  does not have; ADR-020 gives the display format.

## Mockups (web)

| File | States |
| --- | --- |
| `docs/design/mockups/epic-08-weekly-reflection/01-reflection-overview.html` | `?state=` `overview` (Screens 01, 16), `more`, `loading-more`, `more-error`, `empty`, `loading`, `error` |
| `docs/design/mockups/epic-08-weekly-reflection/reflection.js` | markup and `en` / `uk` texts of these states: function `overview`, `STATUS`, `TITLE` |
