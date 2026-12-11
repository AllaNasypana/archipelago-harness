---
artifact_type: specification_review
story: US-00-25-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-08T12:20:01Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-25-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/context.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-25-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-25-web/spec.md, version: 2 }
verdict: PASS
---

# US-00-25-web — Spec review

## Verdict

PASS. Spec v2 covers every story AC, C1–C5 and the Spec checklist, and both blocking findings from v1 are resolved. The findings below are non-blocking. The plan can settle them.

## Previous findings (v1)

| #     | Status   | Where now                                                                                               |
| ----- | -------- | ------------------------------------------------------------------------------------------------------- |
| F1    | resolved | context v3 quotes NFR-005 → Dialogs and D-03-08 (2); spec AC-3a and the Modal bullet                    |
| F2    | resolved | `formatMonthYear`, `formatWeekdayLong`, and the rule that no library default text is rendered (C2, R12) |
| F3–F8 | resolved | `p-2`, "month steps stop" dropped, AC-4 rewritten, `aria-labelledby`, `register` kept, AC map           |

## Findings

| #   | Severity     | Area        | Spec location                  | Finding                                                                                                                                                                                                                                 | Fix                                                                                                                                     |
| --- | ------------ | ----------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| F9  | non-blocking | a11y        | Strings, trigger name          | `aria-labelledby` needs the id of the form label, but `Field` renders `Label htmlFor={id}` with no id. No changed file gives the label one.                                                                                             | The plan names the source of the label id (for example, `Field` sets `${id}-label`) and lists the file under Changes.                   |
| F10 | non-blocking | Keyboard    | AC-3, `use-date-picker.ts`     | Pattern 10a: `useSelect` ignores a held Enter on the closed trigger. A native button fires a click on every repeated Enter keydown. A held Enter would therefore open the calendar, choose the focused day, close it and open it again. | Ignore `event.repeat` Enter on the trigger and on a day, as `useSelect` does, and cover it with a test.                                 |
| F11 | non-blocking | Testability | AC-7, Open points              | jsdom cannot test "no horizontal scroll at 320 px". The manual check names only AC-3 and AC-4.                                                                                                                                          | Add AC-7 (320 px, `en` and `uk`, field closed and open) to the manual-check row, or name an automated proxy such as the class contract. |
| F12 | non-blocking | Styles      | UI states → Out of range       | The day uses `opacity-50` from the mockup. Pattern 9a says `disabled` and `aria-disabled` look the same at 60% opacity.                                                                                                                 | Use the shared disabled look, or record that the mockup value is a deliberate exception.                                                |
| F13 | non-blocking | Design      | Design → day cell              | The mockup's today cell is also `font-semibold text-primary`, and the spec lists only the ring.                                                                                                                                         | Copy the full mockup tone, so today is not marked by the ring alone.                                                                    |
| F14 | non-blocking | Edge        | `calendar-date.ts` `yearRange` | The clamp reaches years 1–99. `Date.UTC(y, …)` maps 0–99 to 1900–1999, so `toUtcDate` must use `setUTCFullYear`.                                                                                                                        | Use `setUTCFullYear` in `toUtcDate` and add a unit vector for `0050-01-01`.                                                             |
| F15 | non-blocking | States      | AC-2, gates                    | The spec does not say which state wins when today's read fails together with another state: Create with no Projects, or Edit with a non-editable Goal (redirect).                                                                       | The plan states the order: the Goal or Projects outcome first, then today.                                                              |

## Checked

- **Coverage:** OK. The AC map covers story AC-1 to AC-5. C1–C5 map to AC-1, AC-1, the i18n table, AC-6, AC-3 and AC-2, and every Spec-checklist item has a home.
- **Testability:** F11. Every other AC is observable on its own. Error and edge cases each have their own AC: AC-2 for a failed today, AC-6 for an api error, AC-5 for dimmed days.
- **Context:** OK. I opened BRD NFR-005, D-03-08 and the ADR-020 "Named styles" bullet. Each matches its quote, and nothing next to them binds the story beyond the packet. I ran the seven Intl styles on Node v24.22.1 (`.nvmrc`), and their outputs match the spec's table exactly. That includes `year: 'numeric'` in `uk-UA` → "2026".
- **Faithfulness:** OK. The 1–9999 clamp comes from D-03-16. Clear shows only when there is a value, an outside click closes the panel, and the Tab order follows `ui.datePicker` in `_shared/mockup.js`.
- **Boundaries:** OK. `requireToday` lives in `features/goals` and is server-only. `components/ui` and `src/hooks` import only `@/features/i18n`, and helpers live in `lib/utils` (§8). No `date-fns` is imported and no `Intl` is used outside `features/i18n`.
- **Security:** OK. No route handler or cookie changes. Today is read on the server, a `session_*` code redirects through `redirectIfSessionEnded`, and no token reaches the client.
- **Contract:** OK. `getToday(): Promise<Result<Today>>` with `Today.today` matches `lib/api/get-today.ts`. `errors.calendar_date` stays an api code, and `deadlineVectors` is kept (ADR-004).
- **Design (web):** F12 and F13. The spec names the mockups, has no corrections and leaves the app shell untouched. It covers all UI states, and the `en` and `uk` keys (R6, C3) live under the existing `fields` namespace.
- **Ops:** Not applicable.
- **Conventions:** OK. The spec follows ADR-006, ADR-014, ADR-017 and ADR-020. D-03-50 approved the dependencies, and their versions are pinned exactly.
- **Size and quality:** OK. The size exception is justified in the story Notes, and the spec has no speculative props or copied rule text. F9, F10, F14 and F15 are details for the plan.
- **Risk:** `normal` matches. The story has no migration, no auth or session change, and no new route.
