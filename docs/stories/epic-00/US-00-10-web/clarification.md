---
artifact_type: clarification
story: US-00-10-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-27T21:20:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-10-web/story.md, version: 2 }
---

# US-00-10-web — Clarification

## Questions

### Q1 [design/copy] — Language of the App error frame

- **Status:** open
- **Question:** In the App error frame (no shell), is the text English or the locale of the URL?
  D-02-19 says the no-shell frame is "English, no language toggle"; AC-3 and mockup 03 say "its
  text follows the locale of the URL".
- **Why it matters:** with the URL locale, `global-error` must derive it from the pathname (no
  `params`, no provider); D-02-19's wording needs a scope note.
- **Recommended:** the URL locale when the first segment `isLocale`, else `en`; D-02-19's
  "English" applies to the no-locale URL only.
- **Answer:** "URL locale (Recommended)"
- **Decision:** App error text follows the URL locale (first segment `isLocale`, else `en`), no
  toggle; recorded as D-02-21, scoping D-02-19's "English" to the no-locale URL.

### Q2 [navigation/scope] — Where the error boundaries go

- **Status:** open
- **Question:** (a) `(protected)/error.tsx` + `app/global-error.tsx`; (b) (a) +
  `[locale]/error.tsx` (no shell, `AuthFrame`) for a failing `(protected)/layout.tsx` and the
  other groups' pages, `global-error` only for `[locale]/layout.tsx`; (c) one `error.tsx` per
  segment.
- **Why it matters:** decides which files exist, which frame auth/onboarding pages get, and how
  far Q1 reaches.
- **Recommended:** (b); App error copy and reload-Try again in both no-shell boundaries.
- **Answer:** "(b) three boundaries (Recommended)"
- **Decision:** `(protected)/error.tsx` = Page error in the shell (block wrapped in its own
  `.page-column`); `[locale]/error.tsx` = App error without the shell (`AuthFrame`, provider and
  URL locale available) for a failing `(protected)/layout.tsx` and any `(auth)`/`(public)`/
  `(onboarding)` page; `app/global-error.tsx` = App error document only for a failing
  `[locale]/layout.tsx`. Both no-shell boundaries use the App error copy and a reload Try again.

### Q3 [states] — Try again pending state

- **Status:** assumed
- **Question:** `startTransition(() => retry())` with `Button isLoading keepFocus`; if the retry
  throws again, the block returns.
- **Why it matters:** AC-2 needs a testable pending state.
- **Recommended:** yes.

### Q4 [navigation] — `window.location.reload()` in pattern 13

- **Status:** assumed
- **Question:** App error Try again = `window.location.reload()`; add a pattern 13 row at
  acceptance?
- **Why it matters:** pattern 13 allows a `window` API only for listed needs.
- **Recommended:** yes.

### Q5 [bff/security] — Logging the caught error

- **Status:** assumed
- **Question:** Log the caught error on the client?
- **Why it matters:** ADR-007 defers the web log format; a thrown message may echo data.
- **Recommended:** no logging.

### Q6 [copy] — Strings, keys and icons

- **Status:** assumed
- **Question:** Strings as context R11 in a new `errorPage` namespace (`title`, `pageTitle`,
  `pageText`, `appText`, `tryAgain`), reusing `notFound.goToDashboard`; icons `CircleAlert` and
  `RefreshCw`.
- **Why it matters:** fixes the parity keys and the spec's copy table.
- **Recommended:** yes.

## Decisions

- C1 (Q2): Three boundaries — `(protected)/error.tsx` (Page error, in shell),
  `[locale]/error.tsx` (App error, no shell), `app/global-error.tsx` (App error document for a
  failing `[locale]/layout.tsx`).
- D-02-21 (Q1): App error text follows the URL locale (else `en`), no toggle; D-02-19's
  "English" is scoped to the no-locale URL. Recorded in `docs/stories/epic-02/decisions.md`.

## Assumptions

- A1 (Q3): Page error Try again = `startTransition(() => retry())` with `Button isLoading
  keepFocus`; a repeated throw brings the block back; `reset()` is not used. PLANNING checks that
  the transition yields `isPending` (else a local pending flag until the boundary re-renders).
- A2 (Q4): App error Try again = `window.location.reload()` from a hook (pattern 08); the pattern
  13 row is promoted at HUMAN_ACCEPTANCE.
- A3 (Q5): No logging of the caught error on the client (no `console.error`); Next logs Server
  Component errors on the server with the digest. Keeps ADR-007's deferred web log format unopened.
- A4 (Q6): Copy as context R11 in a new `errorPage` namespace (`title`, `pageTitle`
  "Something went wrong · Archipelago" / "Щось пішло не так · Archipelago", `pageText`, `appText`,
  `tryAgain`), Go to Dashboard reuses `notFound.goToDashboard`; icons `CircleAlert` (status) and
  `RefreshCw` (Try again) as drawn.

## Out of scope

- Client-side error logging or reporting (A3; would first need the web log format of ADR-007).
- Per-segment `error.tsx` files below `(protected)` (Q2 option c).
- Changes to expected read-failure handling (`lib/api` results, gate Error state blocks).

## Needs an ADR

- None (no logging, A3).

## Spec checklist

- Route files: `app/[locale]/(protected)/error.tsx`, `app/[locale]/error.tsx`,
  `app/global-error.tsx`; which failure each catches, and that none exports `instant`.
- Components: Page error (`PageStateBlock`, no code, `.page-column`, Try again + Go to Dashboard
  `outline`); App error (`AuthFrame` + `LogoMark`, no toggle, Try again only); `global-error`
  without provider (own `<html lang>`/`<body>`, `globals.css`, `fontVariables`, `buttonVariants`
  instead of `Button`, locale from the pathname).
- UI states: Page error, Retrying (pending, `aria-busy`, focus kept), App error.
- Document titles via React `<title>` with " · ".
- en/uk copy table for the `errorPage` keys; messages parity.
- No error message, digest or stack rendered; no logging.
- 360 px, keyboard, visible focus.
- Tests per ADR-001: component specs by role for both blocks and the pending state; locale
  derivation for `global-error`; manual check on `next build && next start` (dev overlay hides
  boundaries).
- Pattern updates at acceptance: pattern 06 "Errors" line, pattern 13 reload row.

## Story changes

- AC-3 changed to: Given the shell layout, the root layout, or a page outside the shell
  (`(auth)`, `(public)`, `(onboarding)`) fails, then a page without the shell (logo and card of
  the auth layout, no language toggle) shows the title, one sentence and **Try again** only,
  which reloads the document; its text follows the locale of the URL, or `en` when the URL has
  no supported locale (D-02-21).
- Notes: add "Boundaries: `(protected)/error.tsx`, `[locale]/error.tsx`, `app/global-error.tsx`
  (C1). No client logging of the caught error (A3)." and replace "Logging a caught error stays
  within AGENTS.md §7 (no tokens, no session IDs)."
