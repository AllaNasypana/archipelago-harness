---
artifact_type: context
story: US-06-16-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T08:32:49Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-16-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: 399f2b1e58f7 }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
---

# US-06-16-ops — Context

## Story in one line

The epic's recorded pass (D-06-01 item 5): add Weekly Focus and onboarding-wizard groups, 320 px
rows in `en`/`uk` and the preparation rows to `docs/runbooks/keyboard-verification.md`, taking
every deferred row quoted below; the owner runs them (Chrome, Firefox, Safari-on; smoke rows in
Safari-default) and `implementation.md` records results by exception. Track `manual`; no app code.

## Sources

### docs/product/archipelago-business-requirements.md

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

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; Ukrainian may be implemented after core epics but before launch; all strings externalized from the start; user-authored content never auto-translated; localization never changes calculations or stored values.

#### BR-019 (D46)

> - **Rule:** At least 1 unique Focus Goal; each Planned Attention integer 1–100; total ≤100 (above blocks confirm/save), so the upper limit follows from the total: at most 100 Goals, and no other limit on their number (D46); total <100 is valid and marked **Needs Review** with the unallocated % shown.

#### FR-028 (D41)

> - Given two or more Focus Goals, then the user can change their order by dragging and from the keyboard (D41).

#### FR-007 Skip Setup

> - Given any onboarding step, when Skip Setup is chosen, then the user lands on Dashboard and already-saved records remain.

#### FR-007 (D42)

> - Given a step whose record is already saved, when the user goes Back to it, then the step shows that record for editing and saving it updates the record; no second Project or Goal is created (D42).

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.

#### FR-050

> - Given a create or edit form whose values differ from the ones it opened with, when the user starts to leave the page inside the application (a link, the navigation, the browser Back button, the language toggle, Log out), then an Unsaved Changes dialog offers **Stay on Page** and **Discard Changes**; Stay keeps the edits, Discard leaves and drops them. The dialog has no Save action.
> - Given the same form, when the user closes or reloads the tab or leaves the application, then the browser's own confirmation is shown.
> - Given the user presses **Cancel** on the form, then the form is left without a question.
> - Given the values equal the ones the form opened with, or the form has just been saved, then no question is asked.

#### FR-051

> - Given a create or edit form, on a page or in a dialog, when the user presses Enter in a single-line field or in a group of options, then the focus moves to the next field of the form and the form is not submitted.
> - Given the last single-line field or group of options of the form with no field after it, when the user presses Enter, then the focus moves to the submit button and the form is not submitted; Enter on the button submits it (D37).
> - Given a multi-line text field, then Enter adds a new line.
> - Given any field of the form, when the user presses Ctrl+Enter (Cmd+Enter on macOS) or activates the submit button, then the form is submitted.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### WF-AC-17

> - **WF-AC-17:** Attempted navigation with unsaved changes triggers a warning.

### docs/design/README.md

#### EPIC-06 — Tabs

> - **Tabs.** Plan, Comparison, History — links under the page header. Plan is the default;
>   `&tab=comparison` and `&tab=history` stand beside `?week=`, so refresh and browser Back keep
>   the tab. The tabs are always shown; without a confirmed plan Comparison and History show an
>   empty block. Leaving the Plan tab with a changed form opens Unsaved Changes. There is no
>   Version History button and no "⋯" menu in the header.

#### EPIC-06 — Week control

> - **Week control.** Previous week, the range of the week in the URL, Next week — navigation to
>   `?week=<Monday>` — and "Go to the current week" on any other week; a badge beside the title
>   names the kind of week. The range is a button that opens a week calendar built on the shared
>   DatePicker: a day chooses its whole week, the caption has the month and year Selects. On the
>   last plannable week Next week is `aria-disabled`; the calendar dims the later weeks and
>   states the limit. A later week opened by its URL shows "This week is not open for planning
>   yet", not the Not Found page.

#### Foundations — Dates (keyboard)

> Enter, Space or Arrow Down on the field opens the calendar and does not submit or move
> on (as a closed Select, D-03-37); arrows move by day and week, Page Up / Page Down by month;
> Enter or Space chooses and closes, Esc closes with no change; the focus returns to the field.

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At 100 Goals (BR-019, D46), or when no eligible Goal is left,
>   the Select gives way to a hint. The lines under the Select — the counter of selected Goals and
>   that hint — do not name the upper limit (D-06-38). Below `sm` a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal.

#### EPIC-06 — Reordering

> - **Reordering.** The handle is a button named "Reorder: <goal>". Pointer and touch drag it;
>   from the keyboard Space or Enter picks the row up, the arrow keys move it, Space or Enter
>   drops it, Esc cancels; every step is announced in a live region and shown in a line under the
>   table. With one Goal the handle is disabled.

#### EPIC-06 — Carry Forward

> - **Carry Forward.** The page opens on the filled form with a banner naming the source week and
>   version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
>   Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
>   week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
>   nothing on leaving.

#### EPIC-06 — No success notification

> - **No success notification.** §7 state 10 asks for "confirmation feedback"; BRD FR-049 forbids a
>   success toast, so the feedback is the page itself with the focus on the page title.

#### EPIC-06 — Comparison

> - **Comparison.** One table at a time; the compared version is chosen with pills (Current by
>   default, Original), page state. Unplanned Attention is always a row and lists the outside
>   Goals with their share and time. Below `sm` Planned is a line under the Goal.

#### EPIC-06 — Actual percentages (Tooltip)

> an info button beside the Total opens

#### EPIC-06 — History

> - **History.** A list, newest first, not paged; View opens the read-only snapshot under it (a
>   disclosure). Goal names are read live; allocations are the stored ones.

#### EPIC-06 — Conflict

> - **Conflict.** `409 stale_write` shows one warning with Reload Current Plan and disables the
>   form; the unsaved numbers are lost.

#### EPIC-06 — Onboarding wizard

> - **Onboarding wizard.** No sidebar; a card wider than AuthFrame (`max-w-2xl`) with the logo,
>   Skip Setup, the progress indicator of three steps and the step heading around the form the
>   product uses elsewhere; no illustrations. Routes `/onboarding/project`, `/onboarding/goal`,
>   `/onboarding/weekly-focus`, with the ids of the saved records in the URL so that Back,
>   Forward and a reload keep the step. Back stands at the left of the actions in place of the
>   form's Cancel (to Welcome from step 1). A reopened step reads "Review your first …" with Save
>   and Continue, which only moves on when nothing changed. Back and Skip Setup with a changed
>   form ask Unsaved Changes first. Step 3 names the current week, has the Goal of step 2 as a
>   row with an empty field and the button Confirm and Finish, and is not reopened after Confirm.
>   A step opened outside a fresh registration redirects to the Dashboard (ONB-07).

#### Foundations — Header languages

> - **Header languages.** 320–359 px: a menu; from 360 px: the EN / УКР toggle (App shell below).

### docs/stories/epic-06/decisions.md

#### D-06-01 item 5

> 5. Web: the page frame first (US-06-01-web, replaced by US-06-19-web, D-06-24), then the read
>    view (US-06-03-web), the form (US-06-02-web) and what it gains — checks, Expected, reorder,
>    edit, leave guard, Carry Forward — then History and Comparison; the onboarding wizard after
>    the form it reuses (D-06-04); the keyboard and 320 px pass last (US-06-16-ops,
>    `track: manual`).

#### D-06-02

> - **Decision:** Proposed placement, as D-05-03. Nothing finalizes a week before EPIC-08, so the
>   finalized-week cases of this epic (WF-AC-28; past-week banners; refusals) are tested on weeks
>   whose `finalized_at` the test sets. Nothing changes a profile timezone before EPIC-09, so
>   WF-AC-32 is tested with a second timezone entry written by the test.

#### D-06-05

> - **Decision:** Option (c). No onboarding state is stored (as D-01-23). Step 1
>   (`/onboarding/project`) renders on any visit by a signed-in user; steps 2 and 3 redirect to
>   the Dashboard when the id of the earlier saved record is missing from their URL.

#### D-06-35

> - **Decision:** When a step of the onboarding wizard saves its record, it replaces its own history
>   entry with the URL that carries the saved id (step 1: `/onboarding/project?project=<id>`), then
>   pushes the next step. Browser Back from the next step therefore opens the reopened step with
>   the saved record, never an empty create form (FR-007 D42). The same holds for step 2 → step 3
>   with `goal=`.

#### D-06-37

> - **Decision:** BR-019 as changed by BRD D46 (v1.11, Q47): a weekly plan has at least 1 distinct
>   Focus Goal; the limit of 5 is removed and the upper limit follows from the total ≤ 100 with at
>   least 1 per Goal: at most 100. The server keeps checking it; the shared vectors have a sharp
>   bound (100 accepted, 101 refused). Delivered by US-06-26-api (domain constant, the plan-write
>   and Expected Attention DTOs, OpenAPI, vectors) and US-06-26-web (plan form limit and hint, BFF
>   Expected Attention query, `en`/`uk` texts); no `DONE` story is reopened, US-06-16-ops verifies
>   the rule in real browsers.

#### D-06-38

> - **Decision:** The information lines under the Select that adds a Goal to the plan form do not
>   state the upper limit of Goals: no "of 5", "of 100" or "at most 100". This covers the counter
>   line (`form.addGoalHint`) and the hint that replaces the Select when no further Goal can be
>   added (`form.maxGoals`). The server limit of D-06-37 is unchanged.

### docs/stories/epic-00/US-00-35-web/tests.md

#### US-00-35-web — AC-1…3

> | AC-1…3 | `pnpm db:up`; `pnpm --filter @archipelago/web build`; in `apps/web` run `next start` on :3000 with `apps/web/.env` and `APP_ORIGIN=https://app.example.test` | server starts | — |
> | AC-3 | `curl -s -o /dev/null -D - http://localhost:3000/api/session/clear` (no cookie) | `307`, `location: https://app.example.test/en/login` | status line and `location` |
> | AC-1 | `curl -s -o /dev/null -D - http://localhost:3000/api/auth/google/callback` (no flow cookie) | `302`, `location: https://app.example.test/en/login?google-error=failed`, `cache-control: no-store`, `referrer-policy: no-referrer` | status line, the three headers |
> | AC-2 | with valid `GOOGLE_*` env: `pnpm db:down`, then `curl -s -o /dev/null -D - 'http://localhost:3000/api/auth/google/start?from=login&locale=en'`; then `pnpm db:up` | `302`, `location: https://app.example.test/en/login?google-error=failed` | status line and `location` |

### docs/stories/epic-06/US-06-19-web/tests.md

#### US-06-19-web — AC-1…AC-7

> | AC-1, AC-6 | Open `/en/weekly-focus`. Press Previous twice, open a tab, press browser Back three times, Forward once, refresh | URL, range button, badge and tab agree at each step; Back / Forward move no focus | per step: URL, range text, badge, tab |
> | AC-2 | Open `/en/weekly-focus?week=<a Wednesday>&tab=history`, then press Back | URL shows the Monday of that week, History tab selected; Back leaves the page | URL before and after |
> | AC-4 | Keyboard: open the calendar from the range button, arrows to a dimmed week, Esc, choose a day | dimmed days unreachable; focus back on the range button; focus ring visible | observation |
> | AC-7 | Keyboard: Next to the last plannable week, Previous, a tab, a calendar Wednesday, Go to the current week | during: frame, tabs or their fallback, skeletons; focus on the control used while shown, else the document. After: title, Previous, selected tab, range button, title | per step: view and `document.activeElement` during and after |
> | AC-3..AC-6 | 320 and 360 px, `en` and `uk`; current, finalized and beyond weeks | no page scroll; control stacks; range icon hidden at 320, shown at 360 | screenshot |

### docs/stories/epic-06/US-06-03-web/tests.md

#### US-06-03-web — AC-1, 3, 5

> | 1, 3 | Open `/en/weekly-focus` in a browser at 320 px and 360 px on a week whose plan has a very long Goal name, a long Project name and a Goal with a state badge; scroll the page | No horizontal page scroll; names wrap; badges wrap; Planned column readable (NFR-006) | Screenshots at 320 and 360 px |
> | 1, 5 | Keyboard only on a week with a plan: Tab from the week tabs; then on a plannable week without a plan | Edit Plan first, then each Goal link in plan order, visible focus ring; Empty: Create Weekly Plan | A note per state (plan, empty) |

### docs/stories/epic-06/US-06-02-web/tests.md

#### US-06-02-web — AC-1…6

> | 1-6 | `/en/weekly-focus` on a plannable week with no plan and 3 eligible Goals. Tab to Create Weekly Plan, press Enter; Tab through Add a goal (Enter opens list, choose with arrows + Enter), the Planned field, Remove, Cancel, Confirm. Repeat in `/uk`. | Focus ring visible on every control; order Add a goal, field, Remove, Cancel, Confirm; focus lands on the new field after Add, on the page title after confirm | Screen recording or screenshots per step, en and uk (NFR-005) |
> | 1, 2 | Same page at 320 px width: add five Goals with long names and Projects, in `en` then `uk`. | No horizontal scroll; Goal column wraps; field, `%` and Remove stay visible; "at most 5" hint shows | Screenshots at 320 px, en and uk (NFR-006) |

### docs/stories/epic-06/US-06-04-web/tests.md

#### US-06-04-web — AC-2, 3

> | 2 | Open `/en/weekly-focus` on a plannable week, press Create Weekly Plan, add 2 Goals, resize to 320 px wide | Total wraps under Add a goal below `sm`; no horizontal scroll; Total and status line readable | Screenshot at 320 px |
> | 3 | In that form leave a Planned field empty, Tab to Confirm | Confirm shows the focus ring while `aria-disabled`; Enter and Space do nothing | Screenshot of the ring; note |

### docs/stories/epic-06/US-06-05-web/tests.md

#### US-06-05-web — AC-1, 6

> | 1, 6 (NFR-006) | Sign in, open Weekly Focus on a week with no plan, click Create Weekly Plan, add 3 Goals. At 320 px width, then at 640 px, in `en` and in `uk` | At 320 px each Goal shows a muted "Expected: N%" line under its Project and the Expected column is absent; at 640 px the Expected column shows the number and the line is absent; the hint line sits under the status line; no horizontal scroll at 320 px | Screenshots at 320 px and 640 px in `en` and `uk`; note of the numbers against the api |

### docs/stories/epic-06/US-06-06-web/tests.md

#### US-06-06-web — intro

> Run by US-06-16-ops (AC-1 keyboard and announcements, AC-3 five Goals at 320 px). Start on
> `/en/weekly-focus` (then `/uk/weekly-focus`) for a week with no plan, open the plan form, add five Goals.

#### US-06-06-web — AC-1, 2, 4

> | AC-1 | Chrome, Firefox, Safari: drag a handle with the mouse over other rows, release on a row | The row follows the pointer, the others make room, the line is empty while dragging; on release the order commits, the line says "Dropped ...", no `aria-pressed` | Screenshot mid-drag and after release per browser |
> | AC-1 | Same: drag, release with the pointer off the handle, then click the handle once | The click picks the row up (`aria-pressed="true"`, "Moving ..." line) | Screenshot of the picked-up row |
> | AC-1 | Touch device or emulation: drag a handle, then drag on another part of a row, then tap the handle after a touch drag | The handle drag does not scroll the page; the other part scrolls it; the tap picks the row up | Short screen recording |
> | AC-2 | VoiceOver (VO+Space) and NVDA (Enter): pick a row up, move with the arrows, drop; repeat with Esc | Pick-up and drop work; each step is announced once from the line; no second announcer | Recording or the speech log per reader |
> | AC-2 | Chrome, Firefox, Safari: pick a row up with Space, then drop | Ring and muted surface on the handle and a visible focus while picked up and after the drop | Screenshot per browser |
> | AC-2 | Same: pick a row up | The row tint (`bg-primary-soft`) and shadow draw in all three browsers (`border-collapse: collapse`) | Screenshot per browser |
> | AC-2 | Chrome, Firefox, Safari: pick a row up and press Arrow Down; press and hold the mouse on Confirm, then release. Repeat with Cancel and with Remove of another row, and again after a drop (the "Dropped ..." line shown) | While the button is held, no row and no button moves and the line keeps its text; on release the pressed button acts (Confirm posts, Cancel closes, Remove removes), then the pick-up ends | Screen recording per browser |
> | AC-2 | Safari: click a handle (picked up), press Arrow Down, click the same handle again | The row drops: "Dropped ..." line, the new order kept, no `aria-pressed`; it is not cancelled or picked up again | Screen recording |
> | AC-4 | 320 px viewport, `en` and `uk`, five Goals | Four columns (handle, Goal with Project and Expected, Planned, Remove); no horizontal page scroll | Screenshot per locale and the page's scroll width |

### docs/stories/epic-06/US-06-07-web/tests.md

#### US-06-07-web — AC-1, 5

> | 1, 5 (NFR-006, R17) | Open `/en/weekly-focus` at 320 px width on a current week with a plan; press Edit Plan; with 5 goals check the form; force a conflict (change the plan in a second tab, press Save Changes) | No horizontal scroll in the form, the conflict banner and its Reload Current Plan button; all controls reachable | Screenshots of the form and of the conflict at 320 px (→ US-06-16-ops pass) |

### docs/stories/epic-00/US-00-36-web/tests.md

#### US-00-36-web — AC-1…4, R7, Pre-existing

> | AC-1, AC-2, AC-3 | Sign in; open a Weekly Plan edit, change a number; DevTools → Network → Offline; press Save Changes. Repeat for Add Contribution (dialog) and Update Progress (dialog). Then set Network back to No throttling | Each fails at once with its failure toast or in-dialog banner, no page load, values kept, Cancel leaves, other exit asks; after Online no POST/PUT/PATCH/DELETE appears | Network panel per action (filter Fetch/XHR) |
> | AC-4 | Offline: Archive a Project (dialog), Restore a Goal from a Contribution row, Log out; then Online | Each fails at once (dialog alert or destructive toast), page not reloaded, action can be run again; no write request after Online | Network panel per action |
> | R7 (Open points) | Offline: open Verify email page; dismiss the unverified-email banner | Both end at once in their failure state, nothing is sent later | Screenshot + Network panel |
> | Pre-existing | Offline, focus the window with no dialog or changed form open | A full page load may happen (focus re-read, out of scope); record apart | Note |

### docs/stories/epic-06/US-06-08-web/tests.md

#### US-06-08-web — AC-1, 2, 4

> | AC-1, AC-2, AC-4 | Chrome, Firefox, Safari: open `/en/weekly-focus` on a future plannable week, press Create Weekly Plan, add a Goal (or Edit Plan and change a number). Then press Next week, the Comparison tab, browser Back, and reload the tab, one at a time. After each in-app exit press Stay on Page. | Unsaved changes dialog on every in-app exit and on Back (Stay on Page focused first); the browser's own confirmation on reload; Stay keeps the draft; the focus returns to the control that started the exit, or to the page title after Back. | Screenshot per browser of the dialog and of the browser confirmation; the focused element after Stay. |

### docs/stories/epic-06/US-06-09-web/tests.md

#### US-06-09-web — NFR-005, NFR-006

> | NFR-005 Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order | Sign in, open `/en/weekly-focus` on a week with no plan whose previous week has a confirmed plan. Press Tab from the page title; then press Cancel and Tab again. | Tab order: Start from Empty Plan, then the form as today; in the Empty state Create Weekly Plan, then Carry Forward Last Plan; a visible focus ring on every one | Screenshot of each focus state, or the owner's written observation |
> | NFR-006 320 px | Same weeks, viewport 320 px wide, states carried draft and Empty with Carry Forward Last Plan | No horizontal scroll; Start from Empty Plan and the two Empty buttons take the full width, stacked | Screenshot of both states at 320 px |

### docs/stories/epic-06/US-06-10-web/tests.md

#### US-06-10-web — AC-1…4

> | AC-2, AC-3 | Open `/en/weekly-focus?tab=history` for a week with 2+ versions. Tab to a View button; press Enter, then Tab and Shift+Tab through the snapshot; press Space on Hide. Repeat with View on another row while one is open | Focus goes to the snapshot heading on View; Tab reaches Goal links in order; Hide returns no focus jump (stays on the button); another View moves focus to the new heading; only one snapshot is open | Short note per step (focus target) or screen recording |
> | AC-4 | On a week with no plan, open the History tab and activate "Go to Plan" with the keyboard | Plan tab opens and its tab button holds the focus (`aria-current="page"`) | Note of the focused element |
> | AC-1 | Open History with 2+ versions at 320 px and 360 px width (devtools) | Only Version and the action column show; time and counts sit under the name; no horizontal page scroll | Screenshots at both widths |

### docs/stories/epic-06/US-06-11-web/tests.md

#### US-06-11-web — AC-2, 4, 7

> | 7 | Open `/en/weekly-focus?tab=comparison` on the current week with a confirmed plan of three Goals with long names (no spaces, 60+ chars) and two outside Goals with time; resize the window to 320 px; check Current, then press "Original v1" (needs two versions) | The page has no horizontal scroll (`document.documentElement.scrollWidth` ≤ 320); Planned shows as "Planned: N%" under each Goal name and under the Total; the bar is hidden; long names wrap | Screenshot of Current and of Original at 320 px; the `scrollWidth` value |
> | 2, 4 | On the same page with a keyboard only: Tab to "Current v2", "Original v1", each outside-Goal link and "About rounding"; press Space on "Original v1"; focus "About rounding", press Esc; on a touch device tap "About rounding" twice | Each control shows a visible focus ring; Space switches the table and keeps the focus on the pill; the focus opens the Tooltip and Esc closes it with the focus kept; the first tap opens it, the second closes it | Short screen recording or screenshots of the ring on each control and of the open Tooltip |

### docs/stories/epic-06/US-06-21-web/tests.md

#### US-06-21-web — AC-3, AC-4

> | AC-3, AC-4 | In a real browser open Goal Details of an Active Goal. Make the impact read fail (stop the api or block `/api/focus/impact/*` in DevTools), click Archive. Press Tab until Try again is focused. Re-enable the network, press Enter. Repeat with Mark as Completed. | Focus opens on Cancel; the alert and Try again show; the confirm is not activated by Enter; Try again shows a visible focus ring and Enter retries; on success the alert goes and focus moves to Cancel; the weeks lines appear. | Short screen recording or screenshots of the focus ring on Try again and of Cancel focused after the retry, per dialog. |

### docs/stories/epic-06/US-06-22-web/tests.md

#### US-06-22-web — AC-4

> | AC-4 | In a real browser, en then uk, at 320 px: open an Active Project, block `/api/focus/impact/project-archive/*` (devtools offline or request blocking), press Archive; Tab through the dialog | Alert with Try again below the list, visible focus ring on every control, Tab order Try again → Cancel → Archive Project (aria-disabled), no horizontal page scroll; unblock, Try again → lines show, focus on Cancel | Browser and version; pass / fail per step, en and uk |

### docs/stories/epic-06/US-06-13-web/tests.md

#### US-06-13-web — AC-2, 4, 5

> | AC-2, AC-4 | Sign in, open `/en/onboarding/project`, press Tab from the page start | order: language toggle, Skip Setup, Project name (already focused), Priority, Description, Back, Continue; visible ring on each | notes of the order |
> | AC-5 | On step 1 type in Project name, press the browser Back | Unsaved changes dialog; Stay on Page keeps the values; Discard Changes leaves | notes + screenshot of the dialog |
> | AC-2 | Open step 1 at 320 px width, then at 359 px | no horizontal scroll, actions stacked; logo shows the mark only below 360 px | screenshots at 320 and 359 px |

### docs/stories/epic-06/US-06-14-web/tests.md

#### US-06-14-web — AC-3, 4, 6

> | 3, 4 | Sign in as a new user; Welcome → Create First Project, save a Project; on step 2 press the browser's Back; change Name, Save and Continue; press browser Back again; change Name once more and Save and Continue | Back shows "Review your first project" with the saved values (also after a reload); after the save, Back shows the new Name; the next save has no conflict Banner | screen recording or screenshots of the three Back states |
> | 6 | On step 2 press Tab from Goal name to the end; repeat on the reopened step 1 at 320 px | order fields, Back, Continue (Save and Continue); no horizontal scroll | screenshots at 320 px, order noted |

### docs/stories/epic-06/US-06-15-web/tests.md

#### US-06-15-web — AC-1, 2, 4, 5

> | AC-2 | Fresh Workspace: finish steps 1–3 with a number, press Confirm and Finish, on the Dashboard press the browser Back | Lands on step 2 "Review your first goal" with the saved Goal, never on step 3 | Screenshot of the page and its URL after Back |
> | AC-4 | On step 3 enter a number, press the browser Back; repeat with a tab close or reload | Unsaved Changes dialog (Back) / the browser's leave confirmation (close, reload); Stay on Page keeps the number | Screenshot of each prompt |
> | AC-1, AC-5 | Open step 3 and reopened step 2 at a 320 px viewport (en and uk) | No horizontal page scroll; the plan row stacks | Screenshot of each step at 320 px |

### docs/stories/epic-06/US-06-26-web/tests.md

#### US-06-26-web — AC-1

> | AC-1 | Open Weekly Plan > Create (or Edit) with at least seven active Goals. Set the viewport to 320 px wide. Do it once in `en` and once in `uk`. Add six or more Goals. Reach "Add a goal" with Tab only and add one more with the keyboard. | No horizontal page scroll with more than five rows. The Select is reached and used by keyboard after the fifth Goal. | One screenshot per locale at 320 px; the keyboard steps taken. |

## Existing code

- **Runbook to extend** — `docs/runbooks/keyboard-verification.md`: header (l. 1–5), §1 scope paragraphs, columns, smoke list, marks `B`/`C` (l. 7–81), §2 S-1…S-4 (l. 83), §3 P-1…P-18 (l. 92), §4 conventions (l. 139), §5 groups (l. 169), Re-run tables (l. 430–558), §6 template (l. 560) → new groups, P rows, scope paragraph, smoke rows, §6 lines, as US-05-07-ops did
- **Finalized weeks** — P-13 (W3), P-18 (W5) of the reused account → US-06-19-web's finalized week, no new SQL
- **Routes** — `app/[locale]/(protected)/weekly-focus`; `(onboarding)/welcome`, `onboarding/{project,goal,weekly-focus}` → row targets; sidebar link "Weekly Focus" (`en.json` l. 243)
- **Wizard contract** — dependency spec `US-06-15-web/spec.md` → AC-1…AC-7, UI states, Strings → wizard rows' expected texts
- **Limit hints (D-06-38)** — `focus.plan.form.addGoalHint`, `maxGoals` (`en.json` l. 920, 922) → replaces "at most 5"
- **Changed since US-05-20-ops** — `git diff aa1628e..HEAD -- apps/web/src`: Archive Goal / Mark as Completed / Archive Project dialogs, Goal banner, Project forms → rows of GD, D, F to re-run (Q4)

## Answered by the repository

- **R1** Where do results go? — `implementation.md`, by exception; header, one line per group and column with the observation (infra/AGENTS.md → Recorded pass; runbook §6)
- **R2** Reaching a page — by keyboard: Enter on a link or URL + Tab, never a click before a Tab row (infra/AGENTS.md; runbook §4)
- **R3** Wizard data — one fresh registration per full column: step 3 redirects once the week has a plan, steps 2–3 need the ids (US-06-15-web AC-1; D-06-05; FR-007)
- **R4** Carry Forward data — confirm a plan for a plannable week, then open the next (also plannable) week with no plan (BR-021 (epic §4.2); README Carry Forward)
- **R5** Conflict — second tab of the same browser (runbook Tab B) (runbook §3; README Conflict)
- **R6** Comparison data — Contributions in the current week on plan Goals and on one outside Goal; Original vs Current needs a second version (US-06-11-web row)

## Questions for the human

### Q1 [scope] — blocking

- **Question:** AC-1 puts every deferred row in the Weekly Focus group, but US-00-35-web (curl
  against `next start` with `APP_ORIGIN`, `GOOGLE_*`), US-00-36-web (offline saves across
  Contributions, Progress, Projects, Log out) and US-06-21/22-web (Goal and Project dialogs) are
  not Weekly Focus. Where do they go?
- **Why it matters:** the runbook's groups, columns and `n/a` reasons.
- **Recommended:** US-06-21/22-web as new rows of GD and D; US-00-36-web as an offline group
  (Chrome, Firefox DevTools Offline; Safari `n/a` as §4 Offline); US-00-35-web in its own
  section run once, not per browser (no keyboard part).

### Q2 [acceptance] — blocking

- **Question:** AC-3 says "five Goals"; D-06-37/D-06-38 lift the limit, US-06-26-web asks for
  six or more at 320 px, and US-06-02-web's row still expects an "at most 5" hint.
- **Why it matters:** the 320 px rows and their expected text.
- **Recommended:** seven Goals at 320 px (`en`, `uk`), the hints name no upper limit
  (D-06-38); US-06-02-web's row is restated so.

### Q3 [data]

- **Question:** AC-5 says application only. Use a new Project with its own Goals for the pass?
- **Why it matters:** plans with G-Active etc. add week lines to the Archive / Complete dialogs
  of kept GD and D rows (D45).
- **Recommended:** a new Project "Focus" with Goals WF-1…WF-7, the finalized W3 of P-13 reused
  (no new SQL; D-06-02).

### Q4 [verification]

- **Question:** Which existing rows re-run because EPIC-06 changed them (dialogs with impact
  lines, Goal banner, Project forms, the new sidebar link)?
- **Recommended:** the GD and D rows that open those dialogs, F-1, and the sidebar rows of N
  and M; SPECIFICATION lists the IDs (infra/AGENTS.md → later pass).

### Q5 [manual]

- **Question:** US-06-06-web asks for NVDA (Windows) and a touch device; the runbook is macOS.
- **Recommended:** VoiceOver in Safari; touch by Chrome device emulation; NVDA `not run`
  unless the owner names a Windows machine.

### Q6 [manual]

- **Question:** Which new rows are smoke rows, and where does screenshot evidence live?
- **Recommended:** smoke: the Weekly Focus link, the week range button, the plan form Tab
  order, the Unsaved Changes loop and Esc return, wizard step 1 Tab order; screenshots stay with
  the owner, `implementation.md` states what they showed.

## Needs an ADR

None. ADR-021 (Proposed) is not applied (story Notes).

## Drift

- README → Onboarding wizard still says a step outside a fresh registration redirects (ONB-07);
  D-06-05 (c) and D-06-36 decide it (step 1 renders; steps 2–3 need usable ids).
- `epic-context.md` quotes README → Plan form without the D-06-38 sentence; quoted here from
  the source.
- US-06-02-web's "at most 5" hint vs D-06-37, D-06-38 (Q2).
