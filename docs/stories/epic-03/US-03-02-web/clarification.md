---
artifact_type: clarification
story: US-03-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T12:02:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-02-web/story.md, version: 2 }
---

# US-03-02-web — Clarification

The human vetoed none of the repository answers R1–R15 in `context.md`.

## Questions

### Q1 [scope] — The ADR-020 `Intl` scan and `browser-time-zone.ts` (blocking)

- **Status:** answered
- **Question:** ADR-020 requires a spec that scans `src/` for `Intl.*` / `toLocale*String` outside
  `features/i18n`. `features/auth/utils/browser-time-zone.ts` already calls
  `Intl.DateTimeFormat().resolvedOptions()` (timezone detection at registration), and two specs
  mention `Intl.DateTimeFormat`. How does the scan treat them? (a) target the formatting calls,
  skip `*.spec.*`, name `browser-time-zone.ts` as the one exception with its reason; (b) move
  `browserTimeZone` into `features/i18n`, no exception.
- **Why it matters:** the scan's exact pattern and exception list are a test of this story; (b)
  changes `auth` code outside the story's feature.
- **Recommended:** (a) — ADR-020 "One place" is about display formatting; `auth` stays untouched.
- **Answer:** "Виняток (Recommended)"
- **Decision:** C1.

### Q2 [design] — How the Progress section draws the value (blocking)

- **Status:** answered
- **Question:** Mockup 09 draws a decorative bar with `style="width: N%"`; pattern 09 forbids
  `style={{}}`. (a) native `<progress max="100">` (`aria-hidden`, percentage stays as text),
  styled once as a shared primitive/class; (b) percentage text only; (c) an allowed inline `width`
  exception.
- **Why it matters:** markup, styles and the primitive the Goals List (US-03-04-web) reuses.
- **Recommended:** (a).
- **Answer:** "<progress> (Recommended)"
- **Decision:** D-03-18.

### Q3 [design] — Move shared Project components to shared homes

- **Status:** answered
- **Question:** Move the page header, `DetailRow`, Priority badge + classes, the load-retry hook and
  the priority labels/hints out of `features/projects` into `components/ui`, `src/hooks` and a
  shared message namespace (a), or import them through `@/features/projects` (b)?
- **Why it matters:** apps/web/AGENTS.md "Shared code moves … only after a second feature needs
  it"; (a) touches `projects` files and their specs.
- **Recommended:** (a), no behaviour change.
- **Answer:** "Перенести (Recommended)"
- **Decision:** C2.

### Q4 [copy] — Strings the mockup does not draw

- **Status:** answered
- **Question:** Accept: "No deadline" / "Без дедлайну"; Not Found header "Goal" / "Ціль", "Goal not
  found" / "Ціль не знайдено", "Check the link, or open it from your Goals." / "Перевірте
  посилання або відкрийте її зі списку цілей."; `<title>` "Goal · Archipelago" / "Ціль ·
  Archipelago"?
- **Why it matters:** `en`/`uk` keys and component tests.
- **Recommended:** as listed (mirror Project Details).
- **Answer:** "так, приймаю"
- **Decision:** C3.

### Q5 [states] — When the 100% hint shows

- **Status:** answered
- **Question:** Show the 100% hint only when `active`, not archived and Project not archived (a), or
  whenever `active` at 100 (b)? The locked hint shows for every Completed Goal.
- **Why it matters:** a misleading "mark it as completed" hint on a read-only Goal.
- **Recommended:** (a).
- **Answer:** "Лише коли доступно (Recommended)"
- **Decision:** C4.

### Q6 [navigation] — Back link to `/goals` before the list exists

- **Status:** answered
- **Question:** The back link points to `/<locale>/goals`, which renders Not Found until
  US-03-04-web. Keep it?
- **Why it matters:** a dead link between this story and US-03-04-web.
- **Recommended:** keep it — route fixed by epic §3; the sidebar already links there.
- **Answer:** "Залишити (Recommended)"
- **Decision:** C5.

## Decisions

- C1 (Q1): The ADR-020 scan spec looks in `apps/web/src` (non-spec files) for the formatting calls
  `new Intl.DateTimeFormat`, `Intl.NumberFormat`, `Intl.PluralRules`, `toLocaleString`,
  `toLocaleDateString`, `toLocaleTimeString` outside `features/i18n`; `*.spec.*` files are skipped;
  `features/auth/utils/browser-time-zone.ts` is the one named exception, with its reason (timezone
  detection, not display). `auth` code is not changed.
- D-03-18 (Q2): Goal progress is drawn as the percentage text plus a decorative native
  `<progress max="100">` (`aria-hidden`), styled once as a shared primitive; no inline `style`.
  Recorded in the epic's decisions.md (binds US-03-04-web).
- C2 (Q3): The page header (back link, focusable `h1`, badges, actions slot), `DetailRow`, the
  Priority badge and its classes move to `components/ui`; the load-retry hook to `src/hooks`; the
  priority labels and hints to a shared message namespace. `features/projects` imports them from
  there; its behaviour and tests stay the same (specs move with the code).
- C3 (Q4): Strings: Deadline `null` → muted "No deadline" / "Без дедлайну"; Not Found header
  "Goal" / "Ціль", title "Goal not found" / "Ціль не знайдено", text "Check the link, or open it
  from your Goals." / "Перевірте посилання або відкрийте її зі списку цілей."; `<title>` "Goal ·
  Archipelago" / "Ціль · Archipelago".
- C4 (Q5): The 100% hint shows only when `status` is `active`, `progress` is 100, `archived` is
  false and `project.archived` is false; the locked hint shows for every `completed` Goal,
  archived or not.
- C5 (Q6): The back link "Goals" points to `/<locale>/goals` now; it renders Not Found until
  US-03-04-web delivers the list.

## Assumptions

- None.

## Out of scope

- Page actions (Edit, Archive, Restore, Complete, Reopen) and their dialogs — US-03-06/07/08-web.
- Overdue badge — US-03-12-web.
- Contributions content and Update Progress / Progress History — EPIC-04/05.
- Tabs, Activity feed, Delete — never (GOAL-AC-37, §6.1 correction 8).
- Goals List page at `/goals` — US-03-04-web.

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(protected)/goals/[id]/` (page, `not-found.tsx`), `goals/layout.tsx` with
  `.page-column`; server gate `requireGoal` inside `<Suspense>` (pattern 06), skeleton fallback.
- `lib/api/get-goal.ts` adapter: shape check, only the UI fields (R3); error mapping `404`/`400` →
  Not Found, `403` → Access Denied, `session_*` → redirect, other → load-Error with Try again.
- Components: header with back link, Priority / Status / Archived badges; Details rows (Project
  link with Archived badge when archived, Description or "No description", Priority `P1 · hint`,
  Status, Deadline or "No deadline"); Progress (text + `<progress>` primitive, hints per C4);
  empty Contributions block; banners per R5 with the new `Banner` link slot.
- C2 moves: target paths, the projects imports and specs that move; no behaviour change.
- ADR-020: `features/i18n` functions (calendar date `medium` UTC, percentage), exported from
  `index.ts`; spec with fixed `en-US` / `uk-UA` expectations and normalized whitespace; the scan
  per C1.
- `en` / `uk` keys (R6, R8, C3) and the parity test.
- Tests per ADR-001: adapter, gate mapping, components by role and name for every state of AC-1…4,
  formatters, scan; 320 px check (AC-5) — how it is verified.
- Promote at HUMAN_ACCEPTANCE: pattern 10 formatting rule and scan exception, `<progress>` primitive
  in pattern 09, module map `goals` web feature → delivered.

## Story changes

Edits to story.md, applied after confirmation:

- AC-1: "Deadline)" → "Deadline, or "No deadline" when there is none)"; "a Progress section with
  the value" → "a Progress section with the percentage and a decorative progress bar (D-03-18)".
- AC-2 changed to: Given an Active Goal at 100% that is neither archived nor under an archived
  Project, then the Progress section shows the 100% hint; given a Completed Goal (archived or not),
  then it shows the locked-progress hint and the title has the Completed badge. _(GOAL-AC-22,
  GOAL-AC-25, BR-010, BR-011)_
- Notes add: the `Intl` scan exception for `features/auth/utils/browser-time-zone.ts` (C1); the
  move of the shared Project components to `components/ui`, `src/hooks` and a shared message
  namespace (C2).
