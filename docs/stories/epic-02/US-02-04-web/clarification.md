---
artifact_type: clarification
story: US-02-04-web
layer: web
version: 3
status: APPROVED
interview: done
updated_at: 2026-11-27T19:10:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
feedback:
  - at: 2026-11-27T18:43:24Z
    from: HUMAN_ACCEPTANCE
    comment: "500 on rename (fix); Cancel, back link and a successful save return to where Edit was started"
  - at: 2026-11-27T19:01:08Z
    from: SPEC_REVIEW
    key: clarification_gap
    issue: "F8: return-to-origin AC-3 overrides PRJ-BR-022, PRJ-AC-019, UF-03 step 4, epic §4 and C8 with no decision on record; confirm the spec's readings"
---

# US-02-04-web — Clarification

## Questions

### Q1 [states] — the Archived case — blocking

- **Status:** answered
- **Question:** (a) What does `/<locale>/projects/<id>/edit` show for an Archived Project opened
  directly? (b) What happens when a save gets `409 project_archived`?
- **Why it matters:** PRJ-BR-015 "restore before editing" vs UF-03 step 6 / D-02-17 "show its
  current state"; the mockup 04 PROPOSAL has no message that the save failed (PRJ-AC-040). Decides
  the page states, the hook's outcome and the tests.
- **Recommended:** (a) gate redirects (replace) to Details on `status: 'archived'`; (b)
  `router.replace` to Details + `warning` toast "This project was archived, so your changes weren't
  saved." / "Цей проєкт заархівували, тому зміни не збережено."; entered values discarded.
- **Answer:** "Redirect + toast (Recommended)"
- **Decision:** (a) The edit page's gate redirects (replace) to Details when the read returns
  `status: 'archived'`, and no form renders. (b) On `409 project_archived` the hook calls
  `router.replace` to Details and shows a `warning` toast "This project was archived, so your
  changes weren't saved." / "Цей проєкт заархівували, тому зміни не збережено.". The entered values
  are discarded.

### Q2 [bff] — how the page re-reads after a conflict — blocking

- **Status:** answered
- **Question:** How does the page get the current values and `version` after `stale_write`?
- **Why it matters:** ADR-012 Web says "invalidate the resource's query", but the Project is read
  in a server gate (pattern §6); RHF does not take new `defaultValues` by itself. Goes into
  web-patterns §7 for every later edit form.
- **Recommended:** keep the gate read; on `stale_write` `router.refresh()` + invalidate
  `['projects']`; form reinitialised from the new values (keyed by `version`); save blocked until
  the refresh completes; Archived on re-read → Q1.
- **Answer:** "router.refresh (Recommended)"
- **Decision:** On `stale_write` the hook calls `router.refresh()` and invalidates `['projects']`.
  The form is rebuilt from the re-read values and `version` (keyed by `version`). Save stays
  blocked until the refresh completes. If the re-read finds the Project archived, the gate's Q1
  redirect applies. No BFF GET route and no TanStack query for the edit page. Promoted to
  web-patterns §7 at HUMAN_ACCEPTANCE (ADR-012 Consequences).

### Q3 [states] — the conflict message — blocking

- **Status:** answered
- **Question:** Confirm the mockup 04 PROPOSAL "Changed elsewhere" warning banner (`role="alert"`)
  and its copy; when does it go away and where does focus go?
- **Why it matters:** the last PROPOSAL in the EPIC-02 mockups; `Banner` has only the info tone,
  so a `warning` variant is a `components/ui` change (pattern §9).
- **Recommended:** banner as drawn via a `tone` prop on `Banner`; stays until the next submit;
  focus to Name.
- **Answer:** "Warning banner (Recommended)"
- **Decision:** The mockup 04 "Changed elsewhere" PROPOSAL is approved as drawn: a `warning`
  `Banner` (`role="alert"`, new `tone` prop on `components/ui/banner.tsx`) above the form card,
  copy as in the mockup in `en` + `uk`. It stays until the next submit; focus moves to Name; the
  user's unsaved input is dropped.

### Q4 [states] — re-read after a timeout or 5xx (ADR-016 §6 vs AC-5)

- **Status:** answered
- **Question:** After an ambiguous failure, does the page re-read the Project?
- **Why it matters:** a re-read would drop the input (AC-5) or silently take a new `version`
  (NFR-003).
- **Recommended:** no form re-read; keep values and their `version`; invalidate `['projects']`;
  error toast; a repeat after an applied first attempt gets `stale_write` → Q2/Q3.
- **Answer:** "No re-read (Recommended)"
- **Decision:** On a timeout, 5xx or `unexpected` the form keeps the entered values and the
  `version` they were based on; the hook invalidates `['projects']` only and shows the error
  toast; no `router.refresh()`.

### Q5 [dependencies] — D-02-18 (OPEN) and the edit page

- **Status:** answered
- **Question:** Does the edit page follow whatever D-02-18 decides for `403`, with no rule of its
  own?
- **Why it matters:** D-02-18 names US-02-04-web.
- **Recommended:** yes, via `requireProject`; a `403`/`404` on submit → `unexpected` error toast.
- **Answer:** "Follow D-02-18 (Recommended)"
- **Decision:** The edit page reads through `requireProject` and has no `403` rule of its own. A
  `403`/`404` on submit → `unexpected` error toast.
- **Answer (D-02-18, after the harness required it):** "a"
- **Decision (D-02-18):** DECIDED (a): `403` → Access Denied page; delivered by US-00-11-web, which
  switches `requireProject` for Details and Edit together. This story does not build it.

### Q6 [states] — an unchanged save

- **Status:** answered
- **Question:** Is Save Changes enabled when nothing was changed?
- **Why it matters:** the api accepts it and increments `version`; EPIC-02 is silent.
- **Recommended:** enabled; the save succeeds with "Changes saved".
- **Answer:** "Enabled (Recommended)"
- **Decision:** Save Changes is enabled on an unchanged form; the save succeeds and shows "Changes
  saved".

### Q7 [states] — the page's loading frame

- **Status:** answered
- **Question:** What does the edit page show while its gate reads?
- **Why it matters:** mockup 04 "Loading" is the submit state only; pattern §6 needs a fallback.
- **Recommended:** frame (back link, title) + form-card skeleton like `ProjectDetailsFallback`;
  load error reuses `ProjectLoadError`.
- **Answer:** "Both as proposed (Recommended)"
- **Decision:** `<Suspense>` fallback = static frame (back link, title) + form-card skeleton in the
  style of `ProjectDetailsFallback`; load error = `ProjectLoadError` with Try again.

### Q8 [navigation] — history after save and after cancel

- **Status:** answered
- **Question:** Do Save and the Q1 archived redirect use `replace` or `push`?
- **Why it matters:** with `push`, Back after a save returns to a finished edit.
- **Recommended:** `router.replace` for success and the archived redirect; Cancel and back link are
  plain `Link`s.
- **Answer:** "Both as proposed (Recommended)"
- **Decision:** `router.replace` to Details after a successful save and for the archived redirect
  (gate and `409 project_archived`); Cancel and the back link are plain `Link`s to Details.

### Q9 [navigation] — where Save, Cancel and the back link return (re-entry F8) — blocking

- **Status:** answered
- **Question:** The human asked at HUMAN_ACCEPTANCE that Save, Cancel and the back link return to
  the page Edit was started from. Confirm the rule and its readings: (a) list-row Edit → the
  Projects list in the filter it showed (Active or All); (b) Details Edit, an edit URL opened
  directly, or an unknown/tampered origin → Details; (c) the back link reads "Projects" when the
  target is the list; (d) `409 project_archived` and the archived gate redirect always go to
  Details (the Archived badge is shown there).
- **Why it matters:** overrides PRJ-BR-022, PRJ-AC-019, UF-03 step 4, epic §4 ("Save or Cancel →
  `/projects/[id]`") and C8 for the list origin; binds US-02-05-web and later epic review.
- **Recommended:** yes to (a)–(d).
- **Note:** the "(D-02-13/D-02-14)" tag in the rejection comment was written by the orchestrator,
  copying the refs of the old spec AC-3; it asks no change to D-02-13 or D-02-14.
- **Answer:** "Так, (a)–(d) (Recommended)"
- **Decision:** C9 — return target per (a)–(d); recorded as epic decision D-02-20. Replaces C8's
  "Cancel/back are `Link`s to Details" for the list origin; `replace` on success stays.

## Decisions

- C1 (Q1): Archived Project → edit URL redirects (replace) to Details; `409 project_archived` on
  save → replace to Details + `warning` toast; values discarded.
- C2 (Q2): `stale_write` → `router.refresh()` + invalidate `['projects']`; form rebuilt keyed by
  `version`; save blocked until the refresh completes.
- C3 (Q3): "Changed elsewhere" = `warning` `Banner` (`role="alert"`) above the form, until the next
  submit; focus to Name; mockup 04 PROPOSAL approved.
- C4 (Q4): timeout / 5xx / `unexpected` → values and their `version` stay, `['projects']`
  invalidated, error toast, no form re-read, no retry.
- C5 (Q5): edit page follows D-02-18 via `requireProject`; `403`/`404` on submit → `unexpected`
  toast.
- D-02-18 (Q5): DECIDED (a) — `403` → Access Denied page, built by US-00-11-web for Details and
  Edit; recorded in the epic's decisions.md.
- C6 (Q6): Save Changes enabled on an unchanged form.
- C7 (Q7): loading = frame + form-card skeleton; load error = `ProjectLoadError`.
- C8 (Q8): `router.replace` on success and on the archived redirect; Cancel/back are `Link`s.
- C9 (Q9): Save (`replace`), Cancel and back link go to the return target: list-row Edit → Projects
  list in its filter (Active/All), back link "Projects"; otherwise Details; archived → Details.
  Epic decision D-02-20.

## Assumptions

- A1 (Q1): the `warning` toast stays until Close, like the other toasts (pattern §7); its copy is
  the one proposed in Q1, in `en` + `uk`.

## Out of scope

- Archive and Restore actions on Details (US-02-05-web).
- The Access Denied page and the `requireProject` switch (US-00-11-web, D-02-18).
- Disabling an unchanged save.

## Needs an ADR

- None.

## Spec checklist

Route `app/[locale]/(protected)/projects/[id]/edit/page.tsx` with gate in `<Suspense>`, fallback
and load error (C7); Archived → replace to Details (C1); `getProject`/`Project` gain `version`;
Edit entry points on Details (Active, `outline`) and list rows (Active, `ghost icon`, "Edit
{name}"); the form reusing `ProjectFields`/shared Zod fields + `version`, prefilled, Priority
preselected; submit states (lock, "Saving…"); BFF `PATCH /api/projects/[id]` (`withSameOrigin`,
body parse, adapter `updateProject` with `fieldErrors.name` on `project_name_taken`, 5 s abort);
outcome map: success → replace to Details + "Changes saved"; `validation_failed` and
`project_name_taken` → field errors; `stale_write` → refresh, rebuild keyed by `version`,
`warning` banner, focus Name, save blocked until refreshed (C2, C3); `project_archived` → replace

- `warning` toast (C1); return target for Save/Cancel/back link per C9 (list origin keeps its filter;
  archived always Details); `session_*` → redirect; `unexpected`/timeout/`403`/`404` → error toast,
  values kept (C4, C5); invalidate `['projects']` on settle; `Banner` `tone` prop; `en` + `uk` keys
  for every new string (incl. `errors.stale_write`, `errors.project_archived` if the code names
  them); tests per ADR-001 incl. shared vectors (ADR-004) and the BFF route handler.

## Story changes

- AC-3 changed to (v3): Given a valid change, when I save, then I land on the page Edit was started
  from — the Projects list in the filter it showed when Edit was chosen on a list row, otherwise the
  Project's Details — with a success message; Cancel and the back link return to the same page with
  nothing changed. _(PRJ-AC-019, PRJ-BR-022 as changed by D-02-20, UF-03, C9)_

- AC-1 changed to: Given my Active Project, when I choose Edit on its Details or its list row, then
  `/<locale>/projects/<id>/edit` shows the form filled with its current values; an Archived
  Project offers no Edit action, and its edit URL redirects to its Details, which show it Archived.
  _(PRJ-AC-016, PRJ-BR-007, PRJ-BR-015)_
- AC-4 changed to: Given the Project was changed since the form loaded, when I save, then nothing
  is overwritten, a "changed elsewhere" warning shows above the form and the form holds the
  reloaded values, from which a new save starts; given it was archived since, when I save, then
  nothing is saved and I land on its Details with a warning that my changes weren't saved.
  _(PRJ-AC-020, UF-03 step 6, ADR-012, D-02-17)_
- Notes: the sentence "How the archived case and the edit URL of an Archived Project look is
  settled at CLARIFICATION." replaced by "Archived case and conflict handling: clarification
  C1–C3."
