---
artifact_type: clarification
story: US-03-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-03T17:24:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-03/US-03-05-web/story.md, version: 2 }
---

# US-03-05-web — Clarification

## Questions

### Q1 [navigation] — How a native select navigates

- **Status:** answered
- **Question:** A native select cannot be a `Link`, while ADR-019, patterns 04/06 and the story Notes say a gate list changes its filter with `Link`s. How does a Status / Project / Priority change navigate?
- **Why it matters:** History behaviour (GOAL-AC-17), the hook's shape, tests, and whether ADR-019's "Filters are `Link`s" is read as "changes only by navigation".
- **Recommended:** (a) The pills stay `Link`s; a select's `onChange` calls `router.push(href, { scroll: false })` with the href built by the same pure function the pills and Clear filters use. Every change is one history entry, there is no scroll jump, and the list shows the fallback rows as on a pill click. Alternatives: (b) `router.replace`, so Back leaves the page; (c) a GET form with an Apply button, which is not the approved design.
- **Answer:** "router.push (Recommended)"
- **Decision:** Pills and Clear filters are `Link`s; a select change calls `router.push(href, { scroll: false })` with the href from the shared pure builder; one history entry per change. ADR-019 "Filters are `Link`s" is read as "the list changes only by navigation".

### Q2 [states] — Empty default view (refines D-03-23)

- **Status:** answered
- **Question:** With no filter parameter and an empty Active read, which state is shown? Today "No goals yet" hides the filters, so a Workspace whose Goals are all archived cannot reach the Archived pill.
- **Why it matters:** A second read, which empty block, and whether the filter row and the header Create are shown.
- **Recommended:** (b) Only when the default read is empty, read `view=all` once. No Goal at all → "No goals yet" with Create and no filters. Some Goal → the filter row and "No goals match these filters" without Clear filters, with Create in the header. Alternatives: (a) keep D-03-23 as is; (c) always show the filter row, also with "No goals yet".
- **Answer:** "Second read when empty (Recommended)"
- **Decision:** D-03-24: an empty default read triggers one `view=all` read; no Goal → "No goals yet" + Create, no filters; some Goal → filter row + "No goals match these filters" without Clear filters, header Create.

### Q3 [states] — Which empty block

- **Status:** answered
- **Question:** Which empty block for `view=archived` combined with another filter, and for `view=all` with no other filter?
- **Why it matters:** AC-5 names "the Archived view", and the README separates the "Archived view" from "any other filter".
- **Recommended:** "No archived goals" only for `view=archived` with no other filter. Every other filtered empty result, `view=all` included, shows "No goals match these filters". Both carry Clear filters.
- **Answer:** "Archived only if alone (Recommended)"
- **Decision:** "No archived goals" only for `view=archived` with no other filter; every other filtered empty result (`view=all` included) is "No goals match these filters"; both with Clear filters.

### Q4 [navigation] — Invalid value in the address bar; when Clear filters shows

- **Status:** answered
- **Question:** Is an invalid value only ignored, or also removed from the address bar? Does Clear filters show for `?view=active` alone, or for a parameter that holds only an invalid value?
- **Why it matters:** A redirect or `replaceState` versus parse-only, and the condition for showing Clear filters.
- **Recommended:** Parse-only, with no rewrite. The next link is built from the normalized state, so the invalid value disappears then. Clear filters shows when the normalized state differs from the default.
- **Answer:** "Ignore, no rewrite (Recommended)"
- **Decision:** Invalid values are parsed away (`.catch`), never rewritten in the address bar; links are built from the normalized state. Clear filters shows only when the normalized state differs from the default (`view` ≠ `active`, or any of `status`, `projectId`, `priority`).

### Q5 [states] — `projectId` that matches no Project

- **Status:** answered
- **Question:** A valid-UUID `projectId` that is not among the Workspace's Projects makes the api answer an empty page, while the select can show only "All projects". Which wins?
- **Why it matters:** The select and the list must not disagree (NFR-002).
- **Recommended:** The gate treats a `projectId` that matches no option (compared lower-cased) as no filter and does not send it.
- **Answer:** "Treat as no filter (Recommended)"
- **Decision:** A `projectId` matching no Project option (compared lower-cased) is treated as no filter and not sent to the api.

### Q6 [design] — Muted "All …" option

- **Status:** answered
- **Question:** `Select` mutes its text while the `""` option is checked. In the filters, "All statuses / projects / priorities" is a real choice drawn in the normal text colour.
- **Why it matters:** A change to the shared primitive, or a different empty value.
- **Recommended:** Keep `Select` unchanged for forms, give the filters normal text (the plan decides how), and use no `disabled hidden` placeholder in a filter.
- **Answer:** "Filters get normal text (Recommended)"
- **Decision:** `Select` stays unchanged for forms; filter selects draw the `""` "All …" option in normal text (mechanism in the plan); no `disabled hidden` placeholder in a filter.

### Q7 [states] — One of the two reads fails

- **Status:** answered
- **Question:** The Projects read (for the Project select) fails while the Goals read succeeds, or the other way round. What does the page show?
- **Why it matters:** The filter row lives outside the list gate.
- **Recommended:** Either failure shows the list's Error block with Try again, and one retry re-runs both reads. The filter row keeps the pills and the Status / Priority selects, and the Project select shows only "All projects". A `session_*` failure of either read redirects.
- **Answer:** "Error block for either (Recommended)"
- **Decision:** A failed Goals or Projects read shows the list Error block with Try again (one retry re-runs both); the filter row keeps pills and Status / Priority, Project shows only "All projects"; `session_*` redirects.

### Q8 [a11y] — Focus after a filter change; arrow keys on a closed select

- **Status:** answered
- **Question:** Where is the focus after a filter change? In Chrome and Firefox on Windows, an arrow key on a closed select fires `change` per step.
- **Why it matters:** NFR-005 keyboard operation; the filter row must not remount.
- **Recommended:** The filter row is a Client Component outside the list's `<Suspense>`, and the focus stays on the control used. Accept one navigation per arrow step; US-03-13-ops checks it in the keyboard pass.
- **Answer:** "Focus stays; accept (Recommended)"
- **Decision:** The filter row is a Client Component outside the list `<Suspense>`; focus stays on the control used; one navigation per arrow step is accepted; US-03-13-ops checks it in the keyboard pass.

## Decisions

- C1 (Q1): Select changes navigate with `router.push(href, { scroll: false })`; pills and Clear filters are `Link`s; one pure href builder for all.
- D-03-24 (Q2): Empty default read → one `view=all` read decides between "No goals yet" (no filters) and the filter row with "No goals match these filters" (no Clear). Recorded in the epic's decisions.md.
- C2 (Q3): "No archived goals" only for `view=archived` alone; any other filtered empty result is "No goals match these filters"; both with Clear filters.
- C3 (Q4): Invalid URL values are ignored (parse-only, no rewrite); Clear filters shows when the normalized state differs from the default.
- C4 (Q5): A `projectId` matching no Project option (lower-cased compare) is no filter and is not sent.
- C5 (Q6): Filter selects show "All …" in normal text; `Select` unchanged for forms.
- C6 (Q7): Either read failing → list Error block with Try again re-running both; filter row stays, Project select only "All projects"; `session_*` redirects.
- C7 (Q8): Filter row outside the list `<Suspense>`, focus stays on the control used; one navigation per arrow step accepted.

## Assumptions

- A1 (Q8): Windows arrow-key `change` per step is acceptable for NFR-005; verified manually in US-03-13-ops, not by an automated test.

## Out of scope

- Rewriting an invalid URL value in the address bar (C3).
- Debouncing select changes (C7).
- Filter counts, sort control, "N goals" line (design README → EPIC-03 List).
- Any api change: US-03-04-api contract consumed as is.

## Needs an ADR

- None.

## Spec checklist

- Route `/[locale]/goals` with `searchParams`; one Zod URL schema (`view`, `status`, `projectId`, `priority` `1`–`3`, each `.catch`) shared by gate and client hook (pattern 04); mapping `1`–`3` → `P1`–`P3`.
- Pure href builder (Active omits `view`; keeps other filters) used by pills, selects and Clear filters; `router.push(href, { scroll: false })` for selects.
- Gate: Goals read with the normalized filters (following `nextCursor`), Projects read (`all`) for options and for dropping an unmatched `projectId` (C4); `cache` keyed by primitives so `GoalListCreateAction` does not read twice.
- States: list, fallback rows, Error (either read, C6), "No goals yet" (D-03-24, no filters, no header Create), "No goals match these filters" (with / without Clear), "No archived goals" (C2); header Create in every state but "No goals yet".
- Archived badge on the Name in the All view; own Status and Progress kept; "(archived)" Project mark kept.
- Filter row: `<nav aria-label>` pills with `aria-current`, visually hidden labels, filter selects in normal text (C5), layout at 320 px, outside the list `<Suspense>` (C7); Clear filters condition (C3).
- en/uk keys from context R5; pill class moved to one home and reused by the Projects filter (pattern 09).
- Tests: schema (valid/invalid/boundaries), href builder, Clear condition, empty-state choice, gate states, filter row behaviour by role; AC → test mapping.

## Story changes

- AC-1 changed to: Given the Goals List, then the archive view is a row of pill `Link`s (Active, Archived, All) and Status, Project and Priority are native selects whose change navigates with `router.push` (one history entry, no scroll jump); the Project select lists every Project, archived ones marked "(archived)", and "All …" options use normal text. _(GOAL-AC-14; design README → EPIC-03 "Filters"; C1, C5)_
- AC-4 changed to: Given a filter parameter in the URL, then Clear filters is shown when the normalized filters differ from the default and removes them; an invalid value, or a `projectId` that matches no Project, is treated as no filter without rewriting the URL and never breaks the page. _(GOAL-AC-18, D-03-20; C3, C4)_
- AC-5 changed to: Given no result, then `view=archived` alone shows "No archived goals" and any other filter "No goals match these filters", both with Clear filters; an empty default view shows "No goals yet" (no filters) only when the Workspace has no Goal, else the filter row and "No goals match these filters" without Clear filters; either read failing shows the Error block with Try again; in the All view an archived row has the Archived badge and keeps its Status; no horizontal scroll at 320 px. _(GOAL-AC-42, NFR-006, D-03-24; C2, C6)_
- Notes: "filter changes are `Link`s" → "pills and Clear filters are `Link`s, selects use `router.push`; the list changes only by navigation".
