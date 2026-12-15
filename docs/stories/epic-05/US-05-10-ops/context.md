---
artifact_type: context
story: US-05-10-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-13T17:54:42Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-10-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 8ad4a19722af }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-05-10-ops — Context

## Story in one line

A follow-up to the US-05-07-ops pass, limited to the slider (D-05-12). US-05-09-web gave the Update
Progress slider one token-drawn look (D-05-13) and the 9a `focus-ring`. This story restates the PR
rows of `docs/runbooks/keyboard-verification.md` that the slider change touches and adds one row
comparing the slider in Chrome, Firefox and Safari. The owner then runs those rows (PR-8 and PR-9
also in default Safari). `implementation.md` records the results by exception under "Re-run
(US-05-10-ops)". Every other row keeps its US-05-07-ops result. A defect becomes a story, and the
Firefox Ctrl+Enter miss stays F-6. No app code changes.

Rule files: `infra/AGENTS.md` (Runbooks, Manual verification, Recorded pass: the re-run rule
"every row a fix changed since the last pass") governs the artifact. Pattern 12 says only the
keyboard pass proves the visible ring and Safari. 9a (`focus-ring`, Safari Tab) and 9 (decorative
`ProgressBar`, tokens) are the built behavior behind the expected results.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### D33

> - **Decision:** D33 — NFR-006 reads 320 px: Login, Add Contribution, Dashboard and Reflection fully usable, no screen with horizontal page scroll. Supersedes the width of D9. Affects every epic's mobile gate, EPIC-10, EPIC-11, the design README; the pages delivered by EPIC-01 and EPIC-02 are checked at 320 px by a story of EPIC-03.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### D39

> - **Decision:** D39 — NFR-005 lists the keyboard rules for forms, menus, dialogs and tables and names Chrome, Safari and Firefox. Affects EPIC-10 (HARD-11, HARD-09), EPIC-03 (foundation stories), EPIC-11 (accessibility gate), every later epic.

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-04

> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.

#### §3.2 — slider

> - A slider (0–100) and numeric input are synchronized for valid values.

#### §3.2 — slider in range

> - For invalid typed values such as `105`, the numeric field shows the invalid input/error while the slider remains within its valid 0–100 range; do not render the slider beyond 100.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/stories/epic-05/decisions.md

#### D-05-06 — Decision

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.

#### D-05-12 — Decision

> - **Decision:** Defect D-2 of the US-05-07-ops pass (PR-8, PR-9: no focus ring on the Update
>   Progress slider in Safari with the Tab switch on and in default Safari; Cancel, Save Progress
>   and X show theirs) and the owner's request for one slider look in Chrome, Firefox and Safari
>   are delivered by one web story, US-05-09-web, then re-run in real browsers by US-05-10-ops
>   (`track: manual`). Defect D-3 of the same pass (Firefox Ctrl+Enter) is not part of it: it is
>   the known F-6 miss, handed to the EPIC-11 accessibility gate by D-03-47.

#### D-05-13 — Decision

> - **Decision:** A. The slider stays the native `<input type="range">`, with its track and thumb
>   drawn from the theme tokens in Chrome, Firefox and Safari; no new dependency. Track: a
>   `--primary` (orange) filled part from 0 to the value, then a light grey `--pressed` rest; the
>   fill is the existing `ProgressBar` (`.progress-bar`) as a decorative layer under a transparent
>   slider track, with no `style={{}}` and no exception to web pattern 9. The filled part and the
>   thumb are 3:1 on the white dialog; the rest is 1.24:1, accepted by the owner. Thumb:
>   a `--primary` circle, the control at least 24 px tall. Focus: the `focus-ring` of web pattern
>   9a on the input, whatever key moved the keyboard focus there (in default Safari on plain Tab
>   as well as Option+Tab). Disabled (stale, locked): 60% opacity and the not-allowed cursor.
>   This decision wins over the mockup's `accent-primary` slider: the spec is written from it.

#### D-05-13 — Amendment

> Amended 2026-12-13 at the owner's rejection of HUMAN_ACCEPTANCE ("слайдера (який показує
> прогрес) повинен бути помаранчевим"; "помаранчеве заповнення від 0 до поточного значення,
> далі — світло сіра смуга"): the Track sentences above replace "one uniform `--input` track
> (3:1 on the white dialog), with no filled part up to the value".

### docs/stories/epic-03/decisions.md

#### D-03-47 — Decision

> - **Decision:** The known miss F-6 (Firefox on macOS: Ctrl+Enter does not submit a create or edit
>   form; Cmd+Enter does, and Chrome and Safari submit on both; runbook rows F-6, GF-7 run 3 and
>   GF-8) is not fixed in EPIC-03. EPIC-11 checks Ctrl+Enter in Firefox on Windows, which no pass
>   has run: if it submits there, F-6 is closed as a macOS particularity with no change; if it does
>   not, that is a breach of FR-051 and becomes a web story.

### docs/design/README.md

#### EPIC-05 — Update Progress dialog (slider)

> the Goal with its Project and the
> current percentage, New progress as a native range slider (accent color, no new dependency)
> beside a text field with the numeric keyboard

#### Foundations — Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

### docs/stories/epic-05/US-05-09-web/tests.md

#### US-05-09-web AC-1 — ring, three browsers

> | AC-1    | Chrome, Firefox, Safari (Tab switch on): open Update Progress, Tab/Shift+Tab to the slider (PR-8, PR-9) | 2px `--ring` ring on the slider, like Cancel and Save Progress                                            | screenshot per browser                 |

#### US-05-09-web AC-1 — default Safari

> | AC-1    | Default Safari: same with plain Tab, then Option+Tab                                             | ring on the slider whenever it has the focus                                                                      | screenshot, note which key reached it  |

#### US-05-09-web AC-2 — one look

> | AC-2    | Chrome, Firefox, Safari: drag or type 0, 26, 50, 67, 100                                         | orange fill left to thumb, light grey after, orange circle thumb centred on the bar, fill end under the thumb     | screenshot per browser and value       |

#### US-05-09-web AC-3 — disabled look

> | AC-3    | Chrome, Firefox, Safari: stale (PR-17), then locked (PR-19)                                      | slider and fill at 60% opacity, not-allowed cursor on hover, skipped by Tab                                       | screenshot, cursor note                |

#### US-05-09-web AC-4 — native keys

> | AC-4    | Chrome, Firefox, Safari: focus the slider; arrows, Page Up/Down, Home/End                        | ±1, ±10, 0, 100; the field and fill follow                                                                        | observed values per key                |

#### US-05-09-web NFR-006 — 320 px

> | NFR-006 | Chrome at 320 px (PR-23)                                                                         | no horizontal scroll; the bar spans the slider                                                                    | screenshot                             |

### docs/stories/epic-05/US-05-02-web/tests.md

#### US-05-02-web AC-1–5 — Manual check

> Status: `not met`. Chrome, at acceptance. Steps: open an Active Goal; Tab to Update Progress and Enter;
> check a visible focus ring on the slider and on the field; Tab slider → field → Note → Cancel → Save
> Progress → Close, Shift+Tab back; arrows move the slider; Enter walks field to Note and never saves;
> Ctrl/Cmd+Enter saves; at 320 px the button and the dialog show no horizontal scroll. Evidence: the
> owner's observation per group (ring, Tab/Enter path, 320 px), not a bare "met".

### docs/stories/epic-05/US-05-04-web/tests.md

#### US-05-04-web AC-6 — Manual check

> | 6 | Goal Details of a Goal with 14 Events at 320 px (Chrome, Firefox, Safari): no horizontal page scroll; Change under Progress, Note under the date. Tab to Load more, press Enter: focus ring on the row header of row 11. Repeat in `uk`. | One line per browser: scroll yes/no, ring yes/no; a 320 px screenshot (D-05-06) | not met |

### docs/stories/epic-05/US-05-06-web/tests.md

#### US-05-06-web AC-1, 2 (M10) — Save Progress by Tab

> | 1, 2 (M10) | In Chrome, Firefox and Safari, open a Goal Details page, press Update Progress, leave the value unchanged and press Tab until Save Progress has the focus; then type `abc`; then set a different value | Save Progress is reached by Tab in all three and looks disabled for the unchanged and invalid cases, enabled for the different value | one screenshot per browser of the focused disabled Save |

#### US-05-06-web AC-1, 2 (M10) — 320 px

> | 1, 2 (M10) | Resize the window to 320 px with the dialog open, once with `abc` typed and once at the opening value | the percent error and the hint line wrap, no horizontal scroll | screenshot at 320 px for each state |

### docs/stories/epic-05/US-05-03-web/tests.md

#### US-05-03-web AC-4, 5 — stale and Reload focus

> | 4, 5 | In Chrome, Firefox and Safari open Goal Details, open Update Progress in two tabs, save 70 in one, then 80 in the other | Warning with the current percentage; focus on Reload Current Progress; after Reload focus on the slider | Per browser: observation of the focus target in each state |

#### US-05-03-web AC-3, 4 — locked and Close

> | 3, 4 | Complete the Goal in another tab, press Save Progress, then Close | Locked warning, focus on Close; after Close focus on the page title, no Update Progress | Per browser: observation; whether the locked Note can be copied |

#### US-05-03-web AC-5 — Back during a re-read

> | 5 | In the stale state press browser Back, then Stay; repeat while Reloading and during the re-read after Save; later press Back once | Question each time; after Stay the dialog reaches stale, locked or the failure Banner with input kept; one Back leaves Goal Details (also after Cancel following a `saveFailed`) | Per browser: observation of the question and the leave |

#### US-05-03-web AC-3 — 320 px

> | 3 | Open the locked or stale dialog at a 320 px viewport | No horizontal scroll | Screenshot or observation |

## Existing code

| What | Where | Use |
| --- | --- | --- |
| Keyboard runbook (commit `0e18623`) | `docs/runbooks/keyboard-verification.md` | the only file the story changes besides `implementation.md` |
| Header (rule list, story list), §1 scope paragraphs per pass, smoke list (PR-8, PR-9, PR-14) | runbook header, §1 | add D-05-12, D-05-13 and a "Scope of the US-05-10-ops pass" paragraph, as US-04-26-ops and US-05-07-ops did |
| §4 Visible focus | runbook §4 | lists the controls with the 2px ring (`#cf6a36`); the slider is not named there; PR-8, PR-9 name "the ring" on the slider |
| PR group, PR-1 to PR-23 | runbook §5 "PR - Progress" | rows to restate: PR-8, PR-9, PR-10, PR-11, PR-17, PR-19, PR-23 (story AC-1); new row after PR-23 |
| Re-run tables, latest "Re-run (US-05-07-ops)" | runbook §5 end | precedent for "Re-run (US-05-10-ops)" with columns Chrome, Firefox, Safari-on, Safari-default and `n/a` reasons |
| §6 Results template, one paragraph per pass | runbook §6 | add the US-05-10-ops paragraph: group lines, header with the build commit, kept results |
| G-Progress at 70, save-back rule, G-Empty `-2` names | runbook §3 (P-15, P-16, save-back) | data of the re-run (story Notes); no new Goal |
| US-05-07-ops results: header 2026-12-12 to 2026-12-13, build `fcaf96c`, Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2; D-2 (PR-8, PR-9 Safari), D-3 (PR-13 (1) Firefox) | `docs/stories/epic-05/US-05-07-ops/implementation.md` → Manual checks | the results the other rows keep; D-2 closes or stays here |
| `range-slider` utility: `focus-ring h-6 … appearance-none rounded-full bg-transparent disabled:cursor-not-allowed disabled:opacity-60`, transparent tracks, `size-5` `bg-primary` thumbs | `apps/web/src/styles/utilities.css` | built look the rows expect (read only) |
| Slider row: `ProgressBar value={sliderValue}` in an `in-disabled:opacity-60` wrapper under the input; `initialFocus="input[type=range]"` | `apps/web/src/features/goals/components/goal-details-gate/update-progress-form.tsx` | read only |
| Fix `c0bbf48` (after US-05-09-web, no story): the same-value hint is `absolute inset-x-0 bottom-0` in the percent field's wrapper, which reserves `pb-12 sm:pb-7` when there is no percent error | same file | changes what PR-9, PR-11, PR-23 show for the hint line (Q2); the build of this pass is `c0bbf48` or later |
| Dependency spec | `docs/stories/epic-05/US-05-09-web/spec.md` → AC-1 to AC-4, Deferred manual checks, UI states | the expected look per state; read whole by later stages |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which runbook row covers each US-05-09-web deferred row? | AC-1 → PR-8, PR-9 (Safari-on and default Safari). AC-2 → the new row. AC-3 → PR-17 (stale), PR-19 (locked), and the new row's disabled state. AC-4 → PR-10. NFR-006 → PR-23 | story AC-1; US-05-09-web tests.md |
| R2 | Does PR-10 cover AC-4 as it stands? | No: it lists Right, Up, Left, Down, Home, End. It gains Page Up / Page Down (±10), and "the fill follows" next to the field | US-05-09-web spec AC-4, tests.md AC-4 |
| R3 | Does PR-23 cover the NFR-006 row? | Only in part: its expected text gains "the bar spans the slider". It keeps all three full columns, `en` and `uk`, five states (the deferred row's "Chrome" is a minimum) | runbook §4, PR-23; story AC-3 |
| R4 | Screenshots, as the deferred rows ask? | No. Evidence is the owner's observation in words, with no screenshot; the runbook's rule wins | runbook §1 "No screenshot"; `infra/AGENTS.md` → Recorded pass; US-05-07-ops clarification C6 |
| R5 | "dialog at 40" (US-05-09-web)? | That is the jsdom fixture. The pass uses G-Progress at 70: type the values into the field without saving, then Cancel. No Event, no new Goal | story Notes; runbook §3; US-05-09-web tests.md |
| R6 | "drag" and "on hover" in a keyboard pass? | Values are typed or set by keys. The hover for the not-allowed cursor is the last step of its row, never a click and never before a Tab step | `infra/AGENTS.md` → "the page is never clicked before a Tab row" |
| R7 | Default Safari for PR-8, PR-9? | The slider is a form control, so plain Tab reaches it; Option+Tab is also run. The result names which key reached it and whether the ring showed | D-05-13 Focus; runbook §4 (Option+Tab for links and buttons); US-05-09-web tests.md AC-1 |
| R8 | Which earlier deferred rows does this pass re-run? | US-05-02-web (ring on the slider, arrows, 320 px) → PR-8, PR-9, PR-10, PR-23. US-05-06-web M10 → PR-9, PR-11, PR-23. US-05-03-web AC-4,5 / AC-3,4 / AC-3 320 px → PR-17, PR-19, PR-23. The others keep their US-05-07-ops results: US-05-04-web AC-6 (PR-5, PR-22) and US-05-03-web AC-5 (PR-20) | `infra/AGENTS.md` → re-run rule; US-05-07-ops implementation.md |
| R9 | Columns of the new row? | Chrome, Firefox, Safari-on run it. Safari-default is `n/a`: smoke rows only, and the look does not depend on the Tab setting | runbook §1 Columns; Re-run (US-05-07-ops) `n/a` reasons |
| R10 | A defect found? | `not met` with its layer on the Not met list, then a story by backlog amend. A Firefox Ctrl+Enter miss is listed under F-6 | story AC-4; D-03-47; runbook §6 item 3 |
| R11 | Does D-2 close? | It closes when PR-8 and PR-9 show the ring in Safari-on and default Safari. The results name D-2 as closed or as still `not met` | D-05-12 |
| R12 | Kept results named? | Yes: every other row and run keeps the US-05-07-ops results (2026-12-12 to 2026-12-13, build `fcaf96c`) and the earlier ones that §1 names | story AC-2; `infra/AGENTS.md` → Recorded pass |

## Questions for the human

### Q1 [verification] — blocking

- **Question:** `c0bbf48` moved the same-value hint into an absolutely placed line. Its room is a
  fixed bottom padding (`pb-12` below `sm`, `pb-7` from `sm`). Should PR-11 (and PR-10, where the
  hint comes and goes at 70) also expect that the form does not shift when the hint appears or
  goes? Should PR-23 expect that the hint at 320 px, in `uk` too, fits its room and covers neither
  the Note nor any control?
- **Why it matters:** the re-run rule covers every row a fix changed since the last pass, and these
  rows are re-run anyway. No AC or spec states this behavior, so the runbook may add it only with
  the owner's yes. A longer `uk` hint at 320 px may need more than the two lines `pb-12` reserves.
- **Recommended:** yes to both, as observations in words, and an overlap is `not met`, layer `web`.
  The pass is the only place this layout can be seen.

### Q2 [verification] — non-blocking

- **Question:** How is the new comparison row (PR-24) built? Recommended: mark `B`, 1280 px,
  G-Progress at 70. (1) Default: the dialog as it opens. (2) Type 0, 26, 50, 67, 100 into the
  field, then Cancel (Discard Changes if asked); nothing is saved. (3) Focused: Shift+Tab back to
  the slider. (4) Disabled: the stale state of PR-17 and the locked state of PR-19, observed during
  those rows and named on this row's line. Expected: the D-05-13 look (orange fill to the thumb,
  light grey after, orange circle thumb centred on the bar, fill end under the thumb, 2px ring
  when focused, 60% and the not-allowed cursor when disabled). Each column line says in words what
  it shows, and says whether it matches Chrome.
- **Why it matters:** the row needs exact steps (`infra/AGENTS.md` → Runbooks), and it must not
  add Events or a third stale/locked setup.
- **Recommended:** as above, because it reuses PR-17 and PR-19 and saves nothing.

### Q3 [scope] — non-blocking

- **Question:** "At least" in AC-1: should more rows be re-run? Candidates: PR-2 (dialog at 100%,
  where the fill ends), PR-4 (ArrowRight on the slider), PR-12 and PR-13 (Enter and Ctrl+Enter
  from the slider), PR-14 (Esc after a slider change), PR-20 (2) (focus lands on the slider).
- **Why it matters:** each extra row costs the owner a run in three browsers, and PR-4 would need
  the `-2` G-Empty Goals.
- **Recommended:** no. US-05-09-web changed no behavior (its AC-4, existing tests unedited), and
  these rows' expected texts do not name the look. The new row covers 100 and the focused look.
  They keep their US-05-07-ops results.

## Needs an ADR

None.

## Drift

- Design README → EPIC-05 → Update Progress dialog: "native range slider (accent color …)" vs
  D-05-13. D-05-13 wins (decided by the owner; the owner waived "mockup first"; `docs/design/` is
  updated by the owner outside the workflow; US-05-09-web spec Out of scope). The rows expect the
  D-05-13 look.
- The US-05-09-web deferred rows ask for screenshots, but runbook §1 says no screenshot: R4.
