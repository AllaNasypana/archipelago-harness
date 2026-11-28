---
artifact_type: clarification
story: US-02-01-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T14:25:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
---

# US-02-01-web — Clarification

## Questions

### Q1 [dependencies] — How AC-3 is met before Details and List exist (blocking)

- **Status:** answered
- **Question:** `/projects/[id]` (US-02-03-web) and `/projects` (US-02-02-web) do not exist while
  this story is active. How is AC-3 ("I land on the new Project's Details and the Projects list
  includes it") met now? (a) navigate to `/<locale>/projects/<id>` anyway (404 until US-02-03-web),
  tests assert the URL, the list is covered by invalidating a `['projects']` query-key prefix that
  US-02-02-web must use; (b) pause and deliver US-02-03-api/web first.
- **Why it matters:** whether AC-3 is fully testable here, and whether a feature query-key
  convention is fixed now for later stories.
- **Recommended:** (a); record the `['projects']` key prefix as an epic decision.
- **Answer:** "Navigate now (Recommended)"
- **Decision:** Option (a); recorded as D-02-13.

### Q2 [navigation] — Cancel target (blocking)

- **Status:** answered
- **Question:** Where does Cancel lead? The epic names no target.
- **Why it matters:** the link's `href`, its test, and what onboarding overrides.
- **Recommended:** `ButtonLink` to `/<locale>/projects`, no prompt; onboarding supplies its own
  (D-01-09). A 404 until US-02-02-web ships.
- **Answer:** "/projects link (Recommended)"
- **Decision:** C1.

### Q3 [scope] — Reuse shape for onboarding and Edit

- **Status:** answered
- **Question:** (a) `CreateProjectForm` with an optional `onCreated(project)` prop (default: go to
  Details) plus a separate fields component Edit can reuse, no onboarding wrapper; (b) only what
  this page needs.
- **Why it matters:** AGENTS.md §5 forbids speculative abstractions; D-01-09 asks for this one.
- **Recommended:** (a), limited to the callback prop and a fields component.
- **Answer:** "Callback + fields (Recommended)"
- **Decision:** C2.

### Q4 [design] — Mockup elements beyond the form

- **Status:** answered
- **Question:** Which of breadcrumb, illustration, card radios with hints, counter, "Create
  Project →" are built?
- **Why it matters:** new components or assets, and the 360 px layout.
- **Recommended:** heading + subtitle, card radios with hints, counter, Cancel + Create Project
  (arrow `aria-hidden`); skip illustration and breadcrumb; stack to one column on narrow widths.
- **Answer:** "Form essentials (Recommended)"
- **Decision:** C3.

### Q5 [copy] — Texts in `en` / `uk`

- **Status:** answered
- **Question:** Confirm the copy listed in context.md Q5 (title, subtitle, labels, placeholders,
  priority hints, buttons, pending text, duplicate message mentioning archived projects, `is_in`).
- **Why it matters:** archived names stay reserved (PRJ-BR-009); the duplicate text decides whether
  that is explained.
- **Recommended:** as listed; generic `min_length` / `max_length` texts stay shared.
- **Answer:** "accept your recommendation"
- **Decision:** C4.

### Q6 [states] — Description counter and over-limit

- **Status:** answered
- **Question:** Block typing past 1,000 (`maxLength`) or allow it with an error on submit? What
  does the counter count, and in which number format?
- **Why it matters:** `maxLength` makes AC-2's over-limit error unreachable; grouped numbers need
  an ADR (web-patterns §10).
- **Recommended:** no `maxLength`; counter = trimmed length in UTF-16 units, "n / 1000" ungrouped
  in both locales, field hint via `aria-describedby`, `destructive` with the error over the limit.
- **Answer:** "Soft limit, n / 1000 (Recommended)"
- **Decision:** C5.

### Q7 [states] — Duplicate after an ambiguous failure

- **Status:** answered
- **Question:** After a timeout the repeat may get `409` for the user's own new Project. Anything
  beyond the duplicate error?
- **Why it matters:** the user may believe the create failed.
- **Recommended:** nothing extra: the Q5 duplicate text plus invalidating `['projects']` after any
  failure (ADR-016 §6).
- **Answer:** "Nothing extra (Recommended)"
- **Decision:** C6.

## Decisions

- D-02-13 (Q1): `['projects']` query-key prefix for the feature, invalidated by every Project
  mutation; Create navigates to `/<locale>/projects/<id>` now; tests assert the URL; end-to-end
  landing and list inclusion are checked at US-02-03-web / US-02-02-web acceptance.
- C1 (Q2): Cancel is a `ButtonLink` to `/<locale>/projects`, no prompt (404 until US-02-02-web);
  the onboarding step supplies its own (D-01-09).
- C2 (Q3): `CreateProjectForm` (client) takes an optional `onCreated(project)`; the default
  navigates to Details. Name / Priority / Description live in a separate fields component that
  US-02-04-web reuses. No onboarding wrapper, no other options.
- C4 (Q5): Copy as in context.md Q5 — en / uk: title "Create Project" / «Створити проєкт»;
  subtitle "Add a new area of focus to organize your goals." / «Додайте нову сферу фокусу, щоб
  упорядкувати свої цілі.»; Name "Project name" / «Назва проєкту», placeholder "e.g. Build a
  portfolio" / «напр., Створити портфоліо»; Priority "Priority" / «Пріоритет», hints "High focus /
  Medium focus / Lower focus" / «Високий фокус / Середній фокус / Нижчий фокус»; Description
  "Description (optional)" / «Опис (необов'язково)», placeholder "What is this project about?" /
  «Про що цей проєкт?»; Cancel / «Скасувати»; "Create Project" / «Створити проєкт»; pending
  "Creating…" / «Створення…»; `project_name_taken` "A project with this name already exists.
  Archived projects count too." / «Проєкт із такою назвою вже існує. Архівні проєкти теж
  враховуються.»; `is_in` "Choose a priority." / «Оберіть пріоритет.». Generic `min_length` /
  `max_length` texts stay shared.
- C3 (Q4): Built: heading + subtitle, Priority card radios with hints, Description counter,
  Cancel + Create Project (arrow icon `aria-hidden`); one column at narrow widths.
- C5 (Q6): No `maxLength` on Description; the counter shows the trimmed length in UTF-16 units
  as ungrouped "n / 1000" in both locales, is the field's hint (`aria-describedby`, not a live
  region) and turns `destructive` with the error over the limit.
- C6 (Q7): A `409` after an ambiguous failure gets only the C4 duplicate text; `['projects']` is
  invalidated after any failed create (ADR-016 §6, D-02-13).

## Assumptions

- A1 (R1–R18): The repository answers in context.md stand; the human vetoed none, including R17
  (client helpers `useErrorToast`, `useSessionEndedRedirect`, `nextMacrotask`, `errorText` move
  from `features/auth` to `src/hooks` / `src/lib/utils` with their specs, behavior unchanged).

## Out of scope

- Mockup illustration and breadcrumb (Q4).
- The `/projects` and `/projects/[id]` pages (US-02-02-web, US-02-03-web); their end-to-end
  check is at those stories' acceptance (D-02-13).
- Grouped number formatting in the counter (needs an ADR, web-patterns §10).
- EPIC-06 onboarding wrapper (progress indicator, Skip Setup) (Q3, D-01-09).

## Needs an ADR

- None (Q6 took the ungrouped counter).

## Spec checklist

- Route `app/[locale]/(protected)/projects/create/page.tsx` with `generateMetadata` (R1, R2).
- BFF route: `withSameOrigin` POST, Zod-parsed and rebuilt body, `lib/api` adapter with live
  access token and timeout, response/error mapping for `201`, `400` codes, `401 session_*`,
  `409 project_name_taken`, timeout/5xx (R3, R4, contract of US-02-01-api).
- Zod schema mirroring ADR-015 name normalization, D-02-07/12 description, D-02-08 control
  characters, Priority enum; specs iterate `storedNameVectors` / `descriptionVectors` and assert
  `stored` (R5, ADR-004).
- Components: `CreateProjectForm` with `onCreated` default (C2), shared fields component, Priority
  radio-card group and Textarea primitives with §9a states and a11y (R18), counter (C5).
- Mutation hook: submit lock, `isLoading`, `setError` for 409 (R7), toast for failures (R8),
  invalidation of `['projects']` on success and failure (D-02-13, C6), no retry, session redirect.
- Navigation: success → `/<locale>/projects/<id>`; Cancel → `/<locale>/projects` (D-02-13, C1).
- UI states: Default, Validation, Duplicate, Loading, Error; 360 px stacking (C3, R16).
- Every string in `en` and `uk` (C4, R15); new error keys `is_in`, `project_name_taken`.
- Shared-helper move from `features/auth` (A1/R17) with unchanged behavior and moved specs.
- AC → test mapping per ADR-001.

## Story changes

- AC-1 changed to: Given `/<locale>/projects/create`, then Name and Description are empty, P1, P2
  and P3 are offered with none selected, Description shows a counter "n / 1000" of its trimmed
  length, and Cancel links to `/<locale>/projects`. _(PRJ-AC-005, PRJ-BR-011, UF-01 step 2; C1,
  C5)_
- AC-3 changed to: Given a valid form, when I submit, then the submit cannot be repeated while it is
  pending, and on success the form hands the created Project to its caller (`onCreated`): on this
  page I am navigated to `/<locale>/projects/<id>` and the `['projects']` queries are invalidated;
  the onboarding step of EPIC-06 can supply its own continuation instead. _(PRJ-AC-007,
  PRJ-AC-008, PRJ-BR-021, D-01-09, D-02-13)_
- Notes: replace "Where Cancel leads is settled at CLARIFICATION (the epic names no target)." with
  "Cancel → `/<locale>/projects` (C1). The `/projects` and `/projects/[id]` pages come with
  US-02-02-web and US-02-03-web (D-02-13). Client helpers shared with `auth` move to `src/hooks` /
  `src/lib/utils` (context R17)."
