---
artifact_type: clarification
story: US-06-21-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T12:19:30Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-21-web/story.md, version: 2 }
---

# US-06-21-web — Clarification

## Questions

### Q1 [copy, design] — Wording of the weeks lines

- **Status:** answered
- **Question:** Wording of the weeks lines. Mockup `09-goal-details.html` draws Archive: "It is in your plans for Nov 23 – 29 and Nov 30 – Dec 6. It stays there, marked Archived, and these plans will need a review."; Mark as Completed: one bullet "It stays in the plan of this week as completed. It is also in your plan for Nov 30 – Dec 6, which will need a review." README EPIC-03 Dialogs and AC-2 want the stays-line **separate**.
- **Why it matters:** fixes the `en`/`uk` keys, the `li` count and the tests' texts.
- **Recommended:** Archive — one `li` with the mockup sentence (plural forms by week count). Complete — two `li`s: "It stays in the plan of this week as completed." (only when `staysInCurrentWeek`) and "It is in your plan for {weeks}, which will need a review." / "…plans for {weeks}, which will need a review." (only when `weeks` is not empty). README wins over the mockup (Precedence).
- **Answer:** "yes, follow the README wording"
- **Decision:** README wins over mockup 09. Archive: one `li`, "It is in your plan for {weeks}. It stays there, marked Archived, and this plan will need a review." / "…plans for {weeks}. It stays there, marked Archived, and these plans will need a review." by week count, only when `weeks` is not empty. Mark as Completed: two separate `li`s, "It stays in the plan of this week as completed." only when `staysInCurrentWeek`, and "It is in your plan for {weeks}, which will need a review." / "…plans for {weeks}, which will need a review." only when `weeks` is not empty. `uk` texts mirror them with the CLDR plural categories.

### Q2 [acceptance, copy] — The old unconditional Weekly Focus bullets

- **Status:** answered
- **Question:** The current unconditional bullets "If it is in your current Weekly Focus, it stays there, marked Archived." / "…stays there until you change the plan in Weekly Focus." — removed, kept, or kept only when no week line shows? GF-07 and GOAL-AC-28 ask for the retained Weekly Focus entries; D45 and README say a line that does not apply is absent; the mockup drops them.
- **Why it matters:** decides whether a Goal in no plan (and an archive of a Goal completed this week, `weeks: []`) gets any Weekly Focus line.
- **Recommended:** Drop them; the data-driven lines replace them (mockup, D45). An archive with `weeks: []` then has no Weekly Focus line.
- **Answer:** "remove both old bullets"
- **Decision:** The unconditional `weeklyFocus` bullets of the Archive and Mark as Completed dialogs are removed with their `en`/`uk` keys; the data-driven lines of Q1 replace them (BRD D45 over GF-07 / GOAL-AC-28). With `weeks: []` (and, for completion, `staysInCurrentWeek: false`) the dialog has no Weekly Focus line.

### Q3 [copy] — Week format and joining

- **Status:** answered
- **Question:** Week format and joining. Mockup shows ranges without the year ("Nov 23 – 29"); the delivered style is `formatCalendarRange` with the year ("Nov 23 – 29, 2026"). 2–5 ranges need joining ("A, B and C" / "A, B і C").
- **Why it matters:** ADR-020: a new style (no-year range, list join) is added in `features/i18n` with `en`/`uk` expectations.
- **Recommended:** Keep `formatCalendarRange` (one range style everywhere, ranges can cross a year); add one `formatList` (conjunction, `Intl.ListFormat`) in `features/i18n` with its spec.
- **Answer:** "yes, ranges with the year and a new formatList"
- **Decision:** Each week is formatted with the delivered `formatCalendarRange(locale, weekStart, weekEnd)` (with the year); no no-year range style is added. The 1–5 ranges are joined by a new `formatList` (conjunction, "A, B and C" / "A, B і C") in `features/i18n`, with `en` and `uk` expectations in its spec (ADR-020).

### Q4 [states, copy] — Loading and failed-read presentation

- **Status:** answered
- **Question:** Loading and failed-read presentation and texts in the goal dialogs; no mockup draws them (EPIC-02 Archive dialog is text only).
- **Why it matters:** the spec's states table and `en`/`uk` keys; must differ from the existing action-failure `Banner`.
- **Recommended:** Loading: one muted line in the list's place, "Checking your weekly plans…" / "Перевіряємо ваші тижневі плани…", `role="status"`; confirm `aria-disabled`. Failure: destructive `Banner` "Couldn't check your weekly plans." / "Не вдалося перевірити ваші тижневі плани." (`role="alert"`) with an `outline` Try again (`RefreshCw`, `common` label) that repeats the read; confirm stays `aria-disabled`.
- **Answer:** "yes, accept this presentation and these texts"
- **Decision:** Loading: one muted line with `role="status"`, "Checking your weekly plans…" / "Перевіряємо ваші тижневі плани…", where the weeks lines will be; confirm `aria-disabled`. Failed read: destructive `Banner` with `role="alert"`, "Couldn't check your weekly plans." / "Не вдалося перевірити ваші тижневі плани.", and an `outline` Try again (`RefreshCw`, the `common` label) that repeats the read; confirm stays `aria-disabled`. The other consequence bullets stay visible in both states; only the weeks lines wait for the read.

### Q5 [a11y] — Focus during and after the read

- **Status:** answered
- **Question:** Focus during and after the read.
- **Why it matters:** keyboard users and screen readers (NFR-005).
- **Recommended:** Focus opens on Cancel and is never moved by the read; Try again keeps focus while it reloads (`keepFocus`); if it was on Try again when the read succeeds (the button disappears), focus goes to Cancel.
- **Answer:** "yes, accept this focus behaviour"
- **Decision:** The dialog opens with the focus on Cancel and the read never moves it; Try again keeps the focus while the read repeats (`keepFocus`); when the read then succeeds and Try again disappears, a focus that was on it goes to Cancel.

## Decisions

- C1 (Q1): the weeks lines follow README → EPIC-03 → Dialogs: Archive one line, Mark as Completed a separate stays-line and a weeks line; each only when it applies.
- C2 (Q2): the old unconditional Weekly Focus bullets are removed from both dialogs; a Goal in no affected plan gets no Weekly Focus line.
- C3 (Q3): weeks are `formatCalendarRange` ranges with the year, joined by a new conjunction `formatList` in `features/i18n`.
- C4 (Q4): loading is a muted `role="status"` line, a failed read is a destructive `role="alert"` banner with an outline Try again; texts as in Q4; the other bullets stay visible.
- C5 (Q5): focus opens on Cancel, is not moved by the read, stays on Try again during a retry and goes to Cancel when a successful retry removes that button.

## Assumptions

- None.

## Out of scope

- A no-year range style (C3).
- The Archive Project dialog and its read (US-06-22-web).
- Any change to the archive and completion calls themselves (AC-4).

## Needs an ADR

- None.

## Spec checklist

- BFF GET routes and server-only adapters for `getGoalArchiveImpact` and `getGoalCompletionImpact`: `no-store`, expected error codes, session 401 handling (R3).
- The read hook: on every opening, nothing cached (R2); what counts as a failed read (R3).
- Both dialogs' states table: loading, failed read, loaded with weeks, loaded with none, action pending, action failed (C4), with the confirm `aria-disabled` and its handler ignoring clicks (pattern 9a).
- The lines and when each shows (C1, C2), for `weeks` of 0, 1 and 2–5 and `staysInCurrentWeek` true/false; the removed `weeklyFocus` keys.
- `formatList` in `features/i18n` with `en`/`uk` expectations; ranges by `formatCalendarRange` (C3).
- All new `en` + `uk` keys with texts, plural categories included (C1, C4).
- Focus behaviour (C5); Cancel during loading or error (R8); AC-4 unchanged action path (R4).

## Story changes

Edits to story.md, applied after confirmation:

- AC-1 changed to: Given Archive on Goal Details, when the weeks are read, then one line of the
  confirmation's list names the weeks whose plans will need a review, as date ranges with the year;
  with none, that line is absent and the list has no Weekly Focus line. _(GOAL-AC-28; FR-020;
  BR-010 D45)_
- AC-2 changed to: Given Mark as Completed, when the weeks are read, then one line names the weeks
  whose plans will need a review, and a separate line, without a warning, says that the Goal stays
  in this week's plan as completed when it is in it; a line that does not apply is absent and the
  list has no other Weekly Focus line. _(GOAL-AC-23; FR-019; BR-010 D45; WF-AC-42)_
- AC-3 changed to: Given either button, then the dialog opens at once with the focus on Cancel;
  while the weeks load, it says so and its confirm button is `aria-disabled`; when they cannot be
  read, the dialog shows an error with Try again and the button stays `aria-disabled`; Cancel
  changes nothing. _(FR-019, FR-020; GOAL-AC-24; NFR-005; README → EPIC-03 → Dialogs, EPIC-02 →
  Archive dialog)_
- UI line: after "14 Archive confirmation" add "; the list wording as README → EPIC-03 → Dialogs,
  not the merged bullet of state 10".
