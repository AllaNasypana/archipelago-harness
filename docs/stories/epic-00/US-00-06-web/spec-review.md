---
artifact_type: specification_review
story: US-00-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-26T11:09:13Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-06-web/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-06-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-06-web — Spec review

## Verdict

PASS — every story AC and clarification decision (C1–C4) is covered by testable ACs, the claims about the code hold, and no finding blocks planning.

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | non-blocking | Faithfulness | Promote, `08-file-roles.md` tree row | The proposed tree comment calls `server.ts` the import path for "other features' server code", but the spec only re-points the 9 auth files reached from `auth/server.ts`; server/pure auth files not reached (`require-account.ts`, `signed-out-path.ts`, `password-updated-path.ts`) keep `@/features/i18n`. Also the existing `index.ts` tree comment ("the only import path for app/, proxy.ts and other features") is not amended. | Word the promoted rule as "files reached from a `server.ts` import other features through their `server.ts`" (what the scan enforces), and list the `index.ts` tree comment among the edits. |
| F2 | non-blocking | Testability | AC-1 | "no warning mentioning `BroadcastChannel` or the Edge Runtime" is wider than story AC-1 (only `BroadcastChannel`). Today both warnings are `BroadcastChannel` ones, so it is safe, but an unrelated Edge warning would fail AC-1. | Keep, or narrow to `BroadcastChannel` warnings; the evidence line should record the full warning count either way (as the spec says). |
| F3 | non-blocking | Design | `server-only` paragraph | The client-build failure is cited from `next/dist/build/webpack-config.js`, but `next build` here runs Turbopack. The conclusion holds (Next docs §Preventing environment poisoning: `server-only` errors in client modules), only the citation is webpack's. | Cite the docs section as the source; the webpack line is a side note. |
| F4 | non-blocking | Testability | Scan, AC-4 fixture | The fixture is scanned "on that root", but the spec does not say how `@/` resolves for a fixture root (relative only, or `@/` → fixture root). | Plan fixes the scanner signature (`root` parameter, `@/` → `root`) and keeps fixture imports relative. |

## Checked

- Coverage: OK — story AC-1 → AC-1, AC-2 → AC-2/3/4, AC-3 → AC-5; C1–C4 and every Spec-checklist item (exports, file list, `server-only`, scan rules + fixture, AC-1 command, regression list, promote text) addressed.
- Testability: OK — each AC observable alone; AC-4 is the negative case of the guard. F2, F4.
- Context: OK — NFR-001, D-01-35 (epic-02 row and epic-01 decision), epic-review F5, ADR-001 D2 all met or named Out of scope. Opened at source: BRD NFR-001, EPIC-02 carry-over table, `epic-01/decisions.md` D-01-35, `epic-01/epic-review.md` F5 — quotes match; neighbouring D-01-37 is its own story (context says so); no missing binding rule.
- Faithfulness: OK — import paths only; dropping the 12 names from `auth/index.ts` is backed by §8 "index.ts exports only what other modules use" (verified: outside `features/auth` only `proxy.ts` and the 9 handlers use them). F1.
- Boundaries: OK — no business rule, BFF error, token or schema change; §8 file roles kept; §2 proxy logic stays in `redirectBySession`.
- Security: OK — no cookie, CSRF, session or logging change; NFR-001 unaffected.
- Contract: OK — no api call, field or mirrored validation.
- Design (web): OK — no UI, strings or mockups (R4). F3.
- Conventions: OK — the second entry was approved by the human (C1); promotion to §8 / `apps/web/AGENTS.md` at HUMAN_ACCEPTANCE; no ADR needed.
- Size and quality: OK — ~11 one-line import edits, two new entries, one spec + fixture; no new dependency.
- Risk: OK — `high` in story and spec (proxy session-redirect path).

Verified in code at 0867d14: the 11 importing files (`proxy.ts` + 9 handlers + `session/clear` i18n) match the Import changes table; a trial transitive scan from the 12 auth exports and the i18n server exports reaches 44 files, of which exactly the 9 listed auth files import `@/features/i18n`, and the only client hits are the i18n `components/`/`hooks/` behind its `index.ts`; no spec mocks `@/features/auth` or `@/features/i18n` barrels outside the 5 page specs, whose factories supply only components and `requireAccount`.
