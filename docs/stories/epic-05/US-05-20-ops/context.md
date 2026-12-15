---
artifact_type: context
story: US-05-20-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-14T22:33:20Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-20-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 0dcdc5a02b73 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: d118e075f8d6 }
---

# US-05-20-ops — Context

## Story in one line

This is the epic's last recorded pass, run by the owner in Chrome, Firefox and Safari. It checks
two things a real browser can show and `jsdom` cannot:

- the re-reads of US-05-15-web and US-05-16-web: a return to the tab, and the 5 s revision poll,
  each subject to the hold rule;
- the Contributions row actions of US-05-17…19-web: Edit and Delete on Goal Details, and
  read-only rows with their reason on both pages, by keyboard and at 320 px.

The pass records every deferred check of the epic's web stories in `docs/runbooks/`, with
evidence. It has no PLANNING and no TEST_FIRST: `spec.md` → Verification is the checklist.

## Sources

### docs/product/archipelago-business-requirements.md

#### BR-003

> - **Rule:** One active session per user (new login revokes others); absolute max 30 days; idle timeout 7 days; refresh rotation never extends the absolute deadline; password reset revokes all sessions.

#### FR-049 — success

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.
> - Given a create or edit form in a dialog (Add / Edit Contribution, Update Progress) whose values differ from the ones it opened with, when the user closes the dialog by Esc, a click outside it or its close control, or starts to leave the page, then the same Unsaved Changes dialog is shown; the **Cancel** button of the form closes the dialog without a question (D35).

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.
> - **Keyboard operation (D38, D39):**
>   - Forms: the Tab order follows the visual order; Enter follows FR-051.
>   - Menus: arrow-key navigation as in FR-045.
>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.
>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/epics/EPIC-05_Progress_Tracking.md

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/epics/EPIC-04_Contributions_Management.md

#### §6 Contributions List

> Columns: **Date | Goal | Project | Duration | Note | Actions**. Show relevant Edit/Delete actions only when eligible. Provide Empty, Loading, and Server Error states, with retry on load error.

#### CON-AC-18

> - **CON-AC-18:** Finalized Contributions are read-only and cannot be edited or deleted.

#### CON-AC-26

> - **CON-AC-26:** Current Archived Goal or Project blocks Edit and Delete until restored.

### docs/adr/ADR-011-workspace-scoping.md

#### Decision — Resolution

> - **Resolution.** The `workspaces` module publishes one application contract that returns the
>   caller's Workspace for a `userId` inside the caller's transaction.

### docs/design/README.md

#### Foundations — Dialogs

> - **Dialogs** (BRD NFR-005, D39). The focus stays inside an open dialog and the page behind it
>   is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the
>   control that opened the dialog, or to the page title when the action removed that control;
>   Unsaved Changes opened over a dialog form returns it to that form. A dialog that holds a form
>   (owner, 2026-12-07; first used by Add / Edit Contribution) is wider (`max-w-lg`), has a close
>   control in the title row and opens with the focus on its first field that needs input; its
>   padding is 16 px below 360 px.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### Foundations — Tables

> Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole.

#### EPIC-04 — From Goal Details (as the source reads now; the epic packet's copy is stale)

> - **From Goal Details.** The Contributions section shows the total time and the number of
>   entries, the five newest entries (Date, Duration, Note, Actions: the list's Edit and Delete; a read-only row shows the list's one restriction badge, with no Restore, D-05-17, D-05-29), and a link to
>   the Contributions List with the Goal and To = today, no From (`?goalId=…&to=<today>`)

#### EPIC-04 — Restricted rows

> - **Restricted rows.** A row of a finalized week has a "Finalized" badge under the Goal and no
>   actions. A row of an archived Goal or Project has the badge and a **Restore Goal** / **Restore
>   Project** button in the row (Project first when both are archived) that restores at once, with
>   no confirmation; a failure is the error toast.

### docs/stories/epic-05/decisions.md

#### D-05-06

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance.

#### D-05-16

> - **Decision:** A Contribution whose Goal is Completed can be neither edited nor deleted, on Goal
>   Details and on the Contributions List alike. NestJS enforces it (authoritative); the web shows
>   such rows read-only with a restriction reason, as a finalized week or an archived Goal or
>   Project (EPIC-04 CON-AC-18, CON-AC-26…28). Reopen Goal lifts it; creating a Contribution keeps
>   its own Completed refusal (CON-AC-15).

#### D-05-17

> - **Decision:** The Contributions section of Goal Details (`/goals/[id]`) gets the row actions
>   Edit and Delete for its entries, with the restrictions of the Contributions List: a row of a
>   finalized week, of an archived Goal or Project, or of a Completed Goal (D-05-16) has none. The
>   dialogs are the list's.

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts.

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values.

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

#### D-05-23

> - **Decision:** When the focus was inside the form before the refresh, it returns to the same
>   field, found by its field name; focus outside the form (back link, sidebar) is left alone. No
>   announcement and no new string: the form was clean, nothing typed is lost.

#### D-05-24

> - **Decision:** Every 5 seconds while the tab is visible and online; no poll while the tab is
>   hidden or offline. On return to the tab no extra immediate poll: the return re-read
>   (US-05-15-web) already runs, and the next poll follows 5 s later.

#### D-05-25

> A row with several reasons shows one
>   badge, the reason that must be lifted first, in the api's refusal order (D-05-26): Finalized >
>   Project archived (or both archived) > Goal archived > Completed; an archived row keeps its
>   Restore button (Project first, CON-AC-27), a finalized row has none (CON-AC-28). Completed shows
>   only when no other reason applies.

#### D-05-28

> - **Decision:** A failed poll: no redirect, no toast, nothing on the page changes, polling goes on.

#### D-05-29

> - **Decision:** The one badge of the list, in the D-05-25 order (Finalized > Project archived (or
>   both) > Goal archived > Completed), with no Restore button and no other action in the row.

### docs/stories/epic-05/US-05-15-web/tests.md

#### US-05-15-web — start

> Run by US-05-20-ops in Chrome, Firefox and Safari. Start: signed in, a Goal "G" with a Project,
> two tabs A and B of the same Workspace.

#### US-05-15-web AC-1 (1)

> | 1 | (1) Tab A: open Goal Details of G, the Goals list and Edit Goal (clean), one at a time. In B rename G and add a Contribution. Switch to A. | Each page shows the new name, total and entries within a second, no spinner, no toast | Screenshot per page, browser name |

#### US-05-15-web AC-2 (2)

> | 2 | (2) Tab A: Edit Goal, type in Description (do not save). In B rename G. Switch to A. Then repeat with an open Delete confirmation instead of typing. Then Cancel / close. | Typed text and the open dialog stay; after Cancel/close the page shows the new values | Screenshot before and after |

#### US-05-15-web AC-1 (3)

> | 1 | (3) Tab A: open Goal Details, navigate to another site, change G in B, press Back to A. | The restored page shows the new values | Screenshot, browser name |

#### US-05-15-web AC-3 (4)

> | 3 | (4) Tab A: Edit Goal (clean), click into Description, switch to B, rename G, switch back. | The form shows the new values and the caret is still in Description; nothing is announced | Screenshot, note of the focused field |

#### US-05-15-web AC-1 (5)

> | 1 | (5) Tab A: Goal Details, set the network offline, change G in B, set it online. | The page re-reads on `online` and shows the change | Screenshot, browser name |

### docs/stories/epic-05/US-05-16-web/tests.md

#### US-05-16-web — blind windows

> For the epic's verification pass (US-05-20-ops). Spec Open points 1: a change made in the blind windows (the first 5 s after load, between a return trigger and the next poll, between an own mutation and the next poll) is not expected to appear.

#### US-05-16-web AC-1 (windows)

> | AC-1 | Sign in as one user in two windows side by side (same browser, then another browser, then another device), both on the Projects list. Wait 10 s, then rename or create a Project in window B. Do not touch window A (do not click or focus it). | Window A shows the change within about 5 s, with no reload; window B is not re-read a second time because of its own write. | Short screen recording or two screenshots with times |

#### US-05-16-web AC-1, AC-7 (Edit typed)

> | AC-1, AC-7 | In window A open a Goal Edit page and type into a field without saving. In window B change the same Goal. Wait 10 s. | The typed text in A is kept; A re-reads once the form is no longer dirty or the hold ends, with no redirect and no toast. | Screenshot of A before and after |

#### US-05-16-web AC-7 (offline, session end)

> | AC-7 | In window A open DevTools, set the network offline for 15 s, then online. Then, in window B, end the session (sign out) and wait 10 s with A visible. | No redirect, no toast and no change in A while offline or after the ended session; the page is unchanged until the user acts. | Screenshot of A, Network tab showing the polls |

#### US-05-16-web AC-5 (hidden)

> | AC-5 | Switch window A to another tab for 30 s and come back. | No `/api/workspace/revision` request while hidden; the first poll after the return comes about 5 s later, not at once. | Network tab with timestamps |

### docs/stories/epic-05/US-05-18-web/tests.md

#### US-05-18-web AC-1, AC-2

> | AC-1, AC-2 | Open `/en/goals/<id>` and `/uk/goals/<id>` at 320, 360 and 640 px, twice. First on a Goal with an editable October row of "23 h 59 min" / "23 год 59 хв" next to a Finalized row. Then on a Goal whose Goal and Project are both archived, and on one whose Project only is | No horizontal page scroll; the Delete button fully visible; the archived and Finalized badges wrap inside the Date cell | One screenshot per locale and width |

### docs/stories/epic-05/US-05-19-web/tests.md

#### US-05-19-web AC-1

> | AC-1 | In a real browser at 320 px width, open `/en/goals/<id>` of an Active Goal with an editable Contribution among the five newest; press Tab from the Contributions heading through the row. | Edit and Delete show with no horizontal page scroll; the focus ring shows on Edit, then Delete; opening Edit, the dialog fits with a 16 px margin. | Browser, width, screenshot or observation (US-05-20-ops AC-3, AC-4). |

### docs/stories/epic-05/US-05-04-web/tests.md

#### US-05-04-web AC-6

> | 6 | Goal Details of a Goal with 14 Events at 320 px (Chrome, Firefox, Safari): no horizontal page scroll; Change under Progress, Note under the date. Tab to Load more, press Enter: focus ring on the row header of row 11. Repeat in `uk`. | One line per browser: scroll yes/no, ring yes/no; a 320 px screenshot (D-05-06) | not met |

### docs/stories/epic-05/US-05-02-web/tests.md

#### US-05-02-web AC-1–5

> Status: `not met`. Chrome, at acceptance. Steps: open an Active Goal; Tab to Update Progress and Enter;
> check a visible focus ring on the slider and on the field; Tab slider → field → Note → Cancel → Save
> Progress → Close, Shift+Tab back; arrows move the slider; Enter walks field to Note and never saves;
> Ctrl/Cmd+Enter saves; at 320 px the button and the dialog show no horizontal scroll. Evidence: the
> owner's observation per group (ring, Tab/Enter path, 320 px), not a bare "met".

### docs/stories/epic-05/US-05-06-web/tests.md

#### US-05-06-web AC-1, 2 (M10) — Tab

> | 1, 2 (M10) | In Chrome, Firefox and Safari, open a Goal Details page, press Update Progress, leave the value unchanged and press Tab until Save Progress has the focus; then type `abc`; then set a different value | Save Progress is reached by Tab in all three and looks disabled for the unchanged and invalid cases, enabled for the different value | one screenshot per browser of the focused disabled Save |

#### US-05-06-web AC-1, 2 (M10) — 320 px

> | 1, 2 (M10) | Resize the window to 320 px with the dialog open, once with `abc` typed and once at the opening value | the percent error and the hint line wrap, no horizontal scroll | screenshot at 320 px for each state |

### docs/stories/epic-05/US-05-03-web/tests.md

#### US-05-03-web AC-4, 5

> | 4, 5 | In Chrome, Firefox and Safari open Goal Details, open Update Progress in two tabs, save 70 in one, then 80 in the other | Warning with the current percentage; focus on Reload Current Progress; after Reload focus on the slider | Per browser: observation of the focus target in each state |

#### US-05-03-web AC-3, 4

> | 3, 4 | Complete the Goal in another tab, press Save Progress, then Close | Locked warning, focus on Close; after Close focus on the page title, no Update Progress | Per browser: observation; whether the locked Note can be copied |

#### US-05-03-web AC-5

> | 5 | In the stale state press browser Back, then Stay; repeat while Reloading and during the re-read after Save; later press Back once | Question each time; after Stay the dialog reaches stale, locked or the failure Banner with input kept; one Back leaves Goal Details (also after Cancel following a `saveFailed`) | Per browser: observation of the question and the leave |

#### US-05-03-web AC-3 (320 px)

> | 3 | Open the locked or stale dialog at a 320 px viewport | No horizontal scroll | Screenshot or observation |

### docs/stories/epic-05/US-05-09-web/tests.md

#### US-05-09-web — start

> Run by US-05-10-ops (runbook rows in brackets); light theme, dialog opened from a Goal at 40.

#### US-05-09-web AC-1 (ring)

> | AC-1 | Chrome, Firefox, Safari (Tab switch on): open Update Progress, Tab/Shift+Tab to the slider (PR-8, PR-9) | 2px `--ring` ring on the slider, like Cancel and Save Progress | screenshot per browser |

#### US-05-09-web AC-1 (default Safari)

> | AC-1 | Default Safari: same with plain Tab, then Option+Tab | ring on the slider whenever it has the focus | screenshot, note which key reached it |

#### US-05-09-web AC-2

> | AC-2 | Chrome, Firefox, Safari: drag or type 0, 26, 50, 67, 100 | orange fill left to thumb, light grey after, orange circle thumb centred on the bar, fill end under the thumb | screenshot per browser and value |

#### US-05-09-web AC-3

> | AC-3 | Chrome, Firefox, Safari: stale (PR-17), then locked (PR-19) | slider and fill at 60% opacity, not-allowed cursor on hover, skipped by Tab | screenshot, cursor note |

#### US-05-09-web AC-4

> | AC-4 | Chrome, Firefox, Safari: focus the slider; arrows, Page Up/Down, Home/End | ±1, ±10, 0, 100; the field and fill follow | observed values per key |

#### US-05-09-web NFR-006

> | NFR-006 | Chrome at 320 px (PR-23) | no horizontal scroll; the bar spans the slider | screenshot |

### docs/stories/epic-05/US-05-11-web/tests.md

#### US-05-11-web — start

> Run by US-05-12-ops as runbook rows; they replace US-05-09-web's AC-3 row "slider and fill at 60%
> opacity". Browsers: Chrome, Firefox, Safari (Tab switch on).

#### US-05-11-web AC-1 (stale)

> | AC-1 | PR-17 (stale): open Update Progress on a goal, change it elsewhere, Save to get the stale dialog; Tab to Reload; move the pointer over slider and % field; press and release on thumb, track, field | Focus and ring stay on Reload after each; not-allowed cursor over slider and field; Tab still skips both | Per browser: observation per step; screenshot of ring |

#### US-05-11-web AC-1 (locked)

> | AC-1 | PR-19 (locked): archive the goal elsewhere, Save to get the locked dialog; focus on Close; same moves and presses | Focus and ring stay on Close; not-allowed cursor over both; Tab still skips both | Same |

#### US-05-11-web AC-2

> | AC-2 | PR-24 (5) during PR-17, (6) during PR-19: look at the slider at the stale / locked value | Solid grey thumb, no orange strip through it; fill to the thumb at 60%; grey rest; field at 60% | Per browser: zoomed screenshot of the thumb |

#### US-05-11-web AC-3

> | AC-3 | PR-17 after Reload: press and drag the slider; Tab away and back | Focus on slider with ring; orange thumb and fill (D-05-13); dragging moves field and fill | Per browser: observation; screenshot |

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Keyboard runbook: groups CG, CE, CX, CL, PR, GD; §3 P-9 (archived W2 rows), P-13 (owner-only SQL finalize of W3), tab B rule ("never sign in elsewhere (BR-003)"); §4 Offline / throttle (Safari has neither); §6 template; §1 "No screenshot" | `docs/runbooks/keyboard-verification.md` | extend; changed rows re-run (infra/AGENTS.md → Manual verification) |
| Earlier deferred rows mapped to PR rows | US-05-07-ops `spec.md` → Deferred rows | already run (R1) |
| Last pass: build `0dcdc5a`, Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2; Not met / Not run empty | US-05-12-ops `implementation.md` → Manual checks | kept results |
| Return re-read listener, hold, focus restore | `apps/web/src/components/layout/page-reread-listener/use-page-reread.ts` | under test (US-05-15-web) |
| Revision poll, `REVISION_POLL_MS = 5_000` | `…/page-reread-listener/use-revision-poll.ts` | AC-1 timing |
| BFF `GET /api/workspace/revision` (seen in DevTools Network) | `apps/web/src/app/api/workspace/revision/route.ts` | US-05-16-web AC-5, AC-7 rows |
| Edit forms remount by `key={goal.version}` / `key={project.version}` | `features/goals/components/edit-goal-gate/edit-goal.tsx`, `features/projects/components/edit-project-gate/edit-project.tsx` | AC-2 clean Edit page |
| Section rows: Edit, then Delete; one badge, no Restore | `features/contributions/components/goal-contributions/goal-contribution-table.tsx` | AC-3 |
| Row names `Edit: {duration}, {date}, {goal}` (`uk` `Редагувати: …`) | US-05-19-web `spec.md` → Strings | runbook control names (§4) |
| Endpoints used by the section: `PATCH /api/contributions/[id]`, `GET /api/contributions/latest`, `GET /api/contributions/total` | US-05-19-web `spec.md` → BFF and data | none changed |
| Sign-in revokes the user's open sessions | `apps/api/src/modules/identity/application/sign-in.ts` (`revokeOpen`), `google-sign-in.ts` | BR-003 holds (Q1) |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Do the US-05-02/03/04/06/09/11-web rows run again? | No. US-05-07/10/12-ops ran them through PR rows (US-05-09 AC-3 replaced by US-05-11). They keep their results. AC-4 covers US-05-13…19; of those, 15, 16, 18 and 19 deferred checks (13-api: none) | US-05-07-ops spec → Deferred rows; US-05-12-ops implementation item 7; infra/AGENTS.md → "A later pass … re-runs every row a fix changed" |
| R2 | Screenshots and recordings asked by the deferred rows? | Words. Each group line says what was seen, with times counted in seconds. No screenshot is stored (runbook §1, §6 step 5) | US-05-07-ops C6 precedent; infra/AGENTS.md → Recorded pass |
| R3 | Where do the rows go? | Cross-tab re-read rows (AC-1, AC-2): a runbook of their own, e.g. `docs/runbooks/cross-tab-reread-verification.md`, because the procedure is not a keyboard pass. AC-3 rows: new rows in the keyboard runbook groups CG / CL. Final choice at SPECIFICATION (story Notes) | infra/AGENTS.md → Runbooks "One file per procedure" |
| R4 | Typing lost while a refresh is already running? | The D-05-19 limit was accepted by the owner. A row records it as an observation, not `not met`. A loss outside that window is `not met`, layer `web` | US-05-15-web `tests.md` feedback ("Обмеження D-05-19 приймаю"); its spec Open points |
| R5 | Must a change in the blind windows appear? | No. A row waits 10 s after load or after a return before the change in B | US-05-16-web blind-windows quote |
| R6 | Offline in Safari? | `n/a` with the reason in §4 ("Safari has no throttle", PR-21 `n/a`). Chrome and Firefox run it | runbook §4 |
| R7 | Results format? | Header with build commit and browser versions; one line per group and column; `not met` / `not run` on own lines; defects `X-<n>` → a story of the owning layer | infra/AGENTS.md → Manual verification; runbook §6 |
| R8 | Does a background failure show anything? | No toast, data kept (D-05-22); an ended session during a poll gives no redirect (D-05-28) | decisions above |

## Questions for the human

### Q1 [environments] — blocking

- **Question:** AC-1 asks for "two browsers and two devices". D-05-18 says "another tab, browser or
  device", and the US-05-16-web row says "same browser, then another browser, then another
  device". But BR-003 allows one active session per user, and a new login revokes the others
  (`sign-in.ts` → `revokeOpen`). When browser B signs in, browser A's session ends. Under D-05-28,
  A's poll then fails silently, so A never shows B's change. Two accounts do not help either:
  each has its own Workspace (ADR-011). How are the cross-browser and cross-device pairs run?
- **Why it matters:** the AC-1 rows, their expected results, and whether a `not met` there would
  be a defect at all.
- **Recommended:** run the same-browser pairs (two tabs; two windows side by side) in each of
  Chrome, Firefox and Safari. Record the "two browsers" and "two devices" pairs as `n/a` with the
  reason BR-003. Add one row that observes what BR-003 does: sign in on browser 2, and browser 1
  shows no redirect and no toast until the user acts (D-05-28). The alternative is that the owner
  amends AC-1, or D-05-18's wording, to "another tab or window".

### Q2 [verification]

- **Question:** AC-3 needs read-only rows among the five newest on Goal Details: Completed,
  finalized, archived Goal, archived Project and both archived. It also needs the US-05-18 row's
  "23 h 59 min" October entry next to a Finalized one. The seeded data falls short:
  - G-Full has no Contribution (CG-2), and no PR row saves on it.
  - G-Active's W3 finalized row (P-13) is probably not among its five newest.
  - G-Archived, G-Gamma and G-Both each have one W2 row (P-9), so those rows do show.

  May the spec add P rows for this?
- **Why it matters:** without these P rows, the AC-3 Completed and finalized rows on Goal Details
  are `not run`.
- **Recommended:** yes, add three P rows:
  - a new Goal "G-Done" in Alpha with one Contribution, Update Progress to 100, then Mark as
    Completed, Reopened at the end of the pass;
  - a new Goal "G-Rows" with one "23 h 59 min" entry in an October week and one entry in another
    past week, which the owner finalizes with the P-13 SQL on the local database only;
  - the Completed check on the list then uses G-Done's row (`/contributions` filtered to it).

### Q3 [verification]

- **Question:** Which kept keyboard rows does this pass re-run?
  - US-05-18/19-web added Edit and Delete as Tab stops in the Contributions section. The
    expected texts of CG-1, GD-1, GD-2, GD-4 and PR-1 ("Add Contribution, then View all") now
    differ.
  - The re-reads (US-05-15/16-web) now run on the return to tab A in PR-17, PR-19 and PR-20.
- **Why it matters:** infra/AGENTS.md re-runs "every row a fix changed". Too few re-runs leave
  stale results; too many lengthen the pass.
- **Recommended:**
  - restate and re-run CG-1, GD-1, GD-2, GD-4 and PR-1 in the three full columns;
  - re-run PR-17, PR-19 and PR-20, as the re-read now acts in their tab A;
  - add new CG rows for Edit and Delete (as CE-1, CX-1, CX-2 from the section), with their 320 px
    row;
  - add a CL row for a Completed-Goal row (badge Completed, no actions);
  - keep every other row's result.

## Needs an ADR

None.

## Drift

- `BR-003` vs AC-1, D-05-18 ("another tab, browser or device") and the US-05-16-web
  cross-browser/device row: the BRD wins; see Q1.
- BRD BR-014 (cont., D24), FR-024, FR-025 and EPIC-04 Q-04-2 still say a Completed Goal's
  Contributions can be edited and deleted. D-05-16 is the owner's decision against them, and the
  source edit is still pending ("Stale by design" in `epic-context.md`). This pass follows
  D-05-16: Completed rows have no actions.
- README → EPIC-04 → From Goal Details changed in its source. It now names Edit and Delete
  (D-05-17, D-05-29). It is quoted above from the README; the epic packet still has "with no row
  actions".
- The deferred rows ask for screenshots, but runbook §1 says "No screenshot": R2.
- US-05-09-web AC-3 ("60% opacity") is replaced by US-05-11-web AC-2 (D-05-14).
