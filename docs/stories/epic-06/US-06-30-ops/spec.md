---
artifact_type: specification
story: US-06-30-ops
layer: ops
version: 3
status: APPROVED
updated_at: 2026-12-22T19:02:41Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-30-ops/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/context.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-30-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-16-ops/spec.md, version: 4 }
feedback:
  - { at: 2026-12-22T15:52:19Z, from: SPEC_REVIEW, key: changes_required }
  - { at: 2026-12-22T19:01:35Z, from: IMPLEMENTATION, key: specification_gap }
---

# US-06-30-ops — Re-run the plan form rows at 320 px after the row was stacked

## Summary

The runbook rows W-25, W-26, W-27 and OB-8 (step 3) are restated for the plan form row that stacks
below 400 px (`67e1b35`). The owner runs them again in Chrome, Firefox and Safari, and the results
replace those recorded on build `881c645`. No app code changes.

## Acceptance criteria

- **AC-1** Given `docs/runbooks/keyboard-verification.md`, then W-25, W-26, W-27 and OB-8 (step 3)
  state the stacked row at 320 px, expect Remove whole inside the card and reached by Tab wherever
  the form has a row, and expect the Tab order handle, Planned, Remove inside a row; a "Re-run
  (US-06-30-ops)" table names the rows and columns. _(story AC-1; NFR-005, NFR-006; README → Plan
  form, Mobile; epic Shared mobile gate; D-06-38, D-06-41)_
- **AC-2** Given those rows, then the owner runs them in Chrome, Firefox and Safari-on, at 320 px in
  `en` and `uk`, W-25 also at 640 px: no horizontal page scroll, nothing of a row cut off, every
  enabled control reached by Tab with its visible focus. Controls disabled by design are skipped
  (Verification → Conventions). _(story AC-2; NFR-005, NFR-006; BR-032; README →
  Reordering, Carry Forward, Conflict; D-06-01 item 5; C1, C2)_
- **AC-3** Given the results, then `implementation.md` records them in words, one line per row,
  browser and locale, with the browser versions and the build commit, says which results they
  replace and names the rows that keep theirs. _(story AC-3; `infra/AGENTS.md` → Recorded pass)_
- **AC-4** Given a defect, then it is recorded as `not met` with its layer and becomes a story by a
  backlog amend; nothing is fixed here. _(story AC-4; `infra/AGENTS.md` → Manual verification)_

## Out of scope

| Item | Why |
| --- | --- |
| A run between 400 and 639 px; a VoiceOver check of the stacked row's table roles (Foundations → Tables) | owner, Q2 / C1; covered only by the probe of F8 |
| Another Tab order in the row, any app code | D-06-41; story Notes |
| W-24, W-28, W-29, D-9, OB-4, OB-8 (Welcome, steps 1 and 2), every row with no plan form | `67e1b35` changed only the plan form; results kept |
| The plan form rows at 1280 px (W-8 to W-19, OB-5 to OB-7) | from `sm` up `67e1b35` changed only the number's alignment and wrote out roles the table already had: same columns, DOM order, keys and focus; results kept |
| The deferred checks quoted in context.md that R1 does not list | run by earlier passes; results kept (R9) |
| Safari-default | none of the four is a smoke row (runbook §1 Columns) |
| "the two Empty buttons take the full width" (US-06-09-web NFR-006 row, quoted in context.md) | superseded by the owner on 2026-12-22: the stacked, centred buttons of equal width match the design (`implementation.md` → Notes for review); Start from Empty Plan stays full width |
| A Playwright check | ADR-021: delivered pages are not backfilled |

## Design — ops

### Scope

One file, `docs/runbooks/keyboard-verification.md`; local development only, no CI, no production.

| Where | Edit |
| --- | --- |
| Header | rules line + D-06-41; intro + "US-06-30-ops re-runs W-25, W-26, W-27 and OB-8 (step 3) at 320 px after the plan form row was stacked (`67e1b35`)." |
| §1 | after the US-06-27-ops paragraph: "Scope of the US-06-30-ops pass": the four rows in Chrome, Firefox and Safari-on (table "Re-run (US-06-30-ops)"); Safari-default `n/a`; every other row and run keeps its recorded result; the smoke list is unchanged |
| §3 | after the paragraph on repeat passes: weeks E, O and CP (Verification → Weeks) with their recoveries from Failure (no CP, no E, E or O confirmed by mistake). In the failure line, W-26 leaves the list of P-23, and "without a week E: W-27; with neither a week E nor a week O: W-25; without a week CP: W-26" are `not run` |
| §4 | new bullet "US-06-30-ops rows" after the US-06-16-ops one: Verification → Conventions, and the recoveries "no conflict appears" and "step 3 finished by mistake" from Failure |
| §5 W | "Data" line + "E, O and CP: §3"; W-25, W-26, W-27 restated |
| §5 OB | OB-8: only its step 3 part restated; Welcome, step 1 (and 359), reopened steps 1 and 2 keep their words |
| §5 | table "Re-run (US-06-30-ops)" after the one of US-06-27-ops |
| §6 | item 2: a US-06-30-ops paragraph (Verification → Results) |

The paragraphs and tables of earlier passes and the "Deferred rows" table stay as they are.

### Steps

1. `IMPLEMENTATION` writes the edits and the empty results template into `implementation.md`, then
   returns `NEEDS_HUMAN`, asking for the pass and listing the observations of Results up front.
2. The owner: S-1 to S-4 on the HEAD of the epic branch (`40e11f8` or later, which also holds
   `67e1b35`; `pnpm dev`); checks the weeks (Verification → Weeks); then per browser W-27, W-25, W-26, and OB-8 step 3
   on a new P-24 account in a private window.
3. The agent records the owner's words under "Owner attestation".
4. After version 3 of this spec: `IMPLEMENTATION` corrects the runbook (§3, §5 Data, W-25 and W-27, §6 item 2) and judges the
   W-27 lines again from the owner's recorded words. The results header names C+2 as week O.
   No row is run again; the W-25 lines stay `met`.

Browser versions as found (S-2); app versions per `README.md`.

### Configuration

None: no new key, variable or secret.

### Failure

| Case | What to do |
| --- | --- |
| A row differs | `not met` with its layer (AC-4); go on with the next row |
| P-19 data missing (no "Focus" Goals) | make P-19 first; if it fails, W-25 to W-27 are `not run` |
| No week CP | confirm a plan in a plannable week without one that is not the only week E; if none is free, W-26 is `not run` |
| No week E | if a plannable week and the one after it both have no plan, confirm a plan in the first; the second is E. Else W-27 is `not run` until the next Monday opens a week, and W-25 runs on a week O (`not run` without one) |
| Week E or O confirmed by mistake | choose another week for its row (a plan cannot be deleted) |
| W-26: no conflict appears | tab B saved nothing, or only a new order: repeat with a changed number in tab B |
| Registration (P-24) fails | OB-8 step 3 is `not run` in that column |
| Step 3 finished by mistake | register another account |

Rollback: revert the runbook edit. The pass leaves newer versions of week CP's plan and three test
accounts in the local database; no expected text counts either.

## Verification

Track `manual`: this is the checklist. All four rows keep Mark `B` and their Width cells.

### Weeks (runbook §3)

Named by condition, not by date (C2). The owner checks them before the first column; they
serve all three columns. W-25 takes a week E or a week O, whichever is free: the form is the same
(`get-carry-forward.ts` `execute`: only the week before is carried; `weekly-plan-create.tsx`: one `PlanForm`).

| Week | Condition | Rows |
| --- | --- | --- |
| E | plannable, no plan ever confirmed, and the week before it has a plan: it opens on the carried draft ("Carried forward from …") | W-27, W-25; never press Confirm Weekly Plan there |
| O | plannable, no plan ever confirmed, and no confirmed plan in the week before it: it opens on the Empty state with Create Weekly Plan only | W-25; never press Confirm Weekly Plan there |
| CP | plannable, with a confirmed plan: it shows Edit Plan | W-26 |

Plannable: the current week and the four after it. Right after P-20 to P-23, C+1 is a
week E and C a week CP.

Data: P-19 to P-22 are reused from US-06-16-ops, not made again; WF-1 to WF-5, WF-7 and G-Search must
be Active. The column weeks of P-23 are not used. P-24 is a new account per browser.

### Conventions (runbook §4)

- **Stacked row, 320 px:** first line handle, Goal and Remove; under the Goal's name its Project and
  "Expected: N%" / "Очікувана: N%"; below them the label "Planned" / "Заплановано" with the field and
  "%". There are no visible column heads.
- **Remove whole:** the X button lies fully inside the right edge of the card. Look at the card
  itself: before `67e1b35` it cut Remove off without any page scroll, so "no scroll" proves nothing.
- **Tab order in a row:** handle, Planned, Remove, although Remove is drawn above the field; this is
  `met` (D-06-41). Any other order is `not met`, layer `web`.
- **Visible focus:** as "Visible focus" in §4: the ring on the handle, Remove and the other buttons
  and links; the field border, no ring, on Planned and Add a goal.
- **Disabled by design, Tab skips them:** the handle of a single row; during the conflict of W-26
  every handle, Planned field and Remove, and Add a goal. A blocked Confirm or Save Changes is
  `aria-disabled` and still reached. (`plan-form-row.tsx` `rowCount`, `isLocked`; `plan-form/index.tsx`
  Select `disabled`; `components/ui/button/index.tsx` `keepFocus`.)
- **`uk`:** set the width first, do the row in `en`, then switch at 320 px while nothing
  is changed (a changed draft asks Unsaved Changes, FR-030), and do the row again. W-25 to W-27: the
  "Language: EN" menu (`app-header.tsx`). OB-8 step 3: the EN / УКР toggle, which the wizard shows at
  every width (`wizard-frame/index.tsx`); the menu named in the US-06-16-ops bullet of §4 does not
  apply to it.

### Rows (runbook §5)

**W-25** (320, 640)

- Action: "320: week E or O, Start from Empty Plan (Create Weekly Plan if the Empty state shows); by
  keyboard add WF-1 to WF-5, WF-7, G-Search; Shift+Tab to the first handle, then Tab to Confirm
  Weekly Plan; the same draft at 640, Tab again; Cancel. Back to 320, `uk`, again".
- Expected, 320: "Add a goal reached by Tab after the fifth; counter "Goals selected: 7. Only active
  goals of active projects are listed." / "Обрано цілей: 7. У списку лише активні цілі активних
  проєктів." (no upper limit, D-06-38); no page scroll; each of the seven rows stacked (§4), WF-7's
  name wraps, Remove whole inside the card; Tab per row: handle, Planned, Remove (D-06-41), then Add a
  goal, Cancel, Confirm Weekly Plan, visible focus on each; Total under Add a goal".
- Expected, 640: "no page scroll; one line per row: handle, Goal with Project, Expected, Planned,
  Remove, with column heads, no "Expected: N%" line and no label at the field; Remove whole; the same
  Tab order".

**W-26** (320)

- Action: "320: week CP, Edit Plan; add Goals until the form has at least seven rows, WF-7 among them;
  a number in every field, total 100 or less; Tab through the form. Then the conflict: tab B (Cmd+T,
  same URL) Edit Plan, change a number, Save Changes; tab A, Save Changes; Tab and Shift+Tab through
  the form; Enter on Reload Current Plan. Then `uk` on the plan view, again".
- Expected, before the conflict: "no page scroll; each row stacked, Remove whole inside the card; Tab
  per row: handle, Planned, Remove, then Add a goal (when shown), Cancel, Save Changes, visible focus
  on each".
- Expected, during it: "one warning with Reload Current Plan, both whole; no page scroll; Remove still
  whole, but disabled; handles, fields, Remove and Add a goal skipped; Reload Current Plan, Cancel and
  Save Changes (`aria-disabled`) reached with visible focus; record where the focus landed, not judged;
  Reload shows tab B's plan".

**W-27** (320)

- Action: "320: week E, carried draft (Carry Forward Last Plan if the Empty state shows); move the
  focus with Tab or Shift+Tab to the History tab, the last of the three tabs, without opening it; from
  there Tab to Confirm Weekly Plan; Cancel; Tab. Then `uk`, again".
- Expected, carried draft: "no page scroll; Start from Empty Plan full width; each row stacked, Remove
  whole inside the card; Tab from the History tab: Start from Empty Plan, per row handle (2+ rows),
  Planned, Remove, then Add a goal (when shown), Cancel, Confirm Weekly Plan, visible focus on each.
  An archived Goal of the carried plan (WF-6 when the plan is P-20's) keeps its row, with the badge
  "Archived" / "Архівна" and the line "No longer active. Remove it or replace it to confirm the plan." / "Більше не активна. Вилучіть або замініть
  її, щоб підтвердити план." (WF-AC-24)".
- Expected, after Cancel: "no row; Create Weekly Plan and Carry Forward Last Plan stacked, centred, of
  equal width; the focus is on Create Weekly Plan, Tab goes to Carry Forward Last Plan, ring on each;
  no page scroll". (`use-weekly-plan-create.ts` `cancel`, `createRef`;
  `weekly-plan-create.tsx`: both buttons `w-full` inside the `StateBlock` action)

**OB-8** (320, 359), the step 3 part only

- Action, step 3: "a new P-24 account, steps 1 and 2 filled in at any width; 320: step 3, the field left
  empty; focus on Skip Setup, then Tab to the end; `uk` by the EN / УКР toggle, again; never finish
  the step".
- Expected, step 3: "no page scroll; the one row stacked (§4), Remove whole inside the card; the hint
  "This is your only goal so far…" / "Поки що це ваша єдина ціль…" in place of Add a goal; the handle
  disabled and skipped: Tab goes from Skip Setup to Planned, Remove, Back, Confirm and Finish
  (`aria-disabled` while the field is empty), visible focus on each; actions stacked".

### Re-run table (runbook §5 "Re-run (US-06-30-ops)")

Lead line: "The plan form row stacks below 400 px since `67e1b35`, after these rows were recorded
(epic review F8). A run not in the table keeps its earlier result."

| Rows | Widths, locales | Chrome, Firefox, Safari-on | Safari-default |
| --- | --- | --- | --- |
| W-25 | 320 and 640, `en` and `uk` | run | `n/a` |
| W-26, W-27 | 320, `en` and `uk` | run | `n/a` |
| OB-8 (step 3 only) | 320, `en` and `uk` | run | `n/a` |

`n/a` reason: Safari-default runs smoke rows only (§1 Columns).

### Deferred checks repeated (context R1)

The runbook's "Deferred rows" table already maps them; "at most 5" (D-06-38) and "four columns"
(README → Plan form) of the sources are superseded, as is "full width" of the two
Empty buttons (Out of scope), and words replace their screenshots.

| Source | Row |
| --- | --- |
| US-06-02-web AC 1, 2 (320 px); US-06-04-web AC 2; US-06-05-web AC 1, 6; US-06-06-web AC-4; US-06-26-web AC-1 | W-25 |
| US-06-07-web AC 1, 5 | W-26 |
| US-06-09-web NFR-006 (320 px) | W-27 |
| US-06-15-web AC-1, AC-5 (step 3) | OB-8 step 3 |

### Results (runbook §6 and `implementation.md` → "Re-run (US-06-30-ops)")

1. **Header:** check date; role `owner`; exact Chrome, Firefox and Safari versions; build commit
   (`40e11f8` or later); dev-tools Tab stop seen yes / no; which weeks served as E, O and CP (as C, C+1 …).
2. **Lines:** one per row, browser and locale, each with its result and:

| Line | What to report |
| --- | --- |
| every line | page scroll yes / no; Remove whole inside the card in every row yes / no; what Tab reached, in order; visible focus on each yes / no |
| W-25 | + the counter text; whether Add a goal was reached after the fifth Goal; the same four answers at 640 px |
| W-26 | + number of rows; during the conflict: page scroll, Remove whole in every row, warning and Reload Current Plan whole yes / no, what Tab reached, where the focus landed |
| W-27 | + Start from Empty Plan full width yes / no; the archived Goal's badge and line seen yes / no, or "none in the plan"; after Cancel: the two buttons stacked, centred, of equal width yes / no, page scroll |
| OB-8 step 3 | + the handle skipped yes / no |

3. **Not met list:** ID `X-<n>`, row, browser, locale, page and width, one-line defect, owning layer.
   **Not run list:** row, browser, reason, who can run it.
4. **Replaced:** the results of W-25, W-26, W-27 and OB-8 (step 3) from US-06-16-ops (2026-12-21, build
   `881c645`), which US-06-27-ops kept.
5. **Kept:**

| Rows | Recorded by |
| --- | --- |
| W-24, W-28, W-29, D-9, OB-4, OB-8 (Welcome, steps 1 and 2) | US-06-16-ops, 2026-12-21, build `881c645` |
| OF-2, OF-4 | US-06-27-ops, 2026-12-22, build `40e11f8` |
| every other row and run | US-06-16-ops and the earlier results runbook §1 names |

A bare "met" is not evidence (`infra/AGENTS.md` → Recorded pass). One answer may cover several lines
only when the owner names them; a line that only confirms the expected text is marked owner-confirmed.

### Per AC

| AC | Proof |
| --- | --- |
| AC-1 | the runbook diff holds every Scope line and nothing else; `pnpm exec prettier --check docs/runbooks/keyboard-verification.md` passes |
| AC-2 | the lines of Results, for all three browsers and both locales |
| AC-3 | the "Re-run (US-06-30-ops)" section: header, lines, Replaced, Kept |
| AC-4 | each `not met` is on the Not met list with its layer; `git diff --stat` shows no file under `apps/` or `packages/` |

### Security

No permission, secret or production action. The results hold no screenshot, credential, email,
hostname or UUID (runbook §1; root §7). No separate review of root §7 or §9 is needed.

## Feedback addressed

| Finding | Change |
| --- | --- |
| (1) W-27 after Cancel, "full width" | Rows W-27 and Results expect the two Empty buttons stacked, centred, of equal width; the superseded quote is under Out of scope. "Start from Empty Plan full width" stays |
| (2) W-25 week | Weeks gains week O (opens on the Empty state), allowed for W-25; Scope, Failure, Rows W-25 and the Results header follow. No re-run (Steps 4) |

## Open points

- W-26, focus on the conflict: `use-plan-form.ts` puts it on Save Changes, while US-06-16-ops recorded
  Reload Current Plan in W-17. No rule in the packet fixes the target, so the row records it.
- Story Notes and C2 give W-25 a week whose previous week has a plan; week O widens that for W-25 only, as the
  owner ran it (C+2). W-27 keeps the condition of C2.
- Promotion at `HUMAN_ACCEPTANCE`: none expected; the weeks by condition live in the runbook.
