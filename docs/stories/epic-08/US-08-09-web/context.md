---
artifact_type: context
story: US-08-09-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T21:39:43Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-09-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: 3393836bc632 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 4afe1fd7b286 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-09-web — Context

## Story in one line

The page of a pending week gets Finalize Week with a confirmation dialog; once the server confirms,
the same page is the finalized week: a banner with the time, the answers as text, nothing to edit.

Not in this story: the page states after a refusal or a server error, Retry Finalization and the
offline case (US-08-10-web); the Dashboard and Weekly Focus links (US-08-11-web, US-08-12-web); keeping
the review as it was (US-08-10-api, delivered).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-043

> - **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.

#### BR-028

> - **Rule:** Only weeks whose calendar end has passed; all past weeks from the user's first week of use; any order; never automatic; pending weeks never block current work.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-031

> - **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-003

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006, NFR-007

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D08–D12, D20, D24, D27, D28

> | D08 | All three reflection answers are optional; finalization is allowed with blank answers. |

> | D09 | Finalization requires a confirmation dialog explaining what will be locked. |

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |

> | D11 | A week without a confirmed Weekly Plan can still be finalized; show **No Confirmed Plan**. |

> | D12 | A week without Contributions can still be finalized; show **No Actual Data**. |

> | D20 | Finalize is blocked while draft changes remain unsaved. |

> | D24 | A failed finalization leaves the week Pending and preserves its saved Draft; allow retry. |

> | D27 | Finalized weeks cannot be reopened in the MVP. |

> | D28 | Past weeks may be finalized in any order; no prerequisite to finalize older pending weeks first. |

#### §6

> - **Finalize Week is disabled** while autosave is pending or unsaved changes exist, including after a failed save.

> - Finalization is allowed with all answers blank, provided there are no unsaved changes.

> - Once finalized, all three answers are read-only.

#### §7.1

> The UI must have successfully saved the current Draft, and the user must review a confirmation dialog enumerating the records that become locked:

> - Contributions for that week;

> - historical Progress Events / weekly Progress history as governed by EPIC-05;

> - Original and Current Weekly Plan versions;

> - Reflection answers.

> A missing confirmed Weekly Plan or missing Contributions is **not** a blocker.

#### §7.2

> - If any relevant data changed since the user confirmed, **do not finalize**. Present refreshed review data and require another explicit confirmation.

> - On a definitive transaction failure, leave the week Pending and preserve the Draft. On an ambiguous network failure, retry safely and resolve authoritative server status rather than assuming failure or success.

> - Show the week as **Finalized** only after the server confirms finalization. The confirmation is the page state itself — the Finalized status and the read-only review (Screens 11, 12) — not a toast or any other success notification (BRD FR-049).

> - Finalized weeks cannot be reopened in MVP; all relevant historical records and answers remain read-only.

#### WR-09, WR-10, WR-11, WR-13, WR-14

> | WR-09 | Finalize Week | Confirm locking, revalidate, atomically finalize, show the Finalized page state (no notification, BRD FR-049). |

> | WR-10 | Finalize Without Plan | Show No Confirmed Plan; still permit finalization. |

> | WR-11 | Finalize Without Activity | Show No Actual Data; still permit finalization. |

> | WR-13 | View Finalized Reflection | Display historical metrics and answers in read-only mode. |

> | WR-14 | Finalize Weeks Out of Order | Select and finalize any eligible pending past week. |

#### Acceptance criteria

> | WR-AC-03 | The current week cannot be finalized. |

> | WR-AC-26 | Finalization is unavailable while Draft changes are unsaved or being saved. |

> | WR-AC-27 | Finalize Week opens a confirmation dialog. |

> | WR-AC-28 | The dialog identifies historical records and answers that become immutable. |

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-35 | Reopen Week is not supported in MVP. |

> | WR-AC-36 | Past weeks can be finalized in any order. |

> | WR-AC-37 | Finalization is allowed without a confirmed Weekly Plan. |

> | WR-AC-38 | Finalization is allowed without Contributions. |

> | WR-AC-50 | A successful finalization shows no toast or other notification: the page shows the week as Finalized and read-only (BRD FR-049). |

> | WR-AC-53 | Archive, Restore and Edit of a Project, and Archive, Restore, Complete and Reopen of a Goal, leave a finalized Reflection, its answers and the finalized week's review unchanged (EPIC-02 PRJ-AC-028, 034, 041; EPIC-03 GOAL-AC-36; D-02-04, D-03-05). |

#### Screens 09–12

> | 09 | `/reflection?week=2026-11-02` | Weekly Reflection | Ready to Finalize; Draft saved, confirmation required. |

> | 10 | `/reflection?week=2026-11-02` | Weekly Reflection | Finalize Confirmation Dialog; list locked data; revalidate server-side. |

> | 11 | `/reflection?week=2026-11-02` | Weekly Reflection | Finalized — Success; show only after confirmed server commit. The success is the page state itself (status Finalized, read-only), not a toast or notification (BRD FR-049). |

> | 12 | `/reflection?week=2026-11-02` | Weekly Reflection | Finalized — Read-only; no Reopen. |

#### §10.1

> - A Finalized status must always be server-confirmed; do not optimistically display permanent success. A success shows no notification (BRD FR-049): the Finalized page state is the confirmation.

> - A finalization conflict and a Draft revision conflict are separate error classes with separate recovery paths.

#### §12

> - Preserve accessibility: keyboard-operable confirmation dialog, error/status announcements, visible disabled states, and clear focus management.

> the web never retries it automatically and re-reads the week status after an unclear failure before offering **Retry Finalization** (§7.2, §7.3).

#### Mobile gate

> Reflection (review, answers, Finalize) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
>    pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-02

> It keeps them. WR-AC-53 leaves the finalized week's review unchanged by Edit, Archive and Restore of a Project and by Archive, Restore, Complete and Reopen of a Goal;

> A pending week is read live.

#### D-08-03

> The status of the week is in neither. The Dashboard shows the new status without the notice.

#### D-08-04

> US-00-41-api adds a command that moves an account's data back by whole weeks, on a local database only, never as an endpoint and never in the production build. `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
>   checked against covers all of it, whichever read brought it: the attention of both plan versions,
>   the Goals' progress, the time by Goal and day, the answers and the status of the week. Whether a
>   new name or state of a Goal or Project counts too is left to the CLARIFICATION of US-08-09-api:
>   epic D32 does not name it, and D-08-02 keeps it for good. US-08-09-api settles which response
>   carries it and in what form; US-08-02-api to US-08-04-api and US-08-06-api leave room for it.

#### D-08-14

> - **Decision:** The three answers of a past week and their `version` are read by
>   `GET /reflections/weeks/{week}/answers`; the review read `GET /reflections/weeks/{week}`
>   (D-08-11) does not carry them. A week with no saved draft answers `200` with three empty answers
>   and `version: 0`, the value the first save sends. A reload after a conflict reads the answers
>   only; what a confirmation covers (D-08-05) takes the draft `version` from this read.

#### D-08-15

> - **Decision:** The answers of a past week are one row per Workspace and week, written by
>   US-08-06-api. The finalization does not copy them: the same row is the finalized Reflection's
>   answers, read-only because its week is finalized (`WeekLock.assertOpen`). The state of the week
>   is held by `weeks` only. US-08-08-api adds no second table of answers and settles how the
>   finalization reads this row through the `reflections` contract (ADR-014).

#### D-08-16

> - **Decision:** In the finalization transaction `reflections` writes nothing. The saved answers row,
>   untouched, is the stored Reflection once its week is finalized (D-08-15). A week with no answers
>   row gets none: its answers read keeps giving three empty answers at `version: 0` (D-08-14). The
>   one write of US-08-08-api is the mark on the week row; "stores the Reflection" (epic D21, ADR-014)
>   means this.

#### D-08-17

> - **Decision:** The finalization compares the confirmation with the review as the page shows it, not
>   with every change of the records behind it: a change the review does not show (a Contribution's
>   note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
>   of the answers counts, through their `version`. A new name or state (completed, archived) of a
>   Goal or Project in the review, made after the user read it, counts as a change and refuses the
>   finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
>   states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.

#### D-08-18

> "`reflections` writes nothing" in D-08-16 means nothing to the answers.

> The review of a finalized week reads only those kept values: a Goal of it without them is a broken invariant and answers `500 internal_error`, never the live name. Such a week exists only in local data finalized before US-08-10-api or by SQL; tests seed kept values or finalize through the application,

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

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
>   (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
>   a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
>   not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
>   and remounts with the fresh values. Without the hold, Edit forms lose typed input
>   (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
>   data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
>   error block as today, since the rows are known to be out of date. A failed background re-read
>   shows no toast (FR-049).

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — One name

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
>   EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
>   when none exists), EPIC-08 `revision` is the draft's `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### 4. State transitions

> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
>   it carries is out of date; on a week that is still open, a stale confirmation is refused as
>   EPIC-08 describes (D32).

#### 6. Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
>   affected.

> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
>   open with the entered values and shows the error; the queries of the affected resource are
>   invalidated so the user sees the authoritative state; the user repeats the action. The repeat
>   is safe by rules 1–5.
>   _Noted (owner, 2026-12-22; US-02-04-web):_ as delivered, an edit form keeps its input and does
>   not re-read its resource after a timeout or `5xx`; list queries are still invalidated when the
>   mutation settles (web-patterns §7).

> - The submit guard (web-patterns, forms; PRJ-AC-008) still prevents a double click; it is a
>   convenience, not the protection.

### docs/adr/ADR-020-locale-aware-formatting.md

#### Decision — Instants

> - **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
>   timezone that comes from the server with the data — the timezone of the week or of the account
>   (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
>   without a timezone from the server is a contract gap, not a reason to guess. _(detail)_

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

### docs/design/README.md

#### HTML mockups — precedence

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
>   component choice, spacing and copy where those documents are silent. A note marked
>   **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Actions

> One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Dialogs

> The focus stays inside an open dialog and the page behind it is inert (the Radix modal behaviour; no `inert` attribute, D-03-08). A confirmation opens with the focus on Cancel. On close the focus returns to the control that opened the dialog, or to the page title when the action removed that control;

#### Foundations — Messages

> A failure of a confirmation is shown inside its dialog. A banner reports a lasting state of the page and may carry one link under its text;

#### EPIC-08

> - **The title of a week page is the week**, with the status badge **Pending Reflection**
>   (`badge-warning`, hourglass) or **Finalized** (`badge-neutral`, lock) and a back link to the
>   overview. There is no "Ready to Finalize" status.

> - **Finalize Week** is the one primary action, in a row under the answers, with a line that
>   says what it locks or why it is disabled. The confirm button of the dialog is primary, not
>   destructive.

> - **Finalized** answers are text, not fields; a blank one reads "No answer". The banner gives
>   the time of finalization. Screens 11 and 12 are one page state (BRD FR-049).

> - **Finalization conflict and server error** are shown on the page, not in the dialog (an
>   exception to Foundations → Messages): a banner above the refreshed review; after a server
>   error the primary action reads **Retry Finalization** and opens no second dialog.


## Existing code

Paths are under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.
The api contract is `US-08-09-api/spec.md` (Endpoints, Request DTO, Errors): `POST
/api/v1/reflections/weeks/{week}/finalize` with `reviewVersion` and `answersVersion`; `200` with the week
(`status`, `finalizedAt`, `timeZone`), `409 week_review_changed`. No shared vectors. `packages/api-client`
already has the types.

| What | Where | Use |
| --- | --- | --- |
| `WeekReviewGate`, `requireWeekReview` | `RV/week-review-gate.tsx`, `FR/utils/` | reads the review; badge and subtitle of both statuses are delivered |
| `getWeekReview`, `WeekReview` | `lib/api/get-week-review.ts` | **drops `reviewVersion`, `finalizedAt` and `timeZone`**: all three are needed |
| `YourReflection` → `ReflectionAnswers`, `useYourReflection` | `RV/`, `FR/hooks/` | the answers of one opening, keyed by `useOpening` |
| `AutosaveStatus`, `AutosaveSnapshot.answers.version` | `FR/types.ts` | the save state that disables Finalize; the `answersVersion` |
| `useWeekAnswers` | `FR/hooks/use-week-answers.ts` | reads the answers, only for `pending` today; the api answers a finalized week too |
| `answers/route.ts`, `lib/api/save-week-answers.ts`, `FR/server.ts` | `app/api/reflections/weeks/[week]/` | the model of the new BFF `POST` and its adapter (`withSameOrigin`, `sessionFailureResponse`, rebuilt body) |
| `ConfirmDialog` (`isBusy`, `onCloseAutoFocus`), `Button` (`keepFocus`, `isLoading`), `Banner` | `components/ui/` | the dialog, its busy confirm, the banners |
| `CompleteGoalDialog`, `useGoalState` | `features/goals/` | the model: a confirmation of a state change on a server-read page, busy until the re-read ends, then closed to the page title |
| `useRefreshTransition`, `focusPageTitle`, `focusTitleWhenGone` | `hooks/`, `lib/utils/`, `FR/utils/` | the page's own refresh; the focus on the title |
| `formatDateTime`, `formatCalendarRange` | `features/i18n` | the time of finalization, as in `reflection-overview/week-table.tsx`; the week in the dialog |
| `.hint-line`, `.line-icon`, `.consequence-list`, `.readonly-field` | `styles/components.css` | the classes the mockup uses |
| `renderReflection`, `weekReview()` | `test/your-reflection-harness.tsx`, `test/fixtures/week-review.ts` | component tests |
| `pastWeekData`, `moveBackWeeks`, `raiseConflict` | `apps/web/e2e/` | browser checks |

Traps for `SPECIFICATION` and `PLANNING`:

- **Both versions are fixed when the dialog opens.** An open dialog holds `router.refresh()` but not
  TanStack queries: a re-read of the answers can raise their `version` under the dialog, and the user
  would confirm answers never seen. A refresh already running can bring a new `reviewVersion` too.
- **After a refusal the page may never re-read by itself.** A new mutation resets the revision baseline
  (`use-page-reread.ts`), so the next poll adopts the change of the other tab without a re-read, and
  every new confirmation is refused with the same stale `reviewVersion`. The story re-reads the review
  and the answers itself, but not while offline (§13).
- **Who owns what.** The save state and the answers' `version` live inside `ReflectionAnswers`; the
  Finalize row is a card of its own under it. The dialog's owner has to outlive the row, which goes when
  the refreshed page says Finalized, or the focus on the title is lost.
- **The page left while finalizing** (browser Back): Activity keeps it. `useGoalState` drops the outcome
  of an earlier visit and comes back closed and idle; the week can be finalized by then.
- **`isShown`** hides Your Reflection on a finalized week unless it holds unsaved or locked text (Q3).
- **Cached reads that carry the status:** the overview (`['reflections', 'list']`) and the Contributions
  (`weekFinalized`, `CONTRIBUTIONS_QUERY_KEY`). `reportDashboardSave()` is not called (D-08-03).
- **Existing tests this story makes wrong:** `RV/week-review-gate.spec.tsx`, "is not on a finalized week,
  and leaves a week re-read as finalized (AC-7)"; `RV/your-reflection-saving.spec.tsx`, "keeps unsaved text
  when the review says finalized, until it is saved (AC-7)" (its last line: no section);
  the `toStrictEqual` cases of `lib/api/get-week-review.spec.ts`. With a new title in Q3 also the cases that
  read `finalizedBanner.title`: both `your-reflection-*.spec.tsx` and `e2e/no-horizontal-scroll.browser-spec.ts`.
- **Browser checks finalize through the page or the BFF**, never by SQL (D-08-18).
- No answer text in a log, an error or a URL (NFR-004).

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | How does the current week stay out (WR-AC-03)? | It has no page here: the URL shows the overview | `requireWeekReview`; story Notes |
| R2 | What does the page send? | The `reviewVersion` of the review shown and the `version` of the answers shown, `0` when none were saved | `US-08-09-api/spec.md`; D-08-14 |
| R3 | In which timezone is the time of finalization? | The week's own, given by the review read | ADR-020; `week-table.tsx` |
| R4 | Does the list of the dialog change without a plan or time? | No, always the same four items | mockup `LOCKED`; epic §7.1 |
| R5 | What does the dialog look like while finalizing? | Confirm keeps its label with a spinner, Cancel is disabled, Esc and a click outside do nothing, "Finalizing…" is a visually hidden status | mockup `finalizeDialog`; `ConfirmDialog` |
| R6 | Where does the focus go on Cancel or Esc? | Back to Finalize Week; a click outside cancels too | NFR-005; mockup, state 10 |
| R7 | How is Finalize Week disabled? | `aria-disabled` and `aria-describedby` the line beside it, so it can be reached and read | mockup `finalizeRow`; §9a |
| R8 | Where does the finalized banner stand? | Tone `info`, under the header, above the summary cards | mockup `weekPage` |
| R9 | What do the answers of a finalized week look like? | The same card and title without the save status and the "Every answer is optional…" line; each question a heading, its text with its line breaks | mockup `reflection` |
| R10 | The week was finalized already (another tab)? | The api answers `200` with the first time: a success for the page | ADR-016 §4 |
| R11 | Does the overview show the new status? | Yes, from the api's `status` when it is read again | story Notes; `week-table.tsx` |

Texts the mockup gives (existing keys: `focus.page.finalizedBanner.title`, `common.finalized`, both
subtitles):

| Element | `en` | `uk` |
| --- | --- | --- |
| Button, confirm | Finalize Week | Фіналізувати тиждень |
| Name of the row | Finalization | Фіналізація |
| Line, ready | Finalizing locks this week for good: its contributions, progress updates, plan versions and your answers. It cannot be undone. | Фіналізація блокує цей тиждень назавжди: його внески, оновлення прогресу, версії плану та ваші відповіді. Її не можна скасувати. |
| Line, waiting or saving | Finalize Week is available when your answers are saved. | Фіналізувати тиждень можна, коли відповіді збережено. |
| Line, failed | Your last change is not saved. Retry the save to finalize the week. | Вашу останню зміну не збережено. Повторіть збереження, щоб фіналізувати тиждень. |
| Line, conflict | Load the latest answers to finalize the week. | Завантажте останні відповіді, щоб фіналізувати тиждень. |
| Dialog title | Finalize this week? | Фіналізувати цей тиждень? |
| Dialog text | The week of {week} will be locked for good. A finalized week cannot be reopened. | Тиждень {week} буде заблоковано назавжди. Фіналізований тиждень не можна відкрити знову. |
| List heading | These can no longer be changed: | Це більше не можна буде змінити: |
| List | The contributions of this week · The progress updates of this week · The weekly plan and its versions · Your reflection answers | Внески цього тижня · Оновлення прогресу цього тижня · Тижневий план і його версії · Ваші відповіді рефлексії |
| Cancel; status | Cancel; Finalizing… | Скасувати; Фіналізація… |
| Banner title | This week is finalized | Цей тиждень фіналізовано |
| Banner text | Finalized on {time}. Its contributions, progress updates, plan versions and answers are read-only. | Фіналізовано {time}. Його внески, оновлення прогресу, версії плану та відповіді доступні лише для перегляду. |
| Blank answer | No answer. | Без відповіді. |

## Questions for the human

### Q1 [states] — blocking

- **Question:** What does Finalize Week show while the answers are still being read, when they could not be
  read, and when a re-read of the review failed?
- **Why it matters:** Then the page has no version of the answers or of the review to confirm. AC-1 and the
  mockup give a reason only for an unsaved, saving, failed or conflicting answer.
- **Recommended:** Answers being read or not read: the button is disabled with the line "Finalize Week is
  available when your answers are loaded." / «Фіналізувати тиждень можна, коли відповіді завантажено.»
  Review not read: no Finalize row, because the page shows no review to confirm.

### Q2 [states] — blocking

- **Question:** Until US-08-10-web, what does the dialog say when the finalization is refused or fails, and
  what can the user do then?
- **Why it matters:** The Notes only say that the dialog reports the failure. After `409
  week_review_changed` the same confirmation can never succeed, and BR-029 asks for a new review first.
- **Recommended:** One error banner in the dialog for every failure: "The week could not be finalized" with
  "Close this dialog, check the week and your answers, and finalize it again." / «Не вдалося фіналізувати
  тиждень», «Закрийте це вікно, перевірте тиждень і свої відповіді та фіналізуйте ще раз.» Only Cancel
  stays. Before it speaks, the dialog stays busy while the review and the answers are read again: a week
  that turns out finalized (a lost answer) closes the dialog and is shown. Offline nothing is read again
  and the banner comes at once.

### Q3 [states] — blocking

- **Question:** The week is finalized elsewhere while this page holds text that was not saved. AC-4 says that
  the answers of a finalized week are text. Which text is shown?
- **Why it matters:** US-08-06-web and US-08-07-web keep the typed text in read-only fields so that it can be
  copied. The stored answers would replace it. With the new page banner, "This week is finalized" would
  also stand twice.
- **Recommended:** The typed text stays as delivered until the page is left; the week opened again shows the
  stored answers as text. The banner in the section gets the title "Your last change was not saved" /
  «Вашу останню зміну не збережено» and the text "The week was finalized in another tab or on another
  device. You can still copy your text from here." / «Тиждень фіналізовано в іншій вкладці або на іншому
  пристрої. Текст звідси ще можна скопіювати.»

### Q4 [states]

- **Question:** The server has finalized the week, but the page cannot be read again. What is shown?
- **Why it matters:** AC-3 ends with the finalized page, which needs that read. An error in the dialog would
  say that a finalized week is not finalized.
- **Recommended:** The dialog stays busy until the re-read ends. If it fails, the dialog closes and the page
  shows its load error with Try again, as for any failed read of a week; the focus is on the title.

### Q5 [copy]

- **Question:** Does an answer of only spaces or empty lines count as blank?
- **Why it matters:** Answers are stored exactly as typed, so such an answer would show an empty box.
- **Recommended:** Yes: it reads "No answer.". The stored text does not change.

## Needs an ADR

None.

## Drift

- Design README → EPIC-08 writes "No answer"; the story and the mockup write "No answer." The text with the
  full stop is used.
- README → EPIC-08 and the mockup show a refused or failed finalization on the page. The story's Notes keep
  it in the dialog until US-08-10-web (Q2).

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/10-reflection-finalize.html`: Finalize Confirmation
  Dialog, Finalizing…, Finalized — Read-only, Finalized — no plan, blank answers. Its Conflict and Server
  Error states belong to US-08-10-web.
- `02-reflection-week.html` in the same folder: Ready to Finalize, No Confirmed Plan / No Actual Data, No
  Weekly Plan, and the Finalize row under Editing answers, Autosave failed and Draft version conflict.
- Render functions in `reflection.js`: `finalizeRow`, `finalizeDialog`, `weekBanner`, `reflection`. Its
  draft conflict text is outdated (US-08-07-web).
