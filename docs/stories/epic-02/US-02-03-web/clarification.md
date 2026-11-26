---
artifact_type: clarification
story: US-02-03-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-26T20:34:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-03-web/story.md, version: 2 }
---

# US-02-03-web — Clarification

## Questions

### Q1 [states] — Unknown, foreign or malformed ID

- **Status:** answered
- **Question:** What does the page show for an unknown ID (`404 project_not_found`), another Workspace's Project (`403 forbidden`) and a malformed ID (`400 validation_failed`)? Options: (a) `notFound()` from the gate + a localized `not-found.tsx` in the `projects/[id]` segment, inside the app shell, same content for all three; (b) an in-page state block from the gate, same for all three; (c) separate "not found" and "no access" texts.
- **Why it matters:** The mockup 03 note says "the standard Not Found page", but the only one (`app/global-not-found.tsx`) is English only and outside the app shell (conflicts with AC-5). Inside `<Suspense>` (D-02-05) `notFound()` keeps HTTP `200` + `noindex`. The answer fixes the component, the message keys and the tests.
- **Recommended:** (a): one look for all three, so a foreign ID is not distinguishable (NFR-002); localized and in the shell. Copy: "Project not found" / «Проєкт не знайдено», "It may not exist, or you can't open it." / «Можливо, його не існує або у вас немає до нього доступу.», link back to Projects. Status `200` + `noindex` accepted.
- **Answer:** "(a) not-found сторінка (Recommended)"
- **Decision:** 404, 403 and 400 from the read all call `notFound()` in the gate; a localized `not-found.tsx` in the `projects/[id]` segment renders inside the app shell with the recommended en/uk copy and a link to Projects; one look for all three; HTTP `200` + `noindex` accepted.

### Q2 [states] — Empty description

- **Status:** answered
- **Question:** What does the Details card show when `description` is `null`?
- **Why it matters:** One rendering branch, one message key and a test.
- **Recommended:** Keep the Description row with a muted "No description" / «Без опису».
- **Answer:** "«Без опису» (Recommended)"
- **Decision:** A `null` description shows the Description row with muted "No description" / «Без опису».

### Q3 [design] — Page title

- **Status:** answered
- **Question:** Static page `<title>` ("Project · Archipelago" / «Проєкт · Archipelago») or one with the Project name?
- **Why it matters:** A title with the name needs a second read in `generateMetadata`, outside the page's `<Suspense>` gate, with its own not-found and error titles.
- **Recommended:** Static, localized title like the Account and Create pages.
- **Answer:** "Статичний (Recommended)"
- **Decision:** Static localized title "Project · Archipelago" / «Проєкт · Archipelago»; no second read in `generateMetadata`.

### Q4 [navigation] — Back link before the list exists

- **Status:** answered
- **Question:** The back link "Projects" goes to `/<locale>/projects`, which has no page until US-02-02-web. Link it now, without a filter parameter?
- **Why it matters:** The link 404s until US-02-02-web lands; the filter parameter of the page URL is US-02-02-web's to decide.
- **Recommended:** Link `/<locale>/projects` now, without a query, for Active and Archived alike.
- **Answer:** "Зараз, без фільтра (Recommended)"
- **Decision:** Back link to `/<locale>/projects` with no query, for Active and Archived; it 404s until US-02-02-web lands (accepted).

## Decisions

- C1 (Q1): unknown, foreign and malformed IDs → `notFound()` → localized segment `not-found.tsx` in the shell, same copy for all three.
- C2 (Q2): `null` description → muted "No description" row.
- C3 (Q3): static localized page title.
- C4 (Q4): back link `/<locale>/projects`, no query.

## Assumptions

## Out of scope

- Edit and Archive actions (US-02-04-web), Restore (US-02-05-web); Delete never (PRJ-AC-039).
- Goal data and Create Goal (EPIC-03); the Goals section is empty (D-02-01).
- The Projects list page and its filter parameter (US-02-02-web).
- Dates (`createdAt`, "Last updated") — not shown.

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(protected)/projects/[id]/page.tsx` per pattern 06 / D-02-05: async gate inside `<Suspense>`, server-only `lib/api/get-project.ts` via the generated client; session end → `/api/session/clear` redirect (R1–R3).
- States: loading skeleton (mockup 03 `loading`), error with "Try again" client leaf calling `router.refresh()` (R4), not-found (C1: `notFound()` for 404/403/400, segment `not-found.tsx` in the shell, en/uk copy, link to Projects).
- Active view: back link (C4), title with priority badge (R5), Details card — Description (C2 for `null`, `whitespace-pre-line break-words`), Priority "P1 · High focus", Status badge (R6); Goals card "No goals yet" / "Goals of this project will appear here." (R7, D-02-01 b).
- Archived view: Archived title badge, `info` banner "This project is archived" (R13), Status Archived; no edit/create action (PRJ-BR-015).
- No Activity tab, no aggregate progress, no Delete, no dates (R8, R10).
- Static localized `<title>` (C3); all strings in `en` and `uk` (R12, R13); `max-w-6xl` column (R9); 360 px without horizontal scroll.
- Tests: server reader (200/401/403/404/400/5xx mapping), page states, archived vs active, null description, not-found copy in both locales, error retry leaf.
- Manual checks at HUMAN_ACCEPTANCE: 360 px; the end-to-end Create → Details landing (D-02-13).

## Story changes

- AC-1 changed to: Given my Active Project, when I open `/<locale>/projects/<id>`, then I see its Name, Priority (P1/P2/P3), Description ("No description" when empty), Active state and a Goals section with "No goals yet", with no Activity tab, no aggregate progress, no dates and no Delete action. _(PRJ-AC-013, PRJ-AC-039, PRJ-BR-005, D-02-01, epic §10 corrections)_
- AC-3 changed to: Given an ID with no Project, a Project of another Workspace or a malformed ID, then the page shows the same localized "Project not found" page inside the app shell, with a link to Projects and no Project data. _(PRJ-AC-036, NFR-002)_
- AC-5 add at the end: The page title is "Project · Archipelago" / «Проєкт · Archipelago».
- UI line: "(states 03 and 06)" → "(states `active`, `archived`, `loading`, `error`)".
- Notes: replace "The wording and form of the not-found / no-access state are settled at CLARIFICATION. Blocked at CLARIFICATION by D-02-01 until it is decided." with "Unknown, foreign and malformed IDs share one localized not-found page (C1). The back link goes to `/<locale>/projects` (C4). The Create → Details landing is checked manually at acceptance (D-02-13)."
