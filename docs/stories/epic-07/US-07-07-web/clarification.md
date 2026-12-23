---
artifact_type: clarification
story: US-07-07-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-23T20:44:36Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-07/US-07-07-web/story.md, version: 3 }
---

# US-07-07-web — Clarification

## Questions

### Q1 [acceptance] — blocking: the Contributions link in a week with no recorded time

- **Status:** answered
- **Question:** Does the block without a plan link to that week's Contributions also when its Tracked
  Time is 0 min?
- **Why it matters:** AC-3 gives the link without a condition; the mockup draws it only when time is
  recorded. A new user's Previous Week normally has 0 min, so this is the state most of them see.
- **Recommended:** only with recorded time, as in the approved mockup: with 0 min the link opens an
  empty list.
- **Answer:** "Only with time (Recommended)"
- **Decision:** The link to that week's Contributions stands in the block without a plan only when the
  week's Tracked Time is above 0 min; with 0 min the block has no link (C1).

### Q2 [copy] — "this week" or "that week" on the Previous Week

- **Status:** answered
- **Question:** The mockup's banners, link and line say "this week" ("This week is not finalized",
  "View the contributions of this week"). Do they say "that week" / «той тиждень» here?
- **Why it matters:** every delivered text of the Previous Week says "that week" (US-07-01-web to
  US-07-05-web, chosen over the mockup), and "this week" is the other pill. Weekly Focus says "This
  week is finalized", but it has no such pair of pills. It fixes the strings and the tests.
- **Recommended:** yes, "that week" everywhere on the Previous Week:
  - not finalized: "That week is not finalized" — "The plan is read-only. Contributions of that week
    can still change, and the values here change with them." / «Той тиждень не фіналізовано» — «План
    доступний лише для перегляду. Внески того тижня ще можна змінювати, і значення тут зміняться разом
    із ними.»
  - finalized: "That week is finalized" — "Its plan and recorded time are locked." / «Той тиждень
    фіналізовано» — «Його план і записаний час заблоковано.»
  - link: "View the contributions of that week" / «Переглянути внески того тижня»
  - line: "That week is before your first week in Archipelago, so it has no review." / «Той тиждень
    передує вашому першому тижню в Archipelago, тож рефлексії для нього немає.»
- **Answer:** "That week (Recommended)"
- **Decision:** The banners, the link and the line of the Previous Week say "that week" / «той тиждень»,
  with the four `en` and `uk` texts of **Recommended** (C2).

### Q3 [copy] — the banner when the week has no plan

- **Status:** answered
- **Question:** Without a confirmed plan the mockup keeps the same banners, which speak of a plan ("The
  plan is read-only", "Its plan and recorded time are locked"). Keep them, or drop the plan there?
- **Why it matters:** the block under it says there is no plan; a variant adds two texts per language
  and a condition.
- **Recommended:** keep one text per status: the state is approved with it, Weekly Focus does the same,
  and the block below says that a plan cannot be added.
- **Answer:** "One text per status (Recommended)"
- **Decision:** One banner text per status, the same with and without a confirmed plan (C3).

## Decisions

- C1 (Q1): the Contributions link of the block without a plan is shown only when the week has recorded
  time (above 0 min), finalized or not, also before the first week of use (R9).
- C2 (Q2): "that week" / «той тиждень» in every new text of the Previous Week; the texts are those of
  Q2 → Recommended, in `en` and `uk`.
- C3 (Q3): the not finalized and the finalized banner each have one text, whether or not the week has
  a confirmed plan.

## Assumptions

- None. R1–R9 of `context.md` were shown to the human and none was vetoed.

## Out of scope

- Review Week in any state, also disabled (D-07-02, R8): EPIC-08.
- A banner variant for a week without a plan (C3).
- The "Updated" notice (`updated` state of the mockup): US-07-08-web.
- Any change to the current week's badge, to View Plan or to the delivered sections.

## Needs an ADR

- None.

## Spec checklist

- Route `/dashboard?period=previous`: where the badge, the banner and the line stand (R3), and that
  none of them shows while the week is read or on the Load error (R4).
- `finalization` of `GET /dashboard` carried through `getDashboard` / `DashboardWeek`; the three
  statuses and what each draws: badge (label, lock), banner or line.
- Badges: "Past week · Not finalized", "Past week · Finalized" with a lock through `LockBadge` (R1),
  neutral "Past week" before the first week of use (R2, new key); status not by colour alone (NFR-005).
- Banner texts per status (C2, C3), the line of AC-4 (C2); all keys in `en` and `uk`.
- Block without a plan: the link to that week's Contributions (`contributionListHref` with the week's
  range) only with recorded time (C1); no Create Weekly Plan; no link that edits.
- No Review Week control in any state (R8).
- 320 px without horizontal scroll (NFR-006); keyboard reach of the link.
- Tests: Not Finalized and Finalized in component tests, the before-first-week state with and without
  time in browser checks (R7); the specs the story makes wrong; the test cleanup of the story.

## Story changes

Edits to story.md, applied after confirmation:

- AC-3 changed to: Given a previous week without a confirmed plan, finalized or not, then its Tracked
  Time is shown with No Confirmed Plan and there is no Create Weekly Plan; when the week has recorded
  time, then the block links to that week's Contributions, and with 0 min it has no link.
- Notes: "`FinalizedBadge` is reused." changed to "The Finalized badge is `LockBadge` with the Weekly
  Focus label; `FinalizedBadge` says only Finalized." (R1).
