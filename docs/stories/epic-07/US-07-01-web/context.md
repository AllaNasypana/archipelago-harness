---
artifact_type: context
story: US-07-01-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-23T11:52:01Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: bbc08f77d9f2 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/04-url-filters.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 40e11f8c284a }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: a57a1cc18dac }
  - { path: apps/web/docs/patterns/10-localization.md, commit: f329dd99eb78 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: d1c041a47c54 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 7fb603e2697f }
---

# US-07-01-web — Context

## Story in one line

`/<locale>/dashboard` stops being a placeholder: a gate reads `GET /analytics/dashboard?period=`,
the page shows the week's date range, two period pill links kept in the URL and three Summary Cards
(Tracked Time, Focus and Unplanned Attention of the Current Plan) with truthful "—" states, a
skeleton and a Load error, and it keeps the Unverified-email banner of EPIC-01. The later stories of
the epic add their sections below.

## Sources

### docs/product/archipelago-business-requirements.md

#### Glossary

> | Tracked Time | Sum of all Contribution minutes in the week | — | S7 D13 |

> | Focus Attention | Share of Tracked Time spent on Goals in the selected plan version | — | S7 D14 |

> | Unplanned Attention | Share of Tracked Time spent on Goals outside the selected plan version (canonical term; replaces "Outside Focus" in S10/S11) | Unallocated planned % | S6 D27; S7 §4; C9 |

> | No Confirmed Plan / No Weekly Plan | State: week has no confirmed version | No Actual Data | S6 D23; S7 D11 |

> | No Actual Data | State: Tracked Time = 0; actual shares undefined (not 0%) | 0.0% Actual of one Goal | S6 D29; S7 D12 |

#### BR-024

> - **Rule:** trackedMinutes = Σ minutes of all Contributions in week W. With a confirmed version V and trackedMinutes > 0: Actual(G) = 100·minutes(G)/tracked; Focus = 100·minutes(Goals ∈ V)/tracked; Unplanned = 100 − Focus. Classification is relative to the selected version (Original or Current). Progress never affects these values.

#### BR-025

> - **Rule:** No confirmed version → Focus/Unplanned/Deviation unavailable ("—"), never "100% Unplanned". trackedMinutes = 0 → "No Actual Data", never 0%. A planned Goal shows 0.0% Actual only when trackedMinutes > 0. Unplanned row Δ is "—".

#### BR-026

> - **Rule:** Compute from exact integer minutes; display % and pp to one decimal; never adjust a row to force 100.0%; explain rounding differences in a tooltip. A share that is not zero and rounds to 0.0% reads "<0.1%" (owner, 2026-12-15; EPIC-06 §12).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-005

>   - Given an unverified user, then all MVP features are available and a dismissible (per session) Dashboard banner is shown.

#### FR-034

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-035

> - **Acceptance criteria:** Tracked Time / Focus / Unplanned cards; Current Plan vs Actual default, Original toggle reclassifies Focus/Unplanned without changing Tracked Time.

#### FR-049

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### NFR-010

> - **Requirement:** p95 API latency < 300 ms at 100 users; Dashboard first meaningful render < 2 s; Add Contribution completable in < 10 s by a returning user; availability best-effort; daily DB backup kept 30 days.

> - **Requirement (cont., D67):** The latency and render targets are measured on a fixed data profile: 100 accounts, each with 10 Projects, 50 Goals and 52 weeks of history with 20 Contributions a week. "First meaningful render" of the Dashboard is measured as Largest Contentful Paint.

#### D70

> - **Decision:** D70 — Tracked Time is shown in the shared locale-aware duration format of ADR-020. Affects FR-038, EPIC-07 §4–§5.

#### D71

> - **Decision:** D71 — An invalid `period` shows Current Week and the parameter is dropped from the URL, as for other page URLs (D-03-20, D60). Affects FR-038, EPIC-07 §3.

#### A6, A7

> - `A6 (C19):` Dashboard period navigation is limited to Current/Previous Week.

> - `A7 (C20):` Notifications, help center, Activity feed, Dashboard "Your Projects/Next Steps" panels and Reflection "History" tab are out of MVP scope unless approved later.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §2 decisions 3, 7, 12, 14, 15, 17, 32

> 3. Sections appear in order: Summary Cards, Attention Comparison, Focus Goals, Insights.

> 7. Do not calculate a synthetic Alignment Score; show factual deviations.

> 12. No Contributions: show **No Actual Data** rather than misleading zero percentages; preserve Planned Attention.

> 14. Focus Attention = time contributed to Goals in the selected Focus snapshot / total tracked time × 100%.

> 15. Calculate using exact contribution minutes; display Actual percentages and deviations to one decimal place.

> 17. No confirmed plan but Contributions exist: display Tracked Time and No Weekly Plan; do not calculate Focus/Unplanned percentages or Planned vs Actual.

> 32. The period is encoded in the URL: `/dashboard?period=current` or `/dashboard?period=previous`. Refresh and browser Back/Forward preserve the selected period.

#### §3 period

> - The selected period is the URL source of truth. Bare `/dashboard` defaults to Current Week; an invalid `period` value shows Current Week and the web drops the parameter from the URL (BRD D71, as D-03-20 and D60).

> - An unconfirmed carry-forward Draft is **not** a confirmed plan and must not be used as an analytics baseline.

#### §4 no plan and no data

> **Important:** When no confirmed snapshot exists, Focus/Unplanned are **undefined**, even if Contributions exist; do not label all time Unplanned by default. When a confirmed snapshot exists but trackedMinutes = 0, actual percentages are **No Actual Data**, not zero. When trackedMinutes > 0, a Focus Goal with zero minutes has actual = 0.0%.

#### §4 display

> Tracked Time is displayed as a duration in the shared locale-aware format (ADR-020, web-patterns §10; BRD D70): "20 h 30 min" / "20 год 30 хв", a zero part left out, zero → "0 min". Calculate with unrounded integer minutes and round **only the display** of percentages and percentage-point deviations to one decimal. A share that is not zero and rounds to 0.0% reads **"<0.1%"** (BRD BR-026; the same rule as in Weekly Focus and Reflection — EPIC-06 §12, design README). Display signed deviations (`+15.0 pp`, `−10.0 pp`, `0.0 pp`). A comparison of 50% Planned to 40% Actual is `−10.0 pp`, **not** −20%.

#### §5 layout

> - Header: **Alignment Dashboard**, period toggle (Current Week / Previous Week), visible selected date range, and historical finalization status where applicable. Any ‹ › arrows around the date range only switch between Current and Previous Week (A6). Notification bell, help icon, and "Your Projects" / "Next Steps" panels seen in mockups are not MVP requirements (A7).

> - Summary Cards: Tracked Time, Focus Attention, Unplanned Attention; unavailable metrics show `—` / `No Actual Data` rather than fabricated `0%`.

> - Use accessible text alongside color; Completed/Archived badges remain legible; keyboard-accessible toggles and links; loading/empty/error states should not show stale values as current.

#### §5 states

> | Confirmed plan + Contributions | Sum of all minutes | Computed from selected snapshot | Enabled | Normal Dashboard |

> | No confirmed plan + Contributions, current | Sum of all minutes | Unavailable | Disabled | No Weekly Plan; Create Weekly Plan |

> | No plan + no Contributions, current | 0 min | Unavailable | Disabled | Empty Dashboard; Create Weekly Plan; Add Contribution only with eligible Goal |

> | Confirmed plan + no Contributions | 0 min | No Actual Data | Planned shown; Actual/Δ unavailable | No Actual Data; Missing Activity may appear |

> | No confirmed plan, previous | Historical sum | Unavailable | Disabled | No Confirmed Plan; historical Contributions; no Create Plan |

#### AD-AC-01

> - **AD-AC-01:** Successful login lands on `/dashboard`.

#### AD-AC-02

> - **AD-AC-02:** Current Week is the default period.

#### AD-AC-03

> - **AD-AC-03:** User can select Current or Previous Week; the selection is reflected in URL and survives refresh/Back/Forward.

#### AD-AC-04

> - **AD-AC-04:** Sections appear in order Summary → Comparison → Goals → Insights, not as mutually exclusive tabs.

#### AD-AC-05

> - **AD-AC-05:** All metrics use real persisted data; no invented Dashboard values.

#### AD-AC-10

> - **AD-AC-10:** Tracked Time sums all weekly Contributions, including Unplanned Attention.

#### AD-AC-11

> - **AD-AC-11:** Focus Attention uses Goals in the **selected confirmed snapshot**, divided by all weekly tracked minutes.

#### AD-AC-12

> - **AD-AC-12:** Unplanned Attention includes Contributions to Goals outside the **selected confirmed snapshot**.

#### AD-AC-14

> - **AD-AC-14:** Actual percentages and deviations display one decimal place, with precise-minute computation; a share that is not zero and rounds to 0.0% reads "<0.1%" (BRD BR-026).

#### AD-AC-16

> - **AD-AC-16:** No synthetic Alignment Score is displayed.

#### AD-AC-19

> - **AD-AC-19:** Current Plan vs Actual is the default baseline.

#### AD-AC-26

> - **AD-AC-26:** No plan leaves Focus/Unplanned percentages and comparisons unavailable.

#### AD-AC-30

> - **AD-AC-30:** Confirmed plan + no Contributions shows Planned but No Actual Data for Actual, Focus/Unplanned, and Δ.

#### AD-AC-49

> - **AD-AC-49:** No plan means no Focus/Unplanned classification, even if all recorded Goals might otherwise seem unplanned.

#### §10 edge cases 5, 6, 16

> 5. No Contributions anywhere in selected week; do not divide by zero or display 0% Actual.

> 6. No confirmed plan but positive tracked time; never claim 100% Unplanned by default.

> 16. `period=previous` persists on refresh and Back/Forward; a malformed `period` shows Current Week and is dropped from the URL (BRD D71).

#### §11 states, failed fetch

> - Include loading, permission-denied, and recoverable server-error states; do not misrepresent a failed fetch as No Actual Data.

### docs/epics/EPIC-01_Authentication_and_User_Onboarding.md

#### EV-05

> **EV-05.** Unverified users see a nonintrusive Dashboard banner and email status on the Account page (A9). The banner may be dismissed **until the end of the current session**; the Account status and resend remain available.

#### UI-12

> | UI-12 | Dashboard Unverified Banner | Visible, dismissed for current session | Remains absent until session ends; Account status persists |

### docs/adr/ADR-014-weeks-module.md

#### Decision — web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-019-list-reads.md

#### Decision — server gate

> - **Server gate** — a list that shows every row (no Load More) and changes only by navigation:
>   Projects, Goals. The gate reads through `lib/api` and follows `nextCursor` to the end
>   (ADR-013 → Unpaged lists). Filters are `Link`s parsed by one Zod schema on both sides
>   (web-patterns §4); during a filter change the `<Suspense>` fallback replaces the list (§6).
>   After a mutation the list is fresh because the user navigates to it or the page is refreshed;
>   no client cache holds it.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — dates, styles, numbers, rendering

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
>   handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
>   `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
>   `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_

> - **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
>   The formatters always receive that tag, never the default locale of the runtime or the browser.
>   _(detail: `en-US` matches the dates drawn in the mockups, "Nov 23, 2026")_

> - **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
>   are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
>   formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
>   time.

> - **Named styles, not free options.** The functions offer a closed set of styles, so the same
>   kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
>   р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
>   adds it there with its `en` and `uk` expectation in the spec. _(detail)_

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
>   duration ("2 h 30 min") is a message with two numbers, not a number format.

> - **Server and client.** A value is formatted where it is rendered. Because the locale tag and
>   the timezone are always explicit, the server and the browser are given the same input; a
>   Client Component that renders a date during hydration uses the same function. Where the two
>   runtimes could still differ (the ICU data of an old browser), the value is formatted in a
>   Server Component and passed down as text. _(detail)_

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

### docs/stories/epic-01/decisions.md

#### D-01-02

> - **Decision:** ONB-AC-25…28 are covered by the EPIC-07 Dashboard backlog; US-00-04-web ships only a placeholder Dashboard.

#### D-01-18

> - **Decision:** The app shell's navigation terms are, en → uk: Dashboard «Дашборд», Projects «Проєкти», Goals «Цілі», Contributions «Внески», Weekly Focus «Тижневий фокус», Reflection «Рефлексія», Workspace «Робочий простір», Settings «Налаштування», Account «Акаунт», Collapse «Згорнути», Expand «Розгорнути», Personal Workspace «Особистий робочий простір», Menu «Меню». Later stories use the same words for these sections in titles, links and messages.

#### D-01-31

> - **Decision:** Dismissing the Dashboard Unverified banner lasts for the browser session: it is kept in a cookie without `Max-Age`/`Expires`, set by a same-origin BFF route and read on the server, and deleted when the BFF session ends (sign-out and every `endSession()`). A browser restart, a sign-out or a new sign-in counts as a new session and shows the banner again. Nothing is stored in the `bff` session record.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

### docs/stories/epic-07/decisions.md

#### D-07-01, items 3, 4

>   3. Web: the page with its period and cards, then one story per section in page order. The version
>      choice comes with the comparison (US-07-02-web), before the sections that follow it. Opening
>      Add Contribution from a link (US-07-04-web, feature `contributions`) comes before the two
>      stories that use the link. Then the states without a plan, the Previous Week, the Updated
>      notice.

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021);
>      the pass in real Safari is the last story (US-07-01-ops, `track: manual`).

#### D-07-02

> - **Decision:** The Dashboard is delivered before Reflection (epic §11). No story here draws Review
>   Week, not even disabled: AD-AC-09, AD-14 and the Reflection part of decision 28 are completed in
>   EPIC-08. The Finalized status of the Previous Week (AD-AC-32, AD-AC-34, state 10) is built here
>   and tested on weeks whose `finalized_at` the test sets, as in D-06-02; EPIC-08 proves it on a
>   really finalized week.

### docs/design/README.md

#### Precedence of the HTML mockups

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Page column

> - **Page column.** Page content is `mx-auto flex w-full max-w-6xl flex-col gap-6`, so the title
>   starts at the same left edge on every page. A form card is `w-full max-w-3xl` inside it.

#### Foundations — Page header

> - **Page header.** `h1.page-title` with its badges, `p.page-subtitle` under it, the page actions
>   on the right from `sm` and stacked full-width below. A page under a list (create, details,
>   edit) has a **back link** above the title that names its parent; there are no breadcrumbs.

#### Foundations — Filters in the URL

> - **Filters in the URL.** A view filter (Active / Archived / All) is a row of pill links with
>   `aria-current`; other filters are the shared Select or DatePicker; no counts.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
>   failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
>   success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
>   shown inside its dialog. A banner reports a lasting state of the page and may carry one link
>   under its text; a state block (icon, title, text, optional action) replaces the content for
>   Empty and load Error, and skeleton rows for Loading.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px. A table that does not fit hides columns and shows their values as a muted line
>   under the name; the widths count the sidebar (the content column is 480 px wide at a 768 px
>   viewport).

#### EPIC-07

> - The period switch is two pill links under the page header (Foundations → Filters in the URL);
>   there are no ‹ › arrows around the date range (A6 only limits what such arrows may do).

> - Without a confirmed plan the Focus Goals and Insights sections are not rendered; with a plan
>   and no valid insight the Insights section says so in one line.

## Existing code

Paths are under `apps/web/src/` unless they start elsewhere.

| What | Where | Use |
| --- | --- | --- |
| Placeholder page: `h1`, one line, banner gate in `<Suspense fallback={null}>` | `app/[locale]/(protected)/dashboard/page.tsx` | replaced |
| Its spec: old heading and placeholder, exactly one Suspense, banner after the subtitle | `dashboard/page.spec.tsx` beside it | those expectations change; frame-before-session and unknown-locale cases stay valid |
| Texts `dashboard.pageTitle`, `heading`, `placeholder` | `features/i18n/messages/{en,uk}.json`; copied in `features/i18n/utils/app-shell-messages.spec.ts` | `placeholder` goes; the spec changes with it |
| Feature `analytics` | `features/analytics/` holds only `.gitkeep` | first code of the feature; public API through `index.ts` |
| `GET /api/v1/analytics/dashboard?period=current\|previous` → `DashboardResponseDto`; `400 validation_failed` (`period`), `401 session_invalid` / `session_expired` | `packages/api-client/src/generated/types.gen.ts` (`GetDashboardData`) | types only, no regeneration needed. US-07-02-api and US-07-03-api added fields to the dependency spec's answer (Goal priority, progress, all-time minutes; `insights`): this story reads `period`, `weekStart`, `weekEnd`, `trackedMinutes` and, of `current`, `focus`, `focusMinutes`, `unplanned`, `unplannedMinutes` |
| Adapter for a sibling read, with body checks | `lib/api/get-week-attention.ts` | model for the new adapter (token, 5 s timeout, `no-store`, `apiFailure`); its `isCount` and `isShare` are private to the file |
| Gate helper: result → data, session redirect, or `null` = Load error | `features/focus/utils/require-week-attention.ts`; `redirectIfSessionEnded` from `@/features/auth` | model |
| One read per render shared by several gates; bad URL value corrected with `redirect(…, RedirectType.replace)` | `features/focus/utils/require-week-view.ts` (`React.cache`), `read-week-query.ts`, `schemas/weekly-focus-query-schema.ts` | model: range, badge and cards need the same read |
| Period pills | `components/ui/pill-link`; `features/projects/hooks/use-project-status-filter.ts` + `components/project-status-filter` | reuse `PillLink`; the hook is the model. `PillLinkSkeletonRow` draws three pills, not two |
| Focus back on the chosen pill after a filter navigation | `hooks/use-filter-focus.ts`, `lib/utils/pending-filter-focus.ts` (Goals list) | reuse if the navigation remounts the pills |
| `PageHeader` (`title`, `subtitle?: string`, badges as `children`, `actions`) | `components/ui/page-header` | reuse; the subtitle takes a string only, while the date range comes from the api inside a Suspense gate, so it does not fit unchanged |
| `UnverifiedBannerGate`, `UnverifiedBanner` | `features/auth/components/unverified-banner-gate/` | reuse. The banner has its own `mt-4`, which adds to `.page-column`'s `gap-6`; dismiss moves the focus to `main h1`, so the `h1` stays focusable |
| `formatDuration`, `formatShare`, `formatCalendarRange` | `@/features/i18n` | reuse; no new format. The range reads "Nov 23 – 29, 2026" / "23–29 лист. 2026 р." |
| Load error block and Try again | `components/ui/state-block`, `hooks/use-retry-load.ts`; example `features/focus/components/week-load-error` | reuse; each feature has its own block component |
| Skeletons, card, page column | `.skeleton`, `.card`, `.page-column`, `.numeric` in `styles/components.css`; `messages.common.loading` | reuse |
| Browser check of `/dashboard` at 320 px in both locales; sign-up helper; data through BFF calls | `apps/web/e2e/no-horizontal-scroll.browser-spec.ts`, `sign-up.ts`, `archived-contribution.ts` | extend or follow; it locates the banner by role and name |
| Return re-read and revision poll | `components/layout/page-reread-listener` in `(protected)/layout.tsx` | already covers the page; nothing to add |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Where is the read made? | In a server gate inside `<Suspense>` through `lib/api`; no BFF route, no TanStack Query | story Notes; ADR-019; pattern 06 |
| R2 | Does the web compute the week or the shares? | No: it sends the period, takes `weekStart` / `weekEnd` and the unrounded shares from the answer, and only formats | ADR-014; BR-026; US-07-01-api spec |
| R3 | What does the Current Week pill link to? | `?period=current`, explicit; bare `/dashboard` also selects it | epic decision 32; mockup 01, Default note |
| R4 | What counts as an invalid `period`? | Anything but one `current` or `previous`, also empty or repeated. The web replaces the URL with one without the parameter, so Back does not return to it, and never sends the value to the api | D71; epic §3; pattern 04; D-06-06 behaviour in `require-week-view.ts` |
| R5 | What shows while the period changes? | The skeleton, never the figures of the other week | epic §5; mockup 01, Loading note; pattern 06 |
| R6 | How do "no plan" and "no data" differ on the cards? | Both show "—"; the line under it reads "No confirmed plan" or "No actual data", and the "—" has the same text for assistive technology. No plan wins when both hold (a new account) | BR-025; epic §5 states; mockup 05, No Weekly Plan, Empty Dashboard and Plan + No Actual Data; `dashboard.js` → `summary` |
| R7 | Which version do the cards use? | `current`. The Original choice comes with US-07-02-web | AD-AC-19; D-07-01 |
| R8 | A plan and tracked time, but none on its Goals? | Focus is 0.0% with "0 min", Unplanned 100.0%: real values, not No Actual Data | BR-024, BR-025 |
| R9 | Markup and copy of the cards? | A named section with a definition list of three cards, one column below `md`; decorative icon top right; texts in `en` and `uk` in `dashboard.js` → `summary` | mockup 01, Default note |
| R10 | Look and copy of the banner? | As delivered. The mockup's warning tone and shorter text are a sketch; AC-4 says "as before" | AC-4; D-01-31 |
| R11 | Try again: primary or outline? | `outline` with `RefreshCw`, as every delivered Load error; the mockup draws it primary | `week-load-error`, `project-load-error` |
| R12 | A failed read: toast? Does the banner stay? | No toast, the state block replaces the cards; pills and banner stay, since the banner has its own gate | README → Messages; FR-049 |
| R13 | What is not in this story? | Edit / View Plan, the comparison, the rounding tooltip and the version pills (US-07-02-web); insights (05-web); No Weekly Plan block and Empty Dashboard actions (06-web); past-week badges, banners and the first-week line (07-web); Updated (08-web); Review Week (EPIC-08) | backlog; D-07-01, D-07-02 |
| R14 | Which browser checks? | 320 px without horizontal scroll in `en` and `uk` for the listed states; the keyboard path over the period pills and Try again; the period after refresh, Back and Forward | ADR-021; NFR-005, NFR-006; AC-1 |
| R15 | What if the return re-read of the page fails? | The gate shows the Load error in place of the cards. "Keep the data shown" (pattern 13, D-05-22) is a rule of the TanStack readers, not of server gates | pattern 13; `require-week-attention.ts`; epic §5 |

## Questions for the human

### Q1 [design] — blocking

- **Question:** Where does the Unverified-email banner stand: above the page title or below the
  header?
- **Why it matters:** The mockup draws it above and says it "stays above the page header, as on the
  placeholder Dashboard", but the delivered placeholder has it below the title and its line. AC-4
  asks only that it is still there. The order in the page and its tests depend on it.
- **Recommended:** Above the header, as the approved mockup draws it, with the delivered look and
  texts.

### Q2 [states] — blocking

- **Question:** What stands in place of the date range while the read runs and when it fails?
- **Why it matters:** The mockup draws the range in both states, but the web learns the week only
  from the answer and may not compute it (ADR-014).
- **Recommended:** A skeleton line under the title while loading; no range on the Load error.

### Q3 [states] — blocking

- **Question:** Does the loading state show skeletons only for the three cards, or also for the
  sections that later stories add?
- **Why it matters:** The mockup draws three cards and two section blocks, and AC-5 says "skeletons
  stand for the sections". With only the cards delivered, the two blocks would vanish after loading.
- **Recommended:** Only the cards now; each later story adds the skeleton of its own section.

### Q4 [design] — non-blocking

- **Question:** Does this story show the "Current week" badge beside the title?
- **Why it matters:** The mockup draws it; no AC names it. The past-week badges belong to
  US-07-07-web, so until then the Previous Week has no badge.
- **Recommended:** Yes, for the current week only, in the look of the Weekly Focus badge.

### Q5 [copy] — non-blocking

- **Question:** (a) The page title becomes "Alignment Dashboard" / «Дашборд узгодженості»: does the
  browser tab title follow it, while the sidebar stays "Dashboard" / «Дашборд»? (b) The Tracked Time
  line reads "All time recorded this week, planned or not" on the Previous Week too: is that right?
- **Why it matters:** Both fix message keys and the texts the tests expect.
- **Recommended:** (a) Yes: page and tab say the same, and the navigation terms of D-01-18 stay.
  (b) No: "that week" / «того тижня» on the Previous Week, the wording the Focus Goals mockup already
  uses for it.

## Needs an ADR

None.

## Drift

- Mockup 01, Unverified note, against the code: the delivered banner is below the title, not above
  (Q1).
- EPIC-07 decision 19 and flow AD-08 write "0h" for no tracked time; BRD D70 wins: "0 min".
- Epic §5 names the state "No Weekly Plan" for the current week; the card line in the mockup reads
  "No confirmed plan". The Glossary treats them as one state; the "No weekly plan" block is
  US-07-06-web.

## Mockups (web)

Under `docs/design/mockups/epic-07-alignment-dashboard/`:

| File | States for this story |
| --- | --- |
| `01-dashboard.html` | Default Current Week (header, period pills, Summary Cards only), Unverified email banner, Loading, Load error |
| `05-dashboard-empty.html` | No Weekly Plan + Activity, Empty Dashboard ("0 min", "—", "—") and Plan + No Actual Data (cards only) |
| `dashboard.js` | `header`, `periodPills`, `summary`, `skeletonPage`, `page`: markup, order and the `en` / `uk` texts |
