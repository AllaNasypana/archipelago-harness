---
artifact_type: specification_review
story: US-06-20-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T11:35:14Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-20-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-20-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-20-api/spec.md, version: 4 }
verdict: PASS
---

# US-06-20-web — Specification review

## Verdict

PASS — rerun on spec v2: the owner's F1 decision (option a) is applied in full and nothing next to
it changed; every story AC and clarification decision still has its spec AC and a Tests row.

## Previous findings

| # | Status | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | Design keeps the row icon on `text-warning-text`; Components lists `theme.css` (header line 6 "badge-only", line 44 "badge text only") and the `theme.spec.ts` pair comment (line 105) as comment-only changes, values and expectations unchanged; Open points lists the §9 warning-token line (`09-styles.md` line 15 names `--warning` "icon orange of … state icons") and the row-highlight pattern for promotion at HUMAN_ACCEPTANCE. All three comments exist where the spec says. |

## Findings

None new. The v2 diff is limited to Components (two style-file rows), the Design token bullet,
Open points and Feedback addressed; AC-1…AC-6, UI states, Strings, readers and Tests are as read
at v1.

## Checked

- Coverage: OK — story AC-1…AC-5 → spec AC-1…AC-5; C1 (hint removed, key dropped), C2 (Total row keeps figure; lines only with `inactive_goals`), C3 (bg + labelled icon), C4 (History Current snapshot), C5 (four texts) all present; Open points maps the Spec checklist.
- Testability: OK — each AC names the read fields that drive it; error case (bad reasons / `causesNeedsReview`) is its own AC-6.
- Tests: OK — every AC, UI-state row and the R2 precedence ("Not allocated" follows `unallocated`) has a row at a level that observes it. Existing tests named were checked and exist as described: `plan-table.spec.tsx` lines 179/192 and the `isSnapshot` cases, `weekly-plan-view.spec.tsx` lines 74/96, `get-weekly-plan.spec.ts` line 93, `list-weekly-plan-versions.spec.ts` lines 38 (`'not_fully_allocated'`), 100/111, 234, `get-carry-forward.spec.ts` line 103, `version-history.spec.tsx` `rowsOf`.
- Context: OK — BR-019 (D44), WF-AC-09/10/41…43 and README → EPIC-06 Needs Review / Confirmed view opened in their sources: quotes match; the BR-019 example (90 → 10% unallocated) adds nothing new; epic decision 34 (D45 confirmations) binds the other D-06-29 stories, not this one. NFR-005/006/007, README Tables/Mobile/History, D-06-03, BR-032 met or named in Out of scope.
- Faithfulness: OK — nothing beyond story, C1…C5 and R1…R8; no web-side derivation (ADR-014, D44).
- Boundaries: OK — `theme.css` / `theme.spec.ts` edits are comments inside the web layer; no BFF route (`route.ts` returns no body for confirm/save; the page re-reads); readers stay `server-only` in `lib/api`; `plan-review-lines.tsx` flat in `week-tab-gate/` with one importer (§8); no hook/state (§1); `.hint-line`, `.data-table-tags`, `cn()` reused (§9).
- Security: OK — no new call, no session or cookie effect; new fields are non-sensitive.
- Contract: OK — `needsReviewReasons` (`'unallocated' | 'inactive_goals'`) and `causesNeedsReview` exist in `types.gen.ts` (~546, 580, 600) and US-06-20-api AC-1/AC-5; `toGoal`/`toRead` sharing with carry-forward, confirm and save confirmed in code; no mirrored form field.
- Design (web): OK — mockup states 08 and 11 named, README over drawing (Drift); all UI states listed; en + uk for every new key; app shell unchanged. Token role: F1 resolved.
- Conventions: OK — no new project-wide convention; the F1 §9 line is a pattern promotion at HUMAN_ACCEPTANCE, not an ADR matter.
- Size and quality: OK — small single-layer story; no code beyond signatures.
- Risk: OK — `normal` in story and spec.
