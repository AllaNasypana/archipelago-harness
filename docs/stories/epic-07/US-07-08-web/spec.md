---
artifact_type: specification
story: US-07-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-23T22:30:21Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-23T22:16:56Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-23T22:29:30Z, from: SPEC_REVIEW, key: changes_required }
---

# US-07-08-web — Say Updated when the user returns to recalculated values

## Summary

After a Contribution, a plan or progress is saved, every return to the Dashboard shows the new values,
Back included. When a save made in this tab changed what the shown week says, a status line under the
period pills says Updated for 5 seconds. A failed background re-read no longer replaces the values.

"A save" below is one of the five successful outcomes listed under BFF and data, made in this tab. A read
is **outdated** when it was asked for before the last save settled: it may not contain that save.

## Feedback addressed

| # | Change |
| --- | --- |
| F9 | The body is kept only for the same `weekStart`; for another week the Load error is drawn and the old body forgotten. The body gate passes the week it read. Changed: AC-6, Components, the kept content, UI states, Tests |
| F5, F7 | Non-blocking, no change; both are in Open points for the human |

## Acceptance criteria

- **AC-1** Given a save, when the user comes back to the Dashboard by a link, Back, Forward or the tab,
  then every section shows the new values without a manual refresh. This also holds for an older
  Dashboard entry of the history, of either period, after the save was already reported.
  _(AD-AC-06, 33, 42; context E1)_
- **AC-2** Given a save, when the first successful read on the return that is not outdated differs
  from the values this tab last showed for the same week, then the line Updated appears under the period
  pills, is announced to assistive technology and disappears by itself after 5 seconds. It has no control and takes no focus.
  Everything shown for the week counts: a change only in the order of the rows, in progress, in a
  Goal's name or state, or in its time in all weeks is a difference, whoever made it.
  _(AD-AC-47, 54; AD-10; FR-039; D56, D73; BR-020 (D41); D-07-05, 09, 10; C1, C4)_
- **AC-3** Given the first open, a reload, a return with no save in this tab, a save that changed
  nothing in the shown week, or a week this tab did not show before the save, then no line appears.
  _(AD-AC-47; epic §10.15; D-07-05, 09; C1)_
- **AC-4** Given any number of saves before a return, then they give at most one line: the first
  successful read that is not outdated uses them up, with or without a line. An outdated read uses nothing
  up, gives no line and is followed by a new read. A change of period gives no line, uses the
  saves up and removes a line still shown; a line does not come back after the user leaves the page.
  _(AD-AC-47; C2; context R5)_
- **AC-5** Given a save the shown values do not contain yet, when the read after it fails, then the
  Load error is shown with no line and no toast. The save stays unused: Try again that brings
  differing values shows the line. A failed read that is itself
  outdated shows the Load error and is followed by one more read. _(D-05-22; FR-049; epic §5; C3)_
- **AC-6** Given values on screen that no later save has outdated, when a background re-read fails, then
  every part of the Dashboard stays as shown, with no toast. A failed read on a return to the
  page or after a change of period is the Load error, as today. Values of one week never
  stand in for another week that was read. _(D-05-22; FR-049; epic §5; context E2, R6)_

AC-4 and AC-6 split the story's AC-3 and AC-4; nothing is added to them.

## Out of scope

| Not here | Where, or why |
| --- | --- |
| Complete, Reopen, Archive, Restore, a rename or another edit as a reason for the line | not a save (R1) |
| Telling whose save changed the values | C4 |
| Keeping values after a failed re-read on other pages | clarification → Out of scope |
| The recalculation itself, unchanged Actual after progress (AD-AC-18, epic §10.14, 18), immutable finalized weeks (epic §2.22) | the api |
| The poll and the return re-read (D-05-18, 19, 20) | delivered, unchanged |
| A toast, a banner or Close for the line (AD-AC-47 says "banner") | README → EPIC-07 wins (context Drift) |
| Real Safari | US-07-01-ops (D-07-01) |

## Design — web

### Route

`/[locale]/dashboard`, unchanged: no new route, parameter or redirect. The line's region stands in the
static frame of `page.tsx`, between `PeriodPills` and the body's `PeriodBoundary`. Next.js facts used,
under `apps/web/node_modules/next/dist/docs/01-app/`:

- `02-guides/preserving-ui-state.md`: a page left by a navigation is hidden by Activity with its state;
  effect cleanups run on the hide and effects run again on the return.
- `03-api-reference/04-functions/use-router.md`: `router.refresh()` re-reads the route and keeps client
  state. It also drops every page the router kept (`refresh-reducer.js`, `invalidateBfCache`).
- The same file, `bfcacheId`: new for a push or replace that creates the page; the same for Back, Forward,
  `router.refresh()` and a change of search params only. Read as an identity, not used as a React `key`.
- `03-api-reference/05-config/01-next-config-js/reactStrictMode.md`: Strict Mode is on by default in the
  App Router.

### Components

Under `apps/web/src/`; `an/` = `features/analytics/`.

| File | Role | What it does |
| --- | --- | --- |
| `lib/utils/dashboard-save-store.ts` | util, shared by four features | the signal: `reportDashboardSave()` adds one to a counter; also a getter, a server getter (always 0) and a subscribe. Module state, as in `page-reread-store.ts`: lives in the tab, gone on a reload |
| `an/utils/dashboard-read-store.ts` | util | what this tab opened, asked for, showed and reported; rules below |
| `an/utils/week-snapshot.ts` | util, `server-only` | `weekSnapshot(week: DashboardWeek): string`, a SHA-256 of what the page draws (list below), so the browser gets a short value and not a second copy of the week |
| `an/hooks/use-dashboard-read.ts` | hook | `useDashboardRead(read: DashboardRead): void`: reports the read to the store when it is shown and re-reads an outdated one; its cleanup reports nothing |
| `an/components/dashboard-gate/dashboard-read-reporter.tsx` | component | client; calls the hook, renders nothing |
| `an/hooks/use-kept-content.ts` | hook | `useKeptContent(content: ReactNode, isFailed: boolean, weekStart?: string): ReactNode`: the last good content while a failed read may be hidden, else `content`; rules below |
| `an/components/kept-content/index.tsx` | component | client; `KeptContent({ isFailed, weekStart, children })` around the output of the four gates. Only the body passes `weekStart` |
| `an/components/dashboard-gate/index.tsx` | component (gate) | always returns the reporter and one `KeptContent`, in the same places for every outcome, so client state inside survives a re-read. `weekStart` is that of the week it read, also when only the next step failed; absent when the week's read failed |
| `an/components/{week-range,plan-link,past-week-badge}-gate/index.tsx` | component (gate) | the output sits in `KeptContent`; `isFailed` is a `null` week, never an empty output of a good read |
| `an/components/updated-notice/index.tsx` | component, exported from `an/index.ts` | the always mounted `role="status"` region, with the line in an inner `<Suspense fallback={null}>` because it reads the URL |
| `an/components/updated-notice/updated-notice-line.tsx` | component | client; the line, or nothing |
| `an/hooks/use-updated-notice.ts` | hook | the only one that tells the store that the page was opened or hidden, or its period changed, with the key of the entry (`bfcacheId` and period); whether the line is shown; its 5 seconds |
| `an/types.ts` | types | `DashboardRead = { id: string; week: { weekStart: string; snapshot: string } \| null }`; `week: null` is a failed read |

`id` is new for every render of the body gate, failed ones included, and is made after the awaited read
(request-time data). It tells a new answer from one the router restored, also when the values are equal.

**Rules of `dashboard-read-store`.** "Hidden" and "opened" mean that a navigation left or reached the
page (Activity), never a switch of the browser tab. "The counter" is that of `dashboard-save-store`. An
**entry** is one `bfcacheId` with one period. Each entry has an **asked** value: a counter not later than
the request of the read to come, whoever asks for it (a link, the page, Try again, the page listener); one
exception is in Open points, the click on a link. Too
early costs one more read; too late would hide a missing save.

| Event | Result |
| --- | --- |
| An entry is opened, or reached by a change of period, for the first time | its asked value is the counter |
| A known entry is opened again (Back, Forward) or reached again | its asked value stays: the router may bring a read asked for before the page was left |
| A read is shown for the first time | its `id` is stored with the asked value of the entry; in the first page load, before an entry is known, with the counter |
| Any read has been shown, that `id` stored | the asked value of the entry becomes the counter: the next read is asked for later than this |
| The stored value of the shown read is below the counter, at its showing or because a save settles while it is shown | it is **outdated**: it uses nothing up and changes no remembered snapshot. The hook asks for a new read, once per shown `id` until the page is hidden |
| First showing of a successful read that is not outdated, unused saves exist | when a snapshot of the same `weekStart` is remembered and differs, the line is shown for 5 s from now; the saves are used up either way |
| The same, no unused save | no new line |
| After either of the two rows above | the snapshot is remembered for its `weekStart` |
| A successful read that is not outdated is shown, for the first time or again | its values are **on screen** |
| A failed read is shown | nothing is used up or remembered; values on screen stay so |
| The same `id` shown again, not outdated | nothing else changes |
| A change of period while the page is visible | unused saves are used up, the line ends, no values are on screen |
| The shown read becomes outdated | no values are on screen; a line already shown runs on |
| The page is hidden | the line ends for good, no values are on screen; unused saves stay |

- **Who reports.** Opened, hidden and changed period come only from `use-updated-notice`, mounted as long as
  the page. A body that mounts again ends nothing. The notice stands before the body in the tree, so on a
  return its effect names the entry before the read is reported.
- **Strict Mode.** A cleanup is a hide only when the same part is not set up again in the same task. In
  dev React's Strict Mode runs setup, cleanup, setup of a new part at once, so the line stays with its 5 s; a real leave does not, so the line ends.
- **A save that settles during a re-read** makes the answer outdated, since the asked value is older: it is
  re-read in turn. So a save that settles while a read is shown costs two re-reads.

The kept content replaces a failed read only while values are on screen in this sense. Otherwise the
failed state of today is drawn. One more condition holds for the body, which is kept with its `weekStart`:
when a failed answer names another `weekStart` (only the next step failed, in a new week), the Load error is
drawn in that same render and the kept body is forgotten. A later failed read then shows the Load error under the
new week's header parts, never the old figures.

**The snapshot** holds only what the page draws, in the order drawn:

- the tracked minutes; for each of the two versions its number, the focus and unplanned shares and minutes,
  and the insights;
- per planned Goal: ID, name, Project name, the one state shown (`planGoalState`: Project archived, Archived,
  Completed or none, not the three flags), priority, progress, Planned, share, deviation, minutes, minutes in
  all weeks;
- per Unplanned Goal: ID, name, share and minutes. `comparison-table.tsx` draws no state or Project for it.

It leaves out `period` and `finalization`: a week that turns from current to previous has not been
recalculated. The next step without a plan and the right to Add Contribution are offers of the page, not data
of the week, and are not compared.

**The outdated re-read** runs in `useRefreshTransition`, so the page listener waits for it (pattern 13).
While `navigator.onLine` is `false` it is skipped; the listener's `online` re-read brings the values.

### Form

None. No field or validation changes.

### UI states

| State | Shows |
| --- | --- |
| Loading | the delivered skeletons; no line |
| Return by a link after a save | the delivered loading of the page, then the new values, with or without the line; no line before them |
| Return by Back or Forward to an outdated read | the kept values until the re-read answers, as in the delivered return re-read, then the new ones; no line before the answer |
| A save settles while the page is visible, also during a re-read or Try again | the next answer as it comes, with no line for it; then one more re-read brings the save, with or without the line |
| Return to an outdated read while offline | the kept values until the connection returns |
| Line shown | under the pills, above the banner or line of a past week; the sections do not wait for it |
| Failed read, save not contained in the shown values | the delivered Load error; the range, the plan link and the past badge are absent, as today |
| Failed background re-read, nothing outdated | every part as before, the chosen Original version included |
| The user then leaves and comes back by Back, and the router restores that failed answer | the Load error with Try again, nothing in the header parts: a return, not a background re-read |
| Only the next-step read of a Current Week without a plan and time fails, same week as the kept body | the body is a failed read by the same rules; the header parts show the new answer |
| The same in a tab left open into a new week | the Load error in the body; the header parts show the new week |
| Only the next-step read with time, or the eligible Goals of Missing Activity, fails | the delivered block or text without the link; the week's read is a success |
| Onboarding confirms the first plan, then opens the Dashboard | no line: the week was not shown before |
| The session ended | the delivered redirect |

### Design

- Mockups `01-dashboard.html` (`updated`) and `09-dashboard-previous.html` (`updated`); texts and markup
  in `dashboard.js` → `updatedNotice`. Correction: README → EPIC-07 (status line, 5 seconds, no Close).
- The line is `p.notice-line border-success bg-success-soft` with `CircleCheck` in `.line-icon
  text-success`, the first word in `font-medium`: green, not orange (NFR-007). The region has
  `empty:-mt-6`, which cancels the gap of `.page-column`, as `ContributionSavedRegion` does. No new token, class or variant.

### Strings

New keys under `dashboard`, in both languages (BR-032):

| Key | en | uk |
| --- | --- | --- |
| `updated.title` | Updated. | Оновлено. |
| `updated.text` | The values include your latest changes. | Значення враховують ваші останні зміни. |

### BFF and data

No endpoint, route handler, adapter or browser request is added. The source stays
`GET /api/v1/analytics/dashboard` through `getDashboard`; api errors are mapped as today.

Each save calls `reportDashboardSave()` in its mutation's `onSettled`, before anything else there, for
the outcome below only. Nothing else changes in these features. There, and not after `mutateAsync`,
because `confirm()` of the delete hook returns early once Activity hid its page.

| Hook under `features/` | Outcome |
| --- | --- |
| `contributions/hooks/use-contribution-form.ts` | `created` |
| `contributions/hooks/use-edit-contribution-form.ts` | `updated` |
| `contributions/hooks/use-delete-contribution-state.ts` | `deleted` |
| `focus/hooks/use-plan-form.ts` (its mutation has no `onSettled` yet) | `confirmed`, `saved` |
| `goals/hooks/use-update-progress-form.ts` | `updated` |

An edit answered `deleted` (the entry was already gone), a conflict, a refusal and a failure are not saves.

### Accessibility

- The region is in the page before its text, so `role="status"` announces the line (NFR-005). The words
  carry the meaning; the icon is `aria-hidden`.
- Keyboard: the path does not change. The line holds nothing focusable, and its coming and going leave
  the focus where it is. A focus on Try again goes to the page title, as delivered (`useDashboardRetry`).
- 320 px without horizontal page scroll with the line shown, `en` and `uk` (NFR-006).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-2, AC-3: snapshot | unit | equal for equal weeks, for another `period` or `finalization`, for another `completed`, `archived` or Project of an Unplanned Goal, and for a planned Goal completed while already archived; different for a change only in tracked time, row order, progress, name, Project name, shown state, time in all weeks, the Original version, or the name or minutes of an Unplanned Goal |
| AC-2, AC-3, AC-4: store rules, each row of the table | unit | line or no line, saves used up or not, values on screen or not. Includes: a week not shown before, equal values, no save, two saves with one line, a failed read then a differing one, the same `id` twice |
| AC-1: outdated read, also after the save was used up | unit | the restored `id` is outdated; the answer asked for after it is not |
| AC-1, AC-4: the date of a read | unit | outdated, using nothing up, when a save settles: between the opening and the first showing, also with a leave and Back in between; during the outdated re-read; during Try again; after a page listener read that was left unfinished, then Back. Not outdated: a save before a new entry is opened, or before the last showing |
| AC-2, AC-4: Strict Mode on, notice and body mounted together, and the body mounted later | component | the first showing keeps the line until 5 s and uses the save up once; an outdated read gives one `router.refresh()`; a real hide by Activity still ends the line for good |
| BFF and data: the signal | unit (hook) | each outcome of the table raises it once; one refusal and one failure per hook, and `deleted` on an edit, raise nothing |
| BFF and data: delete settles after Activity hid the page | unit (hook) | the signal is raised once |
| AC-1: re-read of an outdated read | unit (hook) | one `router.refresh()` on the return; one more for each answer, good or failed, that is outdated too, so two for a save that settles while the page is visible; none for a fresh read, after a failed answer that is not outdated, or offline |
| AC-2: the line, `en` and `uk` | component | the exact text in the `status` region that was there before it; no button or link in it; present just before 5 s, gone at 5 s |
| AC-2: a re-read with no unused save within the 5 s | component | the line stays and still ends at 5 s from its start |
| AC-4: change of period; hide and show by Activity | component | the line is gone and does not come back; after a change of period before any answer, the next read gives no line |
| AC-5: failed read after a save, then Try again | component | the Load error, no line, no toast; then the new values with the line |
| AC-6: failed re-read, each of the four gates | component | the earlier output stays, an empty plan link stays empty, no toast; the Original choice stays |
| AC-6: hide, show the same read again, then a failed re-read | component | the values stay |
| AC-6: after a hide, a new failed answer, or the same failed answer that kept values had covered; a failed read in the other period | component | the Load error in the body, nothing in the header parts |
| UI states: only the next-step read fails, without time | component | the earlier body stays when nothing is outdated; the Load error after a save, which stays unused; in both the header parts show the new answer |
| UI states: the same with another `weekStart`, no save; then a read that fails whole | component | the Load error under the new range, nothing of the old week; after the second failure still so. The same `weekStart` keeps the body (row above) |
| UI states: only the next-step read with time, or only the eligible Goals, fails after a save | component | the new values without the link, with the line; the next read gives no second line |
| Route: place of the region | component | the page draws it after the pills and before the body, outside `PeriodBoundary` and `<Suspense>` |
| AC-1, AC-2: Contribution added in the page's form, return by the sidebar link | browser check | the new Tracked Time and the line, the focus not in it; the line goes by itself |
| AC-1, AC-2: the same, return by Back | browser check | the new Tracked Time and the line, with no focus or reload in between |
| AC-1, AC-4: open by the Current Week pill (`?period=current`), save in the form, return by the sidebar link (bare URL), then Back to the pill's entry | browser check | the new Tracked Time there and no second line; two URLs, so the link's read cannot replace the older entry |
| AC-3: a save by `bffCall`, then a return by the link; a reload after a save in the form | browser check | the new Tracked Time, no line |
| AC-2: 320 px with the line shown, `en` and `uk` | browser check | the line is visible and the page has no horizontal scroll |

- Browser checks run in Chromium, Firefox and WebKit (ADR-021). A failed read has none: it happens between
  the Next.js server and NestJS, where the browser cannot cause it.
- A return to the tab needs no new test: `e2e/dashboard.browser-spec.ts`, "Original stays chosen over a
  re-read that brings new time (US-07-02-web AC-3)", proves it, and must stay green with the wrapper.
- Equal keys in both languages: `features/i18n/utils/messages.spec.ts`, "en and uk have the same keys (AC-5)".

## Open points

- For the human at approval (F5): a change only in `finalization` gives no line. No week can be finalized before
  EPIC-08; the alternative is to compare it too.
- For the human (F7): a save that settles between the click on a link and the commit of the page's static frame (pattern 06)
  is counted as before the read. In that short gap the new values and the line can be missed until the next re-read.
- Two reads of one entry in flight at once: the router holds one state, and a later refresh replaces it
  (`use-action-queue.js`, `useActionQueue`). Not run in a browser: if an older
  answer showed first, the line could be missed; the newer one still brings the values.
- The lint rule `react-hooks/set-state-in-effect` refuses a `setState` in the body of an effect, so
  `useKeptContent` records the good content during render and takes from the store whether it may be used.
- The body gate must know that the next-step read failed before it draws `KeptContent`; how its present
  returns are arranged for that, and for passing `weekStart`, is for PLANNING.
- Specs that may change: `context.md` → Existing code; the line is outside the gate.
- For acceptance: the `analytics` row of the module map says "the Updated notice follows", and the store
  `dashboard-save-store` is a new shared part, which a later feature whose save changes Dashboard values must report to.
