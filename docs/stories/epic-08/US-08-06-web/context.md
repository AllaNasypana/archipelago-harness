---
artifact_type: context
story: US-08-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T17:38:51Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-06-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: 4afe1fd7b286 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/06-suspense.md, commit: 22fe9b2f5f1b }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 4afe1fd7b286 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/11-bff-session.md, commit: 80b2c86157d1 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-06-web — Context

## Story in one line

The page of a pending past week gets Your Reflection: three optional answers that save themselves,
with the state of the save in the heading and Retry when a save fails.

Not in this story: Finalize Week and its disabled state (WR-AC-26, D20; Screens 06 and 07 name it),
the version conflict banner with its reload (D31, WR-AC-43; `epic_refs` leaves it out, D-08-14 names
US-08-07-web), the answers of a finalized week as text (D-08-15, US-08-09-web). See Q3.

## Sources

### docs/product/archipelago-business-requirements.md

#### FR-042

> - **Acceptance criteria:** Saving…/Saved/Save Failed + Retry; stale revision rejected with reload option; no Discard Changes action.

#### BR-031

> - **Rule:** Three optional prompts ("What went well?", "What didn't go as planned?", "What will I change next week?"), ≤2,000 characters each incl. newlines; server autosave with revision check; Finalize disabled while unsaved.

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### FR-049

> - Given an action fails (a form-level, server or unexpected error), then a toast notification states the error; field errors stay under their fields.

> - Given an action succeeds, then no notification is shown: the result itself is the confirmation (the page opened after a save, the closed dialog with refreshed data, the changed status).

> - The inline status of a page is not a notification and is not changed by this rule: banners, Saving… / Saved / Save Failed (FR-042), the "Updated" notice (FR-039).

#### FR-050

> - **Not covered:** Weekly Focus has the same dialog by FR-030; Reflection answers are autosaved (FR-042).

#### FR-051

> - Given a multi-line text field, then Enter adds a new line.

#### NFR-003

> - **Requirement:** Name uniqueness, progress updates, plan versions, reflection drafts and finalization are safe under concurrent requests; stale writes are rejected, never silently overwritten; finalized history cannot be modified by a race.

> - **Requirement (cont., D30):** Repeating an action after an unclear failure never applies it twice: a repeated save creates no duplicate Contribution, and repeating Archive, Restore, Complete, Reopen or Finalize on an item already in that state succeeds without any further effect. The application never repeats a change on its own; the user sees the current state and decides.

#### NFR-004

> - **Requirement:** Passwords, tokens (including Google codes and ID tokens), session IDs and reflection text never appear in logs or analytics.

> - **Requirement (cont., D66):** The logs of the BFF use the same structured format and the same never-logged list as those of the api (ADR-007).

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

> - Forms: the Tab order follows the visual order; Enter follows FR-051. Exception (D-06-41): in a Weekly Focus plan form row stacked below 400 px the Tab order stays handle, Planned Attention, Remove, as at every other width.

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

> - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-08_Weekly_Reflection.md

#### D07, D08, D17…D20, D31

> | D07 | The three prompts are: **What went well?**, **What didn't go as planned?**, **What will I change next week?** |

> | D08 | All three reflection answers are optional; finalization is allowed with blank answers. |

> | D17 | Reflection Draft answers are automatically saved server-side and can be resumed later. |
> | D18 | Each answer allows up to 2,000 characters, including line breaks. |
> | D19 | Autosave exposes **Saving…**, **Saved**, and **Save Failed**, with retry on failure. |
> | D20 | Finalize is blocked while draft changes remain unsaved. |

> | D31 | Reflection Draft autosaves use optimistic concurrency with revision/version. Reject stale writes and offer to reload the latest Draft. |

#### §6

> The following fields are optional, with a maximum of **2,000 characters each**, including newline characters:
>
> 1. **What went well?**
> 2. **What didn't go as planned?**
> 3. **What will I change next week?**
>
> - Autosave persists Draft changes on the server, allowing a user to leave and return.
> - Show a meaningful status: **Saving…**, **Saved**, or **Save Failed**. Provide **Retry** on failure.
> - Use an optimistic `revision` or equivalent version precondition on each Draft write. A stale write is rejected; show a conflict and offer to reload the current server Draft. Never silently overwrite newer content.
> - **Finalize Week is disabled** while autosave is pending or unsaved changes exist, including after a failed save.
> - No **Discard Changes** action is included in the approved Screens 05–07.

#### §8 WR-05…WR-08

> | WR-05 | Write Reflection Answers | Edit any of three optional prompts within character limits. |
> | WR-06 | Autosave Reflection Draft | Observe Saving… → Saved after successful server persistence. |
> | WR-07 | Recover Failed Autosave | See Save Failed; retry; Finalize stays disabled until saved. |
> | WR-08 | Resume Pending Reflection | Reopen a week and retrieve its latest saved Draft. |

#### §9.3 WR-AC-19…25

> | WR-AC-19 | Three reflection answer fields are provided with the approved prompts. |
> | WR-AC-20 | All three answers are optional. |
> | WR-AC-21 | Each answer is limited to 2,000 characters including newlines. |
> | WR-AC-22 | Draft changes are automatically persisted on the server. |
> | WR-AC-23 | The latest saved Draft is restored on reopening the week. |
> | WR-AC-24 | UI distinguishes Saving…, Saved, and Save Failed. |
> | WR-AC-25 | Failed autosaves can be retried. |

#### §10 Screens 05–07

> | 05 | `/reflection?week=2026-11-02` | Weekly Reflection | Draft — Editing Answers; autosave; **no Discard Changes** action. |
> | 06 | `/reflection?week=2026-11-02` | Weekly Reflection | Autosave — Saving / Saved; **Finalize disabled while Saving**. |
> | 07 | `/reflection?week=2026-11-02` | Weekly Reflection | Autosave Failed — Retry; **Finalize disabled with unsaved changes**; no Discard Changes. |

#### §10.1

> - The `Your Reflection` panel must expose the three approved questions and autosave status.

> - A finalization conflict and a Draft revision conflict are separate error classes with separate recovery paths.

#### §12

> - Preserve accessibility: keyboard-operable confirmation dialog, error/status announcements, visible disabled states, and clear focus management.

> - The precise autosave debounce, exact backend DTOs, lock strategy, and tie-break ordering are technical-design details, not new product decisions.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
> pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
> by whole weeks, on a local database only, never as an endpoint and never in the production build.
> `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

#### D-08-12

> - **Decision:** A `week` that is a Monday but is the current week, a future week or a week before
> the first week of use is answered `400 validation_failed` with `fieldErrors.week` =
> `week_not_reviewable`, one code for the three cases. `calendar_date` and `monday` stay for a
> value that is not a date or not a Monday. Every Reflection endpoint that takes a week refuses
> these weeks the same way.

#### D-08-14

> - **Decision:** The three answers of a past week and their `version` are read by
> `GET /reflections/weeks/{week}/answers`; the review read `GET /reflections/weeks/{week}`
> (D-08-11) does not carry them. A week with no saved draft answers `200` with three empty answers
> and `version: 0`, the value the first save sends. A reload after a conflict reads the answers
> only; what a confirmation covers (D-08-05) takes the draft `version` from this read.

#### D-08-15

> - **Decision:** The answers of a past week are one row per Workspace and week, written by
> US-08-06-api. The finalization does not copy them: the same row is the finalized Reflection's
> answers, read-only because its week is finalized (`WeekLock.assertOpen`). The state of the week
> is held by `weeks` only.

### docs/stories/epic-05/decisions.md

#### D-05-18

> - **Decision:** Pages re-read their data so that a change made in another tab, browser or device
> becomes visible: (1) on return to the tab — `visibilitychange` to visible, window `focus`,
> `online`, `pageshow`; (2) while the tab is visible, when the Workspace revision changed — a
> cheap poll of the revision about every 5 seconds through a BFF `GET` (interval: D-05-24). A
> re-read invalidates the TanStack queries and runs `router.refresh()` in a transition for the
> server-read parts. The global `QueryClient` default `refetchOnWindowFocus` stays `false`.

#### D-05-19

> - **Decision:** The `router.refresh()` of a re-read is held while the tab has unsaved changes
> (the leave guard armed), any modal dialog is open (a form or a confirmation), or a mutation or
> a hook's own re-read is pending; it runs once when all of them have ended. TanStack queries are
> not held. A clean Edit Goal or Edit Project page is refreshed: its form is keyed by `version`
> and remounts with the fresh values. Without the hold, Edit forms lose typed input
> (`key={version}` in `edit-goal.tsx`, `edit-project.tsx`).

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
> data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
> error block as today, since the rows are known to be out of date. A failed background re-read
> shows no toast (FR-049).

### docs/adr/ADR-004-shared-validation-vectors.md

#### Decision — ownership

> - Ownership: the **api** story that owns the rule writes the set (at `TEST_FIRST`, as a test
> fixture with its hash in `tests.md`); the **web** story only imports it. A missing set is an api
> contract gap (`stage-map.yaml` → `web_depends_on_api`).

### docs/adr/ADR-012-optimistic-concurrency.md

#### Decision — Refusal, One name, Web

> - **Refusal.** A stale write is `409 stale_write` in the ADR-008 format, with no `fieldErrors`
> and no copy of the current state. The client reads the resource again and shows the conflict.
> Where an epic requires the conflict to show the current value (EPIC-05 PRG-AC-37) the web
> layer satisfies it by that re-read; the save stays blocked until it completes.

> - **One name.** The field is `version` on the wire for every resource. Epic terms map to it:
> EPIC-06 `expectedCurrentVersion` is the plan's version number (the latest confirmed version, `0`
> when none exists), EPIC-08 `revision` is the draft's `version`.

> - **Web.** A `409 stale_write` never auto-retries. The hook invalidates the resource's query, the
> form or dialog shows the conflict state the epic defines, and a new save uses the new `version`.

### docs/adr/ADR-014-weeks-module.md

#### Decision → Web

> The browser and the BFF never compute week boundaries or "today". They send local dates
> (`YYYY-MM-DD`) and receive the week and its status from the API read models.

### docs/adr/ADR-016-idempotent-mutations.md

#### 1. Edits — `version`

> A repeated edit is handled by ADR-012. If the first attempt was applied, the repeat is
> `409 stale_write`; the client re-reads the resource and sees the change. Nothing is applied twice.

#### 6. Web: no automatic retry

> - Neither the BFF nor a mutation hook repeats a mutation on its own. Queries (`GET`) are not
> affected.
> - After an ambiguous failure — a timeout, a network error, a `5xx` — the form or dialog stays
> open with the entered values and shows the error; the queries of the affected resource are
> invalidated so the user sees the authoritative state; the user repeats the action. The repeat
> is safe by rules 1–5.
> _Noted (owner, 2026-12-22; US-02-04-web):_ as delivered, an edit form keeps its input and does
> not re-read its resource after a timeout or `5xx`; list queries are still invalidated when the
> mutation settles (web-patterns §7).

### docs/adr/ADR-020-locale-aware-formatting.md

#### One place

> - **One place.** `features/i18n` exports the formatting functions; components, hooks and route
> handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
> `src/` for those calls outside `features/i18n`.

#### Numbers

> - **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
> duration ("2 h 30 min") is a message with two numbers, not a number format.

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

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

#### HTML mockups — precedence

> - **Precedence is unchanged:** BRD → epic → PRD decide behavior. The HTML mockup decides layout,
> component choice, spacing and copy where those documents are silent. A note marked
> **PROPOSAL** is not approved until the story's clarification confirms it.

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
> failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
> success shows no toast and no mockup draws one (BRD FR-049).

#### EPIC-08 — One page, no tabs

> - **One page, no tabs.** A week is one page read from top to bottom: summary cards, Weekly
> Attention, Attention Comparison, Goal Progress, Your Reflection, the finalization. The boards' tabs (Plan &
> Results / Reflection / Summary) and the History tab (A7) are not drawn.

#### EPIC-08 — Autosave status

> - **Autosave status** stands in the heading of Your Reflection; each field shows its count
> against 2,000 and stops at the limit. A draft version conflict is a warning banner in the
> section with **Load the latest answers**; the fields are read-only until then.

## Existing code

Paths are under `apps/web/`; `RV` = `src/features/reflections/components/reflection-view/`.

| What | Where | Use |
| --- | --- | --- |
| `GET` and `PUT /api/v1/reflections/weeks/{week}/answers`; errors E1–E12 | `US-08-06-api/spec.md`; `GetWeekAnswersData`, `SaveWeekAnswersData`, `WeekAnswersResponseDto` in `packages/api-client` | the contract: one save sends all three answers and the `version` read, and returns them with the new `version` |
| `reflectionAnswerVectors` (BR-031) | `@archipelago/shared/validation-vectors` | the accept and reject cases of the web rule |
| `WeekReviewGate`, `WeekContent` | `RV/week-review-gate.tsx`, `RV/week-content.tsx` | the section goes last, after Goal Progress, in both branches (with and without a plan) and outside the version choice |
| `requireWeekReview`, `getWeekReview` | `src/features/reflections/utils/`, `src/lib/api/` | the model of a gate read and its adapter |
| `PUT /api/focus/plans/[week]`, `saveWeeklyPlan`, `put-save-plan.ts`, `save-plan-body-schema.ts` | `src/app/api/`, `src/lib/api/`, `src/features/focus/` | the model of the save: `withSameOrigin`, body schema, adapter, request |
| `Field`, `Textarea` | `src/components/ui/` | the three fields |
| `fields.descriptionCounter` ("{count} / {max}"), `formatInteger` | `messages/{en,uk}.json`, `src/features/i18n` | the count: "1,204 / 2,000" |
| `Button` (`outline`, `sm`), `Banner`, `.section-heading-row`, `.section-card` | `src/components/ui/`, `src/styles/components.css` | Retry, a lasting message, the section |
| `useRereadHold` | `src/hooks/` | holds the page refresh of a re-read (D-05-19) |
| `useSessionEndedRedirect` | `src/hooks/` | a save refused with `session_*` (§7) |
| `WeekReviewFallback` (`sections={3}`) | `src/features/reflections/components/week-review-fallback/` | the skeleton of the page |
| `pastWeekData`, `bffCall` | `e2e/past-weeks.ts`, `e2e/dashboard-data.ts` | a past week for the browser checks |

Traps for `SPECIFICATION` and `PLANNING`:

- **The leave guard is not for this section.** Arming it brings the Unsaved Changes dialog and the
  browser's question, which FR-050 excludes. It is also what holds a page re-read, so AC-5 needs
  `useRereadHold` while text is unsaved, a failed save included. The hold stops only a refresh that
  has not started: text typed during a running one must survive it too.
- **No `key={version}`.** The pattern of the edit forms (§7) would remount the fields after each save
  of their own: the caret and the text typed meanwhile are lost.
- **A failed re-read removes the fields.** `WeekReviewGate` draws the Load error in place of the week,
  also for a week already shown, and typed text would go with the section.
- **One save at a time.** Two saves with one `version` refuse each other (`409 stale_write`). Text typed
  during a save waits for its answer and goes out with the new `version`; "Saved" is not shown while
  such text waits.
- **A save raises the Workspace revision**, which `PageRereadListener` polls. A save through
  `useMutation` resets the poll's baseline; a save sent another way (a request on leaving) makes the
  page re-read itself. Other tabs re-read the page after every save.
- **Back and Activity.** A page left and opened again can show its kept state or props from before the
  last save (§10a, Forms under Activity). AC-4 needs the latest answers with their `version`. A save
  sent on leaving can still be running when the week is opened again.
- **`descriptionLength` and `boundedTextField` do not fit:** they trim, and turn a blank text into
  `null`. An answer is kept exactly as typed and counted raw, `value.length` (UTF-16 units).
- **Stored CR + LF.** The api can hold it (it counts two), but a textarea gives LF back. That
  difference is not a change by the user and starts no save.
- **The limit and the save status must be announced** (epic §12), without a message per keystroke. A
  count joined by `aria-describedby` is not announced while typing.
- **Two existing texts are wrong here:** `errors.week_finalized` asks for another date,
  `errors.control_characters` forbids line breaks.
- **No answer text in a log, an error or a URL** (NFR-004), the BFF included.
- **Existing tests the section touches:** `week-review-fallback/index.spec.tsx` (three skeletons),
  `RV/index.spec.tsx` and `RV/week-review-gate.spec.tsx` (they mock only `getWeekReview`). The browser
  checks of the week page walk it with Tab, and the page gains stops at its end.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What does the heading show before a change? | Nothing. The three states appear only after one | `reflection.js` (`saveStatus`) |
| R2 | From when does it read Saving…? | From the change, while the user types, not only while a request runs: a pending save counts, so "Saved" never stands beside unsaved text | note of "Editing Answers"; D20; AC-2 |
| R3 | Does Saved disappear by itself? | No, it stays until the next change | mockup, "Autosave — Saved"; no source gives a time |
| R4 | A toast for a failed save? | No. Save Failed in the heading is the message | FR-049, last bullet |
| R5 | Is the user asked before leaving? | No, neither by a dialog nor by the browser | FR-050; note of "Editing Answers" |
| R6 | What happens at 2,000? | The field takes no more, with no error; the count turns darker and adds "The limit is reached." A longer paste is cut at the limit | mockup, "Answer at the limit"; README |
| R7 | What does Enter do? | A new line. There is no submit, so Ctrl+Enter does nothing | FR-051; epic §6 |
| R8 | One status or one per field? | One, for the section: the three answers are saved together with one `version` | mockup; api spec |
| R9 | An answer emptied, or spaces only? | It is a change and is saved as it is | WR-AC-20; api spec AC-1 |
| R10 | The session ended when a save is sent? | As for every save: Session Expired with a return to this week, or Login. The unsaved text is lost; no source keeps it in the browser | §7 |
| R11 | Does a save count for Updated on the Dashboard? | No: it is not time, a plan or progress, so no `reportDashboardSave()` | §13 |
| R12 | An invalid week on the answers read or save? | The review read of the same page already replaces it with the overview | D-08-12; `requireWeekReview` |
| R13 | Another tab saved newer answers and nothing is unsaved here? | The page re-read shows them with their `version`, in place, so the focus stays. An older `version` never replaces a newer one | D-05-18; D-05-19 |

Texts the mockup gives:

| Element | `en` | `uk` |
| --- | --- | --- |
| Title | Your Reflection | Ваша рефлексія |
| Line under it | Every answer is optional and is saved as you type. You can leave and come back to it. | Кожна відповідь необов’язкова й зберігається, поки ви пишете. Можна піти й повернутися до неї пізніше. |
| Questions | What went well? / What didn't go as planned? / What will I change next week? | Що вдалося? / Що пішло не за планом? / Що я зміню наступного тижня? |
| Status | Saving… / Saved / Save Failed | Збереження… / Збережено / Не вдалося зберегти |
| Button | Retry | Повторити |
| Limit | The limit is reached. | Ліміт досягнуто. |

## Questions for the human

### Q1 [states] — blocking

- **Question:** When does a save start, and does typing after Save Failed start one?
- **Why it matters:** The epic leaves the moment to technical design (§12). ADR-016 §6 forbids repeating
  a failed save by itself, but the next save carries all three answers, the failed text included.
- **Recommended:** One second after the last keystroke, and at once when the field loses the focus; at
  most one save at a time. After Save Failed a new change starts a save as usual, because it is a new
  action of the user; without one, only Retry saves.

### Q2 [navigation] — blocking

- **Question:** What happens to text not yet saved when the user leaves: another page, Back, the
  language, Log out, closing the tab?
- **Why it matters:** Nothing is asked (R5), so up to a second of typing, or all text since a failed
  save, can be lost. The line under the title promises "You can leave and come back to it".
- **Recommended:** Text still waiting is sent at once on leaving, also when the tab closes, as far as the
  browser allows; Log out sends it before the session ends. Text whose save has failed is not sent
  again on leaving (ADR-016 §6) and is lost without a question.

### Q3 [scope] — blocking

- **Question:** What does this story show when a save can never succeed: `stale_write` (newer answers
  exist) and `week_finalized` (the week was finalized elsewhere)? And what does a finalized week show?
- **Why it matters:** Retry cannot cure either, and AC-1 covers only a pending week. The conflict banner
  and the finalized answers belong to later stories.
- **Recommended:** `stale_write`: Save Failed with Retry, the text stays and nothing is overwritten, until
  US-08-07-web puts its banner there. `week_finalized`: the fields become read-only, the text stays so
  that it can be copied, and a warning banner says that the week is finalized and the last change was
  not saved; no Retry. A week that opens finalized has no Your Reflection section until US-08-09-web.

### Q4 [states] — blocking

- **Question:** A save reaches the server but its answer is lost. Retry then gets `409 stale_write`
  against the user's own text. What happens?
- **Why it matters:** AC-3 says that Retry saves the text. Without a rule the user gets a conflict with
  themselves, and in US-08-07-web an offer to load answers "changed somewhere else" (ADR-016 §1).
- **Recommended:** After `stale_write` the web reads the answers again. If they equal the ones it sent
  last, that save counts as done: the web takes the new `version` and shows Saved, or saves the text
  typed since. Any difference is the conflict of Q3.

### Q5 [states]

- **Question:** The review of the week is read but its answers are not. Is the whole page the Load
  error, or only the section?
- **Why it matters:** The answers are a read of their own (D-08-14); the mockup draws only the Load error
  of the page.
- **Recommended:** Only the section: its title, an error text and Try again; the review stays readable.
  No empty fields are shown, since typing there could not be saved. A failed background re-read keeps
  the fields and their text (D-05-22).

### Q6 [validation]

- **Question:** What happens to an invisible control character in pasted text, which the api refuses?
- **Why it matters:** The save fails with `400 control_characters` and Retry fails again. The user cannot
  see the character to delete it. Tabs and line breaks are allowed.
- **Recommended:** The field drops such characters as they are entered, as it drops what is over the
  limit. The rule of the BFF still refuses them, with the shared vectors.

### Q7 [a11y]

- **Question:** Where does the focus go when Retry is pressed from the keyboard and disappears?
- **Why it matters:** Web-patterns §9a sends it to the page title when an action removes its control. Here
  that is the top of a long page, far from the answers.
- **Recommended:** Retry stays, busy, while the save it started runs. When it succeeds, the focus goes to
  the heading Your Reflection: an exception to §9a, named in the spec.

## Needs an ADR

None.

## Drift

- The mockup shows no Retry while Saving…; Q7 keeps the button for the save it started.
- Mockup and README call the conflict banner part of the section; it is US-08-07-web (Q3).

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html` with `reflection.js`
  (`reflection`, `saveStatus`): **02 Pending Week — Review** (blank answers, no status), **05 / 06 Editing
  Answers — Saving…**, **06 Autosave — Saved**, **Answer at the limit**, **07 Autosave Failed — Retry**.
  Not this story: Draft version conflict and the Finalize row.
