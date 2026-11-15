---
artifact_type: specification_review
story: US-00-05-web
layer: web
version: 3
status: APPROVED
verdict: PASS
updated_at: 2026-11-15T12:00:00Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-05-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-05-web/clarification.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-05-web/spec.md, version: 3 }
  - { path: docs/stories/epic-01/decisions.md, version: 15 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/product/Archipelago_PRD_v1.2.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 2fc2c7af086a }
---

# US-00-05-web — Spec review

## Verdict

PASS: v2's blocking F9 and non-blocking F10–F12 are resolved in spec v3, and a fresh pass over
the whole spec finds no new blocking defect.

Input freshness: story v3, clarification v2 and decisions v15 match the versions pinned in the
spec. Every committed input matches its pinned commit (`git log -1` per path). The contrast
figures checked in v2 are unchanged.

### v2 findings

| v2  | Status   | Where                                                                                                                                                                                                                                                                                              |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F9  | resolved | AC-5: "Every failed submit announces its message exactly once, even when it is identical to the previous one (... two wrong passwords in a row give two announcements)". Form table row `401`, Accessibility "Repeated errors" (the mechanism is left to the planner), and the `sign-in-form.spec.tsx` test with two consecutive `401`s. |
| F10 | resolved | AC-5 and Accessibility "Order": focus moves first, then the toast is shown. The Form rows `401`, `429` and Unexpected follow that order, and the hook test asserts the call order.                                                                                                                  |
| F11 | resolved | The Accessibility fallback switches off `sonner`'s own region or hides only the duplicated title and description. It "never puts `aria-hidden` on the whole toast", so the Close button keeps its name.                                                                                            |
| F12 | resolved | Open points: "4.69:1, as D-01-21 states (clarification Q1's 4.72 is superseded)".                                                                                                                                                                                                                   |

## Findings

| #   | Severity     | Area        | Spec location                                    | Finding                                                                                                                                                                                                                                                                                                              | Fix                                                                                                                         |
| --- | ------------ | ----------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| F13 | non-blocking | Consistency | Components, `use-sign-in-form.ts`; Accessibility | The hook row still starts from "one `useId()` as the form's toast id". The Accessibility section explains that a fixed id may lose the repeated announcement. The row does let the planner change this, so the AC wins. Still, the default in the row is the one design the spec itself flags as risky. | None needed now. The planner should treat AC-5 and the two-`401`s test as binding over the fixed-id default. |

## Checked

- **Coverage:** OK. Story AC-1 to AC-5, C1 to C8, D-01-19 to D-01-22 and the Spec checklist are covered. The spec says which checklist items C6 and C7 replaced. The F9 requirement is now in AC-5.
- **Testability:** OK. Each AC can be observed with Testing Library, `theme.spec.ts` or a hook call-order test. The repeated-error and ordering cases have named tests.
- **Faithfulness:** OK. Nothing goes beyond the story, the decisions, NFR-005/006/007 and WCAG. The 4.69 figure now matches D-01-21.
- **Boundaries:** OK. Per §8, the hook has no JSX and `sign-in-toast.ts` is pure. `components/ui` imports only `@/features/i18n`. There is no BFF, session or `bff` schema change, and the §7 codes are kept.
- **Security:** OK. No cookie, CSRF, token or logging change. The password is still cleared on failure.
- **Contract:** OK. No new api call. The schema and shared vectors are untouched.
- **Design (web):** OK. All UI states are listed, `en` and `uk` are given for `toast.dismiss` and `toast.region`, `accent-bright` is used only on white, the pair table is complete, and the 360 px width is stated. The app shell is unchanged.
- **Conventions:** OK. `sonner` needs no ADR (clarification). Its API checks are deferred to the planner, with a "report back" rule. The §7, §9 and §10a promotions are listed for HUMAN_ACCEPTANCE.
- **Size and quality:** OK. The size exception (F7) is still accepted and recorded in the story Notes. F13 is minor.
- **Risk:** OK. `normal` matches `story_rules.risk`.
