---
artifact_type: clarification
story: US-00-29-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-12-11T17:19:19Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
---

# US-00-29-web — Clarification

## Questions

### Q1 [scope] — Risk of a move that includes the session components

- **Status:** answered
- **Question:** Confirm `risk: normal`: the move includes `session-gate`, `account-email-gate`,
  `shell-profile-menu` (Log out) and `signed-out-listener`, whose files change only in import
  lines; `lib/auth`, `app/api`, `requests/`, `actions/` and `hooks/` are not touched.
- **Why it matters:** `high` would add the risk rules of the harness to REVIEW.
- **Recommended:** `normal`, as the story Notes state; the diff is rename-only plus import lines.
- **Answer:** "Normal (Recommended)"
- **Decision:** The story stays `risk: normal`; no HUMAN_PLAN_APPROVAL and no high-risk review rules.

### Q2 [acceptance] — Proof of "nothing visible changes"

- **Status:** answered
- **Question:** Is AC-3 "nothing visible changes" proven by the unchanged specs plus web
  `lint typecheck test build` alone, with no manual browser pass of the auth pages?
- **Why it matters:** a manual check would add a "Before accepting" row at HUMAN_ACCEPTANCE.
- **Recommended:** no manual check, as US-00-27-web and US-04-22-web; a wrong import fails
  typecheck or build.
- **Answer:** "Tests and build only (Recommended)"
- **Decision:** AC-3 is proven by the existing specs with unchanged expectations plus web
  `lint typecheck test build`; no manual browser pass and no "Before accepting" row.

## Decisions

- C1 (Q1): `risk: normal` is confirmed by the owner; only import lines change in the session
  components, and `lib/auth`, `app/api`, `requests/`, `actions/`, `hooks/` are not touched.
- C2 (Q2): AC-3 needs no manual browser check; the unchanged specs and the web checks prove it.

## Assumptions

## Out of scope

- Any change to `lib/auth`, `app/api`, the feature's `requests/`, `actions/`, `hooks/`, `utils/`,
  `schemas/`, `server.ts`; any behaviour, string or visible change.
- Edits to pattern 08 or the module map (context R8).
- A manual browser pass of the auth pages (C2).

## Needs an ADR

- None.

## Spec checklist

- The move table of `context.md` as the target layout: 20 top-level folders with `index.tsx`
  (+ `index.spec.tsx`), 12 parts flat inside their owner's folder with their specs (D-04-35,
  D-04-40); `new-tab-link` and `password-checklist` top level.
- Import rewrites only: role folders as `../../…`, sibling folders as `../<folder>`, spec
  self-import `./index`; relative `vi.mock` texts that stay unchanged; `features/auth/index.ts`
  lines and outside deep imports unchanged byte-for-byte (AC-4).
- Guard: `'features/auth/components'` appended to `GUARDED_ROOTS` of
  `components/component-folders.spec.ts`, with its comment and `describe` title (AC-2).
- Moves by `git mv` so Git shows renames; `'use client'` stays as it is in each file.
- AC → proof: AC-1/AC-2 by the folder guard, AC-3 by the unchanged specs and web
  `lint typecheck test build` with no new warning (C2), AC-4 by typecheck and the outside specs.
- UI states, strings, mockups, BFF calls: none (no visible change).

## Story changes

Edits to story.md, applied after confirmation:

- Notes: "the owner confirms at the gate" changed to "confirmed by the owner at CLARIFICATION
  (C1)"; added "AC-3 needs no manual browser pass (C2)".
- No AC or scope change.
