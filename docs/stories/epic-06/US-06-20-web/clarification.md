---
artifact_type: clarification
story: US-06-20-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-20T11:25:48Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
---

# US-06-20-web — Clarification

## Questions

### Q1 [states] — The old "no longer active" hint (blocking)

- **Status:** answered
- **Question:** What happens to today's line "A goal of this plan is no longer active. It stays in the plan as it was confirmed." (`inactiveHint`)?
- **Why it matters:** `WeeklyPlanView` shows it whenever any row is inactive, derived on the web. AC-3 wants no line for a Goal completed in the week, AC-4 none on a past week and no web-derived reason. README Needs Review names only the reason line. Keeping it gives two near-identical lines.
- **Recommended:** remove it; the `inactive_goals` line replaces it on a current or future plan, and on a past week the row state badges alone remain (BR-019 D44: past weeks by total only).
- **Answer:** "yes, remove the old hint"
- **Decision:** Remove the web-derived `inactiveHint` line from the confirmed view (and its message key if nothing else uses it); the `inactive_goals` reason line replaces it on a current or future plan, and a past week shows only the row state badges.

### Q2 [design] — Where the unallocated figure goes with both reasons (blocking)

- **Status:** answered
- **Question:** With both reasons, does "Not allocated: N%" also stay in the Total row, next to the two lines under the table?
- **Why it matters:** story AC-2 and README Needs Review put each reason on its own line under the table; with only the total below 100 the view stays as today (the figure in the Total row, mockup 08 Needs Review). Two places for one figure, or a view that changes shape when a second reason appears.
- **Recommended:** both reasons → two lines under the table (unallocated first, as `needsReviewReasons` orders them) and the Total row keeps its figure; only the total → as today, no line under the table. Copy of the unallocated line: Q5.
- **Answer:** "yes, keep the figure in the Total row too"
- **Decision:** Both reasons → two lines under the table, unallocated first (the order of `needsReviewReasons`), and the Total row keeps "Not allocated: N%"; only `unallocated` → as today, the figure in the Total row and no line under the table.

### Q3 [a11y] — Row highlight and its non-color cue (blocking)

- **Status:** answered
- **Question:** How is a causing row highlighted, and what non-color cue does it carry?
- **Why it matters:** NFR-005 forbids status by color alone. A Goal completed before the week (cause) and one completed during it (not a cause) both show only the Completed badge (AC-3), so the highlight would be the only difference.
- **Recommended:** row `bg-warning-soft` (the plan form's refused rows) plus a `TriangleAlert` icon in the row header with a visually hidden label "Needs review" (en) / "Потребує перегляду" (uk); no new badge.
- **Answer:** "yes, soft warning background plus the labelled icon"
- **Decision:** A row with `causesNeedsReview` gets `bg-warning-soft` and a `TriangleAlert` icon in its row header with the visually hidden label "Needs review" (en) / "Потребує перегляду" (uk); it keeps its state badge and gets no new badge.

### Q4 [scope] — History snapshot of the Current item (blocking)

- **Status:** answered
- **Question:** Does the History snapshot of the `current` item get the highlight and reason lines too?
- **Why it matters:** US-06-10-web Q1 already gave History highlights and reasons to this story (Sources), and the backlog maps WF-AC-41 "History's Current item too" here, but `story.md` has no AC for History: confirming adds a missing AC.
- **Recommended:** yes, from the item's own fields through the shared `PlanTable`; the list row keeps only its badge. Earlier items need no rule (the api sends total only).
- **Answer:** "yes, add the History Current snapshot as a new AC"
- **Decision:** In scope: the read-only snapshot of the `current` History item shows the row highlights and reason lines from that item's own fields through the shared `PlanTable`; the History list row keeps only its badge; earlier items get no rule (the api sends total only). Adds AC-5 to `story.md`.

### Q5 [copy] — Copy of the two reason lines (non-blocking)

- **Status:** answered
- **Question:** The `uk` text of the inactive-Goals line, and the `en`/`uk` text of the unallocated line under the table (Q2)?
- **Why it matters:** README gives only the `en` inactive line; the only unallocated sentence is the form status line ("You can confirm the plan…"), which does not fit a read view; BR-032.
- **Recommended:** inactive `uk`: "Деякі цілі більше не активні. Відредагуйте план, щоб вилучити їх, або відновіть чи знову відкрийте їх." (verbs as `Відновити` / `Відкрити знову` in `uk.json`). Unallocated: "{percent} of your attention is not allocated." / "{percent} уваги не розподілено." (the first sentence of the form line).
- **Answer:** "yes, accept these four texts"
- **Decision:** Inactive line — en: "Some goals are no longer active. Edit the plan to remove them, or restore or reopen them."; uk: "Деякі цілі більше не активні. Відредагуйте план, щоб вилучити їх, або відновіть чи знову відкрийте їх." Unallocated line — en: "{percent} of your attention is not allocated."; uk: "{percent} уваги не розподілено."

## Decisions

- C1 (Q1): The old `inactiveHint` line is removed; no web-derived inactive line remains on any plan.
- C2 (Q2): The unallocated line under the table appears only together with the `inactive_goals` line; the Total row shows "Not allocated: N%" whenever the total is below 100%.
- C3 (Q3): Causing rows are highlighted with `bg-warning-soft` plus a labelled `TriangleAlert` icon in the row header (NFR-005); no new badge.
- C4 (Q4): The History snapshot of the Current item renders highlights and reason lines like the Plan tab; new AC-5.
- C5 (Q5): The four texts of the two reason lines (en, uk) are fixed as in Q5.

## Assumptions

- None.

## Out of scope

- Edit mode (US-06-07-web): unchanged; a retained inactive Goal keeps its row warning and does not block Save Changes.
- The History list row: keeps only its Needs Review badge.
- Any web-side derivation of a reason or a cause (week, timezone, completion time).

## Needs an ADR

- None.

## Spec checklist

- Route and components: the Plan tab of `/weekly-focus` (confirmed view) and the History snapshot of the Current item, both through the shared `PlanTable`; no BFF route (R7).
- Readers: the hand-written strict readers accept `needsReviewReasons` and `causesNeedsReview` on the plan and on each History item; an unknown reason is a Load error (R4).
- Rendering rules: badge = `needsReview`; lines under the table from `needsReviewReasons` (C2: the unallocated line only together with `inactive_goals`, unallocated first); "Not allocated: N%" in the Total row follows the total, not `needsReview` (R2); highlight = `causesNeedsReview` (C3).
- Removal of `inactiveHint` from the view and of its key if unused (C1); the specs that encode "Not allocated follows `needsReview`" change with R2.
- UI states: only unallocated; only inactive Goals at 100%; both; Goal completed in the plan's own week; past week; earlier version in History; Current item in History (C4).
- Accessibility: the highlight's icon with its visually hidden label in the row header; table semantics kept (NFR-005); no horizontal scroll at 320 px (NFR-006); tokens only, no raw colors.
- Strings: the en and uk keys of C5 and of the icon label (C3).
- Tests: components by role and accessible name (ADR-001); fixtures gain the two fields.

## Story changes

Edits to story.md, applied on the human's confirmation ("yes, confirm and apply the story changes"):

- AC-1 changed to: Given the Plan tab of a plan the read marks Needs Review for inactive Goals, then Needs Review stands beside the version badge, one line under the table says that some goals are no longer active, and the row of each such Goal is highlighted — a soft warning background and an icon named "Needs review", not color alone — and keeps its state badge.
- AC-2 changed to: Given both reasons, then each is its own line under the table, the unallocated one first, and the Total row keeps its Not allocated figure; given only the total below 100%, then the view is as today, with no line under the table.
- AC-4 extended: … the page renders the read and never derives a reason itself; the earlier line "A goal of this plan is no longer active…" is no longer shown on any plan.
- AC-5 added: Given History and the Current item of a plan the read marks for inactive Goals, when its snapshot is opened, then it shows the same reason lines and row highlights from that item's own fields; the list row keeps only its badge and an earlier version shows neither. _(WF-AC-41; US-06-10-web clarification Q1)_
