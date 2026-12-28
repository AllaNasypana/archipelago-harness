---
artifact_type: context
story: US-08-10-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-28T09:04:19Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-10-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: 6bff9c1ac2a6 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/03-url-dialogs.md, commit: 7a400c55fabc }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 4afe1fd7b286 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-10-web — Context

## Story in one line

A finalization that was refused, failed or got no clear answer is reported on the week page instead of in
the dialog: changed data asks for a new review and confirmation, any other failure offers Retry
Finalization, and nothing is said before the status of the week has been read.

Not in this story: the confirmation, the finalized page and the BFF call (US-08-09-web, delivered); the
refusal itself (US-08-09-api, delivered); the draft version conflict (US-08-07-web).

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-043

> - **Acceptance criteria:** Confirmation lists locked data; success shown only after server commit; on conflict, refreshed review + reconfirmation; on server error only "Retry Finalization"; allowed without plan/activity.

#### BR-029

> - **Rule:** Manual, confirmed, atomic, idempotent, irreversible. Locks the week's Contributions, Progress Events, Original/Current plan versions and Reflection answers. The only exception to immutability is self-service account deletion (FR-046), which removes all of the user's data. Allowed without a plan and/or without Contributions. A change of the data under review — the week's Contributions, its historical Progress or plan state, the Reflection draft revision or the week status — made after the user confirmed and before the finalization is committed invalidates that confirmation and requires re-review (EPIC-08 D32, §7.2, WR-AC-44).

#### BR-031

> - **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006, NFR-007

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D20, D22, D23, D24, D32

> | D20 | Finalize is blocked while draft changes remain unsaved. |

> | D22 | Concurrent Contribution changes invalidate finalization; refresh the review and require a new confirmation. |

> | D23 | Repeated finalization requests are idempotent; no duplicate side effects. |

> | D24 | A failed finalization leaves the week Pending and preserves its saved Draft; allow retry. |

> | D32 | Any relevant change to Contributions, historical Progress/Plan state, Draft revision, or week status invalidates Finalize Confirmation and requires renewed review and confirmation. |

#### §7.2

> - If any relevant data changed since the user confirmed, **do not finalize**. Present refreshed review data and require another explicit confirmation.

> - An idempotent repeat request must not create duplicate finalized records, notifications, or other side effects.

> - On a definitive transaction failure, leave the week Pending and preserve the Draft. On an ambiguous network failure, retry safely and resolve authoritative server status rather than assuming failure or success.

> - Show the week as **Finalized** only after the server confirms finalization. The confirmation is the page state itself — the Finalized status and the read-only review (Screens 11, 12) — not a toast or any other success notification (BRD FR-049).

#### §7.3

> On the finalization server-error screen, present **one primary retry action: `Retry Finalization`**. Do not show a competing `Finalize Week` button alongside it. Retry must be idempotent and revalidate current data; if review data changed, require a fresh confirmation rather than silently committing an outdated confirmation.

#### WR-12, WR-16

> | WR-12 | Handle Concurrent Changes | Invalidate confirmation, refresh review, require reconfirmation. |

> | WR-16 | Handle Finalization Review Conflict | Detect changed review data, cancel prior confirmation, re-review and reconfirm. |

#### Acceptance criteria

> | WR-AC-26 | Finalization is unavailable while Draft changes are unsaved or being saved. |

> | WR-AC-30 | Repeated finalization requests are idempotent. |

> | WR-AC-31 | Concurrent changes affecting review data prevent finalization until re-review. |

> | WR-AC-32 | A failed finalization does not mark the week Finalized. |

> | WR-AC-33 | The saved Draft survives finalization failure. |

> | WR-AC-44 | Finalize confirmation is invalidated by relevant Contributions, Progress/Plan state, Draft revision, or week-status changes. |

> | WR-AC-45 | After a finalization conflict, refreshed data must be reviewed and the user must explicitly reconfirm before a new finalization attempt. |

> | WR-AC-50 | A successful finalization shows no toast or other notification: the page shows the week as Finalized and read-only (BRD FR-049). |

#### Screens 13, 14

> | 13 | `/reflection?week=2026-11-02` | Weekly Reflection | Concurrent Changes Conflict; prior confirmation invalid; review refreshed data and reconfirm. |

> | 14 | `/reflection?week=2026-11-02` | Weekly Reflection | Finalization Server Error; **only `Retry Finalization`**, idempotent and revalidated. |

#### §10.1

> - A Finalized status must always be server-confirmed; do not optimistically display permanent success. A success shows no notification (BRD FR-049): the Finalized page state is the confirmation.

> - A finalization conflict and a Draft revision conflict are separate error classes with separate recovery paths.

#### §12

> - Preserve accessibility: keyboard-operable confirmation dialog, error/status announcements, visible disabled states, and clear focus management.

> Finalization follows ADR-016 §4: a repeat on an already finalized week returns the finalized status with no further effect (D23, WR-AC-30); the web never retries it automatically and re-reads the week status after an unclear failure before offering **Retry Finalization** (§7.2, §7.3).

#### Mobile gate

> Reflection (review, answers, Finalize) must be fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
> pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-02

> A pending week is read live.

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
> by whole weeks, on a local database only, never as an endpoint and never in the production build.
> `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

#### D-08-05

> - **Decision:** The user confirms the week as the page shows it. The version the finalization is
> checked against covers all of it, whichever read brought it: the attention of both plan versions,
> the Goals' progress, the time by Goal and day, the answers and the status of the week.

#### D-08-14

> A reload after a conflict reads the answers
> only; what a confirmation covers (D-08-05) takes the draft `version` from this read.

#### D-08-16

> - **Decision:** In the finalization transaction `reflections` writes nothing. The saved answers row,
> untouched, is the stored Reflection once its week is finalized (D-08-15).

#### D-08-17

> - **Decision:** The finalization compares the confirmation with the review as the page shows it, not
> with every change of the records behind it: a change the review does not show (a Contribution's
> note), changes that cancel out and a change undone before Finalize do not refuse it. Every save
> of the answers counts, through their `version`. A new name or state (completed, archived) of a
> Goal or Project in the review, made after the user read it, counts as a change and refuses the
> finalization until the review is read and confirmed again. US-08-10-api keeps the very names and
> states that were compared; the conflict banner of US-08-10-web mentions Goals and Projects.

#### D-08-18

> tests seed kept values or finalize through the application,

#### D-08-20

> - **Decision:** When the Finalize Week dialog closes on a refusal or a failure, and after a failed
> Retry Finalization, the focus goes to the page title, directly above the banner; the page scrolls
> there and the banner is announced. This is an exception to BRD NFR-005 (the focus returns to the
> control that opened the dialog) for this one dialog, because the review has to be read again. A
> dialog that is cancelled returns the focus to Finalize Week as the rule says.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
> becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
> `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
> cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
> re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
> server-read parts.

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
> (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
> a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
> not held.

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
> data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
> error block as today, since the rows are known to be out of date. A failed background re-read
> shows no toast (FR-049).

### docs/stories/epic-06/decisions.md

#### D-06-40

> - **Decision:** If SPECIFICATION of US-00-37-web finds that the offline page load after Restore
> Goal, Restore Project or Log out comes from the shared page re-read (`use-page-reread.ts`,
> D-05-18, D-05-19) and not from the two hooks, the story may change that listener, only as far
> as its AC-1…AC-3 need. The behaviour of D-05-18 and D-05-19 with a connection is unchanged.
> **Amends D-05-18 / D-05-19** (EPIC-05, not edited here) by whatever offline rule the spec of
> US-00-37-web states.

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — One name

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
> EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
> when none exists), EPIC-08 `revision` is the draft's `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### 4. State transitions

> - A transition whose target state is already reached is a **success**: `200` with the current
> resource, no change, no `version` increment, no outbox event or other side effect. This holds
> for Archive, Restore, Complete, Reopen and **Finalize** (EPIC-08 D23, WR-AC-30).

> - Finalize repeated on a finalized week returns the finalized status even when the confirmation
> it carries is out of date; on a week that is still open, a stale confirmation is refused as
> EPIC-08 describes (D32).

#### 6. Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
> affected.

> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
> open with the entered values and shows the error; the queries of the affected resource are
> invalidated so the user sees the authoritative state; the user repeats the action. The repeat
> is safe by rules 1–5.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision items 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
> check row per rule that `jsdom` cannot show:
> - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
> `document.documentElement.scrollWidth <= clientWidth`;
> - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
> after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
> `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
> what still needs a person (a real provider, a judgement of the look) stays a manual check.

### docs/design/README.md

#### Foundations → Actions

> - **Actions.** One primary (`default`) action per page or dialog;

#### Foundations → Dialogs

> The focus stays inside an open dialog and the page behind it
> is inert (the Radix modal behaviour;

> On close the focus returns to the
> control that opened the dialog, or to the page title when the action removed that control;

#### Foundations → Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
> failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
> success shows no toast and no mockup draws one (BRD FR-049). A failure of a confirmation is
> shown inside its dialog. A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### EPIC-08 → Finalize Week

> - **Finalize Week** is the one primary action, in a row under the answers, with a line that
> says what it locks or why it is disabled.

#### EPIC-08 → Finalization conflict and server error

> - **Finalization conflict and server error** are shown on the page, not in the dialog (an
> exception to Foundations → Messages): a banner above the refreshed review; after a server
> error the primary action reads **Retry Finalization** and opens no second dialog.

## Existing code

Paths under `apps/web/src`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.

| What | Where | Use |
| --- | --- | --- |
| `useFinalizeWeek` | `FR/hooks/use-finalize-week.ts` | change: holds the confirmation, sends it, re-reads the page and then the answers, judges once |
| `FinalizeWeek`, `FinalizeDialog` | `RV/` | change: the button gets its Retry form; the dialog loses its error state |
| `postFinalizeWeek`, `FinalizeWeekOutcome` | `FR/requests/`, `FR/types.ts` | change: every failure is `failed` today, `409 week_review_changed` included |
| `finalizeRowStateOf` | `FR/utils/finalize-state.ts` | the states of the row; keeps disabling it for unsaved answers |
| `POST …/finalize`, `finalizeWeek` | `app/api/reflections/weeks/[week]/finalize/route.ts`, `lib/api/finalize-week.ts` | reuse as is: `409 { code: 'week_review_changed' }` already reaches the browser; a timeout and every `5xx` are `500 unexpected` |
| `useYourReflection` → `finalization` | `FR/hooks/use-your-reflection.ts` | `hold`, `confirm`, `release`, `readAgain`, `answersVersion`, `saveState` |
| `WeekReviewGate`, `WeekLoadError`, `useRetryLoad` | `RV/`, `hooks/` | the server-rendered page; the place of the banner; Try again |
| `Banner` (`warning`, `destructive`: `role="alert"`), `Button` (`isLoading`, `keepFocus`) | `components/ui/` | reuse |
| `useRefreshTransition`, `usePageReread`, `focusPageTitle` | `hooks/`, `components/layout/page-reread-listener/`, `lib/utils/` | the page's own re-read; the re-read on `online`; focus on the title |
| `finalize-week-harness.tsx`, `offline.ts` | `test/` | component tests |
| `reflection-finalize.browser-spec.ts`, `no-horizontal-scroll.browser-spec.ts`, `moveBackWeeks` | `apps/web/e2e/` | browser checks; a failure is made with `page.route`, a real conflict with a BFF call after the page was read |

Traps for `SPECIFICATION` and `PLANNING`:

- **Who owns the outcome.** It is client state inside `ReflectionAnswers`, under the review and keyed by
  `useOpening`. The banner stands above the review, which `WeekReviewGate` renders on the server.
- **`judge` runs only after the hook's own refresh.** The re-read on `online` belongs to `usePageReread`, and
  Try again of the load error to `useRetryLoad`: today neither leads to a judgement.
- **After a refusal the page may never re-read by itself.** A mutation resets the revision baseline
  (`use-page-reread.ts`), so the next poll can adopt the other tab's change without a re-read. The story
  re-reads the review and the answers itself, as delivered.
- **Retry sends the versions first confirmed**, never newer ones the page has read since: those would
  finalize data nobody confirmed (§7.3).
- **No dialog holds the page during Retry.** The `router.refresh()` of a re-read is still held by the running
  mutation, but the TanStack read of the answers is not, and the answer fields can be typed in.
- **Answers not read again after a refusal** leave the old `answersVersion`: every new confirmation would be
  refused again (Q2).
- **An ended session** in the call or the re-read replaces the page: no banner, as delivered.
- **Left without use:** the dialog step `error`, `cancelRef`, the keys `finalize.dialog.errorTitle`, `errorText`.
- **Existing tests this story makes wrong:** `RV/finalize-week.spec.tsx`, group "A failed finalization (AC-5)"
  and its `expectError`; `FR/requests/post-finalize-week.spec.ts`, the `409` row of "reads %i %s as failed,
  sent once (AC-5)"; `e2e/reflection-finalize.browser-spec.ts`, "a failed call";
  `e2e/no-horizontal-scroll.browser-spec.ts`, the end of "Finalize row and dialog have no horizontal scroll".

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which answer of the server is the state of AC-1? | Only `409 week_review_changed`, on a week that the re-read finds pending. It does not say what changed, and the banner does not list it. A change found by a re-read: Q3 | `US-08-09-api/spec.md` E6; mockup, state 13 |
| R2 | Which failures have "no clear answer"? | All others: a timeout, a `5xx` and a network error cannot be told apart safely. So the status is read before the banner of AC-2 as well | `lib/api/finalize-week.ts`; ADR-016 §6 |
| R3 | The re-read finds the week finalized, also after a `409`? | The finalized page, no banner of a failure | §7.2; delivered |
| R4 | What does the page show while it reads the status? | After a confirm the dialog stays busy (Finalizing…) until the re-read ends, then closes. AC-1 names the two in the other order (closes, then read again); the delivered order is kept, so that nothing is said before the status is known (AC-4) | `US-08-09-web/spec.md` AC-3, AC-5 |
| R5 | Where do the banners stand, in which tone? | Under the header, above the summary cards; conflict `warning`, error `destructive`; no toast | mockup `weekBanner`; README → EPIC-08; FR-049 |
| R6 | What does the button look like after an error? | The same primary button in the same row, "Retry Finalization" with `rotate-cw`; the line beside it stays the ready one | mockup `finalizeRow` |
| R7 | And after a conflict? | Finalize Week as before; it opens the dialog, which takes a new confirmation | mockup, state 13; WR-AC-45 |
| R8 | Does Retry open a dialog? | No | AC-3; mockup, state 14 |
| R9 | Can anything be sent with an unsaved answer? | No, not while it is unsaved, being saved, failed or in conflict: disabled with the delivered lines. Which label the button has then: Q3 | WR-AC-26, BR-031 |
| R10 | The page is left or reloaded? | The outcome is not kept: the week is read anew and shows its status, with Finalize Week if pending | `useOpening`; delivered |

Texts the mockup gives:

| Element | `en` | `uk` |
| --- | --- | --- |
| Conflict, title | The week was not finalized: its data changed | Тиждень не фіналізовано: його дані змінилися |
| Conflict, text (see Q6) | Contributions, progress, the plan or your answers changed after you opened the confirmation. The review below shows the latest data. Check it and finalize the week again. | Внески, прогрес, план або ваші відповіді змінилися після того, як ви відкрили підтвердження. Огляд нижче показує останні дані. Перевірте його та фіналізуйте тиждень ще раз. |
| Error, title | The week could not be finalized | Не вдалося фіналізувати тиждень |
| Error, text (see Q6) | Something went wrong on our side. The week is still pending and your answers are saved. | Щось пішло не так на нашому боці. Тиждень досі очікує рефлексії, а ваші відповіді збережено. |
| Button | Retry Finalization | Повторити фіналізацію |

## Questions for the human

### Q1 [states] — blocking

- **Question:** The browser is offline when the finalization, or a Retry, gets no answer. What does the page
  say, and what can the user do?
- **Why it matters:** AC-4 wants the status read before anything is said, but offline the page must not be
  re-read (web pattern 13). "The week is still pending" would be a guess: the server may have finalized it.
- **Recommended:** The dialog closes and a warning banner says "We could not check whether the week was
  finalized" with "You are offline. The week is checked again when the connection returns." / «Не вдалося
  перевірити, чи тиждень фіналізовано», «Ви не в мережі. Тиждень буде перевірено знову, коли зʼєднання
  відновиться.» The button is disabled with the line "Finalize Week is available when the week has been
  checked." / «Фіналізувати тиждень можна, коли його стан перевірено.» When the connection returns the page
  is read again and shows the finalized week, or the error banner with Retry Finalization. Nothing is sent
  by itself. If the refusal had arrived before the connection was lost, the week is known as not finalized: the
  conflict banner, with "The latest data is shown when the connection returns." / «Останні дані зʼявляться,
  коли зʼєднання відновиться.» in place of its last two sentences, and the same disabled button.

### Q2 [states] — blocking

- **Question:** The browser is online, but after a refusal or failure the week, or only its answers, cannot be
  read again. What is shown?
- **Why it matters:** The dialog no longer holds the message. No status is known, and "The review below shows
  the latest data" would be false.
- **Recommended:** Week not read: only the page's load error with Try again, no banner, the focus on the
  title. Once a read succeeds, the page shows what it would have shown at first: the finalized week, the
  conflict banner after a refusal, otherwise the error banner with Retry Finalization. Only the answers not
  read after a refusal: the conflict banner, the load error with Try again in Your Reflection, and Finalize
  Week disabled until they are read. Only the answers not read after another failure: the answers stay and
  Retry Finalization is offered.

### Q3 [states] — blocking

- **Question:** Retry Finalization is offered, and then the user edits an answer, or the page reads a change
  made elsewhere. Does the retry stay?
- **Why it matters:** Retry sends what was first confirmed, so after either change the server can only refuse
  it. After an edit "your answers are saved" may be false too.
- **Recommended:** No. At the first edit the error banner goes and the button is Finalize Week again, with its
  dialog, enabled once the answer is saved. When a re-read (the one after the failure, on
  the return of the connection, by Try again, or a later one) brings a change made elsewhere, the page shows the conflict of AC-1 at once. A change the page has not read yet is
  found by the server when Retry is pressed, with the same result (AC-3).

### Q4 [states] — blocking

- **Question:** What does the page look like while a retry runs, and how long does each banner stay?
- **Why it matters:** No dialog covers the page then: an answer could be typed while the week is being locked.
- **Recommended:** The button is busy with a spinner until the answer and the re-read have ended, "Finalizing…"
  is announced and the answers are read-only meanwhile. The error banner goes when Retry is pressed and
  comes back, announced again, if it fails again. The conflict banner stays, also when the dialog is opened
  and cancelled, until the new confirmation is sent. Neither survives leaving or reloading the page.

### Q5 [a11y] — blocking

- **Question:** Where does the focus go when the dialog closes on a refusal or failure, and after a failed retry?
- **Why it matters:** NFR-005 returns it to Finalize Week, at the bottom of a long page. The banner is at the
  top, so a person who sees the screen may notice no message at all.
- **Recommended:** To the page title, directly above the banner, in all these cases; the page scrolls there and
  the banner is announced. This is an exception to NFR-005 for this one dialog, because the review has to be
  read again. The alternative keeps the rule: focus on the button, and the banner may be off the screen.

### Q6 [copy]

- **Question:** May two approved banner texts change?
- **Why it matters:** D-08-17 says that the conflict banner mentions Goals and Projects; the mockup text does not.
  "Something went wrong on our side" is wrong when the user's connection was lost, and the page cannot
  always tell the two apart.
- **Recommended:** Conflict: "Contributions, progress, the plan, a goal, a project or your answers changed after
  you opened the confirmation. …" / «Внески, прогрес, план, ціль, проєкт або ваші відповіді змінилися після
  того, як ви відкрили підтвердження. …», the rest as in the mockup. Error: without its first sentence, "The
  week is still pending and your answers are saved." / «Тиждень досі очікує рефлексії, а ваші відповіді
  збережено.»

## Needs an ADR

None.

## Drift

- Mockup, state 13, vs D-08-17: the conflict text names no Goal or Project. The decision is later (Q6).
- ADR-016 §6 keeps the dialog open after an unclear failure, and Foundations → Messages shows the failure in it.
  README → EPIC-08 makes the exception for this page, and the story follows it.
- FR-049 asks for a toast on a failed action; its own bullet on banners and README → EPIC-08 make this one a
  banner. No toast.
- `US-08-09-web/spec.md` AC-5 (the failure in the dialog, only Cancel) was meant until this story, which
  replaces it. Its rows for a week found finalized and for an ended session stay.

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/10-reflection-finalize.html`: 13 Concurrent Changes
  Conflict, 14 Finalization Server Error; Finalizing… for the busy dialog.
- Render functions in `reflection.js` of the same folder: `weekBanner`, `finalizeRow`, `weekPage` (the order of
  the page). The offline state, a failed re-read and a running retry are not drawn (Q1, Q2, Q4).
