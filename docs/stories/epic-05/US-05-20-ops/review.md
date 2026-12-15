---
artifact_type: review
story: US-05-20-ops
layer: ops
version: 2
status: APPROVED
updated_at: 2026-12-15T02:15:08Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-05/US-05-20-ops/story.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-20-ops/context.md, version: 1 }
  - { path: docs/stories/epic-05/US-05-20-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-05/US-05-20-ops/implementation.md, version: 3 }
  - { path: docs/stories/epic-05/US-05-19-web/spec.md, version: 2 }
verdict: PASS
---

# US-05-20-ops — Review

## Verdict

PASS — the checks pass, the owner's pass covers every AC, and the two blocking runbook defects of
v1 (F1, F2) are fixed; what is left is evidence the owner may strengthen at the gate (F3 to F5).

## Previous blocking findings

| #   | Status   | Evidence                                                                                                                                                |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | resolved | `keyboard-verification.md:388` CG-1 has five cells; its Expected is the restated text (spec AC-5)                                                       |
| F2  | resolved | `cross-tab-reread-verification.md:21`, `:40` name the key as "Cmd+Backtick" in words; no bare backtick; the `focus` code span on line 21 is whole again |

## Checks

Base `7d58358`. Diff: `docs/runbooks/keyboard-verification.md` (+64 −40), new
`docs/runbooks/cross-tab-reread-verification.md`; nothing under `apps`, `packages`, `infra`, `.github`.

| Command                                                                  | Exit | Result                                                                                                 |
| ------------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                                                             | 0    | postgres, mailpit healthy                                                                              |
| `pnpm --filter @archipelago/api prisma:generate`                         | 0    | client generated                                                                                       |
| `pnpm --filter @archipelago/web prisma:generate`                         | 0    | client generated                                                                                       |
| `pnpm format:check`                                                      | 0    | all matched files formatted                                                                            |
| `pnpm turbo run lint typecheck test build`                               | 0    | 12/12 tasks (cached); api 3057, web 11052 tests passed; no code changed, so no warning on a story line |
| `node scripts/pattern-check.mjs 7d58358`                                 | 0    | nothing found                                                                                          |
| Sweep of both runbooks (cells per row vs header, odd backticks per line) | 0    | no row off its header's cell count; no line with an odd backtick count                                 |

## AC coverage

Track `manual`: the "test" is the runbook row and the owner's recorded result (`implementation.md` → Manual checks).

| AC   | Row(s)                                                                                              | Passing                                                     |
| ---- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| AC-1 | RR-1 to RR-7 per pair and column; RR-8 (Chrome); RR-9 `n/a` (BR-003)                                | met (Safari RR-5, RR-7 `n/a`, runbook §4)                   |
| AC-2 | RH-1 to RH-4 with `_rsc` counts 0 / 1; RR-1, RR-4 clean Edit pages                                  | met                                                         |
| AC-3 | CG-5, CG-6, CG-7 (`en`, `uk`, 320/360/640), CG-8, CL-14; CL-8, CL-9 kept                            | met                                                         |
| AC-4 | Deferred check → row table (spec) mirrored in `implementation.md`; US-05-15/16/18/19-web all mapped | met                                                         |
| AC-5 | Re-run table: CG-1, GD-1, GD-2, GD-4, PR-1, PR-17, PR-19, PR-20; kept results named                 | met (GD-1 Overdue part `not run`, D-04-18, with its reason) |

## Findings

| #   | Severity     | Part                   | File:line                            | Finding                                                                                                                                                                                                                                                                                                                               | Fix                                                  |
| --- | ------------ | ---------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| F3  | non-blocking | Ops (evidence)         | `implementation.md` → Manual checks  | Firefox and Safari-on keyboard lines and RR-8 rest on "все як у Chrome" / owner-confirmed text, with a few concrete values (RR-2, RR-6, `_rsc` counts, CG-7 Firefox). Accepted as observation by reference to a concrete Chrome line, as in earlier passes; RR-8 "polls seen" is covered only by the owner's yes to the expected text | Owner: accept, or add a per-browser word at the gate |
| F4  | non-blocking | Ops (evidence)         | `implementation.md` → Cross-tab RR-1 | RR-1 asks for seconds until the page shows the change; T records Network request durations (48–62 ms), not time to show; W records "under 1 s". The expected "within about 1 s" is still evidenced by the owner's no-objection                                                                                                        | None needed; note for the next pass                  |
| F5  | non-blocking | Ops (results template) | `implementation.md` → Header         | "dev-tools Tab stop: not stated"; the template asks yes / no                                                                                                                                                                                                                                                                          | Owner may state it at the gate                       |

## Promote

None. The cross-tab runbook is a procedure of its own (infra/AGENTS.md → Runbooks); its rules are D-05-18…28, already in pattern 13.

## For the human

- F1 and F2 were text fixes: no row was re-run, and the recorded results are unchanged. The restated CG-1 (Edit / Delete stops) is evidenced by CG-5, CG-6, CG-7 and CG-8 of the same pass; the owner may add one CG-1 word at the gate.
- Spec Open points F7 (session-end half of US-05-16-web AC-7 mapped to RR-8) and F10 (Safari-default GD-1 `n/a`) are still unanswered: decide at the gate.
- P-18's finalized W5 row of G-Rows stays in the local database; no kept result reads it (spec → Failure → Rollback).
- No secret, id, email or hostname in the runbooks or the results; the SQL is owner-only on the local database.
