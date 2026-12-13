---
artifact_type: context
story: US-05-12-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-13T21:19:51Z
produced_by: context-builder
inputs:
  - { path: docs/stories/epic-05/US-05-12-ops/story.md, version: 2 }
rules:
  - { path: AGENTS.md, commit: d9920eda5a3f }
  - { path: infra/AGENTS.md, commit: 3a2a8e20eb52 }
  - { path: apps/web/docs/patterns/09-styles.md, commit: d4df4cb477be }
  - { path: apps/web/docs/patterns/09a-interactive-elements.md, commit: 0dcdc5a02b73 }
  - { path: apps/web/docs/patterns/12-tests.md, commit: 1b09685ddeec }
---

# US-05-12-ops — Context

## Story in one line

This is the follow-up pass to US-05-10-ops, limited to the disabled slider. US-05-11-web fixed
two defects of that pass:

- **D-4:** a press on the disabled slider or % field took the focus off Reload / Close.
- **D-5:** the fill showed through the 60% thumb. D-05-14 now gives a solid `--input` thumb over a
  fill at 60%.

This story does four things:

1. It restates the rows of `docs/runbooks/keyboard-verification.md` that the fix touches (PR-17,
   PR-19, PR-24 (5), (6)) and makes every US-05-11-web deferred check one of them.
2. It writes D-05-15 into runbook §4.
3. The owner runs those rows in Chrome, Firefox and Safari-on. `implementation.md` records the
   results by exception under "Re-run (US-05-12-ops)".
4. A defect becomes a story. No app code changes.

Rule files:

- `infra/AGENTS.md` (Runbooks, Manual verification, Recorded pass, the re-run rule) governs the
  artifact.
- Pattern 9a, Disabled (the `range-slider` exception, added by US-05-11-web), and pattern 9 (tokens,
  decorative `ProgressBar`) describe the built look behind the expected texts.
- Pattern 12 says that only the keyboard pass proves the visible ring, the real Tab order and
  Safari.

## Sources

### docs/product/archipelago-business-requirements.md

#### NFR-005

> - **Requirement:** WCAG 2.2 AA target; keyboard operation, visible focus, status not conveyed by color alone, accessible charts/tables.

#### NFR-005 — Dialogs

> - Dialogs: while a dialog is open the focus stays inside it and the page behind it cannot be reached; when it closes, the focus returns to the control that opened it, or to the page title when that control no longer exists.

#### NFR-005 — Browsers

> - Browsers: keyboard operation is verified in the current versions of Chrome, Safari and Firefox.

#### NFR-006

> - **Requirement:** Responsive web. Login, Add Contribution, Dashboard and Reflection fully usable at 320 px width; no screen has horizontal page scroll at 320 px.

#### NFR-007

> - **Requirement:** Light theme only; white/gray surfaces with orange accent; compact Grafana-inspired hierarchy; orange is not an error color.

#### FR-026

> - **Acceptance criteria:** Dialog with synced slider + integer input (0–100) and optional note; unchanged value cannot be saved; save atomically updates progress and appends one event; stale save rejected with "Reload Current Progress".

### docs/epics/EPIC-05_Progress_Tracking.md

#### PRG-AC-04

> - **PRG-AC-04:** Slider and numeric input remain synchronized for valid values.

#### §3.3 — stale

> - While stale, **Save Progress** is disabled.

#### §3.3 — after reload

> - After reload, synchronize the dialog with the latest version; the user can choose a new value and save again.

#### Shared MVP mobile release gate

> Responsive web, no native app. No screen of this epic has horizontal page scroll at 320 px width.

### docs/stories/epic-05/decisions.md

#### D-05-06 — Decision

> - **Decision:** Proposed placement, as D-04-11. After the last web story, one recorded manual pass
>   (US-05-07-ops) adds the Progress rows to `docs/runbooks/keyboard-verification.md` and runs them
>   in Chrome, Firefox and Safari (NFR-005), with the 320 px rows (NFR-006). The web stories keep
>   their manual checks at acceptance. ADR-021 (Proposed) is not sliced until the owner accepts it.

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

#### D-05-14 — Decision

> - **Decision:** A. The disabled (stale, locked) slider's thumb is fully opaque in the existing
>   `--input` grey (the field border), the fill under it is dimmed to 60%, and the not-allowed
>   cursor and no keyboard focus stay; no new token. This replaces D-05-13's Disabled sentence
>   ("60% opacity and the not-allowed cursor"). The owner waives README "mockup first" for
>   this look as for D-05-13 and updates `docs/design/` later, outside the workflow ("Waive, update
>   later", CLARIFICATION Q2).

#### D-05-15 — Decision

> - **Decision:** (a). It is Safari's own plain-Tab setting: no web work and no new story. Runbook
>   §4 says so; PR-8 and PR-9 stay proven with Option+Tab and with the "Press Tab to highlight each
>   item" switch on. Decided by the owner at US-05-11-web CLARIFICATION Q6 (2026-12-13).

#### D-05-15 — Question (the observed behaviour)

> In default Safari (the "Press Tab to highlight each item" switch off), plain Tab
>   goes from the field to the Note and stops; it reaches neither the slider nor the buttons.
>   Option+Tab reaches every stop with the ring, and the slider has the ring when the dialog opens
>   (US-05-10-ops Re-run item 5).

### docs/stories/epic-03/decisions.md

#### D-03-47 — Decision

> - **Decision:** The known miss F-6 (Firefox on macOS: Ctrl+Enter does not submit a create or edit
>   form; Cmd+Enter does, and Chrome and Safari submit on both; runbook rows F-6, GF-7 run 3 and
>   GF-8) is not fixed in EPIC-03.

### docs/design/README.md

#### EPIC-05 — Conflict

> After `409 stale_write` the web reads the Goal again (ADR-012) and the dialog
>   shows a warning with the current percentage and **Reload Current Progress**; the value it
>   opened with is marked Outdated, the slider and the field are disabled and the Note stays
>   editable.

#### EPIC-05 — Conflict (locked)

> A Goal that was completed or archived meanwhile
>   shows one warning, the fields disabled and Close as the only action.

#### EPIC-05 — Update Progress dialog (slider)

> New progress as a native range slider (accent color, no new dependency)

#### Foundations — Mobile

> The design is supported from 320 px (BRD NFR-006, D33): one column below `sm`, no
> horizontal page scroll at 320 px on any screen.

### docs/stories/epic-05/US-05-11-web/tests.md

#### US-05-11-web AC-1 — stale (PR-17)

> | AC-1 | PR-17 (stale): open Update Progress on a goal, change it elsewhere, Save to get the stale dialog; Tab to Reload; move the pointer over slider and % field; press and release on thumb, track, field | Focus and ring stay on Reload after each; not-allowed cursor over slider and field; Tab still skips both          | Per browser: observation per step; screenshot of ring |

#### US-05-11-web AC-1 — locked (PR-19)

> | AC-1 | PR-19 (locked): archive the goal elsewhere, Save to get the locked dialog; focus on Close; same moves and presses                                              | Focus and ring stay on Close; not-allowed cursor over both; Tab still skips both                                   | Same                                                 |

#### US-05-11-web AC-2 — disabled look (PR-24 (5), (6))

> | AC-2 | PR-24 (5) during PR-17, (6) during PR-19: look at the slider at the stale / locked value                                                                       | Solid grey thumb, no orange strip through it; fill to the thumb at 60%; grey rest; field at 60%                    | Per browser: zoomed screenshot of the thumb          |

#### US-05-11-web AC-3 — enabled after Reload

> | AC-3 | PR-17 after Reload: press and drag the slider; Tab away and back                                                                                               | Focus on slider with ring; orange thumb and fill (D-05-13); dragging moves field and fill                          | Per browser: observation; screenshot                 |

### docs/stories/epic-05/US-05-09-web/tests.md

#### US-05-09-web AC-1 — ring, three browsers

> | AC-1    | Chrome, Firefox, Safari (Tab switch on): open Update Progress, Tab/Shift+Tab to the slider (PR-8, PR-9) | 2px `--ring` ring on the slider, like Cancel and Save Progress                                            | screenshot per browser                 |

#### US-05-09-web AC-1 — default Safari

> | AC-1    | Default Safari: same with plain Tab, then Option+Tab                                             | ring on the slider whenever it has the focus                                                                      | screenshot, note which key reached it  |

#### US-05-09-web AC-2 — one look

> | AC-2    | Chrome, Firefox, Safari: drag or type 0, 26, 50, 67, 100                                         | orange fill left to thumb, light grey after, orange circle thumb centred on the bar, fill end under the thumb     | screenshot per browser and value       |

#### US-05-09-web AC-3 — disabled look (superseded)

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
| Keyboard runbook (last changed `b3f6c3f`, US-05-10-ops) | `docs/runbooks/keyboard-verification.md` | the only file the story changes besides `implementation.md` |
| Header rule list (ends at D-05-13), story sentence | runbook l.3, l.5 | add D-05-14, D-05-15 and a US-05-12-ops clause |
| §1 "Scope of the US-05-10-ops pass" paragraph | runbook §1 | precedent for a "Scope of the US-05-12-ops pass" paragraph |
| §4 Safari-default bullet ("A plain-Tab skip of a link or button there is browser behaviour") and Visible focus (slider ring, D-05-13) | runbook §4 | AC-3: add D-05-15 (plain Tab in Update Progress reaches the field and the Note, then stops; the slider ring is proven by PR-8 at open and PR-9 Option+Tab, and by PR-8, PR-9 in Safari-on) |
| PR preamble: the "D-05-13 look" definition | runbook §5 PR | add the disabled look of D-05-14 beside it |
| PR-17 action "point at the slider without clicking, then move the pointer off"; expected "slider and fill at 60%, not-allowed cursor, the focus not moved by the pointer" | runbook PR-17 | restate (AC-1): pointer over and press on thumb, track and field; focus and ring stay on Reload; Tab still skips both; D-05-14 look; then the AC-3 enabled checks after Reload |
| PR-19 action and expected (same wording, focus on Close) | runbook PR-19 | restate as PR-17, focus stays on Close |
| PR-24 (5), (6) expected "slider and fill at 60% opacity, not-allowed cursor" | runbook PR-24 | restate to the D-05-14 look |
| PR-23 (320 px, `en`/`uk`, five states incl. stale and locked) | runbook PR-23 | re-run only per Q1 |
| "Re-run (US-05-10-ops)" table and `n/a` reasons | runbook §5 end | precedent for "Re-run (US-05-12-ops)" |
| §6 US-05-10-ops paragraph; item 2 "landings D-4, D-5" (= group D rows) | runbook §6 | add a US-05-12-ops paragraph; defect IDs per R10 |
| G-Progress at 70, tab B, save-back, PR-19 Archive then Restore | runbook §3 | data of the pass (story Notes); no new Goal |
| US-05-10-ops results: 2026-12-13, build `c0bbf48`, Chrome 158.0.8127.108, Firefox 161.0.1, Safari 27.2; D-4 (PR-17), D-5 (PR-17, PR-19, PR-24 (5), (6)); Safari-default item 5 | `docs/stories/epic-05/US-05-10-ops/implementation.md` → Re-run | the results the other rows keep; D-4 and D-5 close or stay here |
| `range-slider`: `… bg-transparent disabled:pointer-events-none`; `&:disabled::-webkit-slider-thumb`, `&:disabled::-moz-range-thumb` → `bg-input` | `apps/web/src/styles/utilities.css` | the built disabled look (read only) |
| Slider row `relative in-disabled:cursor-not-allowed` + `onMouseDown`; bar wrapper `in-disabled:opacity-60`; new % field wrapper `w-full min-w-0 xs:max-w-28 in-disabled:cursor-not-allowed` + `onMouseDown`; `Input` `numeric disabled:pointer-events-none` | `apps/web/src/features/goals/components/goal-details-gate/update-progress-form.tsx` (`0dcdc5a`) | read only; the field wrapper is in every state (Q1) |
| `handleDisabledMouseDown` cancels `mousedown` only while the `fieldset` is disabled | `apps/web/src/features/goals/hooks/use-update-progress-form.ts` | read only |
| Dependency spec | `docs/stories/epic-05/US-05-11-web/spec.md` → AC-1 to AC-3, UI states, Deferred manual checks | read whole by later stages |

## Answered by the repository

| # | Question | Answer | Source |
| --- | --- | --- | --- |
| R1 | Which row takes each US-05-11-web deferred check? | AC-1 stale → PR-17; AC-1 locked → PR-19; AC-2 → PR-24 (5) during PR-17, (6) during PR-19; AC-3 → PR-17 after Reload. All four are rows of story AC-1 | US-05-11-web tests.md, spec → Deferred manual checks |
| R2 | Do the presses cover the slider only? | No. Thumb, track **and** the % field, in PR-17 and PR-19 alike (C3). Story AC-1 names only PR-17 for the focus, but its last clause brings in the PR-19 row | US-05-11-web tests.md AC-1 rows; clarification C3 |
| R3 | Hover? | The pointer moving over the controls is one step: the focus must not move, and the not-allowed cursor shows. No hover cause is sought (C2) | story AC-1; US-05-11-web spec AC-1 |
| R4 | Where do the pointer steps go in a keyboard pass? | After the row's Tab loop, as PR-17 and PR-19 already do. The rule forbids a click only *before* a Tab row. Then one Tab confirms that both controls are skipped. AC-3: after the existing after-Reload checks, press and drag the slider, Tab away and back, then "70, save" | `infra/AGENTS.md` → Manual verification; runbook PR-17 |
| R5 | US-05-09-web AC-3 (60% slider and fill)? | Superseded by the US-05-11-web rows (D-05-14); it is not re-run | US-05-11-web tests.md → Deferred manual checks |
| R6 | The other deferred rows? | They keep their results. US-05-09-web AC-1, AC-2, AC-4, NFR-006 and US-05-06-web M10 → PR-8 to PR-11, PR-23, PR-24 (1) to (4): US-05-10-ops, build `c0bbf48`. US-05-02-web, US-05-03-web, US-05-04-web → US-05-07-ops (build `fcaf96c`), except the PR-17, PR-19 parts re-run here. The enabled slider is unchanged (US-05-11-web AC-3) | `infra/AGENTS.md` re-run rule; US-05-10-ops implementation.md item 10 |
| R7 | Columns? | Chrome, Firefox and Safari-on run PR-17, PR-19 and PR-24 (5), (6). Safari-default is `n/a`: these are not smoke rows, and the look and pointer do not depend on the Tab setting | story AC-2; runbook §1 Columns |
| R8 | Screenshots, as the deferred rows ask? | No. The evidence is an observation in words; the runbook's rule wins | runbook §1 "No screenshot"; `infra/AGENTS.md` → Recorded pass |
| R9 | Build? | `0dcdc5a` or later; the header gains the commit | runbook §6 precedent; `git log` |
| R10 | Pass-local defect IDs? | No `D-<n>`: group D has rows D-1 to D-7c, and §6 item 2 cites D-4, D-5. Use a prefix that no group uses (M, F, T, V, D, N, GF, GL, GD, GP, CL, CA, CE, CX, CG, PR, S, P), e.g. `X-1`. The human may veto | story Notes; US-05-10-ops review F8; runbook §5 |
| R11 | D-4, D-5 closed when? | D-4 closes when the presses in PR-17 and PR-19 keep the focus and its ring on Reload / Close in all three columns. D-5 closes when PR-24 (5), (6) show the solid grey thumb with no strip. Otherwise the defect stays `not met` | story AC-4; D-05-14 |
| R12 | A defect found? | `not met` with its layer on the Not met list, then a story by backlog amend. A Firefox Ctrl+Enter miss stays under F-6 | story AC-4; D-03-47; runbook §6 item 3 |
| R13 | Data? | G-Progress at 70 with tab B (stale: save 75, then save 70 back), and PR-19 Archive then Restore. No new Goal; the Events only grow | story Notes; runbook §3 |

## Questions for the human

### Q1 [verification] — blocking

- **Question:** Should PR-23 (320 px, `en` and `uk`) be re-run?
- **Why it matters:** story AC-2 re-runs PR-23 only "if the disabled look changes the slider's
  size". The slider's box is unchanged (US-05-11-web spec → Out of scope). But `0dcdc5a` wrapped
  the % field in a new `w-full min-w-0 xs:max-w-28` div in every state of the dialog. The
  `infra/AGENTS.md` re-run rule covers "every row a fix changed since the last pass", and no
  automated test sees the layout at 320 px.
- **Recommended:** yes, in `en` and `uk`, for the default state, `abc`, at 70, stale and locked. The
  line records horizontal scroll yes / no, the field's width beside the `%` and the hint, and
  whether every control is reached by Tab. A real browser is the only place this layout is seen.

### Q2 [verification] — non-blocking

- **Question:** AC-3 rewrites §4 for default Safari (D-05-15). That changes PR-9's Safari-default
  expected text ("record which key reached the slider") to say that plain Tab stops at the Note.
  Should that smoke run be repeated, or keep its US-05-10-ops result?
- **Why it matters:** the runbook re-runs "a run whose expected text changed". But D-05-15 is not a
  fix, and US-05-10-ops item 5 already observed exactly this behaviour.
- **Recommended:** keep it. The run's result is US-05-10-ops item 5, named in the kept results;
  Safari-default runs nothing in this pass.

## Needs an ADR

None.

## Drift

- Design README → EPIC-05: the slider is drawn "native range slider (accent color …)", and the
  README asks for "mockup first". D-05-13 and D-05-14 differ, and the owner waived "mockup first"
  for both and will update `docs/design/` outside the workflow. The rows expect the D-05-14
  disabled look.
- The deferred rows ask for screenshots; runbook §1 says no screenshot (R8).
