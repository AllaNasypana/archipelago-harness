---
artifact_type: context
story: US-08-01-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-28T21:46:55Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-01-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: infra/AGENTS.md, commit: d1c041a47c54 }
---

# US-08-01-ops — Context

## Story in one line

Add a Reflection group to `docs/runbooks/keyboard-verification.md` (keyboard rows, 320 px rows in `en`
and `uk`, past weeks made with the local move command) and have the owner run it once in real Safari
before EPIC-08 is accepted. Track `manual`; no app code.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

>   - Forms: the Tab order follows the visual order; Enter follows FR-051. Exception (D-06-41): in a Weekly Focus plan form row stacked below 400 px the Tab order stays handle, Planned Attention, Remove, as at every other width.

>   - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

>   - Tables: a data table is a semantic table with a name, column headers and a row header (the name of the row's item); its links and actions are reached with Tab. Cells are not navigated with arrow keys.

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### BR-013, BR-014, BR-015

> - **Rule:** Not in the future; defaults to Today in the timezone of the current week (the profile timezone, except after a timezone change, which applies from the next week — BR-018); "not in the future" is judged by the same Today; week membership uses that week's fixed timezone.

> - **Rule:** Current Goal Active (not Completed, not Archived) and current Project Active; target week unfinalized; for dates on/after Goal creation the Goal must have been Active and not archived during part of that date; for dates before Goal creation the historical check is waived (approved exception).

> - **Rule:** No create/edit/delete in a finalized week; cross-week date change requires both weeks unfinalized, else the whole update is rejected atomically. Restoring an entity never unlocks a finalized Contribution.

#### BR-017, BR-020

> - **Rule:** Exactly one immutable event per successful change with previous %, new %, server timestamp, optional note ≤500. Events cannot be edited, deleted or backdated (no Effective Date); Contributions never create events; corrections append a new event. Event week = week containing its server timestamp.

> - **Rule:** Plans only for current and future weeks; past weeks read-only even if not finalized; no retrospective Original Plan. First Confirm = Original v1 = Current v1; each substantive Save Changes = new immutable version (unchanged save disabled). Stale concurrent saves rejected.

#### BR-028, BR-029

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-031

> - **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.

#### FR-039

> - **Acceptance criteria:** Given the user saved a Contribution, a plan or progress, when they return to the Dashboard in the same tab and what it shows for the selected week differs from what it showed before the save, then a transient "Updated" notice appears and dismisses itself after a few seconds; the first open, a reload and a save made in another tab never show it (D56, D75).

#### FR-040

> - **Acceptance criteria:** `/reflection` lists past weeks with Pending/Finalized; `?week=YYYY-MM-DD` opens a week; Dashboard "Review Week" preserves week context.

>   - Given past weeks exist, then the overview lists all of them newest first, each with Pending Reflection or Finalized, and loads more as the other lists do (ADR-013) (D62).

#### FR-041

>   - Given a past week with recorded time, then Weekly Attention names every Goal while they are at most 11, and ten and "Other goals" from 12 on, never a Goal of the Current Plan among "Other goals"; its third view, Goal progress, shows Start, End and Change of every Goal of the Current Plan and of every Goal with a Contribution or a Progress Event in the week, and the week page has no Goal Progress table (D77).

#### FR-042, FR-043

> - **Acceptance criteria:** Saving…/Saved/Save Failed + Retry; stale revision rejected with reload option; no Discard Changes action.

> - **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.

#### FR-049

>   - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

>   - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

>   - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### D65

> - **Decision:** D65 — ADR-021 is Accepted (option A, Playwright with Chromium, Firefox, WebKit). A WebKit pass replaces the manual check of each story, and `docs/runbooks/keyboard-verification.md` stays for real Safari once per epic, before the epic is accepted; the checks run locally only, not in CI; the foundation story delivers the tool and one sample check, and only stories started after it write browser checks (delivered pages are not backfilled). Replaces "automated browser tests are considered at EPIC-11" (D39, the decisions of EPIC-03). Affects NFR-005, ADR-021, ADR-001, EPIC-11.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### §5.3

> - **Filter:** a chip per Goal is the legend and switches the Goal on or off in this section only; **Select all** shows every Goal again. The summary, the attention comparison and the Progress Review always count every Goal.

> - **Goal progress** (the third view, BRD D77): a line per Goal from its Start to its End (§5.2) with the Change in pp; a fall is drawn in red and keeps its minus sign. It shows every Goal of §5.2 by name, with no Other goals; the filter does not act on it and is not shown with it.

#### §6, §7.3

> - **Finalize Week is disabled** while autosave is pending or unsaved changes exist, including after a failed save.

> On the finalization server-error screen, present **one primary retry action: `Retry Finalization`**. Do not show a competing `Finalize Week` button alongside it. Retry must be idempotent and revalidate current data; if review data changed, require a fresh confirmation rather than silently committing an outdated confirmation.

#### WR-AC-06, 39, 40

> | WR-AC-06 | Navigation from Dashboard preserves the selected week context. |

> | WR-AC-39 | Contributions belonging to a finalized week cannot be changed. |

> | WR-AC-40 | Historical Progress Events and Weekly Plan versions governed by the finalized week cannot be modified. |

#### WR-AC-21, 24…28, 34

> | WR-AC-21 | Each answer is limited to 2,000 characters including newlines. |

> | WR-AC-24 | UI distinguishes Saving…, Saved, and Save Failed. |

> | WR-AC-25 | Failed autosaves can be retried. |

> | WR-AC-26 | Finalization is unavailable while Draft changes are unsaved or being saved. |

> | WR-AC-27 | Finalize Week opens a confirmation dialog. |

> | WR-AC-28 | The dialog identifies historical records and answers that become immutable. |

> | WR-AC-34 | Finalized Reflection is read-only. |

#### WR-AC-43…45, 49, 50

> | WR-AC-43 | Draft writes require the expected revision; stale writes are rejected with an explicit conflict and an option to reload the latest server Draft. |

> | WR-AC-44 | Finalize confirmation is invalidated by relevant Contributions, Progress/Plan state, Draft revision, or week-status changes. |

> | WR-AC-45 | After a finalization conflict, refreshed data must be reviewed and the user must explicitly reconfirm before a new finalization attempt. |

> | WR-AC-49 | The overview lists all past weeks from the first week of use, newest first, each with Pending Reflection or Finalized, and loads more by ADR-013 (BRD D62). |

> | WR-AC-50 | A successful finalization shows no toast or other notification: the page shows the week as Finalized and read-only (BRD FR-049). |

#### WR-AC-55…58

> | WR-AC-55 | By day shows one stacked bar per day of the week with a segment per Goal; the sum of a day's segments is the time of the Contributions dated that day, and the sum of all days is the Tracked Time of the week. The times of a day by Goal and their total can be read with the pointer and with the keyboard. |

> | WR-AC-56 | By goal shows the same minutes as a grid of Goals and days, each cell with its number; a day without time reads "–". |

> | WR-AC-57 | Switching a Goal off removes it from both views and changes nothing else on the page; the other Goals keep their colours; Select all shows every Goal again. Up to 11 Goals each has its own entry; from 12 on, ten have and the others are shown together as Other goals, never a Goal of the Current Plan among them (BRD D77). |

> | WR-AC-58 | Goal progress, the third view of Weekly Attention, shows for every Goal of the Progress Review its Start, End and Change (WR-AC-11…16) as a line from Start to End; a fall is red and keeps its minus sign; every Goal is named, the filter does not act on this view, and the week page has no Goal Progress table (BRD D77). |

#### Mobile gate

> Responsive web, no native app. Reflection (review, answers, Finalize) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px. Desktop mockups stay the visual reference; no separate mobile mockups are required.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 3

> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/stories/epic-08/decisions.md

#### D-08-01, item 4

>   4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>      pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-03

> - **Decision:** No, as delivered. FR-039 ties the notice to a saved Contribution, plan or progress,
>   and D75 lists the data whose difference counts: time, plan and attention, each Goal's time in all
>   weeks, progress, name, state and row order. The status of the week is in neither. The Dashboard
>   shows the new status without the notice.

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

#### D-08-17

> - **Decision:** The finalization compares the confirmation with the review as the page shows it, not
>   with every change of the records behind it: a change the review does not show (a Contribution's
>   note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
>   of the answers counts, through their `version`. A new name or state (completed, archived) of a
>   Goal or Project in the review, made after the user read it, counts as a change and refuses the
>   finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
>   states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.

#### D-08-18

> - **Decision:** "`reflections` writes nothing" in D-08-16 means nothing to the answers. In the
>   finalization transaction `reflections` stores, through its contract, the names and states of the
>   Goals and Projects that were compared (D-08-02, D-08-17). The review of a finalized week reads only
>   those kept values: a Goal of it without them is a broken invariant and answers
>   `500 internal_error`, never the live name. Such a week exists only in local data finalized before
>   US-08-10-api or by SQL; tests seed kept values or finalize through the application, and the manual
>   pass finalizes its week on the page (step P-13 of `docs/runbooks/keyboard-verification.md`). The
>   module map rows `reflections` and `week-finalization` are corrected at the acceptance of
>   US-08-10-api.

#### D-08-20

> - **Decision:** When the Finalize Week dialog closes on a refusal or a failure, and after a failed
>   Retry Finalization, the focus goes to the page title, directly above the banner; the page scrolls
>   there and the banner is announced. This is an exception to BRD NFR-005 (the focus returns to the
>   control that opened the dialog) for this one dialog, because the review has to be read again. A
>   dialog that is cancelled returns the focus to Finalize Week as the rule says.

#### D-08-21

> - **Decision:** After a successful sign-in or registration through the form, the next page is opened
>   as a new document, not by a client navigation; the destinations stay (FR-001, FR-034). Nothing the
>   tab kept for the previous account survives it: the two Dashboard stores, and the kept lists and
>   pages. This is how item 2 of D-07-11 is repaired, instead of clearing the two stores. A sign-in is
>   therefore a first open for whoever signs in, the same user after an ended session included: no
>   Updated notice for a save not yet seen on the Dashboard.

#### D-08-22, items 2, 3, 5

>   2. The progress review covers the Goals of the Current Plan and those with a Contribution or a
>      Progress Event in the week (US-08-14-api). It is the third view of Weekly Attention, Goal
>      progress, and the table is removed (US-08-14-web). A week with no recorded time shows neither.

>   3. The filter chips are not shown with Goal progress. The owner asked for the simpler
>      implementation: the chips are built from the Goals with time and from Other goals, and this view
>      has other Goals and no Other goals.

>   5. The manual pass stays US-08-01-ops and now follows US-08-15-web. Besides the rows its AC-1 names it
>      has rows for the Goal progress view, and the weeks of its AC-2 have at least 12 Goals with
>      recorded time, long and repeated names among them, instead of nine: nine no longer make Other
>      goals.

### docs/stories/epic-05/decisions.md

#### D-05-18, D-05-19

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
>   becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
>   `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
>   cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
>   re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
>   server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.
>   **Amends D-03-42** (EPIC-03, not edited here): "except the return/revision re-read done by one
>   listener in the (protected) layout".

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

### docs/design/README.md

#### Foundations — Tables

> - **Tables** (BRD NFR-005, D39). A native `table` with a name (`aria-labelledby` the heading of the
>   page or section that shows it, D-03-08), `th scope="col"` headers and the item's name cell as
>   `th scope="row"`. Links and actions are reached with Tab; cells have no arrow-key navigation
>   and a row is never clickable as a whole. `table`, `tr`, `th` and `td` keep their table
>   `display` (a column is hidden with `hidden sm:table-cell`), or Safari drops the table
>   semantics. The exceptions are the Plan form below 400 px (EPIC-06) and Weekly Attention By
>   goal and Goal progress below 640 px (EPIC-08): their parts change display and each carries
>   its explicit table role.

#### EPIC-08 — corrections of 2026-12-28

>   - Up to 11 Goals each has its own chip and colour; from 12 on, ten have and the rest is one grey
>     "Other goals". The Goals of the Current Plan come first and are never in "Other goals", also
>     when they are more than ten; the places left go to the Goals outside the plan with the most
>     time. The palette therefore needs more than the eight colours above; the story that builds it
>     chooses them and checks them for colour-vision deficiency.

>   - In a chip the name of a Goal stays on one line and is cut with an ellipsis (`truncate`); a
>     name that occurs more than once has the name of its Project under it, in the muted small
>     text, not after it.

>   - In the rows of By goal and Goal progress a name is on one line too, cut with an ellipsis: in By goal as
>     "Goal (Project)" for a repeated name, in Goal progress with the Project under it, cut in the same way.
>     From 1024 px the name in Goal progress has at least 240 px. In the card of a day a name still wraps.

>   - A third view, **Goal progress**, after By day and By goal, replaces the Goal Progress table.
>     One row per Goal: the name (the Project under it for a repeated name) on the left; a track
>     from 0% to 100% with dashed guides at every 25%; a hollow dot at Start and a filled dot at
>     End, joined by a line, each with its percent, one dot when they are equal; the Change in
>     whole pp on the right. A rise is `text-info` with its line in the same blue, 0 pp is muted, a fall
>     is red (`text-destructive`, line and Change) and keeps its minus sign. A legend names the
>     two dots, Start and End. Every Goal of the view is a row; there is no "Other goals", and
>     the chips are not shown with this view. Not drawn in the mockup: the owner's sketch of
>     2026-12-28 is described here.

#### EPIC-08 — overview, answers, finalization

> - **Overview.** A table of Week, Status and the time of finalization; no Pending / Finalized
>   filter and no figures of the week; 25 weeks, then Load more (ADR-013).

> - **Autosave status** stands in the heading of Your Reflection; each field shows its count
>   against 2,000 and stops at the limit. A draft version conflict is a warning banner in the
>   section with **Load the latest answers**; the fields are read-only until then.

> - **Finalize Week** is the one primary action, in a row under the answers, with a line that
>   says what it locks or why it is disabled. The confirm button of the dialog is primary, not
>   destructive.

> - **Finalized** answers are text, not fields; a blank one reads "No answer". The banner gives
>   the time of finalization. Screens 11 and 12 are one page state (BRD FR-049).

> - **Finalization conflict and server error** are shown on the page, not in the dialog (an
>   exception to Foundations → Messages): a banner above the refreshed review; after a server
>   error the primary action reads **Retry Finalization** and opens no second dialog.

## Existing code

RV = `apps/web/src/features/reflections/components/reflection-view/`.

| What | Where | Use |
| --- | --- | --- |
| Runbook: header l. 1–5; §1 scope paragraph per pass, Columns, 28 smoke rows; §2 S-1 to S-5; §3 P-1 to P-28; §4 conventions; §5 groups M to SR, a "Re-run (story)" table per pass, "Deferred rows"; §6 results | `docs/runbooks/keyboard-verification.md` | extend each place as US-07-01-ops did. No Reflection row exists; prefix `RF` is free (`RR`, `RH` are taken) |
| Move command: `pnpm --silent --filter @archipelago/api test-account:move-back <email> <weeks>`, 1 to 52 weeks, no signed-in page open. Refuses an account with a finalized week, or one that would keep a plan in the current or a later week. A second run moves again | `apps/api/README.md` → Past weeks for a local test account | preparation; run by the owner. The email is never recorded |
| Overview: week links, then Load more; 25 rows a page. The focus stays on Load more while pages remain; after the last page it is on the first new week link | `components/reflection-overview/`; `apps/web/e2e/reflection-overview.browser-spec.ts` | expected results |
| Tab stops of a pending week: back link "Weekly Reflection"; By day, By goal, Goal progress; By day: seven days; Select all (a stop also while disabled), chips; then version pills (two versions), Goal links, About rounding; Retry or Load the latest answers when shown; three fields; Finalize Week. By goal has no day stops; Goal progress has none of its own | `apps/web/e2e/{weekly-attention,reflection-week,reflection-answers,reflection-finalize}.browser-spec.ts` | same |
| A day: the focus alone opens nothing; Enter or Space opens and closes its card, Esc closes it, the focus stays; Tab closes it and goes to the next day | `RV/week-day.tsx` | the chart row |
| Autosave: 1 s after typing, or on blur. Saving…, Saved, Save Failed are a `role="status"` line in the heading. After a good Retry or Load the focus is on the heading "Your Reflection" | `RV/save-status.tsx`; `hooks/use-retry-button.ts` | same |
| Dialog: opens on Cancel, loops; Esc or Cancel → Finalize Week; success, refusal or failure → page title | `hooks/use-finalize-week.ts`; US-08-10-web `spec.md` → Focus | same |
| Review Week (Dashboard, previous week, not finalized) after View Plan, before the period pills. "Review and finalize this week" in the Weekly Focus banner, before the tabs. Both go once the week is finalized | `review-week-gate/index.tsx`; `week-banner-gate/index.tsx` | AC-3; DB-21, W-6 |
| "Finalized" badge: on the Contribution row, which has no Edit or Delete, and on the event row of Progress History in Goal Details. The event must be saved in the main week before the move | `contribution-restriction-badge/index.tsx`; `goal-progress-history-table.tsx` | AC-3 |
| Texts | `apps/web/src/features/i18n/messages/{en,uk}.json` → `reflections`, `dashboard.reviewWeek`, `focus.page.pastBanner` | copy the names from there |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which browsers? | Real Safari only: Safari-on runs the new and the changed rows, Safari-default the smoke rows with Option+Tab. Chrome and Firefox are `n/a` | D65; AC-4 |
| R2 | Which checks did the stories defer? | None: no `tests.md` of EPIC-08 has a Deferred manual checks section. Hand-offs in other artifacts: Option+Tab in the dialog (R8); row DB-21 gets Review Week (US-08-11-web `review.md`); a finalized week at 320 px (US-08-02-web, US-08-03-web `spec.md`), which is AC-2; a tall day card at 320 px, scrolled to its end: the day and the total stay whole, no scrollbar over them (US-08-15-web `implementation.md`; AC-6 of its spec); screen reader output of the finalization, not checked (US-08-09-web `review.md`), see Q6 | the files named |
| R3 | Nine Goals or twelve? | At least 12 with recorded time, long and repeated names among them, and rows for Goal progress. `story.md` still says nine and does not name that view: correct AC-1 and AC-2 at the clarification | D-08-22 item 5 |
| R4 | In what order are the data made? | Plan versions and progress while the week is current, then the move, because neither can be made for a past week. Time is added after the move, on any day of the past week. A fall needs a higher progress in an earlier week, so two weeks with data | BR-013, BR-014, BR-017, BR-020; `apps/web/e2e/past-weeks.ts` |
| R5 | How does Load more appear? | More than 25 past weeks: move the new, empty account 25 weeks, make the earlier week, move 1, make the main week, move 1: 27 past weeks | `list-past-weeks.query.dto.ts` (25) |
| R6 | When is the week finalized? | Last: it cannot be undone and the command then refuses the account. Pending rows first, `en` and `uk`, then AC-3, then the finalized rows. The main week is the Dashboard's Previous Week only until the next Monday | BR-029; command |
| R7 | How is a draft conflict made by hand? | Not by a save in tab B alone: an untouched or saved tab A takes the newer answers in place. Tab A: stop only the api, type, Save Failed; start the api; tab B: change an answer, Saved; tab A: Retry → conflict, Load the latest answers. The same steps give the failed-save row. Expected on the way: while the api is down and nothing is unsaved, the return to Safari re-reads the page, so "Couldn't load the week" replaces the review and the Finalize row goes; the fields stay. The browser checks fake the failure and keep the review, so take no Tab stops from them for this state | US-08-06-web `spec.md` → Save states; `RV/week-review-gate.tsx` |
| R8 | What about Option+Tab in the dialog? | In WebKit, Option+Tab from its last button leaves the focus trap (Radix ignores Tab with Alt; every confirmation has it). Plain Tab loops. See Q3 | US-08-09-web `implementation.md`, `review.md` |
| R9 | How is a finalization conflict made? | Tab A: open the dialog. Tab B: add a Contribution in that week. Tab A: confirm. The page re-read is held while the dialog is open | D-05-19; D-08-17; `reflection-finalize.browser-spec.ts` |
| R10 | Can the SQL-finalized weeks of P-13 and P-18 show a review? | No: a Goal without kept values answers 500, which is no defect. Those rows get the page instead of SQL; the old accounts keep their weeks, and nobody opens their review | D-08-18 |
| R11 | How is only the api stopped? | Two terminals, as DB-9: `pnpm --filter @archipelago/api dev` and `pnpm --filter @archipelago/web dev`. A return to the window re-reads the page | runbook DB-9 |
| R12 | Which evidence? | Words, per group and locale: `scrollWidth` / `clientWidth`, what was readable, the stops, where the focus landed, the words VoiceOver spoke. No screenshot is needed; a bare "met" is not evidence | runbook §1, §6 |
| R13 | A name cut with an ellipsis: a defect? | No, in chips and in the rows of By goal and Goal progress. In the card of a day a name wraps | design README, corrections; US-08-15-web AC-4, AC-7 |
| R14 | Does the Dashboard show Updated after the finalization? | No | D-08-03 |
| R15 | Build, person, defects? | `b849a336` or later on `epic/08-weekly-reflection`, dev mode. The owner runs it, asked with `NEEDS_HUMAN` and the observations listed up front. A defect is `not met`, then a web story | AC-4; `stage-contract.md` → Manual checks |

## Questions for the human

### Q1 [environments] — blocking

- **Question:** Which accounts does the pass use?
- **Why it matters:** the preparation rows. The Safari account S of US-07-01-ops may hold a finalized week,
  which the command refuses, and has too few Goals with time.
- **Recommended:** one new account for every Reflection row and AC-3, made as R4 to R6 say. S only for DB-21,
  DB-22 and DB-3: its week Dec 21 – 27, with seven Goals and two plan versions, is the Previous Week until Sunday
  2027-01-03, and is not finalized in this pass. After that date they run on the new account.

### Q2 [verification] — blocking

- **Question:** Which existing rows count as "changed by this epic" (AC-4)?
- **Why it matters:** the size of the pass and which old results stay valid.
- **Recommended:** six, in Safari-on. On S: DB-21 and DB-22 (Review Week in the header; they also close the two
  `not run` parts of US-07-01-ops), DB-3 (About rounding has a new press hook; in Safari-default too, it is a smoke
  row). On the new account: W-6 and W-24, their past weeks only (the banner has a link), and DB-7 (1) (the store behind
  Updated changed) with one new step: save, do not open the Dashboard, Log out, sign in by the form: no Updated line
  (D-08-21; Log out now waits for running saves). CL-9 is covered by AC-3. Not re-run, named in the results: DB-1,
  DB-2, DB-4 to DB-6, DB-8 (components moved, only their "that week" input changed), DB-9 (its retry hook moved), W-4
  (its schema moved), W-22 (the hook of DB-3), M-13 (covered by the new step), OB-1 (the registration in the
  preparation lands on Welcome).

### Q3 [verification] — non-blocking

- **Question:** Which new rows are smoke rows in Safari-default, and how is Option+Tab leaving the dialog judged?
- **Why it matters:** the smoke list (28 now), and a likely `not met` in a shared dialog.
- **Recommended:** four: a week link, a day of the chart, a chip, the Finalize Week dialog. In the dialog plain Tab
  and Option+Tab are recorded apart. If Option+Tab reaches the page behind, it is `not met` (NFR-005 Dialogs)
  and becomes one web story for the shared dialog, as AC-4 says; the owner decides whether the epic waits for it.

### Q4 [scope] — non-blocking

- **Question:** Does the pass also show a failed finalization with Retry Finalization? AC-1 names only the conflicts.
- **Why it matters:** D-08-20 gives its focus and names this story; the browser checks fake the failure.
- **Recommended:** yes, one row. Open the dialog, stop the api, confirm: by the code the page shows its load error
  with the focus on the title. Start the api, Try again: the banner "The week could not be finalized" and Retry
  Finalization. Its good Retry can be the finalization of AC-3.

### Q5 [scope] — non-blocking

- **Question:** Which states of the week page run at 320 px?
- **Why it matters:** AC-2 names a pending and a finalized week; the browser checks already measure the scroll of the
  dialog, both conflicts and the save states.
- **Recommended:** the overview; the pending week in all three views, with a card of a day open, answers at 2,000
  characters and the open dialog; the finalized week in all three views with its answers. Conflicts and failures
  at 1280 px only.

### Q6 [manual] — non-blocking

- **Question:** Is a banner after a refused finalization also heard once in VoiceOver?
- **Why it matters:** D-08-20 says it is announced and no person has heard it. AC-1 asks for two steps only: autosave
  and the chart.
- **Recommended:** yes, one step in the conflict row, as the third VoiceOver step.

## Needs an ADR

None.

## Drift

- `story.md` AC-1, AC-2 vs D-08-22 item 5: the decision is later and names this story, so it wins (R3).
- D-08-04 says "The application cannot make" past weeks; S has real ones by now. The command is still needed (Q1).
- D-08-18 speaks of step P-13 as finalizing on the page; the runbook's P-13 and P-18 still use SQL (R10).
- The epic packet quotes older text of design README → Foundations → Tables and EPIC-08; the quotes above are
  from the README itself.
