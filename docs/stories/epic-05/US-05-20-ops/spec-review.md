---
artifact_type: specification_review
story: US-05-20-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-14T23:00:23Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-20-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-20-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-20-ops/clarification.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-20-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
verdict: PASS
---

# US-05-20-ops — Spec review

## Verdict

PASS. Spec v2 resolves all six blocking findings of v1. Each row can now be run as written and
has a named check. Two points stay with the owner at the gate (F7, F10).

## Earlier findings

| # | Status | How v2 settles it |
| --- | --- | --- |
| F1 | resolved | The Network conventions name the filters (`revision`, `_rsc` to A's own path). RR-2 opens Network on B and counts B's `_rsc` requests from 1 s to 15 s after its save, expecting none. The 1 s start leaves out B's own `router.replace` to Project Details (`use-edit-project-form.ts:130`). |
| F2 | resolved | RR-8 sets the layout: windows side by side, uncovered, Firefox active and Chrome untouched for 10 s, with the polls seen in A's Network. Cmd+Tab is marked as the user acting. |
| F3 | resolved | The conventions add a rename back after each observation, which is not recorded, and the next change still waits 10 s. RH-1 and RH-2 rename back inside their own steps, and Steps 5 points to the convention. |
| F4 | resolved | "Once" means one `_rsc` request to A's path in the 5 s after the form turns clean or the dialog closes, and RH-1 to RH-4 record that count. The code bears this out: a successful Add triggers no page refresh of its own (`use-contribution-form.ts:143` refreshes only on a Goal refusal), and the local dev server does not prefetch links, so every `_rsc` request to A's path is a navigation or a refresh. |
| F5 | resolved | Cmd+` brings A forward with no click, and its `focus` re-read is expected. In the W pair, RR-4 checks A's values before the Cmd+`. |
| F6 | resolved | AC-3 now names CL-9 (kept, P-13). Runbook CL-9: "Finalized", with no Restore, Edit or Delete. |
| F7 | non-blocking, with the owner | The spec moved it to Open points. |
| F8 | resolved | PR-1 (restated) gives the full order once. |
| F9 | resolved | RR-3 records whether the page was restored or reloaded. RR-5 and RR-7 record a DevTools Offline quirk as `not run`. |
| F10 | non-blocking, with the owner | The spec moved it to Open points. |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F7 | non-blocking | Faithfulness | Out of scope → Log out; Open points | The session-end half of the US-05-16-web AC-7 row is mapped to RR-8. It is not run as "sign out in B". | Owner: accept the mapping, or ask for a row that expects A to be sent to sign-in. |
| F10 | non-blocking | Ops | Re-run table; Open points | GD-1 in Safari-default is `n/a`, following the US-05-07-ops precedent. Runbook §1 says that smoke rows always run. | Owner: keep `n/a`, or run GD-1 with Option+Tab. |
| F11 | non-blocking | Testability | Data → P-17, P-18 | P-17 runs first, but it must pick a day that differs from G-Rows' W4 entry, and P-18 creates that entry later. | Optional: P-18 picks a W4 day other than G-Done's entry, or the text names both days up front. |
| F12 | non-blocking | Size and quality | Steps 3 | "RR-1 to RR-7 and RH-1 to RH-4 in both pairs" disagrees with the Pair column, which runs RR-2 and RR-7 in W only and RR-6 in T only. The rows win, so a runner will not go wrong. | Optional: "each in its pairs". |

## Checked

- **Coverage:** OK. Story AC-1 to AC-4, C1 to C3 and every item of the Spec checklist are in the spec. Spec AC-5 carries C3.
- **Testability:** OK; F11 and F12 are minor.
  - Every RR and RH row names its pair, its wait, its Network filter and its evidence.
  - AC-2's "once" is observable.
- **Context:** OK. Every Source is met, or listed under Out of scope.
  - I opened D-05-19, D-05-24 and D-05-28 (`decisions.md`) again; they match their quotes.
  - D-05-19's extra sentence (the `key={version}` reason) adds no rule.
  - BR-003 is at BRD line 167, as checked in v1.
- **Faithfulness:** OK, apart from F7 (owner).
- **Claims about the code:**
  - In `use-contribution-form.ts`, the only `router.refresh` is on a Goal refusal.
  - `goal-contribution-dialog.tsx` and `goal-contributions-gate.tsx` call no refresh.
  - The Edit Project save does a `router.replace` only.
  - `_rsc` is the RSC request parameter (`01-app/02-guides/cdn-caching.md`).
  - Runbook CL-9, P-13 and PR-1 read as the spec cites them.
- **Boundaries:** OK. No application code is changed; the story writes only `docs/runbooks/` and `implementation.md`.
- **Security:** OK. The P-18 SQL is owner-only and runs on the local database. No id, credential or session value is recorded.
- **Contract:** n/a (ops).
- **Design:** n/a (ops). The control names and badge strings were checked in v1 and have not changed.
- **Ops:**
  - No secret, CI or IAM change.
  - A rollback is given.
  - Every AC has named rows.
  - `n/a` rows give their reasons (BR-003; runbook §4).
  - F10 is with the owner.
- **Conventions:** OK. No new convention; the `-2` suffix follows ADR-015.
- **Size and quality:** still one pass. F12.
- **Risk:** `normal` matches the story.
