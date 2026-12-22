---
artifact_type: context
story: US-06-27-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-22T12:35:51Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-27-ops/story.md, version: 3 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
---

# US-06-27-ops — Context

## Story in one line

Restate runbook row OF-2 with its server modes and re-run it in real Chrome and Firefox after
US-00-37-web, to close the one `not met` row of US-06-16-ops (epic review F1). Track `manual`; no
app code. The only new deferred check is M1 of US-00-37-web, quoted first; US-06-16-ops already
ran the other 19 stories' rows (R1).

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-003 (cont., D30)

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### FR-004

> - **Acceptance criteria:** Given a signed-in user, when Log out is selected in the header profile menu (FR-045), then the server session is revoked, other tabs lose access, and Login shows "You have been signed out".

#### FR-049

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.
>   - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### D45

> When these data cannot be read, the action cannot be confirmed.

### docs/adr/ADR-016-idempotent-mutations.md

#### Decision §6 — Web

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 3

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/stories/epic-06/decisions.md

#### D-06-26

> - **Decision:** A mutation started while the browser has no connection is not paused: it fails at
>   once like a network error, the form or dialog shows its own failure toast or message, keeps the
>   entered values (the draft stays), and nothing is sent when the connection returns; the user
>   repeats it (NFR-003 cont., ADR-016 §6). It holds for every `useMutation` of the web app, through
>   the shared query client defaults (`QUERY_DEFAULTS`). No offline-specific text. Reads are
>   unchanged (D-03-42).

#### D-06-39

> - **Decision:** The foundation story ADR-021 Decision 4 asks the next `BACKLOG_SYNC` to propose
>   is sliced in EPIC-06, not EPIC-07: US-00-38-ops (Playwright in Chromium, Firefox and WebKit,
>   `test:browser`, the sign-in helper, one sample check; D65). It comes before US-00-37-web, which
>   names it in `depends_on` and may state its offline checks as browser checks (Decision 3).

#### D-06-40

> - **Decision:** If SPECIFICATION of US-00-37-web finds that the offline page load after Restore
>   Goal, Restore Project or Log out comes from the shared page re-read (`use-page-reread.ts`,
>   D-05-18, D-05-19) and not from the two hooks, the story may change that listener, only as far
>   as its AC-1…AC-3 need. The behaviour of D-05-18 and D-05-19 with a connection is unchanged.
>   **Amends D-05-18 / D-05-19** (EPIC-05, not edited here) by whatever offline rule the spec of
>   US-00-37-web states.

### docs/stories/epic-05/decisions.md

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
>   not held.

### docs/stories/epic-06/epic-review.md

#### F1 — dev mode

> - **The pass ran in dev mode** (`https://localhost:3000`). The F1 story should reproduce OF-2 under `next start` too.

### docs/stories/epic-00/US-00-37-web/tests.md

#### US-00-37-web — AC-1, 2, 3, 6 (M1)

> | AC-1, AC-2, AC-3, AC-6 (M1) | OF-2 again in Chrome and Firefox, once under `pnpm dev` and once under `next start`: DevTools Offline, click back into the page, Restore Goal from a Contributions row with an archived Goal, then Log out, then Online. Keep the Network panel open for each action. | Each action fails at once with the `errors.unexpected` toast and no reload. No document request in the Network panel; after Online no `POST` and one `?_rsc=` `GET` of the page. The Goal is still archived and the session is alive. OF-4 (offline focus, no action) is expected to show no page load either. | Per browser and mode: the Network panel rows per action and the page after Online. Run by US-06-27-ops. |

### docs/stories/epic-00/US-00-36-web/tests.md

#### US-00-36-web — AC 1, 2, 3; 4; R7 (Open points); Pre-existing

> | AC-1, AC-2, AC-3 | Sign in; open a Weekly Plan edit, change a number; DevTools → Network → Offline; press Save Changes. Repeat for Add Contribution (dialog) and Update Progress (dialog). Then set Network back to No throttling | Each fails at once with its failure toast or in-dialog banner, no page load, values kept, Cancel leaves, other exit asks; after Online no POST/PUT/PATCH/DELETE appears | Network panel per action (filter Fetch/XHR) |
> | AC-4 | Offline: Archive a Project (dialog), Restore a Goal from a Contribution row, Log out; then Online | Each fails at once (dialog alert or destructive toast), page not reloaded, action can be run again; no write request after Online | Network panel per action |
> | R7 (Open points) | Offline: open Verify email page; dismiss the unverified-email banner | Both end at once in their failure state, nothing is sent later | Screenshot + Network panel |
> | Pre-existing | Offline, focus the window with no dialog or changed form open | A full page load may happen (focus re-read, out of scope); record apart | Note |

### docs/stories/epic-00/US-00-35-web/tests.md

#### US-00-35-web — AC 1…3; 3; 1; 2

> | AC-1…3 | `pnpm db:up`; `pnpm --filter @archipelago/web build`; in `apps/web` run `next start` on :3000 with `apps/web/.env` and `APP_ORIGIN=https://app.example.test` | server starts | — |
> | AC-3 | `curl -s -o /dev/null -D - http://localhost:3000/api/session/clear` (no cookie) | `307`, `location: https://app.example.test/en/login` | status line and `location` |
> | AC-1 | `curl -s -o /dev/null -D - http://localhost:3000/api/auth/google/callback` (no flow cookie) | `302`, `location: https://app.example.test/en/login?google-error=failed`, `cache-control: no-store`, `referrer-policy: no-referrer` | status line, the three headers |
> | AC-2 | with valid `GOOGLE_*` env: `pnpm db:down`, then `curl -s -o /dev/null -D - 'http://localhost:3000/api/auth/google/start?from=login&locale=en'`; then `pnpm db:up` | `302`, `location: https://app.example.test/en/login?google-error=failed` | status line and `location` |

### docs/stories/epic-06/US-06-19-web/tests.md

#### US-06-19-web — AC 1, 6; 2; 4; 7; 3..6

> | AC-1, AC-6 | Open `/en/weekly-focus`. Press Previous twice, open a tab, press browser Back three times, Forward once, refresh | URL, range button, badge and tab agree at each step; Back / Forward move no focus | per step: URL, range text, badge, tab |
> | AC-2 | Open `/en/weekly-focus?week=<a Wednesday>&tab=history`, then press Back | URL shows the Monday of that week, History tab selected; Back leaves the page | URL before and after |
> | AC-4 | Keyboard: open the calendar from the range button, arrows to a dimmed week, Esc, choose a day | dimmed days unreachable; focus back on the range button; focus ring visible | observation |
> | AC-7 | Keyboard: Next to the last plannable week, Previous, a tab, a calendar Wednesday, Go to the current week | during: frame, tabs or their fallback, skeletons; focus on the control used while shown, else the document. After: title, Previous, selected tab, range button, title | per step: view and `document.activeElement` during and after |
> | AC-3..AC-6 | 320 and 360 px, `en` and `uk`; current, finalized and beyond weeks | no page scroll; control stacks; range icon hidden at 320, shown at 360 | screenshot |

### docs/stories/epic-06/US-06-03-web/tests.md

#### US-06-03-web — AC 1, 3; 1, 5

> | 1, 3 | Open `/en/weekly-focus` in a browser at 320 px and 360 px on a week whose plan has a very long Goal name, a long Project name and a Goal with a state badge; scroll the page | No horizontal page scroll; names wrap; badges wrap; Planned column readable (NFR-006)     | Screenshots at 320 and 360 px         |
> | 1, 5 | Keyboard only on a week with a plan: Tab from the week tabs; then on a plannable week without a plan                                                                           | Edit Plan first, then each Goal link in plan order, visible focus ring; Empty: Create Weekly Plan | A note per state (plan, empty)        |

### docs/stories/epic-06/US-06-02-web/tests.md

#### US-06-02-web — AC 1-6; 1, 2

> | 1-6    | `/en/weekly-focus` on a plannable week with no plan and 3 eligible Goals. Tab to Create Weekly Plan, press Enter; Tab through Add a goal (Enter opens list, choose with arrows + Enter), the Planned field, Remove, Cancel, Confirm. Repeat in `/uk`. | Focus ring visible on every control; order Add a goal, field, Remove, Cancel, Confirm; focus lands on the new field after Add, on the page title after confirm | Screen recording or screenshots per step, en and uk (NFR-005) |
> | 1, 2   | Same page at 320 px width: add five Goals with long names and Projects, in `en` then `uk`.                                                                                                                                                              | No horizontal scroll; Goal column wraps; field, `%` and Remove stay visible; "at most 5" hint shows                                                       | Screenshots at 320 px, en and uk (NFR-006)           |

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

#### US-06-06-web — AC 1; 2; 4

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

### docs/stories/epic-06/US-06-08-web/tests.md

#### US-06-08-web — AC 1, 2, 4

> | AC-1, AC-2, AC-4 | Chrome, Firefox, Safari: open `/en/weekly-focus` on a future plannable week, press Create Weekly Plan, add a Goal (or Edit Plan and change a number). Then press Next week, the Comparison tab, browser Back, and reload the tab, one at a time. After each in-app exit press Stay on Page. | Unsaved changes dialog on every in-app exit and on Back (Stay on Page focused first); the browser's own confirmation on reload; Stay keeps the draft; the focus returns to the control that started the exit, or to the page title after Back. | Screenshot per browser of the dialog and of the browser confirmation; the focused element after Stay. |

### docs/stories/epic-06/US-06-09-web/tests.md

#### US-06-09-web — AC NFR-005 Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order; NFR-006 320 px

> | NFR-005 Start from Empty Plan, Carry Forward Last Plan focus ring, Tab order | Sign in, open `/en/weekly-focus` on a week with no plan whose previous week has a confirmed plan. Press Tab from the page title; then press Cancel and Tab again. | Tab order: Start from Empty Plan, then the form as today; in the Empty state Create Weekly Plan, then Carry Forward Last Plan; a visible focus ring on every one | Screenshot of each focus state, or the owner's written observation |
> | NFR-006 320 px | Same weeks, viewport 320 px wide, states carried draft and Empty with Carry Forward Last Plan | No horizontal scroll; Start from Empty Plan and the two Empty buttons take the full width, stacked | Screenshot of both states at 320 px |

### docs/stories/epic-06/US-06-10-web/tests.md

#### US-06-10-web — AC 2, 3; 4; 1

> | AC-2, AC-3 | Open `/en/weekly-focus?tab=history` for a week with 2+ versions. Tab to a View button; press Enter, then Tab and Shift+Tab through the snapshot; press Space on Hide. Repeat with View on another row while one is open | Focus goes to the snapshot heading on View; Tab reaches Goal links in order; Hide returns no focus jump (stays on the button); another View moves focus to the new heading; only one snapshot is open | Short note per step (focus target) or screen recording |
> | AC-4 | On a week with no plan, open the History tab and activate "Go to Plan" with the keyboard | Plan tab opens and its tab button holds the focus (`aria-current="page"`) | Note of the focused element |
> | AC-1 | Open History with 2+ versions at 320 px and 360 px width (devtools) | Only Version and the action column show; time and counts sit under the name; no horizontal page scroll | Screenshots at both widths |

### docs/stories/epic-06/US-06-11-web/tests.md

#### US-06-11-web — AC 7; 2, 4

> | 7 | Open `/en/weekly-focus?tab=comparison` on the current week with a confirmed plan of three Goals with long names (no spaces, 60+ chars) and two outside Goals with time; resize the window to 320 px; check Current, then press "Original v1" (needs two versions) | The page has no horizontal scroll (`document.documentElement.scrollWidth` ≤ 320); Planned shows as "Planned: N%" under each Goal name and under the Total; the bar is hidden; long names wrap | Screenshot of Current and of Original at 320 px; the `scrollWidth` value |
> | 2, 4 | On the same page with a keyboard only: Tab to "Current v2", "Original v1", each outside-Goal link and "About rounding"; press Space on "Original v1"; focus "About rounding", press Esc; on a touch device tap "About rounding" twice | Each control shows a visible focus ring; Space switches the table and keeps the focus on the pill; the focus opens the Tooltip and Esc closes it with the focus kept; the first tap opens it, the second closes it | Short screen recording or screenshots of the ring on each control and of the open Tooltip |

### docs/stories/epic-06/US-06-21-web/tests.md

#### US-06-21-web — AC 3, 4

> | AC-3, AC-4 | In a real browser open Goal Details of an Active Goal. Make the impact read fail (stop the api or block `/api/focus/impact/*` in DevTools), click Archive. Press Tab until Try again is focused. Re-enable the network, press Enter. Repeat with Mark as Completed. | Focus opens on Cancel; the alert and Try again show; the confirm is not activated by Enter; Try again shows a visible focus ring and Enter retries; on success the alert goes and focus moves to Cancel; the weeks lines appear. | Short screen recording or screenshots of the focus ring on Try again and of Cancel focused after the retry, per dialog. |

### docs/stories/epic-06/US-06-22-web/tests.md

#### US-06-22-web — AC 4

> | AC-4 | In a real browser, en then uk, at 320 px: open an Active Project, block `/api/focus/impact/project-archive/*` (devtools offline or request blocking), press Archive; Tab through the dialog | Alert with Try again below the list, visible focus ring on every control, Tab order Try again → Cancel → Archive Project (aria-disabled), no horizontal page scroll; unblock, Try again → lines show, focus on Cancel | Browser and version; pass / fail per step, en and uk |

### docs/stories/epic-06/US-06-13-web/tests.md

#### US-06-13-web — AC 2, 4; 5; 2

> | AC-2, AC-4 | Sign in, open `/en/onboarding/project`, press Tab from the page start | order: language toggle, Skip Setup, Project name (already focused), Priority, Description, Back, Continue; visible ring on each | notes of the order |
> | AC-5 | On step 1 type in Project name, press the browser Back | Unsaved changes dialog; Stay on Page keeps the values; Discard Changes leaves | notes + screenshot of the dialog |
> | AC-2 | Open step 1 at 320 px width, then at 359 px | no horizontal scroll, actions stacked; logo shows the mark only below 360 px | screenshots at 320 and 359 px |

### docs/stories/epic-06/US-06-14-web/tests.md

#### US-06-14-web — AC 3, 4; 6

> | 3, 4 | Sign in as a new user; Welcome → Create First Project, save a Project; on step 2 press the browser's Back; change Name, Save and Continue; press browser Back again; change Name once more and Save and Continue | Back shows "Review your first project" with the saved values (also after a reload); after the save, Back shows the new Name; the next save has no conflict Banner | screen recording or screenshots of the three Back states |
> | 6 | On step 2 press Tab from Goal name to the end; repeat on the reopened step 1 at 320 px | order fields, Back, Continue (Save and Continue); no horizontal scroll | screenshots at 320 px, order noted |

### docs/stories/epic-06/US-06-15-web/tests.md

#### US-06-15-web — AC 2; 4; 1, 5

> | AC-2 | Fresh Workspace: finish steps 1–3 with a number, press Confirm and Finish, on the Dashboard press the browser Back | Lands on step 2 "Review your first goal" with the saved Goal, never on step 3 | Screenshot of the page and its URL after Back |
> | AC-4 | On step 3 enter a number, press the browser Back; repeat with a tab close or reload | Unsaved Changes dialog (Back) / the browser's leave confirmation (close, reload); Stay on Page keeps the number | Screenshot of each prompt |
> | AC-1, AC-5 | Open step 3 and reopened step 2 at a 320 px viewport (en and uk) | No horizontal page scroll; the plan row stacks | Screenshot of each step at 320 px |

### docs/stories/epic-06/US-06-26-web/tests.md

#### US-06-26-web — AC 1

> | AC-1 | Open Weekly Plan > Create (or Edit) with at least seven active Goals. Set the viewport to 320 px wide. Do it once in `en` and once in `uk`. Add six or more Goals. Reach "Add a goal" with Tab only and add one more with the keyboard. | No horizontal page scroll with more than five rows. The Select is reached and used by keyboard after the fifth Goal. | One screenshot per locale at 320 px; the keyboard steps taken. |

## Existing code

| What | Where | Use |
| --- | --- | --- |
| OF-2: Delta's Archive dialog open with its lines, then Offline, Archive Project; Offline: Restore Goal from a CL row (P-9), Log out; Online. No server mode named | `docs/runbooks/keyboard-verification.md` §5 OF | restate (AC-1) |
| OF-4: Offline, focus the window; "a full page load may happen … record apart, no defect" | same | text is now wrong (Q1) |
| Other places a pass touches: header l. 3 (rule list), l. 5 (story clause); §1 scope paragraph; §4 "Offline" bullet; Re-run tables (§5 end); Deferred rows table; §6 paragraph per pass | same | as US-05-12-ops and US-06-16-ops did |
| S-1 starts `pnpm dev` over HTTPS; SR-1 is the only `next start` row, with a placeholder `APP_ORIGIN` | runbook §2, §5 SR | OF-2 needs its own `next start` step (R3) |
| P-9: G-Archived, badge "Goal archived", in week W2; state-changing rows restore it | runbook §3 | data of the row; a failed Restore leaves it archived |
| Last result: 2026-12-21, build `881c645`, dev mode, Chrome 158.0.8127.108, Firefox 161.0.1. Archive Project `met` (Alpha used); Restore Goal and Log out `not met`; OF-4 "nothing happens" (Chrome) | `docs/stories/epic-06/US-06-16-ops/implementation.md` | results the other rows keep; the `not met` to close |
| Fix (`7fb603e`): offline holds the re-read's `router.refresh()`; the `online` re-read runs again | `apps/web/src/components/layout/page-reread-listener/use-page-reread.ts` | read only |
| Playwright checks B1 to B3: Restore, Log out, reconnect; dev only, no Archive Project | `apps/web/e2e/offline-actions.browser-spec.ts` | what the pass need not prove again |
| Texts: toast "Something went wrong. Please try again."; dialog "Couldn't archive the project. Try again." | `en.json` l. 789, 359 | expected texts |
| Dependency contract | `docs/stories/epic-00/US-00-37-web/spec.md` → AC-1 to AC-4, AC-6, M1 | read whole by later stages |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which deferred rows does this pass run? | M1 only. The other 19 files' rows map to runbook rows run by US-06-16-ops and keep those results; US-00-36-web AC-4 is OF-2 itself | runbook → Deferred rows; epic review → Deferred |
| R2 | Does US-06-28-web defer a check? | No: its `tests.md` has no such section, so that clause of AC-1 adds no row | US-06-28-web `tests.md` |
| R3 | How does `next start` run signed in? | Precedent: `next start -p 3100` over HTTP with `APP_ORIGIN=http://localhost:3100`, worked in Chromium and Firefox. `APP_ORIGIN` must equal the opened origin (same-origin check on BFF writes), so SR-1's placeholder does not fit. Build first, from `40e11f8` or later, so that the fix (`7fb603e`) is in it. The api must run too | US-00-37-web spec → Cause; `lib/auth/same-origin.ts` |
| R4 | How many runs? | Four: Chrome and Firefox, each under `next dev` and `next start`. Safari `n/a` | M1; AC-1, AC-2; runbook §4 Offline |
| R5 | Is Archive Project included, though M1 omits it? | Yes, AC-2 names it. The dialog is opened and its lines loaded before Offline (without them it cannot be confirmed, D45). An open dialog holds the re-read (D-05-19), so close it before counting requests after Online | story AC-2; D-05-19 |
| R6 | What counts as a failure after Online? | A document request, or a `POST`/`PUT`/`PATCH`/`DELETE`. `GET`s are allowed. Under `next dev`, `POST /__nextjs_*` is the dev overlay, not an app write | US-00-37-web spec AC-3, Open points |
| R7 | How is "one `?_rsc=` `GET` of the page" read? | Only the page's own path. Link prefetches under `next start` also carry `_rsc` (header `next-router-prefetch`) and do not count. Read it before clicking back into the page: that `focus` may start a second, legitimate re-read | US-00-37-web review F3; D-05-18 |
| R8 | Evidence? | Words, per browser, mode and action: the message, page kept, Network rows, second try, Goal and session after Online. No screenshot, cookie, header value or hostname. A bare "met" is not evidence | `infra/AGENTS.md` → Recorded pass; runbook §1; NFR-004 |
| R9 | Who runs it, and when? | The owner, asked at IMPLEMENTATION by `NEEDS_HUMAN` with the observations listed up front | `stage-contract.md` → Manual checks |
| R10 | A defect found? | `not met` with its layer, then a story by backlog amend; not fixed here | AC-4; `infra/AGENTS.md` |

## Questions for the human

### Q1 [acceptance] — blocking

- **Question:** Is OF-4 (offline, focus the window, no action) restated to "no page load" and re-run
  with OF-2?
- **Why it matters:** the sources disagree. Story AC-3 says every row but OF-2 keeps its result, but
  M1 expects OF-4 to show no page load, AC-1 makes every deferred check a row, and
  `infra/AGENTS.md` re-runs every row a fix changed. The runbook still accepts a page load there.
- **Recommended:** yes. Restate OF-4, make a page load `not met`, run it in the same four runs (it is
  the first step of OF-2: Offline, click back into the page), and change AC-3 to "every row but OF-2
  and OF-4".

### Q2 [verification] — non-blocking

- **Question:** Do the other rows that pass through the changed listener keep their results: OF-1 and
  OF-3 here, RR-5 and RR-7 (offline, then online) in `cross-tab-reread-verification.md`?
- **Why it matters:** the fix changed when the re-read refreshes offline and on `online`. All four
  rows were `met` before it, in dev mode, and their expected texts do not change.
- **Recommended:** keep them, named in the kept results. B3 and the after-Online step of OF-2 already
  show the reconnect. The cost: RR-5 is not seen again in a real browser; re-running it in Chrome and
  Firefox is the cautious alternative.

## Needs an ADR

None.

## Drift

- Story AC-3 vs M1 and `infra/AGENTS.md` on OF-4 (Q1).
- US-00-36-web's "Pre-existing" row allows a page load on an offline focus; US-00-37-web AC-4
  (D-06-40) supersedes it.
- The US-00-36-web and US-00-37-web rows ask for the Network panel or screenshots; the runbook's
  words-only rule wins (R8).
