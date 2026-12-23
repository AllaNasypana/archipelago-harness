---
artifact_type: clarification
story: US-07-01-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T11:58:24Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
---

# US-07-01-web — Clarification

## Questions

### Q1 [design] — Position of the Unverified-email banner (blocking)

- **Status:** answered
- **Question:** Where does the Unverified-email banner stand: above the page title or below the header?
- **Why it matters:** The mockup draws it above and says it "stays above the page header, as on the placeholder
  Dashboard", but the delivered placeholder has it below the title and its line. AC-4 asks only
  that it is still there. The order in the page and its tests depend on it.
- **Recommended:** Above the header, as the approved mockup draws it, with the delivered look and texts.
- **Answer:** "Above the header (Recommended)"
- **Decision:** The Unverified-email banner stands above the page header on the Dashboard, with the delivered
  look and texts (R10).

### Q2 [states] — Date range while loading and on a failed read (blocking)

- **Status:** answered
- **Question:** What stands in place of the date range while the read runs and when it fails?
- **Why it matters:** The mockup draws the range in both states, but the web learns the week only from the answer and
  may not compute it (ADR-014).
- **Recommended:** A skeleton line under the title while loading; no range on the Load error.
- **Answer:** "Skeleton, then nothing (Recommended)"
- **Decision:** While the read runs a skeleton line stands under the title in place of the date range; on the
  Load error there is no date range. The web never computes the week (ADR-014).

### Q3 [states] — Which skeletons the loading state shows (blocking)

- **Status:** answered
- **Question:** Does the loading state show skeletons only for the three cards, or also for the sections that
  later stories add?
- **Why it matters:** The mockup draws three cards and two section blocks, and AC-5 says "skeletons stand for the
  sections". With only the cards delivered, the two blocks would vanish after loading.
- **Recommended:** Only the cards now; each later story adds the skeleton of its own section.
- **Answer:** "Cards only (Recommended)"
- **Decision:** The loading state of this story shows the skeleton of the three Summary Cards only; each later
  story adds the skeleton of its own section (D-07-06).

### Q4 [design] — "Current week" badge beside the title (non-blocking)

- **Status:** answered
- **Question:** Does this story show the "Current week" badge beside the title?
- **Why it matters:** The mockup draws it; no AC names it. The past-week badges belong to US-07-07-web, so until then
  the Previous Week has no badge.
- **Recommended:** Yes, for the current week only, in the look of the Weekly Focus badge.
- **Answer:** "Yes, current week only (Recommended)"
- **Decision:** The "Current week" badge stands beside the title on the Current Week, in the look of the Weekly
  Focus badge; the Previous Week has no badge until US-07-07-web (D-07-07).

### Q5 [copy] — Tab title and the Tracked Time line on the Previous Week (non-blocking)

- **Status:** answered
- **Question:** (a) The page title becomes "Alignment Dashboard" / «Дашборд узгодженості»: does the browser tab
  title follow it, while the sidebar stays "Dashboard" / «Дашборд»? (b) The Tracked Time line reads
  "All time recorded this week, planned or not" on the Previous Week too: is that right?
- **Why it matters:** Both fix message keys and the texts the tests expect.
- **Recommended:** (a) Yes: page and tab say the same, and the navigation terms of D-01-18 stay. (b) No: "that
  week" / «того тижня» on the Previous Week, the wording the Focus Goals mockup already uses for it.
- **Answer:** (a) "Yes (Recommended)"; (b) ""that week" on Previous (Recommended)"
- **Decision:** (a) Page heading and browser tab title read "Alignment Dashboard" / «Дашборд узгодженості»; the
  sidebar keeps "Dashboard" / «Дашборд» (D-01-18). (b) The Tracked Time line says "this week" on
  the Current Week and "that week" / «того тижня» on the Previous Week.

## Decisions

- C1 (Q1): the Unverified-email banner stands above the page header; look and texts as delivered.
- C2 (Q2): a skeleton line under the title while loading; no date range on the Load error.
- D-07-06 (Q3): the Dashboard skeleton grows with its sections: this story draws the cards only,
  each later story adds the skeleton of the section it delivers.
- D-07-07 (Q4): this story shows the "Current week" badge on the Current Week; US-07-07-web adds
  the badges of a past week.
- C3 (Q5a): heading and browser tab title "Alignment Dashboard" / «Дашборд узгодженості»; sidebar
  unchanged.
- C4 (Q5b): Tracked Time line: "this week" on the Current Week, "that week" / «того тижня» on the
  Previous Week.

## Assumptions

- None.

## Out of scope

- Skeletons of the Comparison, Focus Goals and Insights sections (D-07-06).
- Badges of a past week (US-07-07-web).
- Everything listed in context.md → R13.

## Needs an ADR

- None.

## Spec checklist

- Route `/<locale>/dashboard`: the server gate read of `GET /analytics/dashboard?period=` inside
  `<Suspense>` (R1), page and tab title (C3), section order open for the later stories (AD-AC-04).
- Period: the two pill links, `?period=` parsing, the invalid value replaced out of the URL (R3,
  R4), focus after the navigation, refresh / Back / Forward.
- Header: title, "Current week" badge on the Current Week only (D-07-07), date range from the
  answer with `formatCalendarRange`; how the range reaches `PageHeader` from inside the gate.
- Banner: `UnverifiedBannerGate` above the page header (C1), spacing, dismiss and focus as
  delivered.
- Summary Cards: markup (R9), Tracked Time with `formatDuration` and the period-dependent line
  (C4), Focus and Unplanned of the Current Plan with `formatShare`, "<0.1%", the time behind each
  (R7, R8); "—" with "No confirmed plan" / "No actual data" and its accessible text, no plan
  winning (R6); no score.
- States: loading — skeleton line for the range and three card skeletons only (C2, D-07-06), also
  while the period changes (R5); Load error — state block with outline Try again, no range, no
  toast, pills and banner stay (C2, R11, R12, R15).
- `en` and `uk` keys for every text; mobile at 320 px.
- Tests and browser checks of R14.

## Story changes

Edits to story.md, applied after the owner's confirmation ("yes, confirm", 2026-12-23):

- AC-1: after "then the placeholder is gone and Current Week is shown" the title reads
  "Alignment Dashboard" (page and browser tab), with a "Current week" badge beside it on the
  Current Week only _(D-07-07)_.
- AC-2: add: the Tracked Time line says "this week" on the Current Week and "that week" on the
  Previous Week.
- AC-4: "is still on the page" becomes "is still on the page, above the page header".
- AC-5 changed to: Given the read is running, then a skeleton line stands for the date range and
  skeletons for the three Summary Cards (later sections add their own, D-07-06); given it fails,
  then the Load error with Try again is shown, with no date range, no value and no "No Actual
  Data".
