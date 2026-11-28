---
artifact_type: clarification
story: US-02-05-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-27T20:14:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-02/US-02-05-web/story.md, version: 2 }
---

# US-02-05-web — Clarification

## Questions

### Q1 [navigation] — Which navigation paths AC-5 covers

- **Status:** answered
- **Question:** AC-5 says the Projects list shows the new status "without a page reload"; the list
  is a server gate read with no TanStack cache (ADR-019), so the D-02-13 invalidation reaches
  nothing. Link navigation re-reads the page; browser Back reuses the Next.js Client Cache. Which
  paths must AC-5 cover?
- **Why it matters:** Whether the story needs extra invalidation and what tests and the manual
  check assert.
- **Recommended:** Link navigation (back link "Projects", sidebar); keep the D-02-13 invalidation
  for consistency; browser Back may show the cached list until refresh — a known Next.js limit,
  noted in the spec (ADR-019).
- **Answer:** "Links only (Recommended)"
- **Decision:** AC-5 covers link navigation to the Projects list (back link, sidebar); D-02-13
  invalidation of `['projects']` stays; browser Back showing the cached list until refresh is a
  stated Next.js limit, not a defect.

### Q2 [states] — What the user sees when the re-read shows the change already took effect

- **Status:** answered
- **Question:** After an ambiguous failure (timeout, network, `5xx`) the page is re-read and may
  show the target state already reached. ADR-016 §6: dialog "stays open … and shows the error";
  NFR-003 D30: "the user sees the current state and decides". What should the user see?
- **Why it matters:** AC-3/AC-4 failure branches, dialog lifetime, focus, tests.
- **Recommended:** The re-read decides. Target state reached → the Archive dialog closes and the
  page shows the true state; the error stays visible (Archive: destructive toast once the dialog
  is gone; Restore: the error toast already shown); no success toast is invented (PRJ-AC-040). Old
  state → dialog stays open with its error (Archive) or page stays Archived with the toast
  (Restore); the user may repeat.
- **Answer:** "Re-read decides (Recommended)"
- **Decision:** On any non-session failure the error is shown and the page is re-read; the re-read
  decides. Target state reached → Archive dialog closes, page shows the real state, the error
  stays visible as a destructive toast (Archive) or the existing error toast (Restore); no success
  toast. Old state → dialog stays open with its in-dialog error (Archive) or page stays Archived
  with the error toast (Restore); the user may repeat.

### Q3 [a11y] — Focus after success

- **Status:** answered
- **Question:** On success the trigger disappears (Archive button gone after archive; Restore
  replaced by Edit and Archive). Where does focus go?
- **Why it matters:** Keyboard and screen-reader users must not lose focus to `<body>` (NFR-005).
- **Recommended:** To the page title `h1.page-title` (`tabIndex={-1}` already); the Restore toast
  takes no focus. On dialog open focus starts on Cancel; on Cancel/Esc focus returns to Archive.
- **Answer:** "Page title (Recommended)"
- **Decision:** After a successful Archive or Restore (and after a Q2 re-read that shows the target
  state) focus moves to `h1.page-title`; toasts take no focus; dialog opens with focus on Cancel;
  Cancel/Esc/outside click return focus to Archive.

### Q4 [states] — Closing the dialog while pending

- **Status:** answered
- **Question:** While the archive request is pending, can the dialog be closed (Esc, outside
  click, Close), or is only Cancel disabled?
- **Why it matters:** A dialog closed mid-request hides its outcome.
- **Recommended:** Every close path is blocked while pending; the dialog closes only on success.
- **Answer:** "All closing blocked (Recommended)"
- **Decision:** While pending, Cancel is `aria-disabled` and Esc/outside click are ignored; the
  dialog closes only on success or when the Q2 re-read shows the Project Archived.

### Q5 [copy] — en/uk copy

- **Status:** answered
- **Question:** Confirm the copy from mockup 03 (see context.md Q5).
- **Why it matters:** en/uk keys and the tests' accessible names.
- **Recommended:** As drawn, with the pending labels dropped (R5); the uk name quote uses «».
- **Answer:** "As drawn (Recommended)"
- **Decision:** Copy as in mockup 03 / context.md Q5 for `en` and `uk`, no "Archiving…" /
  "Restoring…" labels (button keeps its label + spinner), uk quotes the name with «».

## Decisions

- C1 (Q1): AC-5 covers link navigation to the Projects list; browser Back may show the cached list
  until refresh (Next.js Client Cache, ADR-019) — stated in the spec, not tested as a defect.
  `['projects']` is still invalidated on settle (D-02-13).
- C2 (Q2): After a non-session failure the error is shown and Details is re-read; the re-read
  decides. Target state reached → dialog closes, true state shown, error kept visible (destructive
  toast for Archive, existing error toast for Restore), no success toast. Old state → dialog stays
  open with its error (Archive) / page stays Archived with the toast (Restore).
- C3 (Q3): Focus after success → `h1.page-title`; dialog opens on Cancel; Cancel/Esc → Archive.
- C4 (Q4): Every close path is blocked while the archive request is pending.
- C5 (Q5): Copy from mockup 03 in `en` and `uk`, pending labels dropped.

## Assumptions

- None beyond the repository answers R1–R17 in `context.md`, which the human did not veto.

## Out of scope

- Refreshing the Projects list on browser Back/Forward (C1).
- Goals and Weekly Focus effects of archiving (D-02-03, EPIC-03/06); the dialog only states them.
- The 403 Access Denied page for another Workspace's Project (D-02-18, US-00-11-web).

## Needs an ADR

- None.

## Spec checklist

- Route `/<locale>/projects/<id>`: Archive (`outline`, Active only) next to Edit; Restore
  (`default`, Archived only, sole action).
- New centered confirmation dialog primitive in `components/ui` on the pinned
  `@radix-ui/react-dialog` (Foundations "Confirmation", `max-w-md`), local state, not a URL;
  focus start on Cancel, return to Archive; all close paths blocked while pending (C4); fits at
  360 px with no horizontal scroll.
- Dialog content: name, four consequence bullets, Cancel `outline`, "Archive Project" `default`
  with `isLoading`; in-dialog destructive alert (`role="alert"`) on failure.
- BFF routes `POST /api/projects/[id]/archive` and `/restore`: `withSameOrigin`, no body,
  `lib/api` adapters on the generated types, `sessionFailureResponse` / `bffErrorResponse`, no
  retry (ADR-016 §6).
- Client requests and outcomes: session codes → `useSessionEndedRedirect`; any other failure →
  error + `router.refresh()`; re-read decides per C2.
- Success: `router.refresh()`, invalidate `['projects']` (D-02-13), focus `h1.page-title` (C3);
  Restore shows `success` toast "Project restored" via `showErrorToast` (stays until Close, D-02-14);
  no toast after Archive (R6).
- Double-submit guard (`useRef` lock + `isLoading`), state reset on Activity hide (R13, R14).
- `en` + `uk` keys for every new string (C5).
- Tests: BFF route handlers (mapping, same-origin, errors), adapters, request/outcome mapping,
  dialog and Details components (by role/name: open, cancel, pending, error, success, focus), the
  C2 branches, AC-5 by link navigation (C1).

## Story changes

Edits to story.md (version 1 → 2), applied after confirmation:

- AC-2 changed to: Given the dialog, when I cancel or close it (Cancel, Esc, outside click), then
  nothing is sent, the Project stays Active and focus returns to Archive; while the request is
  pending the dialog cannot be closed. _(PRJ-AC-024; C3, C4)_
- AC-3 changed to: Given I confirm, then the dialog cannot be submitted twice while pending; on
  success the dialog closes, the page shows the Archived read-only state with Restore and focus
  moves to the page title; on failure the dialog shows an error and the Project is read again —
  if the re-read shows it Archived, the dialog closes and the error stays visible as a toast, with
  no success message. _(PRJ-AC-029, PRJ-AC-040, ADR-016 §6; C2, C3)_
- AC-4 changed to: Given my Archived Project's Details, when I choose Restore, then it is restored
  at once without a dialog, the page shows it Active with Edit and Archive, focus moves to the page
  title and a "Project restored" notification appears; on failure an error toast is shown and the
  Project is read again, the page showing whichever state the re-read returns, with no success
  message. _(PRJ-AC-030, PRJ-AC-031, PRJ-BR-023, UF-06; C2, C3)_
- AC-5 changed to: Given an archive or restore succeeded, when I go to the Projects list by a link
  (the "Projects" back link or the sidebar), then it shows the Project under its new status without
  a page reload; browser Back may show the earlier list until refresh. _(PRJ-AC-011, epic §8,
  ADR-019; C1)_
- Notes: "whether it dismisses itself is settled at CLARIFICATION" → "it stays until Close
  (D-02-14)".
