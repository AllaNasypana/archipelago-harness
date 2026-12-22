---
artifact_type: context
story: US-06-30-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-22T15:42:55Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-30-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
---

# US-06-30-ops — Context

## Story in one line

Restate runbook rows W-25, W-26, W-27 and OB-8 (step 3) for the plan form row that stacks below
400 px, and have the owner re-run them in Chrome, Firefox and Safari, because their `met` results
predate `67e1b35` (epic review F8). Track `manual`; no app code. No deferred check is new: the 20
files at the end of Sources were run by earlier passes; R1 names the rows this pass repeats.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005 — requirement

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Forms

> - Forms: the Tab order follows the visual order; Enter follows FR-051.

#### NFR-005 — Tables, Browsers, How it is verified

> - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.
>   - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.
>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-030

> - **Acceptance criteria:** Save Changes is enabled only on a valid change: a substantive one (BR-020) → vN+1, a new order alone → no version (below); Version History shows number, server timestamp, read-only snapshot; unsaved navigation prompts Stay/Discard.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width. Desktop mockups stay the visual reference; no separate mobile mockups are required.

#### WF-AC-24

> - **WF-AC-24:** Ineligible carried Goals remain visible with warning.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Answers of the owner (D65)

> - **Browsers:** a WebKit pass replaces the manual check of each story.
>   `docs/runbooks/keyboard-verification.md` stays for real Safari, run once per epic, before the
>   epic is accepted.

#### Answers of the owner (D65) — scope

> - **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
>   stories started after it write browser checks; delivered pages are not backfilled.

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The one exception is the Plan form below 400 px (EPIC-06): its parts change display
>   and each carries its explicit table role.

#### Foundations — Mobile

> - **Mobile.** The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
>   horizontal page scroll at 320 px on any screen. Every mockup is checked at 320, 360, 640, 1024
>   and 1440 px.

#### EPIC-06 — Plan form

> - **Plan form** (Create, Carry Forward Draft, Edit, onboarding step 3 — one form): a table of
>   the chosen Goals with a drag handle, Expected and a Planned Attention text field ("%" suffix,
>   numeric keyboard); a Goal is added with the shared Select, which lists only eligible Goals not
>   yet in the plan; Remove is an icon button. At 100 Goals (BR-019, D46), or when no eligible Goal is left,
>   the Select gives way to a hint. The lines under the Select — the counter of selected Goals and
>   that hint — do not name the upper limit (D-06-38). Below 400 px a row stacks: handle, Goal and Remove on the first
>   line, the field with its label under the Goal; from 400 px the table keeps its columns, below `sm`
>   four of them: handle, Goal (Project and Expected under its name), Planned, Remove (owner,
>   2026-12-21; replaces the four columns at every width of US-06-06-web C1, which did not fit 320 px).

#### EPIC-06 — Reordering, one Goal

> With one Goal the handle is disabled.

#### EPIC-06 — Carry Forward

> - **Carry Forward.** The page opens on the filled form with a banner naming the source week and
>   version. Start from Empty Plan (`outline`, in the heading row) removes every carried row.
>   Cancel shows the Empty state with Create Weekly Plan and Carry Forward Last Plan; opening the
>   week anew starts with the carried draft again (WF-AC-21). An untouched carried draft asks
>   nothing on leaving.

#### EPIC-06 — Conflict

> - **Conflict.** `409 stale_write` shows one warning with Reload Current Plan and disables the
>   form; the unsaved numbers are lost.

### docs/stories/epic-06/decisions.md

#### D-06-01, item 5

> 5. Web: the page frame first (US-06-01-web, replaced by US-06-19-web, D-06-24), then the read
>      view (US-06-03-web), the form (US-06-02-web) and what it gains — checks, Expected, reorder,
>      edit, leave guard, Carry Forward — then History and Comparison; the onboarding wizard after
>      the form it reuses (D-06-04); the keyboard and 320 px pass last (US-06-16-ops,
>      `track: manual`).

#### D-06-38

> - **Decision:** The information lines under the Select that adds a Goal to the plan form do not
>   state the upper limit of Goals: no "of 5", "of 100" or "at most 100". This covers the counter
>   line (`form.addGoalHint`) and the hint that replaces the Select when no further Goal can be
>   added (`form.maxGoals`). The server limit of D-06-37 is unchanged. It replaces "the hint shown
>   at the limit names 100" of US-06-26-web AC-4 and the limit texts of the mockup script; the exact
>   `en`/`uk` wording is settled at the CLARIFICATION of US-06-26-web.

#### D-06-41

> - **Decision:** Below 400 px, where a plan form row stacks (design README → Plan form), the Tab
>   order inside the row stays handle, Planned, Remove, the same as at every other width, although
>   Remove is drawn on the first line and the Planned field under the Goal. This order is `met` for
>   NFR-005 "the Tab order follows the visual order" in this row; no web story reorders it. It
>   qualifies that line of NFR-005 for this row only.

### docs/stories/epic-06/epic-review.md

#### F8

> | F8 | blocking | Deferred | `67e1b35` (`plan-form/index.tsx`, `plan-form-row.tsx`); `US-06-27-ops/implementation.md` → Kept results; runbook W-25, W-26, W-27, OB-8 | The fix stacks the plan form row below 400 px and changes the table display there. The 320 px rows were recorded `met` on build `881c645`, before the fix. US-06-27-ops ran on `40e11f8`, after it, and kept them. `infra/AGENTS.md` → Manual verification: a later pass "re-runs every row a fix changed since the last pass". The old results also conflict with the fix, whose message says Remove was clipped at 320 px with no scroll. A probe made here supports the fix but does not replace the pass (see "Probe" below) | **Add an ops story** (`track: manual`): re-run W-25, W-26, W-27 and OB-8 (step 3) at 320 px, `en` and `uk`, in Chrome, Firefox and Safari, with Remove named as visible and reachable. The owner may instead accept the probe by a decision |

#### F8 — Probe

> **Probe (F8).** A throwaway Playwright script outside the repository opened Edit Plan with 3 Goals, one with a long unbroken name, at 320, 359, 399, 400 and 640 px, in `en` and `uk`, in Chromium, Firefox and WebKit. In all 30 cases there was no page scroll, every handle, field and Remove lay inside the card, and the table, row and row-header roles were present. It did not cover seven Goals, the conflict state, the carried draft, wizard step 3, the keyboard path or real Safari.

### docs/stories/epic-00/US-00-35-web/tests.md

#### US-00-35-web — AC-1…3; AC-3; AC-1; AC-2

> | AC-1…3 | `pnpm db:up`; `pnpm --filter @archipelago/web build`; in `apps/web` run `next start` on :3000 with `apps/web/.env` and `APP_ORIGIN=https://app.example.test` | server starts | — |
> | AC-3 | `curl -s -o /dev/null -D - http://localhost:3000/api/session/clear` (no cookie) | `307`, `location: https://app.example.test/en/login` | status line and `location` |
> | AC-1 | `curl -s -o /dev/null -D - http://localhost:3000/api/auth/google/callback` (no flow cookie) | `302`, `location: https://app.example.test/en/login?google-error=failed`, `cache-control: no-store`, `referrer-policy: no-referrer` | status line, the three headers |
> | AC-2 | with valid `GOOGLE_*` env: `pnpm db:down`, then `curl -s -o /dev/null -D - 'http://localhost:3000/api/auth/google/start?from=login&locale=en'`; then `pnpm db:up` | `302`, `location: https://app.example.test/en/login?google-error=failed` | status line and `location` |

### docs/stories/epic-06/US-06-19-web/tests.md

#### US-06-19-web — AC-1, AC-6; AC-2; AC-4; AC-7; AC-3..AC-6

> | AC-1, AC-6 | Open `/en/weekly-focus`. Press Previous twice, open a tab, press browser Back three times, Forward once, refresh | URL, range button, badge and tab agree at each step; Back / Forward move no focus | per step: URL, range text, badge, tab |
> | AC-2 | Open `/en/weekly-focus?week=<a Wednesday>&tab=history`, then press Back | URL shows the Monday of that week, History tab selected; Back leaves the page | URL before and after |
> | AC-4 | Keyboard: open the calendar from the range button, arrows to a dimmed week, Esc, choose a day | dimmed days unreachable; focus back on the range button; focus ring visible | observation |
> | AC-7 | Keyboard: Next to the last plannable week, Previous, a tab, a calendar Wednesday, Go to the current week | during: frame, tabs or their fallback, skeletons; focus on the control used while shown, else the document. After: title, Previous, selected tab, range button, title | per step: view and `document.activeElement` during and after |
> | AC-3..AC-6 | 320 and 360 px, `en` and `uk`; current, finalized and beyond weeks | no page scroll; control stacks; range icon hidden at 320, shown at 360 | screenshot |

### docs/stories/epic-06/US-06-03-web/tests.md

#### US-06-03-web — AC 1, 3; 1, 5

> | 1, 3 | Open `/en/weekly-focus` in a browser at 320 px and 360 px on a week whose plan has a very long Goal name, a long Project name and a Goal with a state badge; scroll the page | No horizontal page scroll; names wrap; badges wrap; Planned column readable (NFR-006) | Screenshots at 320 and 360 px |
> | 1, 5 | Keyboard only on a week with a plan: Tab from the week tabs; then on a plannable week without a plan | Edit Plan first, then each Goal link in plan order, visible focus ring; Empty: Create Weekly Plan | A note per state (plan, empty) |

### docs/stories/epic-06/US-06-02-web/tests.md

#### US-06-02-web — AC 1-6; 1, 2

> | 1-6 | `/en/weekly-focus` on a plannable week with no plan and 3 eligible Goals. Tab to Create Weekly Plan, press Enter; Tab through Add a goal (Enter opens list, choose with arrows + Enter), the Planned field, Remove, Cancel, Confirm. Repeat in `/uk`. | Focus ring visible on every control; order Add a goal, field, Remove, Cancel, Confirm; focus lands on the new field after Add, on the page title after confirm | Screen recording or screenshots per step, en and uk (NFR-005) |
> | 1, 2 | Same page at 320 px width: add five Goals with long names and Projects, in `en` then `uk`. | No horizontal scroll; Goal column wraps; field, `%` and Remove stay visible; "at most 5" hint shows | Screenshots at 320 px, en and uk (NFR-006) |

### docs/stories/epic-06/US-06-04-web/tests.md

#### US-06-04-web — AC 2; 3

> | 2 | Open `/en/weekly-focus` on a plannable week, press Create Weekly Plan, add 2 Goals, resize to 320 px wide | Total wraps under Add a goal below `sm`; no horizontal scroll; Total and status line readable | Screenshot at 320 px |
> | 3 | In that form leave a Planned field empty, Tab to Confirm | Confirm shows the focus ring while `aria-disabled`; Enter and Space do nothing | Screenshot of the ring; note |

### docs/stories/epic-06/US-06-05-web/tests.md

#### US-06-05-web — AC 1, 6 (NFR-006)

> | 1, 6 (NFR-006) | Sign in, open Weekly Focus on a week with no plan, click Create Weekly Plan, add 3 Goals. At 320 px width, then at 640 px, in `en` and in `uk` | At 320 px each Goal shows a muted "Expected: N%" line under its Project and the Expected column is absent; at 640 px the Expected column shows the number and the line is absent; the hint line sits under the status line; no horizontal scroll at 320 px | Screenshots at 320 px and 640 px in `en` and `uk`; note of the numbers against the api |

### docs/stories/epic-06/US-06-06-web/tests.md

#### US-06-06-web — intro

> Run by US-06-16-ops (AC-1 keyboard and announcements, AC-3 five Goals at 320 px). Start on
> `/en/weekly-focus` (then `/uk/weekly-focus`) for a week with no plan, open the plan form, add five Goals.

#### US-06-06-web — AC-1; AC-2; AC-4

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

#### US-06-07-web — AC 1, 5 (NFR-006, R17)

> | 1, 5 (NFR-006, R17) | Open `/en/weekly-focus` at 320 px width on a current week with a plan; press Edit Plan; with 5 goals check the form; force a conflict (change the plan in a second tab, press Save Changes) | No horizontal scroll in the form, the conflict banner and its Reload Current Plan button; all controls reachable | Screenshots of the form and of the conflict at 320 px (→ US-06-16-ops pass) |

### docs/stories/epic-00/US-00-36-web/tests.md

#### US-00-36-web — AC-1, AC-2, AC-3; AC-4; R7 (Open points); Pre-existing

> | AC-1, AC-2, AC-3 | Sign in; open a Weekly Plan edit, change a number; DevTools → Network → Offline; press Save Changes. Repeat for Add Contribution (dialog) and Update Progress (dialog). Then set Network back to No throttling | Each fails at once with its failure toast or in-dialog banner, no page load, values kept, Cancel leaves, other exit asks; after Online no POST/PUT/PATCH/DELETE appears | Network panel per action (filter Fetch/XHR) |
> | AC-4 | Offline: Archive a Project (dialog), Restore a Goal from a Contribution row, Log out; then Online | Each fails at once (dialog alert or destructive toast), page not reloaded, action can be run again; no write request after Online | Network panel per action |
> | R7 (Open points) | Offline: open Verify email page; dismiss the unverified-email banner | Both end at once in their failure state, nothing is sent later | Screenshot + Network panel |
> | Pre-existing | Offline, focus the window with no dialog or changed form open | A full page load may happen (focus re-read, out of scope); record apart | Note |

### docs/stories/epic-06/US-06-08-web/tests.md

#### US-06-08-web — AC-1, AC-2, AC-4

> | AC-1, AC-2, AC-4 | Chrome, Firefox, Safari: open `/en/weekly-focus` on a future plannable week, press Create Weekly Plan, add a Goal (or Edit Plan and change a number). Then press Next week, the Comparison tab, browser Back, and reload the tab, one at a time. After each in-app exit press Stay on Page. | Unsaved changes dialog on every in-app exit and on Back (Stay on Page focused first); the browser's own confirmation on reload; Stay keeps the draft; the focus returns to the control that started the exit, or to the page title after Back. | Screenshot per browser of the dialog and of the browser confirmation; the focused element after Stay. |

### docs/stories/epic-06/US-06-09-web/tests.md

#### US-06-09-web — NFR-005 Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order; NFR-006 320 px

> | NFR-005 Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order | Sign in, open `/en/weekly-focus` on a week with no plan whose previous week has a confirmed plan. Press Tab from the page title; then press Cancel and Tab again. | Tab order: Start from Empty Plan, then the form as today; in the Empty state Create Weekly Plan, then Carry Forward Last Plan; a visible focus ring on every one | Screenshot of each focus state, or the owner's written observation |
> | NFR-006 320 px | Same weeks, viewport 320 px wide, states carried draft and Empty with Carry Forward Last Plan | No horizontal scroll; Start from Empty Plan and the two Empty buttons take the full width, stacked | Screenshot of both states at 320 px |

### docs/stories/epic-06/US-06-10-web/tests.md

#### US-06-10-web — AC-2, AC-3; AC-4; AC-1

> | AC-2, AC-3 | Open `/en/weekly-focus?tab=history` for a week with 2+ versions. Tab to a View button; press Enter, then Tab and Shift+Tab through the snapshot; press Space on Hide. Repeat with View on another row while one is open | Focus goes to the snapshot heading on View; Tab reaches Goal links in order; Hide returns no focus jump (stays on the button); another View moves focus to the new heading; only one snapshot is open | Short note per step (focus target) or screen recording |
> | AC-4 | On a week with no plan, open the History tab and activate "Go to Plan" with the keyboard | Plan tab opens and its tab button holds the focus (`aria-current="page"`) | Note of the focused element |
> | AC-1 | Open History with 2+ versions at 320 px and 360 px width (devtools) | Only Version and the action column show; time and counts sit under the name; no horizontal page scroll | Screenshots at both widths |

### docs/stories/epic-06/US-06-11-web/tests.md

#### US-06-11-web — AC 7; 2, 4

> | 7 | Open `/en/weekly-focus?tab=comparison` on the current week with a confirmed plan of three Goals with long names (no spaces, 60+ chars) and two outside Goals with time; resize the window to 320 px; check Current, then press "Original v1" (needs two versions) | The page has no horizontal scroll (`document.documentElement.scrollWidth` ≤ 320); Planned shows as "Planned: N%" under each Goal name and under the Total; the bar is hidden; long names wrap | Screenshot of Current and of Original at 320 px; the `scrollWidth` value |
> | 2, 4 | On the same page with a keyboard only: Tab to "Current v2", "Original v1", each outside-Goal link and "About rounding"; press Space on "Original v1"; focus "About rounding", press Esc; on a touch device tap "About rounding" twice | Each control shows a visible focus ring; Space switches the table and keeps the focus on the pill; the focus opens the Tooltip and Esc closes it with the focus kept; the first tap opens it, the second closes it | Short screen recording or screenshots of the ring on each control and of the open Tooltip |

### docs/stories/epic-06/US-06-21-web/tests.md

#### US-06-21-web — AC-3, AC-4

> | AC-3, AC-4 | In a real browser open Goal Details of an Active Goal. Make the impact read fail (stop the api or block `/api/focus/impact/*` in DevTools), click Archive. Press Tab until Try again is focused. Re-enable the network, press Enter. Repeat with Mark as Completed. | Focus opens on Cancel; the alert and Try again show; the confirm is not activated by Enter; Try again shows a visible focus ring and Enter retries; on success the alert goes and focus moves to Cancel; the weeks lines appear. | Short screen recording or screenshots of the focus ring on Try again and of Cancel focused after the retry, per dialog. |

### docs/stories/epic-06/US-06-22-web/tests.md

#### US-06-22-web — AC-4

> | AC-4 | In a real browser, en then uk, at 320 px: open an Active Project, block `/api/focus/impact/project-archive/*` (devtools offline or request blocking), press Archive; Tab through the dialog | Alert with Try again below the list, visible focus ring on every control, Tab order Try again → Cancel → Archive Project (aria-disabled), no horizontal page scroll; unblock, Try again → lines show, focus on Cancel | Browser and version; pass / fail per step, en and uk |

### docs/stories/epic-06/US-06-13-web/tests.md

#### US-06-13-web — AC-2, AC-4; AC-5; AC-2

> | AC-2, AC-4 | Sign in, open `/en/onboarding/project`, press Tab from the page start | order: language toggle, Skip Setup, Project name (already focused), Priority, Description, Back, Continue; visible ring on each | notes of the order |
> | AC-5 | On step 1 type in Project name, press the browser Back | Unsaved changes dialog; Stay on Page keeps the values; Discard Changes leaves | notes + screenshot of the dialog |
> | AC-2 | Open step 1 at 320 px width, then at 359 px | no horizontal scroll, actions stacked; logo shows the mark only below 360 px | screenshots at 320 and 359 px |

### docs/stories/epic-06/US-06-14-web/tests.md

#### US-06-14-web — AC 3, 4; 6

> | 3, 4 | Sign in as a new user; Welcome → Create First Project, save a Project; on step 2 press the browser's Back; change Name, Save and Continue; press browser Back again; change Name once more and Save and Continue | Back shows "Review your first project" with the saved values (also after a reload); after the save, Back shows the new Name; the next save has no conflict Banner | screen recording or screenshots of the three Back states |
> | 6 | On step 2 press Tab from Goal name to the end; repeat on the reopened step 1 at 320 px | order fields, Back, Continue (Save and Continue); no horizontal scroll | screenshots at 320 px, order noted |

### docs/stories/epic-06/US-06-15-web/tests.md

#### US-06-15-web — AC-2; AC-4; AC-1, AC-5

> | AC-2 | Fresh Workspace: finish steps 1–3 with a number, press Confirm and Finish, on the Dashboard press the browser Back | Lands on step 2 "Review your first goal" with the saved Goal, never on step 3 | Screenshot of the page and its URL after Back |
> | AC-4 | On step 3 enter a number, press the browser Back; repeat with a tab close or reload | Unsaved Changes dialog (Back) / the browser's leave confirmation (close, reload); Stay on Page keeps the number | Screenshot of each prompt |
> | AC-1, AC-5 | Open step 3 and reopened step 2 at a 320 px viewport (en and uk) | No horizontal page scroll; the plan row stacks | Screenshot of each step at 320 px |

### docs/stories/epic-06/US-06-26-web/tests.md

#### US-06-26-web — AC-1

> | AC-1 | Open Weekly Plan > Create (or Edit) with at least seven active Goals. Set the viewport to 320 px wide. Do it once in `en` and once in `uk`. Add six or more Goals. Reach "Add a goal" with Tab only and add one more with the keyboard. | No horizontal page scroll with more than five rows. The Select is reached and used by keyboard after the fifth Goal. | One screenshot per locale at 320 px; the keyboard steps taken. |

### docs/stories/epic-00/US-00-37-web/tests.md

#### US-00-37-web — AC-1, AC-2, AC-3, AC-6 (M1)

> | AC-1, AC-2, AC-3, AC-6 (M1) | OF-2 again in Chrome and Firefox, once under `pnpm dev` and once under `next start`: DevTools Offline, click back into the page, Restore Goal from a Contributions row with an archived Goal, then Log out, then Online. Keep the Network panel open for each action. | Each action fails at once with the `errors.unexpected` toast and no reload. No document request in the Network panel; after Online no `POST` and one `?_rsc=` `GET` of the page. The Goal is still archived and the session is alive. OF-4 (offline focus, no action) is expected to show no page load either. | Per browser and mode: the Network panel rows per action and the page after Online. Run by US-06-27-ops. |

## Existing code

| What | Where | Use |
| --- | --- | --- |
| W-25 (320, 640), W-26, W-27 (320), OB-8 (320, 359). W-25 lists "handle, Goal with Project and "Expected: N%", Planned, Remove" with no layout; none names Remove as visible | `docs/runbooks/keyboard-verification.md` §5 W, OB | restate (AC-1) |
| Other places a pass touches: header l. 5 (story clause); §1 scope paragraph; §4 "US-06-16-ops rows" bullet; a new "Re-run (US-06-30-ops)" table after US-06-27-ops's; §6 paragraph per pass. "Deferred rows" table: its mapping stays right | same | as US-06-27-ops did |
| Data P-19 to P-24; W-17 (how the conflict is forced: tab B saves first) | same, §3, §5 W | reuse; weeks: Q3 |
| Last results of the four rows: `met`, owner-confirmed, one line for all 320 px rows; 2026-12-21, build `881c645`, Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2 | `docs/stories/epic-06/US-06-16-ops/implementation.md` | replaced (AC-3) |
| The kept statement: every row but OF-2 and OF-4 | `docs/stories/epic-06/US-06-27-ops/implementation.md` → Kept results | superseded for the four rows |
| The row: DOM order handle, Goal, Expected, Planned, Remove; below 400 px a grid puts Planned in column 2, line 2 and Remove in column 3, line 1; a visible label "Planned" / "Заплановано" shows only there | `apps/web/src/features/focus/components/plan-form/plan-form-row.tsx`, `index.tsx` | read only |
| Names: "Reorder: …" / "Змінити порядок: …"; "Planned Attention: …" / "Запланована увага: …"; "Remove: …" / "Вилучити: …"; "Expected: N%" / "Очікувана: N%" | `apps/web/src/features/i18n/messages/{en,uk}.json` → `focus.plan.form` | expected texts |
| One form for Create, carried draft, Edit and wizard step 3 | `weekly-plan-create.tsx`, `weekly-plan-edit.tsx`, `onboarding/…/weekly-focus-step.tsx` | why these four rows |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which deferred rows does this pass repeat? | W-25: US-06-02-web (320 px row), US-06-04-web AC 2, US-06-05-web, US-06-06-web AC-4, US-06-26-web. W-26: US-06-07-web. W-27: US-06-09-web (320 px row). OB-8 step 3: US-06-15-web AC-1, AC-5. Every other quoted row keeps its recorded result | runbook → Deferred rows |
| R2 | Pass, or accept the probe? | The pass: the owner's alternative was open at the backlog gate, and the story is active | story Notes; backlog → Open questions |
| R3 | Why did the old rows pass, and what must the evidence say? | The card clipped Remove (`overflow-hidden`) with no page scroll, so "no horizontal scroll" cannot catch the defect. Per row, browser and locale, in words: page scroll yes / no; Remove whole inside the card yes / no; what Tab reached, with its ring. A bare "met" is not evidence | `67e1b35` message; `infra/AGENTS.md` → Recorded pass |
| R4 | Does "every control reached by Tab" hold in every state? | No, two exceptions by design. W-26 after the conflict: handle, field and Remove are disabled, so check Tab before forcing it; during it, Remove is whole but disabled and Reload Current Plan is reached. OB-8 step 3: one Goal, so the handle is disabled and skipped | README → Conflict, Reordering; `plan-form-row.tsx` (`isLocked`, `rowCount`) |
| R5 | Where in W-27 is there a row? | In the carried draft, before Cancel; the Empty state has none. The draft carries WF-6 (archived, P-21) with its badge and warning line, so a row with a warning is seen too | runbook P-21, W-27; WF-AC-24 |
| R6 | How is `uk` run? | A changed draft asks Unsaved Changes on a language switch, so switch on an untouched page and build the draft again | FR-030; runbook §4 |
| R7 | Which columns? | Chrome, Firefox, Safari-on. Safari-default `n/a`: none of the four is a smoke row | runbook §1 Columns |
| R8 | Which build? | `67e1b35` or later (AC-3). `40e11f8` also edits `plan-form-row.tsx` (a warning class), so use `40e11f8` or later, in practice the branch HEAD. Dev mode, S-1 | `git log 67e1b35..HEAD -- apps/web` |
| R9 | Which results stay? | Every other row and run, with W-24, W-28, W-29, D-9, OB-4 and the rest of OB-8 (Welcome, steps 1 and 2): US-06-16-ops, `881c645`; OF-2, OF-4: US-06-27-ops, `40e11f8` | story Notes; both `implementation.md` |
| R10 | Who runs it? A defect? | The owner, asked at IMPLEMENTATION by `NEEDS_HUMAN` with the observations listed up front. A defect is `not met` with its layer, then a story | `stage-contract.md` → Manual checks; AC-4 |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** Below 400 px, which Tab order do the rows expect inside a plan row: handle,
  Planned, Remove (today's build), or the order the eye reads, handle, Remove, Planned?
- **Why it matters:** NFR-005 says the Tab order of a form follows the visual order. The stacked row
  shows Remove on the first line and Planned under the Goal, but Tab reaches Planned first. The story
  asks only that Remove is "reached by Tab", so the owner could not tell `met` from `not met`.
- **Recommended:** accept handle, Planned, Remove at this width, as an epic decision, because it
  qualifies a BRD rule. It is the per-row order US-06-06-web specified and the same as at every other
  width, Remove stays last, and the row still reads by column. The alternative: the visual order is
  expected, today's build is `not met` (layer web), and a web story follows before the epic closes.

### Q2 [verification] — non-blocking

- **Question:** Does the pass stay at 320 px (W-25 also 640)? `67e1b35` also narrowed the Planned
  field from 400 to 639 px, where no runbook row runs, and the stacked row keeps its table semantics
  in Safari only through explicit roles, which no person has heard in VoiceOver.
- **Why it matters:** the number of runs, and what stays unproven in real browsers.
- **Recommended:** stay with AC-2. The probe had no clipping at 399 and 400 px and found the table,
  row and row-header roles in WebKit. The cautious addition is one VoiceOver look at a W-25 row in
  Safari at 320 px.

### Q3 [environments] — non-blocking

- **Question:** Will the pass run by Sunday 2026-12-27, on the accounts of US-06-16-ops?
- **Why it matters:** C, C+1 and K count from the day of the pass (P-23). From Monday 2026-12-28 the
  new C is the old C+1, with no plan, and the new C+1 is the old C+2, Safari's K, which has one. W-25
  and W-27 then find no carried draft on C+1. The runbook's rule (§3, after P-24: a repeat pass skips
  a week that already has a plan) does not say that the week before must have one.
- **Recommended:** write the weeks by condition, so the date does not matter. W-25, W-27: a plannable
  week without a plan whose previous week has one, never confirmed. W-26: a plannable week with a
  confirmed plan. The owner checks both before starting; OB-8 needs a new account per browser (P-24).

## Needs an ADR

None.

## Drift

- US-06-06-web AC-4 ("Four columns" at 320 px) is replaced by README → Plan form (owner,
  2026-12-21); US-06-02-web's "at most 5" hint by D-06-38.
- AC-2 "every control reached by Tab" against the disabled controls of R4: the README wins; the
  wording may be narrowed at `CLARIFICATION`.
- The deferred rows ask for screenshots; the runbook's words-only rule wins.
