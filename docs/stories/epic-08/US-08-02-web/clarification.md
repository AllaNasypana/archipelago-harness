---
artifact_type: clarification
story: US-08-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-27T08:32:53Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-08/US-08-02-web/story.md, version: 2 }
---

# US-08-02-web — Clarification

## Questions

### Q1 [states] — Page title while the week loads or failed to load

- **Status:** answered
- **Question:** What stands as the page title while the week is read, and when the read failed?
- **Why it matters:** the mockup draws the dates of the week ("Nov 16 – 22, 2026") in both states. The
  URL gives only the Monday; the Sunday comes with the answer, and the web computes no week
  (ADR-014). The `h1` is also where the focus goes after Try again.
- **Recommended:** while loading, skeleton bars for the back link and the title, as the Details pages
  do. On a failed read, the back link and the title "Past week" / «Минулий тиждень» (a delivered
  text), with no status.
- **Answer:** "Skeleton / "Past week" (Recommended)"
- **Decision:** While the week is read: skeleton bars for the back link and the title, no status. On a failed read: the back link and the title "Past week" / «Минулий тиждень», no status; the web computes no dates of the week (ADR-014).

### Q2 [states] — A failed background re-read of a shown week

- **Status:** answered
- **Question:** The week is on screen, the page re-reads itself on return to the tab or after a change
  elsewhere, and that read fails. Does the week stay, or does the error block replace it?
- **Why it matters:** D-05-22 keeps shown data over a failed background re-read; it was made for
  TanStack lists, and the Dashboard follows it. AC-5 says a failed read shows the error block, and
  Weekly Focus and the Details pages do that. The Dashboard's `KeptContent` is tied to its own stores,
  so keeping the week adds a second change outside `reflections`.
- **Recommended:** the error block, as AC-5 says; Try again brings the week back. US-08-06-web, which
  puts typed answers on this page, asks again.
- **Answer:** "Error block (Recommended)"
- **Decision:** A failed read, the first or a background re-read, shows the error block in place of the week; Try again reads it again. US-08-06-web asks again for typed answers.

### Q3 [copy] — "That week" or "this week" in the shared parts

- **Status:** answered
- **Question:** Do the cards and the comparison say "that week" / «той тиждень», as delivered for the
  Previous Week, or "this week", as mockup 02 draws them?
- **Why it matters:** it fixes strings and tests. "That week" was chosen because "this week" is the
  other period of the Dashboard (US-07-07-web C2); this page has no such pair. The mockup's later
  banner here says "This week is finalized" (US-08-09-web).
- **Recommended:** the delivered "that week" texts: one set of strings for the shared parts, and no
  confusion with the current week.
- **Answer:** ""That week" (Recommended)"
- **Decision:** The shared cards and comparison keep the delivered "that week" / «той тиждень» texts; no second set of strings.

### Q4 [copy] — Wording of the load error

- **Status:** answered
- **Question:** Which wording has the load error? Mockup: "The week could not be loaded", "Nothing is
  shown, so that no outdated value is taken for a current one." The overview of the same feature:
  "Couldn't load the weeks", "Check your connection and try again."
- **Why it matters:** both forms are delivered (the first on the Dashboard).
- **Recommended:** the overview's form, as decided in US-08-01-web C2: "Couldn't load the week" / «Не
  вдалося завантажити тиждень», the same second line, Try again / «Спробувати ще раз»; the shared
  "Loading…" for loading.
- **Answer:** "Overview's form (Recommended)"
- **Decision:** Load error in the overview's form: "Couldn't load the week" / «Не вдалося завантажити тиждень», the overview's second line ("Check your connection and try again." and its delivered `uk` text), Try again / «Спробувати ще раз»; the shared "Loading…" for loading.

### Q5 [copy] — Subtitle before the later sections exist

- **Status:** answered
- **Question:** Is the mockup's subtitle used now, although Goal Progress and the answers come with
  later stories? Pending: "Compare the plan with the recorded time, look at the progress of the goals
  and write your reflection." Finalized: "The review of this week and your answers, as they were when
  it was finalized."
- **Why it matters:** until US-08-03-web and US-08-06-web the page has neither part.
- **Recommended:** yes, both texts now: the epic is merged as a whole, and the delivered overview
  already says "write your reflection and finalize it".
- **Answer:** "Yes, both texts now (Recommended)"
- **Decision:** The subtitle of mockup 02 is shown now, by status. Pending: "Compare the plan with the recorded time, look at the progress of the goals and write your reflection." Finalized: "The review of this week and your answers, as they were when it was finalized."; `en` + `uk`.

## Decisions

- C1 (Q1): while the week is read, skeleton bars stand for the back link and the title, with no status; on a failed read the back link and the title "Past week" / «Минулий тиждень» stand, with no status. The web computes no dates of the week (ADR-014).
- C2 (Q2): a failed read shows the error block in place of the week, also when the week was on screen and a background re-read failed; Try again reads it again. D-05-22 is not applied to this page; US-08-06-web asks again.
- C3 (Q3): the shared cards and comparison keep the delivered "that week" / «той тиждень» texts.
- C4 (Q4): the load error has the overview's form: "Couldn't load the week" / «Не вдалося завантажити тиждень», the overview's second line, Try again / «Спробувати ще раз»; "Loading…" is the shared text.
- C5 (Q5): the subtitle of mockup 02 is shown now, one text for a Pending and one for a Finalized week.

## Assumptions

- None.

## Out of scope

- Keeping the shown week over a failed background re-read (`KeptContent` of the Dashboard); asked again in US-08-06-web.
- The Finalized banner and the time of finalization (US-08-09-web); Weekly Attention, Goal Progress, the answers and Finalize (US-08-03-web to US-08-09-web).
- A second set of "this week" strings for the shared parts.

## Needs an ADR

- None.

## Spec checklist

- Route `/reflection`: the page awaits no `searchParams` and does not branch; a server gate reads the week once (R1); the overview's list is not read on a week page.
- `week` handling: only one `YYYY-MM-DD` value reaches the api; any other value and every `400` replace the URL with `/reflection` without a new history entry or a message (R2, R3, D60); an ended session redirects as elsewhere.
- The adapter of `getWeekReview`: body checks shared with `get-dashboard` and `list-past-weeks`, not copied; `progress`, `weeklyAttention`, `reviewVersion` are not consumed.
- Moving the cards and the comparison out of `analytics` `dashboard-gate` to a shared place: the new typing without `period`, priority, progress and insights; where `no-plan-comparison` lives given its imports; the Dashboard unchanged in behaviour; `WeekStatusBadge` gets its own folder.
- Header: back link "Weekly Reflection" to `/reflection` (R11), the dates of the week from the answer, the status badge, the subtitle by status (C5); loading and failed-read headers (C1).
- States: Review, Original vs Actual, No confirmed plan, No actual data, both together, Loading, Load error (C2, C4); pills per R4 and R5; Needs Review in the Total (R7); the Contributions link of the no-plan block (R6); "—" as Δ of the Unplanned row.
- Shares: one decimal, "<0.1%", the rounding info (BR-026); texts "that week" (C3).
- Try again: keeps the focus, then the page title (§9a); no toast (R12).
- Messages: every new key in `en` and `uk`; reused keys named.
- Accessibility (NFR-005) and 320 px (NFR-006): the keyboard path and the no-horizontal-scroll check as browser checks (ADR-021); Finalized week and failed read as component tests (the gap in the packet).
- Tests that change: `reflection/page.spec.tsx`, the specs of the moved parts, the last step of `e2e/reflection-overview.browser-spec.ts`.

## Story changes

Edits to story.md, applied after confirmation:

- AC-5 changed to: Given an invalid `week`, then the parameter is dropped from the URL and the overview is shown; while a valid week is read there are skeletons, also for the back link and the title, without a status; a failed read, the first or a re-read of a shown week, shows the back link, the title "Past week", no status and the error block with Try again. _(WR-AC-47, 48; D60)_
- AC-1 extended with the subtitle: "… a back link to the overview and the subtitle of its status, and the cards show …".
