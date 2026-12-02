---
artifact_type: specification_review
story: US-00-18-ops
layer: ops
version: 8
status: APPROVED
updated_at: 2026-12-02T19:57:55Z
produced_by: spec-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-18-ops/story.md, version: 5 }
  - { path: docs/stories/epic-00/US-00-18-ops/context.md, version: 7 }
  - { path: docs/stories/epic-00/US-00-18-ops/clarification.md, version: 4 }
  - { path: docs/stories/epic-00/US-00-18-ops/spec.md, version: 8 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
verdict: PASS
---

# US-00-18-ops — Specification review

## Verdict

PASS. Spec v8 keeps the keyboard pass of v7 and adds AC-6 for the owner's HUMAN_ACCEPTANCE
comment: `turbo.json` stops caching `.next/dev/**`, and a check shows that a running `next dev`
survives a cached build. AC-6 is testable, belongs to the ops layer and is correct for the pinned
versions. No blocking finding.

## Previous findings (v7)

- F1 (non-blocking, smoke row D-3 marked `C`): still open, carried as F1.
- F2 (non-blocking, no row expects visible focus on the filter pills or the EN / УКР toggle):
  still open, carried as F2.

## Findings

| #   | Severity     | Area         | Spec location                    | Finding                                                                                                                                                                                                                                                                      | Fix                                                                                                                                        |
| --- | ------------ | ------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | non-blocking | Testability  | Marks; Smoke rows                | D-3 is a smoke row marked `C`, and the `C` rule says such a row "may be `n/a` in the others". A reader could read that as covering Safari-default too.                                                                                                                       | Add one clause: a smoke row runs in Safari-default whatever its mark.                                                                      |
| F2  | non-blocking | Coverage     | Changes to the draft rows (ring) | D-03-13 also expects the ring on the pills and the toggle. The ring-naming rows (F-2, V-1, N-1, N-3, M-1, M-10) include none that lands on the filter pills (T-1 / T-4) or on the toggle (M-9).                                                                              | Name visible focus in T-1 (pills) and M-9 (toggle), or state that the section 4 definition applies wherever a row lands the focus.         |
| F3  | non-blocking | Faithfulness | AC-6; front matter `feedback`    | AC-6 rests only on the HUMAN_ACCEPTANCE comment. Story v5 and context v7 do not carry it, so the spec's `feedback` entry is the only trace. This is acceptable because the owner gave the direction, but REVIEW has to read AC-6 against that comment, not against story.md. | None required. The orchestrator may record it as an owner decision in the epic (or amend the story) if a trace outside the spec is wanted. |
| F4  | non-blocking | Testability  | Verification, AC-6 step 4        | The step says "the archive … lists no `.next/dev/` path" but names no tool. The local cache stores `<hash>.tar.zst` next to a `<hash>-manifest.json` file list, and the macOS `tar` may not read zstd.                                                                       | The implementor may count the `.next/dev/` entries in `<hash>-manifest.json`, or decompress with `zstd -dc`. Either one proves it.         |

## Checked

- **Coverage:** F2. Story v5 AC-1…AC-5 and every Q10 / Q11 Spec-checklist line are in the spec,
  as are C1–C3, A1, R5, R7, R12 and R26. The HUMAN_ACCEPTANCE comment is covered by AC-6, Scope,
  Failure and Verification.
- **Testability:** F1, F4. AC-6 can be observed: the `cache hit` line, `200` before and after,
  and zero `.next/dev/` entries. With no cache hit the check is `not run`, never `met`. The route
  `/en/login` exists (`apps/web/src/app/[locale]/(auth)/login/page.tsx`), and `dev` is
  `next dev --experimental-https`, which matches the `curl -k` HTTPS check.
- **Context:** OK. Sources opened, each matching the packet word for word: decisions.md D-03-09
  and D-03-10, and BRD FR-050 "closes or reloads the tab". Nothing next to them binds the story
  beyond the packet. The D-03-09 / D-03-10 Promote texts act at HUMAN_ACCEPTANCE (context R10).
- **Faithfulness:** F3. The `.next/dev` claim is confirmed by the installed Next 16.4.5 docs:
  - `01-app/02-guides/building.md` l.30 and `upgrading/version-16.md` l.895: `next dev` writes
    to `.next/dev`;
  - `03-api-reference/06-cli/next.md` l.60: dev and build can run at the same time.

  The current `turbo.json` `outputs` (`.next/**`, `!.next/cache/**`, `dist/**`) do capture
  `.next/dev`. Out of scope limits the change to that one glob.

- **Boundaries:** OK. `turbo.json` is root tooling configuration, inside the ops scope
  (infra/AGENTS.md → Scope). Nothing changes under `apps/` or `packages/`, and Verification checks
  this with `git diff --name-only`.
- **Security:** OK. No permission, secret or credential is involved. The `curl` sends no cookie,
  and the runbook and evidence record only the role.
- **Contract:** OK. US-00-19-web hands this pass the visible ring and the `outline-ring/50`
  heading, and the spec takes both (F-2, D-4, D-5). The mouse click and forced colors go to
  EPIC-11 (D-03-13).
- **Ops:** OK.
  - `turbo` stays pinned at `2.11.10` (root `package.json`).
  - CI caches only the pnpm store (`ci.yml` `cache: pnpm`), so the glob has no CI effect.
  - Failure path: stop dev, delete `apps/web/.next/dev`, restart.
  - Rollback: a Git revert.
  - Every AC has a named check.
  - Nothing that root §7 or §9 reserves is done.
- **Conventions:** OK. AC-6 fixes one task's outputs and does not create a project-wide
  convention. `n/a` and evidence by group are owner decisions (D-03-09).
- **Size and quality:** OK. The spec is still one small ops story. It changes rows by delta and
  copies neither code nor rule text.
- **Risk:** OK. Both the story and the spec say `normal`.
