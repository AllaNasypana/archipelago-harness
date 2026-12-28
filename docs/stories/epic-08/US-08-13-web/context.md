---
artifact_type: context
story: US-08-13-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-28T14:06:23Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-13-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: e77c24fae16e }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-13-web — Context

## Story in one line

The Dashboard line Updated must not appear for a user because of what another user saved in the same tab
(AC-1), must not be missed when a save ends while the Dashboard is being opened (AC-2), and stays absent
after a finalization (AC-3, already delivered).

Not in this story: any change of what counts as a difference (D75), of the line's look or texts, of the
api; the pass in real Safari (US-08-01-ops). Everything below about AC-1 and AC-2 was **read from the code,
not reproduced**; `TEST_FIRST` finds out.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-039

> - **Acceptance criteria:** Given the user saved a Contribution, a plan or progress, when they return to the Dashboard in the same tab and what it shows for the selected week differs from what it showed before the save, then a transient "Updated" notice appears and dismisses itself after a few seconds; the first open, a reload and a save made in another tab never show it (D56, D75).

#### D56

> - **Decision:** D56 — The "Updated" notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same browser session and the values were recalculated. Not on the first open and not on a reload. It dismisses itself after a few seconds. Affects FR-039, EPIC-07.

#### D75

> - **Decision:** D75 — D56 is read as follows. "The same browser session" is the same tab: a save in another tab does not show the notice, although the values are re-read. "The values were recalculated" means that the data the Dashboard shows for the selected week differ from those shown before the save: its time, plan and attention, and each Goal's time in all weeks, progress, name, state and row order. A save that changes none of them shows no notice. Affects FR-039, EPIC-07 (§5, AD-10, AD-AC-47; its decisions D-07-05, D-07-09, D-07-10).

#### FR-001 — after registration

>   - Given valid Full Name, Email, Password, Confirm and consent, when submitted, then User + Workspace + OWNER Membership exist and the user sees Welcome while Unverified.

#### FR-034 — after sign-in

> - **Acceptance criteria:** Login lands on `/dashboard`; `period=current|previous` in URL (default current); sections Summary → Comparison → Focus Goals → Insights.

#### FR-049

>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).
>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-07_Alignment_Dashboard.md

#### §5 — Auto-refresh and Updated Notice

> Refresh or invalidate dashboard data when relevant Contributions, Weekly Plan, or Progress mutations succeed and when the Dashboard is reopened. Changes to Progress update relevant Goal display only; they do not alter tracked time. **Updated** notice is transient and shown only after an actual relevant data recalculation; do not show it on every page visit, reload, or ordinary initial fetch. **When (BRD D56, FR-039):** the notice is shown when the user returns to the Dashboard after saving a Contribution, a plan or progress in the same tab and what the Dashboard shows for the selected week differs from what it showed before the save (BRD D75); not on the first open, not on a reload and not after a save in another tab. It dismisses itself after a few seconds; the exact number of seconds is a UI detail.

#### AD-10

> **AD-10 — Refresh After Data Changes.** Save/edit/delete permitted Contributions or confirm plan → recalculate dependent values → show transient Updated notice only following actual recalculation, on the return to the Dashboard in the same tab (BRD D56, D75).

#### AD-AC-47

> - **AD-AC-47:** An `Updated` banner appears only after actual recalculation and is transient, not persistent on reopen: it is shown on the return to the Dashboard after a Contribution, a plan or progress was saved in the same tab and what the Dashboard shows for the selected week differs from what it showed before the save, never on the first open, on a reload or after a save in another tab, and it dismisses itself after a few seconds (BRD D56, D75).

#### §10, case 15

> 15. A browser reload or normal navigation does not create a false Updated notice.

### docs/adr/ADR-001-web-testing.md

#### Decision — what must be tested

>    - pure functions and Zod schemas (valid and invalid cases, boundaries);
>    - custom hooks via `renderHook`, including TanStack Query hooks with a test `QueryClient`;

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 3

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### EPIC-07 — the Updated notice

> - The Updated notice is a status line under the period switch that disappears after 5 seconds
>   and has no Close control.

### docs/stories/epic-05/decisions.md

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/stories/epic-07/decisions.md

#### D-07-05

> - **Decision:** No. Updated is shown only after a save made in this same tab; a save in another tab
>   of the browser does not count, although the figures are re-read either way (D-05-18). This is how
>   "in the same browser session" of D56 and AD-AC-47 is read. Option (a) of the question.

#### D-07-09

> - **Decision:** Updated is shown only when the data of the shown week after the re-read really
>   differ from those shown before the save. A save that changed nothing in the shown week gives no
>   notice. This is how "the values were recalculated" of D56 and AD-AC-47 is read; it applies
>   together with D-07-05. Option (b) of the question.

#### D-07-10

> - **Decision:** Yes. "The data of the shown week" of D-07-09 are everything the Dashboard shows for
>   that week: its time, plan and attention, and also each Goal's time in all weeks, its progress,
>   name, state and the order of the rows. After a save in this tab (D-07-05) any difference in them
>   gives the notice. Option (a) of the question.

#### D-07-11 items 2, 3

>   2. **EPIC-08, with its change of the Updated notice:** the two Dashboard stores live as long as
>      the tab and may survive a change of account that does not load a new page (a server gate
>      `redirect()`, `router.replace` of sign-in); the next user's first open could then show a
>      false Updated line. Read from the code, not reproduced; no value of the first user can
>      appear. Check it, and clear both stores when the account changes if it is confirmed (F6).
>   3. **EPIC-08:** decide whether a change only in finalization shows the Updated line (now it does
>      not); `WeekAttention.of` takes a resolved `WeekRef`, not a `weekStart`; a save that settles
>      between a link click and the Dashboard's first frame can miss the Updated line and the new
>      values until the next re-read (US-07-08-web review).

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-03

> - **Decision:** No, as delivered. FR-039 ties the notice to a saved Contribution, plan or progress,
>   and D75 lists the data whose difference counts: time, plan and attention, each Goal's time in all
>   weeks, progress, name, state and row order. The status of the week is in neither. The Dashboard
>   shows the new status without the notice.

#### D-08-06 item 7

>   7. D-07-11: item 1 US-00-40-web; items 2 and 3 US-08-13-web and D-08-03. That `WeekAttention.of`
>      takes a `WeekRef` is a note of US-08-02-api.

## Existing code

Paths under `apps/web/src/`; `an/` = `features/analytics/`. The delivered rules of both stores are the table in
`docs/stories/epic-07/US-07-08-web/spec.md` → Components.

| What | Where | Use |
| --- | --- | --- |
| `reportDashboardSave`, `getDashboardSaves`, `subscribeDashboardSaves` | `lib/utils/dashboard-save-store.ts` | The count of saves of this tab; module state, no reset. Called first in `onSettled` of five mutations: Contribution create, edit, delete; plan confirm or save; progress |
| `showDashboard`, `showDashboardRead`, `claimDashboardReread` | `an/utils/dashboard-read-store.ts` | What this tab opened, asked for and showed: `askedByEntry`, `stampByRead`, `snapshotByWeek`, `usedSaves`. Module state, no reset, nothing in it names the account |
| `useUpdatedNotice` | `an/hooks/use-updated-notice.ts` | Calls `showDashboard(bfcacheId, period)` in a layout effect, when the page's frame is committed |
| `useDashboardRead` | `an/hooks/use-dashboard-read.ts` | Reports a shown read; one `router.refresh()` for an outdated one, none offline |
| `DashboardGate` | `an/components/dashboard-gate/index.tsx` | Makes the `DashboardRead` on the server: new `id` per answer, `weekStart`, `snapshot` |
| `weekSnapshot` | `an/utils/week-snapshot.ts` | Leaves out the period and the finalization |
| `useFinalizeWeek` | `features/reflections/hooks/use-finalize-week.ts` | Never calls `reportDashboardSave()` |
| `useSignInForm`, `useRegisterForm` | `features/auth/hooks/` | After success: `router.replace` to the Dashboard (or the return path), or to Welcome |
| `QueryProvider` | `providers/query-provider/`, in `app/[locale]/layout.tsx` | One `QueryClient` in the root layout: it outlives a client navigation between route groups |
| Specs of the stores and the line | `an/utils/dashboard-read-store.spec.ts` (fresh modules per case), `an/hooks/use-dashboard-read.spec.tsx`, `an/components/updated-notice/index.spec.tsx`, `an/components/dashboard-gate/dashboard-rereads.spec.tsx` | Extend |
| `openDashboard`, `saveInForm`, `line` | `apps/web/e2e/dashboard-updated.browser-spec.ts` | Browser checks of the line; Back, sidebar, reload and 320 px are covered there |

### AC-1: when the false line could appear

- **Order.** User A sees the Dashboard, saves, and does **not** return to it; then B signs in. A save that A has
  seen on the Dashboard is used up (`usedSaves = saves`) and gives B no line. A test in the literal order of the
  story ("saved and saw the Dashboard") is green today and proves nothing.
- **Why.** `snapshotByWeek` holds A's snapshot of the week, A's save is unused, B's snapshot differs.
  The same happens when B saves before B's own first open of the Dashboard.
- **How the session ends without a new document:** a server gate's `redirect()` to `/api/session/clear`
  (`features/auth/utils/redirect-if-session-ended.ts`); a link followed with no cookie, which `proxy.ts`
  answers with a `307` to Login. Next.js 16.4.5 follows a redirect of a client navigation as one more client
  navigation when the answer is an RSC payload (`fetch-server-response.js`).
- **How B comes in without a new document:** sign-in on Login or Session Expired; registration, then Welcome.
- **Already safe, a new document:** Log out, the sign-out heard from another tab, a session end found by a
  BFF call (`useSessionEndedRedirect`, `useSessionClearRedirect`), Google sign-in.

### AC-2: why the line and the values can be missed

- A new entry takes the count when its frame is committed, not when the link is pressed. A save that settles in
  between is counted as contained in a read asked for before it: the read looks fresh, is not repeated, and its
  old values use the save up. A save that settles after the commit is handled ("is one when a save settles
  between the opening and the first showing", store spec).
- Back and Forward to a known entry keep its earlier count, so they are not affected.
- The 5-second revision poll does not help: it adopts the tab's own mutation (web-patterns §13).
- A stamp that is too early costs one more read; one that is too late hides a save.
- **Paths a user can take** (by the code; the save must still be pending at the press):
  1. Delete of a Contribution, the simplest: its dialog has no leave guard, so browser Back leaves the page
     while the call runs; then the Dashboard link on the page reached. The save is reported although its page is
     hidden (`use-delete-contribution.spec.tsx`). The page reached must not be a kept Dashboard entry.
  2. The plan form of Weekly Focus: a sidebar link asks about unsaved changes, and Discard runs `router.push`.
     Discard first waits for the history (`handleDiscard`, `providers/leave-guard-provider/`), and the
     `leave()` of a save that settles in that wait can cancel the navigation.
  3. Create, edit and progress dialogs cover the links, but Back, then Discard, leaves the page as in 1.
- A first switch to the other period is dated at its commit too. No line is due there (a change of period uses
  the saves up), but old values could stay; AC-2 names only the Dashboard link, so the specification says
  whether this neighbour is included.
- **Ways in that create a new entry:** sidebar and logo, Welcome, Skip Setup, the links of the error,
  not-found and access-denied pages, the end of onboarding; `GuardedLink` navigates by `Link`, or by
  `router.push` after Discard, where `onNavigate` does not fire (web-patterns §13).

### Traps

- `signUp` and `signIn` of `e2e/sign-up.ts` start with `page.goto`, which empties both stores: a false green for
  AC-1. B must reach the form by a client navigation (for example cookies cleared, then a sidebar link) and be
  signed in through the form there. Assert that no new document was loaded between A's save and B's submit, not
  after it: Q1 (a) loads one there. Keep the password out of failure output, as those helpers do.
- Both stores have to stay consistent: with only the count set back to 0, old stamps stand above it, outdated
  reads look fresh and `usedSaves` hides the next saves.
- The store spec "is none after a save before a new entry is opened (AC-1)" expects no re-read for a save that
  settled before the opening. A fix that dates every new entry earlier breaks it.
- The read store is internal to `analytics`; `lib` imports no feature, and another feature imports only the
  public entry files (web-patterns §8).
- The line leaves after 5 s: a check that it is absent counts once, without a retry, after the values are shown.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Is "the first view" of AC-2 the first open ever? | No: the first frame after this press. A week this tab never showed before the save still gives no line | FR-039, D56; US-07-08-web AC-3 |
| R2 | May old values show for a moment in AC-2? | Yes, as delivered: an outdated read is shown without the line and read again at once, then the new values with the line | US-07-08-web spec → UI states |
| R3 | What if that second read fails? | The Load error, no line, no toast; the save stays unused, and Try again brings values and line | D-05-22; US-07-08-web AC-5 |
| R4 | What if the late save changed nothing in the shown week, or was refused? | No line | D75, D-07-09; web-patterns §13 |
| R5 | Is AC-3 delivered? | Yes, with tests: `week-snapshot.spec.ts` ("another finalization") and, on a week finalized on the page, `e2e/dashboard.browser-spec.ts` "Back from the finalized week shows it Finalized…" and "the sidebar leads to the finalized week…" (US-08-11-web AC-3). Trace AC-3 to them; no second copy | D-08-03; root AGENTS.md §5.2 |
| R6 | Does the story add a string, a style or a keyboard stop? | No. The line, its texts and its 320 px checks are delivered (`dashboard-updated.browser-spec.ts`) | story → UI; README → EPIC-07 |
| R7 | Can a figure of A appear through the two stores? | No: snapshots are only compared | D-07-11 item 2 |
| R8 | What if a test shows that AC-1 cannot happen? | The test stays and no code changes for AC-1, provided the test uses the order above | story → Notes |
| R9 | How is the commit marked? | Trailers `Story: US-07-08-web` and `Defect: escaped` | story → Notes; root AGENTS.md §8 |

## Questions for the human

### Q1 [scope] — not blocking

- **Question:** If AC-1 is confirmed, where is it repaired: (a) sign-in and registration open the next page as
  a new document, or (b) the two Dashboard stores are cleared when the account changes, as D-07-11 says?
- **Why it matters:** by the code, more than the stores outlives such a change of account. The lists of
  Projects, Goals, Contributions and past weeks are kept by TanStack Query for 5 minutes after their last use,
  under keys without the account, and `usePagedList` shows kept rows while it reads again, so B could briefly
  see A's rows; pages the router keeps for Back may do the same. Not reproduced. (b) leaves that open. (a) ends
  all of it, but is wider than the story's Notes and D-07-11 ("clear both stores"): it changes
  `useSignInForm` and `useRegisterForm` and the five specs that expect `router.replace` (both hooks,
  `sign-in-form`, `register-form`, `session-recovery`). The destinations stay (FR-001, FR-034, web-patterns §11).
- **Recommended:** (a). Web-patterns §13 already asks for a full document load when a session ends, for this very
  reason, and it needs no reset code in the stores. AC-1 is then worded by its result: after another user signs
  in or registers in the same tab, the first open shows no line. With (b), the lists need a story of their own.

### Q2 [acceptance] — not blocking

- **Question:** The same user signs in again in the same tab after the session expired, with a save not yet seen
  on the Dashboard. Does the first open show Updated?
- **Why it matters:** AC-1 speaks of another user only. Read literally, FR-039 keeps the line ("in the same
  tab"); both repairs of Q1 drop it, unless the stores compare the accounts.
- **Recommended:** no line: a new sign-in counts as a first open. The values are right either way.

### Q3 [acceptance] — not blocking

- **Question:** Is AC-1 meant for the order "A sees the Dashboard, saves, does not return; B signs in"?
- **Why it matters:** in the order the story words, no false line can appear (see AC-1 above), so its test would
  not guard anything.
- **Recommended:** yes; the specification states this order, and also B saving before B's first open.

## Needs an ADR

None.

## Drift

- AD-AC-47 says "banner"; README → EPIC-07 makes it a status line without Close. Delivered so; the README wins
  for the look.
- The passages of the design README that changed after the epic packet (Foundations — Tables, EPIC-08) do not
  touch this story.

## Mockups (web)

`docs/design/mockups/epic-07-alignment-dashboard/01-dashboard.html` — state Updated (markup in `dashboard.js` →
`updatedNotice`). Reference only: nothing is drawn anew.
