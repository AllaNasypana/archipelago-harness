---
artifact_type: context
story: US-06-28-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-22T11:32:19Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-06/US-06-28-web/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: ad76d6fa7c15 }
  - { path: apps/web/AGENTS.md, commit: f50d890b4edd }
  - { path: apps/web/docs/web-patterns.md, commit: ad76d6fa7c15 }
  - { path: docs/architecture/module-map.md, commit: 7fb603e2697f }
  - { path: apps/web/docs/patterns/08-file-roles.md, commit: 103ee8ea68fd }
  - { path: apps/web/docs/patterns/09-styles.md, commit: a86ea4797ac7 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 7fb603e2697f }
---

# US-06-28-web — Context

## Story in one line

A refactoring with no visible change: `.notice-line-icon` and `.warning-icon` of `components.css`
are one icon box (`mt-0.5 size-4 shrink-0`), the second with `text-warning` built in. One class
stays, without a tone, and each of the four callers adds its own.

## Sources

### docs/stories/epic-06/epic-review.md

#### F5

> | F5 | non-blocking | Duplication | `apps/web/src/styles/components.css` `.notice-line-icon` (US-06-04-web), `.warning-icon` (US-06-15-web) | `.warning-icon` is `.notice-line-icon` plus `text-warning`: two classes for one icon box, each promoted to `09-styles.md`. | Optional: one class, with the tone added by the caller. Nothing breaks as it stands. |

### docs/product/archipelago-business-requirements.md

#### BR-022

> - **Rule:** Newly added Goals must be Active in an Active Project; Goals already in a confirmed plan that later become Completed/Archived may be retained in later versions with a warning; the plan stays marked Needs Review under BR-019 (D44).

#### BR-032

> - **Rule:** UI available in English (default) and Ukrainian at first MVP launch; all strings externalized from the start, each with its `en` and `uk` key (`AGENTS.md` §1), and the Ukrainian text is reviewed before launch (EPIC-11 REL-10…13, D68); user-authored content never auto-translated; localization never changes calculations or stored values.

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — how it is verified (D65)

>   - How it is verified (D65, ADR-021): stories started after the foundation story of ADR-021 verify it with browser checks in Playwright (Chromium, Firefox, WebKit), run locally and not in CI; the WebKit pass replaces the manual check of each story, and the manual pass in real Safari (`docs/runbooks/keyboard-verification.md`) is made once per epic, before the epic is accepted. Pages delivered before that story are not backfilled.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

### docs/epics/EPIC-06_Weekly_Focus_Planning.md

#### §4.3 — retained inactive Goal, Needs Review reason

> - Previously confirmed Goals that later become Completed/Archived may be retained in new versions with a warning; do not allow users to newly add an ineligible Goal.
> - While such a Goal makes the plan need a review (decision 33), show Needs Review with its reason and highlight the Goal. A plan can have both reasons. The mark disappears when the Goal is removed, restored or reopened; no version is written. Past weeks and earlier versions in Version History are marked by their total only.

#### WF-AC-24

> - **WF-AC-24:** Ineligible carried Goals remain visible with warning.

### docs/adr/ADR-001-web-testing.md

#### Decision 2 — components

>    - components with behavior (validation messages, disabled states, empty/error states),
>      queried by role and accessible name, not by CSS class;

### docs/adr/ADR-021-browser-checks-for-web-stories.md

#### Decision 2, 3

> 2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
>    check row per rule that `jsdom` cannot show:
>    - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
>      `document.documentElement.scrollWidth <= clientWidth`;
>    - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
>      after each step — in all three projects.
> 3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
>    `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
>    what still needs a person (a real provider, a judgement of the look) stays a manual check.

#### Answers of the owner — scope

> - **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
>   stories started after it write browser checks; delivered pages are not backfilled.

## Existing code

| What | Where | Use |
| --- | --- | --- |
| `.notice-line-icon`: `mt-0.5 size-4 shrink-0` | `apps/web/src/styles/components.css:121` | the box without a tone |
| `.warning-icon`: the same plus `text-warning` | `components.css:141` | the duplicate; its comment and that of the class above name their line type |
| `DayTotalWarning`: `notice-line-icon text-warning` | `features/contributions/components/contribution-form-view/day-total-warning.tsx:15` | caller 1; Add and Edit Contribution; inside an always-mounted `role="status"` |
| `PlanNoticeLine`: `cn('notice-line-icon', icon)` | `features/focus/components/plan-form/plan-notice-line.tsx:33` | caller 2; tone from `TONES`; used by `PlanStatusLine` and `PlanReorderLine`, both in `role="status"` |
| `PlanFormRow`: `warning-icon` | `features/focus/components/plan-form/plan-form-row.tsx:101` | caller 3; in a `.hint-line` whose id is in the field's `aria-describedby` |
| `PlanReviewLines`: `warning-icon` | `features/focus/components/week-tab-gate/plan-review-lines.tsx:14` | caller 4; `.hint-line` per reason under the plan table (`plan-table.tsx`), no live region |
| `PlanForm` in the onboarding wizard | `features/onboarding/components/weekly-focus-step-gate/weekly-focus-step.tsx` | also renders callers 2 and 3; no change of its own |
| Raw copies of the box in a `.hint-line` or `.notice-line` (5) | `contribution-form-view/cross-week-line.tsx:15` (plus `text-info`), `plan-form/plan-form-hint.tsx:10`, `contributions/components/goal-contributions/goal-contribution-locked.tsx:12`, `goals/components/goal-details-gate/goal-progress.tsx:28`, `…/update-progress-form.tsx:159` | not named by the story: Q1 |
| Raw copies in a `.readonly-field` (3) | `contribution-form-view/index.tsx:118`, `:136`, `goal-details-gate/update-progress-form.tsx:81` | another element; not a hint or notice line |
| Specs that read `components.css` and component sources | `apps/web/src/styles/theme.spec.ts` (`.state-block`, `.page-column`, `.inline-row`) | precedent for proving a class body and its use without a browser |
| Behaviour specs of the callers | `day-total-warning.spec.tsx`, `plan-form/index.spec.tsx`, `week-tab-gate/plan-table.spec.tsx`, `weekly-plan-create.spec.tsx`, `weekly-plan-edit.spec.tsx` | text, roles and descriptions (AC-3) stay green unchanged |
| Playwright checks, `signUp(page)` | `apps/web/e2e/` | available: US-00-38-ops is `DONE` |

The dependency US-06-15-web gives no endpoint, error or vector set to this story.

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Does a test pin either class name? | No spec under `apps/web` names `notice-line-icon` or `warning-icon`; outside the four callers and `components.css` only `09-styles.md` and `docs/` artifacts do | grep |
| R2 | Can the caller's tone be a plain utility beside the class? | Yes: `DayTotalWarning` and `PlanNoticeLine` do it today; the class is in `@layer components` and sets no color | `components.css`; §9 |
| R3 | Should the warning tone become `--warning-text`? | No: AC-1 keeps the tone. That token is for badge text and a non-decorative row cue; these icons are `aria-hidden` beside their text | §9 (D-03-35, US-06-20-web) |
| R4 | Which class survives, under what name? | Left to SPECIFICATION by the story. Fact: the surviving class serves both `.hint-line` and `.notice-line` | story Notes |
| R5 | Browser check, or a deferred manual row? | Left to SPECIFICATION by the story. ADR-021 asks for rows on NFR-005 and NFR-006 only, and "a judgement of the look" stays manual; a deferred row goes to US-06-27-ops | story Notes; ADR-021 |
| R6 | When does `09-styles.md` (lines 48, 49) change? | At this story's `HUMAN_ACCEPTANCE`, not in IMPLEMENTATION; until then it names both classes | story Notes; AGENTS.md §8 |
| R7 | Does an epic decision bind the icon style? | No entry of the epic's `decisions.md` does; the design README has no icon-box rule | `decisions.md` v32; design README |

## Questions for the human

### Q1 [scope] — blocking

- **Question:** Five more icons of hint and notice lines write the same box as raw classes
  (Existing code: the cross-week line, `PlanFormHint`, the two hints of Goal Details progress, the
  locked Contributions hint). Do they move to the one class in this story, or only the four icons
  the story names?
- **Why it matters:** AC-2 says the box "is defined once", while AC-1 and AC-3 speak of four places.
  The answer sets the diff (four callers, or nine and a third feature folder, `goals`) and the
  AC-2 test (no second class, or also no raw copy). §9 allows the raw set in a hint line today and
  names the class for the cross-week line.
- **Recommended:** (a) only the four. The story's size exception covers two feature folders and "a
  few changed lines", F5 names only the two classes, and the stage contract leaves untouched
  existing code as it is. (b) all nine: one home for real, with a wider size exception.

### Q2 [acceptance] — non-blocking

- **Question:** AC-1 says each icon keeps "its tone (warning or info)", but none of the four has an
  info tone. `PlanNoticeLine` has warning, success, and two tones that set no icon color
  (destructive, neutral: the icon takes the color of the line). May AC-1 be read as "the tone it
  has today, inherited ones included"?
- **Why it matters:** the test cases of AC-1 list the tones; an info case would have nothing to check.
- **Recommended:** yes. The only info icon of a notice line is the cross-week line (Q1).

## Needs an ADR

None.

## Drift

- `story.md` AC-1 "warning or info" vs the code: no info tone among the four callers (Q2).

## Mockups (web)

None: no new or changed state.
