---
artifact_type: context
story: US-08-07-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-27T19:39:37Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-08/US-08-07-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d1c041a47c54 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: 93270a2edd5d }
  - { path: docs/architecture/module-map.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/01-react-compiler.md, commit: 876a4643c716 }
  - { path: apps/web/docs/patterns/07-bff-errors.md, commit: f50d890b4edd }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: 4afe1fd7b286 }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: e78087aa4726 }
  - { path: apps/web/docs/patterns/10-localization.md, commit: 88e14cb28bc2 }
  - { path: apps/web/docs/patterns/10a-form-primitives.md, commit: f8554d983c04 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: cc02a2355223 }
  - { path: apps/web/docs/patterns/13-browser-navigation.md, commit: 93270a2edd5d }
---

# US-08-07-web — Context

## Story in one line

When a save is refused because newer answers exist, Your Reflection says so in a warning banner,
makes the fields read-only and offers Load the latest answers, in place of today's Save Failed with a
Retry that can never succeed.

Not in this story: Finalize Week, which is also disabled during the conflict, and the answers of a
finalized week as text (US-08-09-web); the finalization conflict (US-08-10-web, epic §10.1).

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

> - Given an error notification is shown, then it disappears by itself after 10 seconds; the countdown pauses while the pointer or the keyboard focus is on it, and Close dismisses it earlier.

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

#### D10, D31

> | D10 | After finalization, reflection answers and historical weekly data are read-only. The only exception is self-service account deletion (BRD FR-046, BR-029), which removes all of the user's data. |

> | D31 | Reflection Draft autosaves use optimistic concurrency with revision/version. Reject stale writes and offer to reload the latest Draft. |

#### §6

> - Use an optimistic `revision` or equivalent version precondition on each Draft write. A stale write is rejected; show a conflict and offer to reload the current server Draft. Never silently overwrite newer content.

> - **Finalize Week is disabled** while autosave is pending or unsaved changes exist, including after a failed save.

> - No **Discard Changes** action is included in the approved Screens 05–07.

> - Once finalized, all three answers are read-only.

#### WR-15

> | WR-15 | Handle Draft Version Conflict | Reject stale autosave; present conflict and reload-current-draft option. |

#### WR-AC-34, WR-AC-43

> | WR-AC-34 | Finalized Reflection is read-only. |

> | WR-AC-43 | Draft writes require the expected revision; stale writes are rejected with an explicit conflict and an option to reload the latest server Draft. |

#### §10.1

> - A finalization conflict and a Draft revision conflict are separate error classes with separate recovery paths.

#### §12

> - Preserve accessibility: keyboard-operable confirmation dialog, error/status announcements, visible disabled states, and clear focus management.

### docs/stories/epic-08/decisions.md

#### D-08-01 item 4

> 4. Every web story verifies its own keyboard use and 320 px width with browser checks (ADR-021); the
> pass in real Safari is the last story (US-08-01-ops, `track: manual`).

#### D-08-04

> US-00-41-api adds a command that moves an account's data back
> by whole weeks, on a local database only, never as an endpoint and never in the production build.
> `apps/web` calls it and does not write the `app` tables itself (AGENTS.md §3 rule 4).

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
> not held.

#### D-05-22

> - **Decision:** No. Only a failed **background** re-read (the return/revision re-read) keeps the
> data shown; a failed re-read after the tab's own mutation (save, delete, restore) shows the
> error block as today, since the rows are known to be out of date. A failed background re-read
> shows no toast (FR-049).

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

#### Foundations — Actions

> One primary (`default`) action per page or dialog; other actions are `outline`;

#### Foundations — Messages

> - **Messages.** A toast (top right, just below the header, on every page; D-02-14) reports a
> failed action only and disappears after 10 seconds (pause on hover and focus, Close stays); a
> success shows no toast and no mockup draws one (BRD FR-049).

> A banner reports a lasting state of the page and may carry one link
> under its text; a state block (icon, title, text, optional action) replaces the content for
> Empty and load Error, and skeleton rows for Loading.

#### EPIC-08 — Autosave status

> - **Autosave status** stands in the heading of Your Reflection; each field shows its count
> against 2,000 and stops at the limit. A draft version conflict is a warning banner in the
> section with **Load the latest answers**; the fields are read-only until then.

## Existing code

Paths are under `apps/web/src/`; `FR` = `features/reflections`, `RV` = `FR/components/reflection-view`.
The contract is `US-08-06-web/spec.md` (Save states, BFF and data): `GET` and `PUT
/api/reflections/weeks/{week}/answers`, refusals `409 stale_write` and `409 week_finalized`.

| What | Where | Use |
| --- | --- | --- |
| `createAnswersAutosave` | `FR/utils/answers-autosave.ts` | the save states. `apply()` ends a `stale` outcome whose read differs in `failed`: the conflict state starts here. `locked` is the model of a state that sends nothing |
| `useAnswersAutosave` | `FR/hooks/use-answers-autosave.ts` | reads the answers once after `stale_write`; passes reads to `receive`; the page re-read hold |
| `useWeekAnswers`, `getWeekAnswers` | `FR/hooks/`, `FR/requests/` | the read of the answers; a failure is a value |
| `useYourReflection` | `FR/hooks/use-your-reflection.ts` | when the section is shown; `headingRef` |
| `AutosaveStatus`, `SaveAnswersOutcome` | `FR/types.ts` | `stale` carries the answers read, or `null` when that read failed |
| `ReflectionAnswers`, `SaveStatus`, `AnswerField` (`isReadOnly`) | `RV/` | the card; its Locked banner |
| `Banner` (`tone="warning"`, `action`) | `components/ui/banner` | the conflict banner; its role is `alert` |
| `Button` (`keepFocus`, `isLoading`), `useRetryButton` (`focusTarget`) | `components/ui/button`, `hooks/` | a busy button that keeps the focus, then hands it on (§9a) |
| `useErrorToast` | `hooks/` | a toast of a failed action |
| `renderReflection` and its helpers | `test/your-reflection-harness.tsx` | component tests; both specs in `RV/` repeat a setup that can move here |
| `openPastWeek`, `ANSWERS_ROUTE` | `apps/web/e2e/reflection-answers.browser-spec.ts` | browser checks; a `PUT` through `bffCall` makes the newer answers |

Traps for `SPECIFICATION` and `PLANNING`:

- **Load can silently do nothing.** During the conflict a page re-read may already have put the newer
  answers in the query, while `receive()` ignores them in every unsaved state. A refetch with equal data
  keeps the same reference (TanStack structural sharing), so the effect on `outcome` does not run
  again. Load has to hand its result to the store itself.
- **Text typed during the refused save must not go out.** `end('failed')` turns waiting text into
  `waiting`, and its timer would send it to a second refusal. The conflict drops the wait, as
  `week_finalized` does, and keeps the text in the fields. Leaving then sends nothing.
- **The page re-read.** `useRereadHold` is on in `failed`, off in `locked`. With the hold on during the
  conflict, a week finalized elsewhere stays Pending on the page (Q3).
- **The answers `GET` is `200` on a finalized week too.** Load alone does not tell that the week is
  finalized; the next save, or the review, does.
- **`isShown`** counts every status except `untouched` and `saved` as unsaved: after a Load on a week the
  review calls finalized, the section goes.
- **`useStaleEdit` (§7) does not fit:** it re-reads with a page refresh or resets a form, and shows
  `errors.unexpected` for an unchanged `version`.
- **Existing tests this story makes wrong:** `RV/your-reflection-saving.spec.tsx`, "never overwrites
  answers changed elsewhere"; `FR/utils/answers-autosave.spec.ts`, "matches no save sent with an older
  base version" and, under "keeps the base version when the read %s", the case "gives other answers".
  Its case "fails" depends on Q1.
- **No answer text in a log, an error or a URL** (NFR-004).

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | What does the heading show during the conflict? | No status and no Retry; the banner is the message | `reflection.js` (`saveStatus`) |
| R2 | Where does the banner stand? | Under the line "Every answer is optional…", which stays, and above the fields. (The Locked banner replaces that line.) | `reflection.js` (`reflection`) |
| R3 | A toast for the conflict? | No: a banner is inline status | FR-049, last bullet |
| R4 | Is the user asked before the text is replaced? | No. The banner says that it is replaced; read-only text can still be copied | mockup; FR-050 |
| R5 | Is a refused save always a conflict? | No. When the read after it equals a save of this page, that save counts as done | `US-08-06-web/spec.md`, AC-3 and Save states |
| R6 | Does Load read again, or take the answers read after the refusal? | It reads again, the answers only: that earlier read can be old by now | D-08-14; epic §6 |
| R7 | What does the heading show after Load? | Nothing, as on opening: the three states appear only after a change | `US-08-06-web/spec.md`, Save states (Untouched) |
| R8 | The user leaves during the conflict? | Nothing is sent and nothing is asked; the week opened again shows the server's answers. The typed text is lost, as that of a failed save | `US-08-06-web/spec.md`, AC-4, AC-6; FR-050 |
| R9 | Another save lands between Load and the next save? | A new conflict, with the same banner | ADR-012 |
| R10 | A stale save on a finalized week? | The api answers `week_finalized`, never `stale_write` | `US-08-06-api/spec.md`, Errors → Precedence |
| R11 | The session ended when Load reads? | The page is replaced, as for every read of the answers | §7; `useSessionClearRedirect` |
| R12 | Is AC-3 delivered? | Yes, by US-08-06-web: a save refused with `week_finalized` gives read-only fields, a banner, no Retry, and a re-read of the review that shows Finalized (online) | `US-08-06-web/spec.md`, AC-7 |

Texts the mockup gives:

| Element | `en` | `uk` |
| --- | --- | --- |
| Title | These answers were changed somewhere else | Ці відповіді змінено в іншому місці |
| Text | Your last change was not saved, because a newer version of the answers exists (another tab or device). Load it to go on; the text typed here since then is replaced. | Вашу останню зміну не збережено, бо існує новіша версія відповідей (інша вкладка чи пристрій). Завантажте її, щоб продовжити; текст, набраний тут після цього, буде замінено. |
| Button (`outline`, `refresh-cw`) | Load the latest answers | Завантажити останні відповіді |

## Questions for the human

### Q1 [states] — blocking

- **Question:** A save is refused with `stale_write`, but the answers cannot be read after it. Conflict
  banner or Save Failed?
- **Why it matters:** AC-1 asks for the banner when a newer draft exists. Without that read the page
  cannot tell a real conflict from its own save whose answer was lost (R5), and the banner would make
  the user replace text that is already saved.
- **Recommended:** Save Failed with Retry, as today. Retry is refused and reads again: the banner comes
  only when a read shows other answers.

### Q2 [states] — blocking

- **Question:** What does the page show while Load the latest answers reads, and when that read fails?
- **Why it matters:** Neither the mockup nor the ACs show it. A failed press must not lose the typed text
  or leave the user without a way on.
- **Recommended:** While it reads, the button is busy and the banner, the text and the read-only fields
  stay. When it fails they stay too, the button can be pressed again, and an error toast says that the
  latest answers could not be loaded (FR-049). New texts: "Couldn't load the latest answers. Try again."
  / «Не вдалося завантажити останні відповіді. Спробуйте ще раз.»

### Q3 [states] — blocking

- **Question:** The conflict banner is shown and the week is then finalized elsewhere. What does the
  page show?
- **Why it matters:** AC-3 starts from a save, and during the conflict none is sent. The banner would go on
  offering to load answers that can no longer be edited.
- **Recommended:** The page goes on re-reading its data during the conflict. When the review says
  Finalized, the banner of a finalized week from US-08-06-web replaces the conflict banner: the text
  stays, read-only, and there is no Load. If Load is pressed before the page knows, the next save is
  refused and AC-3 applies.

### Q4 [a11y]

- **Question:** Where does the focus go when Load succeeds and its button disappears?
- **Why it matters:** Web-patterns §9a sends it to the page title, the top of a long page. US-08-06-web
  made an exception for Retry: the heading Your Reflection.
- **Recommended:** The same heading. The three fields follow it in the Tab order. A focus that is
  elsewhere stays.

### Q5 [acceptance]

- **Question:** Does AC-3 stay in this story, since US-08-06-web already delivers it (R12)?
- **Why it matters:** The same behaviour would be specified and tested twice.
- **Recommended:** Keep AC-3, covered by the tests that exist; new work and tests only for Q3.

## Needs an ADR

None.

## Drift

- The mockup text says the text typed here "since then" is replaced. Load replaces all three answers,
  the refused change included (AC-2). The approved text is kept unless the owner changes it.
- AC-3 repeats `US-08-06-web/spec.md` AC-7 (Q5).

## Mockups (web)

- `docs/design/mockups/epic-08-weekly-reflection/02-reflection-week.html`, state **Draft version
  conflict**, with `reflection.js` (`reflection`, `saveStatus`). Not this story: the Finalize row under it.
