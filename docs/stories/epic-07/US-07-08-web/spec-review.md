---
artifact_type: specification_review
story: US-07-08-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-23T22:32:20Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-08-web/story.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-08-web/context.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-08-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-08-web/spec.md, version: 3 }
  - { path: docs/stories/epic-07/US-07-07-web/spec.md, version: 2 }
---

# US-07-08-web — Specification review

## Verdict

PASS: F9, the one blocking finding of version 2, is resolved and its fix breaks nothing next to it. Two
non-blocking points (F5, F7) are for the human.

## Findings of version 2

| # | State | Evidence in spec v3 |
| --- | --- | --- |
| F9 | resolved | AC-6 says that values of one week never stand in for another week that was read. `KeptContent` and `useKeptContent` take `weekStart`, and the body gate passes that of the week it read, also when only the next step failed. For another `weekStart` the Load error is drawn in the same render and the old body is forgotten. UI states has the new row; Tests has the case, a second failed read after it, and the same week as the counterpart |

F1 to F4 and F6 were resolved in spec v2; their parts of the text still hold in v3.

Traced for the fix, by reading (nothing was run):

- **New week, only the next step fails, then the whole read fails.** The body stays the Load error, because the old
  body is forgotten. The header parts keep the new week, whose read was good. Range and body agree.
- **Whole read fails first, then the new week with a failed next step.** The first failure names no week, so
  everything stays; the second is compared with the week of the kept body and gives the Load error.
- **New week read well after that.** Its snapshot is remembered; the week was not shown before, so there is no line (AC-3).
- **Same week, only the next step fails.** The body stays and the header parts show the new answer, as in v2.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | non-blocking | Faithfulness | The snapshot; Open points | The badge and the banner of a past week are shown, but a change only in `finalization` gives no line, although D-07-10 says "everything the Dashboard shows for that week". No week can be finalized before EPIC-08 | For the human: (a) keep it out, recommended; (b) compare `finalization` too |
| F7 | non-blocking | Faithfulness | Open points: a save that settles between the click on a link and the commit of the static frame | In this short gap the save counts as contained in the read. If the read missed it, the old values stay, without the line, until the next re-read: a narrow exception to AC-1. The spec states it openly | For the human: (a) accept it, recommended, since the user must leave while the save is still pending and it must settle in that moment; (b) ask for a rule that also covers saves pending at the opening |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1 to C4 and each Spec-checklist item are present; the split into six ACs adds nothing.
- **Testability:** OK. Each AC is observable; the rules of the store are in one table and agree with the kept content rules.
- **Tests:** OK. Every AC and UI state has a row whose level can observe it, or names the delivered test. Both existing tests that the spec names exist.
- **Context:** OK. Opened again and compared: BRD FR-039, FR-049 (inline status), D56, D73; epic §5 (failed re-read; Auto-refresh and Updated Notice), AD-10, AD-AC-47; D-05-22; D-07-05, D-07-09, D-07-10. The quotes match; no binding rule next to them is missing.
- **Faithfulness:** F5, F7. The new sentence of AC-6 follows epic §5 ("should not show stale values as current").
- **Boundaries:** OK. No business rule in the web; file roles (§8) fit; the signal is in `lib/utils`, so no feature imports `analytics`; the page's own refresh uses `useRefreshTransition` and is skipped offline (§13).
- **Security:** OK. No new endpoint, cookie, log or token path; the browser gets a hash, an opaque `id` and a week date it already shows.
- **Contract:** OK. The api read is unchanged and no field is mirrored; `weekStart` is in `DashboardWeek`. Four of the five hooks have `onSettled`; `use-plan-form.ts` has none, as the spec says.
- **Design:** OK, unchanged since version 2: texts, tone, icon, `en` and `uk` for both keys, no Close, 5 s.
- **Next.js claims:** unchanged since version 2, where they were read in the installed version. The order of two reads in flight is an Open point of the spec, not run; its worst case is a missed line.
- **Conventions:** OK, no project-wide convention is invented.
- **Size and quality:** OK. The store has many rules, but each answers a case of AC-1 to AC-6. How the body gate is arranged to pass `weekStart` is left to PLANNING.
- **Risk:** `normal`, as in the story; no security, schema or contract change.
