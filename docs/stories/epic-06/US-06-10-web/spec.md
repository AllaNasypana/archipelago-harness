---
artifact_type: specification
story: US-06-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T09:35:09Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-10-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-10-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-10-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T09:34:45Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-10-web — Show the Version History of a week

## Summary

The History tab of `/weekly-focus?week=<Monday>&tab=history` lists every confirmed version of the
week's plan, newest first and not paged, read once on the server through a new `lib/api` adapter
of `listWeeklyPlanVersions` (D-06-20). View opens one version's read-only snapshot under the list.
A week without a confirmed plan shows a no-plan block whose text and link depend on the week (C2).

## Acceptance criteria

- **AC-1** Given a week whose read has items, when the History tab opens, then a table named by the
  card heading "Version History" lists one row per item in the order the api gives (newest first,
  no Load More), each with "Version N", the Original badge when `original`, the Current badge when
  `current` (both on a one-version plan), the confirmation time `formatDateTime(locale,
  confirmedAt, timeZone)` with the response `timeZone`, the Goal count, the total and the Needs
  Review badge when the item's `needsReview` is `true`; the heading row shows "N versions"
  (plural). _(WF-AC-18; FR-030; epic §2.2 16, WF-05, §7 state 11; README → EPIC-06 History, sample
  dates; BR-019 D44; ADR-006, ADR-020; R3, R4, R7)_
- **AC-2** Given the list, when View of a row is activated, then that version's snapshot opens under
  the table: an `h3` "Version N — read-only snapshot" that takes the focus, its confirmation time,
  and a table of its `goals` in the order given with live names (links to the Goal), the state badge
  of an inactive Goal, its stored Planned Attention and its total; "Not allocated: X" shows when
  `unallocated > 0`. The control becomes Hide with `aria-expanded="true"`. No control edits,
  restores or deletes a version. _(WF-AC-13, WF-AC-19; epic §4.3, §8 EPIC-03; BR-020 D41; D-06-11;
  README → History, Where the order lives; R5, R6, R10)_
- **AC-3** Given an open snapshot, when Hide is activated, then the snapshot closes, the control
  reads View with `aria-expanded="false"` and keeps the focus; when View of another row is
  activated, then the first snapshot closes and the new one opens with the focus on its heading.
  Nothing of it is in the URL. _(R5)_
- **AC-4** Given a current, future or beyond-range week whose read has no items, when the History
  tab opens, then the card shows "No confirmed plan", "Versions appear here after you confirm a
  weekly plan." and a Go to Plan link to the Plan tab of the same week. _(README → Tabs; Glossary No
  Confirmed Plan; C2)_
- **AC-5** Given a past or finalized week whose read has no items, then the card shows "No
  confirmed plan" with the past text and no link. _(epic §4.4; README → Past weeks; C2)_
- **AC-6** Given the versions read fails with any code other than `session_*`, then the card shows
  its heading and `WeekLoadError`; given `session_invalid` or `session_expired`, then the page
  redirects as the plan read does. _(pattern 06 Errors; pattern 07; R9)_

## Out of scope

- Highlighting the Goals that cause Needs Review (`causesNeedsReview`) and the reason line
  (`needsReviewReasons`) in History: US-06-20-web (C1, WF-AC-41). The adapter drops both fields.
- A no-plan block shared with Comparison: US-06-11-web (C3). The Comparison tab itself.
- Editing, restoring, deleting or diffing versions (WF-AC-19, D-06-20); a version in the URL (R5).
- Any change to the Plan tab's behavior; the Reflection link of past weeks (EPIC-08).
- Sources met by reuse, no new work: NFR-007 (existing tokens only), BR-032 (en + uk below),
  README Foundations → Actions (no primary action on the tab; text links only), Badges (each label
  carries its meaning), Messages (state block replaces the content), Tables, Mobile (Design);
  ADR-014 (the week kind comes from `requireWeekView`; nothing computes a week); ADR-019 (server
  gate, no TanStack); ADR-001 (Tests).

## Design — web

### Route

No new route or file convention. `app/[locale]/(protected)/weekly-focus/page.tsx` is unchanged:
`WeekTabGate` already sits in `<Suspense fallback={<WeekTabFallback />}>` (pattern 06), and
`tab=history` is already parsed by `weeklyFocusQuerySchema`. The list is a server gate read (ADR-019
Server gate, R1); the disclosure is a Client Component that receives each snapshot as server-rendered
`ReactNode` (interleaving; props must be serializable:
`apps/web/node_modules/next/dist/docs/01-app/01-getting-started/05-server-and-client-components.md`,
`.../01-app/03-api-reference/01-directives/use-client.md`).

### Components and files

| File (role) | Change |
| --- | --- |
| `lib/api/list-weekly-plan-versions.ts` (adapter, new) | `listWeeklyPlanVersions(week: string): Promise<Result<PlanHistory>>`; path `'/api/v1/focus/plans/{week}/versions' satisfies ListWeeklyPlanVersionsData['url']`; same token, headers, `no-store`, timeout and `apiFailure` options as `getWeeklyPlan` (`expected` both `401` codes, `fields: ['week']`); exported `toHistory(body): PlanHistory \| null` shape guard; never throws |
| same file, types | `PlanHistoryItem = { number; confirmedAt; original; current; goals: PlanGoal[]; totalPlannedAttention; unallocated; needsReview }`, `PlanHistory = { timeZone: string; items: PlanHistoryItem[] }`; no `version`, `weekStart`, `needsReviewReasons`, `causesNeedsReview` |
| `lib/api/get-weekly-plan.ts` | export `toGoal` and `isRecord` for reuse; nothing else changes |
| `features/focus/utils/require-plan-history.ts` (util, server-only, new) | `requirePlanHistory(locale, week): Promise<PlanHistory \| null>`, as `requireWeeklyPlan`: `redirectIfSessionEnded`, else `null` |
| `week-tab-gate/index.tsx` | History branch below |
| `week-tab-gate/version-history.tsx` (client, new) | table + snapshot region; props `{ timeZone: string; rows: VersionHistoryRow[] }`; one hook call `useVersionSnapshot()` |
| `week-tab-gate/history-empty.tsx` (server, new) | no-plan block; props `{ locale; planHref: string \| null }` (`null` = past variant) |
| `week-tab-gate/needs-review-badge.tsx` (new, no hook, no directive) | `NeedsReviewBadge({ label })`: the `badge badge-warning` + `TriangleAlert` markup moved out of `plan-version-badges.tsx` (pattern 09: used twice); callers pass `focus.plan.needsReview` |
| `week-tab-gate/plan-version-badges.tsx` | renders `NeedsReviewBadge`; output unchanged |
| `week-tab-gate/week-tab-heading.tsx` | optional `count?: ReactNode`: when set the row is `.split-row` (pattern 09: a heading with a figure on its baseline) and the count sits on the right; without it unchanged |
| `week-tab-gate/plan-table.tsx` | `plan` narrowed to `Pick<PlanVersion, 'goals' \| 'totalPlannedAttention' \| 'unallocated' \| 'needsReview'>`; optional `labelledBy` (default `WEEK_TAB_TITLE_ID`); optional `isSnapshot`: when set, "Not allocated" keys on `unallocated > 0`, else on `needsReview` as today (Plan tab unchanged, R6) |
| `features/focus/hooks/use-version-snapshot.ts` (hook, new) | `useVersionSnapshot(): { openNumber: number \| null; headingRef: RefObject<HTMLHeadingElement \| null>; toggle(number): void }`; after an open, focuses the heading once it renders |
| `features/focus/constants.ts` | `VERSION_SNAPSHOT_ID = 'version-snapshot'`, `VERSION_SNAPSHOT_TITLE_ID = 'version-snapshot-title'` |
| `features/focus/types.ts` | `VersionHistoryRow = { item: PlanHistoryItem; snapshot: ReactNode }` |
| `features/i18n/messages/en.json`, `uk.json` | Strings below |

Reused unchanged: `WeekLoadError`, `StateBlock` (`inline`),
`WeekMarkedLink`, `weeklyFocusHref`, `weekBadgeKind`, `GoalStateBadge` (through `PlanTable`),
`formatDateTime`, `formatPercent`, `formatInteger`, `formatPlural(locale, messages, count)`
(`features/i18n/utils/format-plural.ts`), `formatMessage`. Nothing new in `features/focus/index.ts`.

**Gate (History branch).** When `view !== null && tab === 'history'`: `history = await
requirePlanHistory(locale, view.weekStart)`. The Plan branch and `isBeyond` (Plan only) are untouched.

| Read | Card content under the heading |
| --- | --- |
| `view === null` or `history === null` | `WeekLoadError` (AC-6) |
| `history.items` empty, `weekBadgeKind(view)` `past` / `finalized` | `HistoryEmpty planHref={null}` (AC-5) |
| `history.items` empty, `current` / `future` / `beyond` | `HistoryEmpty planHref={weeklyFocusHref(locale, { week: view.weekStart, tab: 'plan' })}` (AC-4) |
| items | `WeekTabHeading count`; `<VersionHistory key={view.weekStart} timeZone rows>`, each row's `snapshot` = `<PlanTable plan={item} locale labelledBy={VERSION_SNAPSHOT_TITLE_ID} isSnapshot />` (its own `card data-table-card`) |

The heading stays the one `h2` (`focus.page.sections.history`); no badges on History. The count is
`<p className="numeric text-sm text-muted-foreground">` with `formatPlural(locale,
text.history.count, items.length)` (`text` = the locale messages, so it does not clash with the `history` read). `key={view.weekStart}` closes an open snapshot when the week changes.

**`VersionHistory` table** (README Tables; pattern 09 data table, 09a): `card data-table-card` around
`table.data-table` as in `PlanTable`, `aria-labelledby={WEEK_TAB_TITLE_ID}`:

| Column (`th scope="col"`) | Cell |
| --- | --- |
| `history.columns.version` | `th scope="row"` (`text-left font-normal`): `.data-table-tags` with "Version N" (`numeric font-medium`), `badge badge-neutral` Original, `badge badge-accent` Current; below `sm` `.data-table-meta sm:hidden` with the `<time dateTime>`; below `md` `.data-table-figures md:hidden` "N goals · X%" followed by `NeedsReviewBadge` when `needsReview` |
| `plan.confirmed` (`hidden sm:table-cell`) | `<time dateTime={confirmedAt} className="numeric">` |
| `history.columns.goals` (`hidden md:table-cell`) | `formatInteger(goals.length)` |
| `plan.total` (`hidden md:table-cell`) | `.data-table-tags`: `formatPercent(totalPlannedAttention)` + `NeedsReviewBadge` when `needsReview` |
| sr-only `plan.form.actions` | `<button type="button" className="link text-sm whitespace-nowrap">` View / Hide + sr-only ` history.versionName`, `aria-expanded`, `aria-controls={VERSION_SNAPSHOT_ID}` |

The open row adds `bg-muted`. Below the table, `<div id={VERSION_SNAPSHOT_ID}>` is always rendered
(so `aria-controls` always resolves); while nothing is open it is empty and carries the `hidden`
attribute, so it takes no place in the `.section-card` flex column (no `gap-4` after the table;
mockup `historySection` renders nothing). Open, without `hidden`: classes `flex
flex-col gap-3 rounded-lg bg-muted p-4`; `.split-row` with `<h3 id={VERSION_SNAPSHOT_TITLE_ID}
ref={headingRef} tabIndex={-1} className="focus-ring text-sm font-semibold">` `history.snapshotTitle`
and `<p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">` with `Lock`
(`aria-hidden`, `size-3.5`), sr-only `plan.confirmed` and the `<time>`; then the row's
`snapshot` node.

**Disclosure outcomes** (`useVersionSnapshot`):

| Action | State | Focus |
| --- | --- | --- |
| View on row N, nothing open | N open | snapshot `h3` |
| View on row M while N open | M open, N closed | snapshot `h3` (M) |
| Hide on row N | nothing open | stays on row N's button |
| week or tab change | remount, nothing open | as the tabs and week control set it today |

**`HistoryEmpty`**: `StateBlock inline`, icon `History` (lucide), tone `bg-muted
text-muted-foreground`, title `focus.plan.noPlan.title`; with `planHref`: text
`history.noPlan.text`, action `<WeekMarkedLink href={planHref} mark="tab" className="icon-link">`
`history.noPlan.goToPlan` + `ArrowRight` (`aria-hidden`); without: text
`history.noPlan.pastText`, no action. `mark="tab"` makes `WeekTabs` focus the selected tab
(`aria-current="page"`) after the navigation (`TAB_FOCUS_KINDS`, `weekFocusTarget`), since the link
leaves with the block.

### UI states

| State | Shows |
| --- | --- |
| Loading | `WeekTabFallback` (existing Suspense fallback) |
| Load error | heading + `WeekLoadError` (Try again re-reads the page) |
| No plan | AC-4 or AC-5 block, no count |
| One version | one row with Original and Current badges; count "1 version" |
| Several | newest first; one snapshot open at most |
| Disabled | none: the tab has no action that can be unavailable |

### Design

Mockup `docs/design/mockups/epic-06-weekly-focus/11-history-comparison.html` (`weekly-focus.js`
`historySection`, `snapshotTable`, `noPlanTab`): states 11 Version History, 11 Read-only Snapshot
v1 / v2, 11 History · no plan, 14 Past Week · No Confirmed Plan. Overrides: View is a `<button>`, not
a link (R5, R6; pattern 09a Semantics); Needs Review follows the api's `needsReview`, not `total <
100` (Drift, BR-019 D44); "Not allocated" in a snapshot follows `unallocated > 0`; the Needs Review
badge also shows in the below-`md` figures line (README Mobile: hidden values move under the name).
Classes reused: `split-row`, `data-table*`, `badge-*`, `icon-link`, `link`, `focus-ring`,
`numeric`; no new token or class.

### Strings (`focus.history.*` new; reused: `focus.page.sections.history`, `focus.plan.confirmed`, `.total`, `.needsReview`, `.noPlan.title`, `.form.actions`)

| Key | en | uk |
| --- | --- | --- |
| `count` (plural) | one "{count} version", other "{count} versions" | one "{count} версія", few "{count} версії", many "{count} версій", other "{count} версії" |
| `goals` (plural) | one "{count} goal", other "{count} goals" | one "{count} ціль", few "{count} цілі", many "{count} цілей", other "{count} цілі" |
| `columns.version` | Version | Версія |
| `columns.goals` | Goals | Цілі |
| `version` | Version {number} | Версія {number} |
| `original` | Original | Початковий |
| `current` | Current | Поточний |
| `view` | View | Показати |
| `hide` | Hide | Сховати |
| `versionName` | version {number} | версію {number} |
| `snapshotTitle` | Version {number} — read-only snapshot | Версія {number} — знімок лише для перегляду |
| `noPlan.text` | Versions appear here after you confirm a weekly plan. | Версії зʼявляться тут після підтвердження тижневого плану. |
| `noPlan.pastText` | No weekly plan was confirmed for this week, so there is nothing to show here. | Для цього тижня тижневий план не підтверджено, тож показати тут нічого. |
| `noPlan.goToPlan` | Go to Plan | Перейти до плану |

Numbers in `{number}` go through `formatInteger`; the figures line is `{goals} · {percent}` joined in
JSX with `formatPercent`.

### BFF and data

| Call | Mapping |
| --- | --- |
| `GET /api/v1/focus/plans/{week}/versions` (US-06-10-api; server-side, no route handler) | `200` + valid shape → `ok`; `200` with a bad shape → `unexpected` |
| `400 validation_failed` (`week`) | `ApiFailure` → gate Load error (cannot happen after `requireWeekView`) |
| `401 session_invalid` / `session_expired`, or no token (`session_missing`, from `getLiveAccessToken`) | `redirectIfSessionEnded` (`features/auth`: session codes and `session_missing`), as the plan read |
| other status, timeout, network | `unexpectedFailure` → Load error |

No session write, no cookie, no client cache (ADR-019). The gate reads the list only on the History
tab; Plan and Comparison make no versions call.

### Accessibility

- Keyboard: Tab reaches each Goal link and View/Hide; Enter/Space toggle; no arrow-key cell
  navigation; rows are not clickable (README Tables).
- Names: the list table by the card `h2`; the snapshot table by its `h3`; View/Hide name "View
  version N" / "Hide version N"; state by `aria-expanded`, not color (the open row's `bg-muted` is
  extra). Badges carry text; `TriangleAlert`, `Lock`, `History`, `ArrowRight` are `aria-hidden`.
- 320 px (NFR-006): only Version and the action column stay below `sm`; names use `wrap-anywhere`
  (in `PlanTable`); no horizontal page scroll.

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| adapter `200` | unit | path with the encoded week, `Bearer`, `no-store`, timeout signal; items in the order given; result has no `needsReviewReasons` / `causesNeedsReview` / `version` keys |
| adapter shape guard | unit | `toHistory`: missing `timeZone`, a bad item field (`number` < 1, non-boolean `original`), a bad Goal → `null` → `unexpected`; `items: []` is valid |
| adapter failures | unit | `400` → failure with `fields`; both `401` codes kept; `500`, abort, thrown fetch → `unexpected`; no token → token failure without fetch |
| `requirePlanHistory` | unit | ok → data; `session_*` → `redirectIfSessionEnded` called; other → `null` |
| AC-1 | component | en + uk: table named "Version History" / "Історія версій"; rows in the given order; Original and Current badges (both on one version); time text equals `formatDateTime` in the given zone, in the cell and in the below-`sm` line; Goal count and total in their cells and in the below-`md` line "N goals · X%"; Needs Review in the Total cell and that line only on a `needsReview` item (one at 100% included); count plural (1, 2, 5 in uk) beside the heading |
| AC-2 | component | View: `h3` "Version 2 — read-only snapshot" focused; snapshot table named by it; Goal names as links in the given order, state badge of an archived Goal; button "Hide version 2" with `aria-expanded="true"`; no button other than View/Hide in the list |
| AC-2 "Not allocated" | component | `PlanTable isSnapshot`: shown for `unallocated: 15`, absent for `unallocated: 0, needsReview: true`; without `isSnapshot` existing `plan-table.spec.tsx` cases still hold |
| AC-3 | component, hook | Hide closes, `aria-expanded="false"`, focus stays on the button; View on another row while one is open: one snapshot, focus on the new heading; `aria-controls` resolves while closed and the closed region is not displayed (`hidden`, `not.toBeVisible()`), before any View and after Hide |
| AC-4 | component | gate, `tab=history`, empty items, `current` / `future` / `beyond` view: block text, link "Go to Plan" to `/<locale>/weekly-focus?week=<weekStart>`; no beyond Plan block |
| AC-5 | component | `past` and `finalized` views: past text, no link |
| AC-6 | component | gate: `requirePlanHistory` → `null` → heading + Load error; `view === null` → Load error, no versions read |
| History read only on History | component | gate on `tab=plan` / `comparison` does not call `requirePlanHistory` |
| `PlanVersionBadges` | component | Needs Review badge text en + uk unchanged (`plan-version-badges.spec.tsx`, "shows the Needs Review badge with a hidden icon in %s (AC-2)") |
| `WeekTabHeading count` | component | count rendered beside the one `h2`; without `count` the row is as before |
| strings | unit | `focus.history` keys in both files, plural categories per locale (`features/i18n/utils/messages.spec.ts`) |
| keyboard path, focus moves, Go to Plan focus on the Plan tab, 320 / 360 px | manual, deferred | epic keyboard pass and 320 px check (`docs/runbooks/keyboard-verification.md`) |

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 (blocking) | Design → `VersionHistory`: the closed snapshot region carries `hidden`, out of the flex layout; Tests → AC-3 asserts it is not displayed before View and after Hide |
| F2 | Gate count sentence reads `text.history.count` for the messages |
| F3 | No change; PLANNING places the heading-count and snapshot-node assertions in the gate spec |
| F4 | No change: `isSnapshot` kept so the Plan tab is unchanged (R6); option (b) is a Plan-tab change outside this story |

## Open points

- `isRecord` and `toGoal` become exports of `get-weekly-plan.ts`; PLANNING may move them to a
  small `lib/api` helper file if two adapters importing a sibling reads poorly.
- The `400` row cannot occur from the UI (the week is already validated by `requireWeekView`); it
  maps to the Load error like any other failure.
- A Current item of a current week can carry `needsReview` at 100% (US-06-20-api); History shows
  the badge without a reason until US-06-20-web (C1).
