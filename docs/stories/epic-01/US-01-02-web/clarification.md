---
artifact_type: clarification
story: US-01-02-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-15T08:07:14Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/story.md, version: 2 }
  - { path: docs/stories/epic-01/decisions.md, version: 16 }
  - { path: docs/epics/EPIC-01_Authentication_and_User_Onboarding.md, commit: db980bbea522 }
  - { path: docs/product/archipelago-business-requirements.md, commit: db980bbea522 }
  - { path: docs/design/README.md, commit: db980bbea522 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 02fa901579cf }
---

# US-01-02-web — Clarification

## Hypothesis

A static, signed-in-only Welcome page at `/<locale>/welcome` in the centered layout whose only
action today is **Skip for Now** → Dashboard; the hard part is AC-4 ("never offered again")
without any server-side onboarding state.

## Questions

### Q1 [navigation] — How "not offered again" (AC-4, ONB-07) is enforced

- **Status:** answered
- **Question:** The story calls no API, so nothing stores "Welcome was seen". What makes AC-4 true?
- **Why it matters:** Decides whether the story touches the BFF session (risk) or is a static
  page; AC-4 must be testable.
- **Recommended:** (a) Welcome is _offered_ only by the registration redirect (US-01-03-web,
  REG-04) and the Google new-account redirect (US-01-11-web, GOOG-06); sign-in always opens
  Dashboard (LOGIN-02, already true) and no page, menu or link points to `/welcome`. Opening the
  URL directly still renders it (harmless: nothing is created, Skip goes to Dashboard). No state is
  stored. Alternative (b): a one-time BFF session flag set at registration and cleared on leaving;
  `/welcome` without it redirects to Dashboard — needs a `bff` change and raises risk.
- **Answer:** "Only after signup (Recommended)"
- **Decision:** C1 — Welcome is offered only by the post-registration and Google new-account
  redirects; sign-in opens Dashboard; nothing links to `/welcome`; a direct visit still renders
  it; no state is stored.

### Q2 [design] — Content of the Welcome card

- **Status:** answered
- **Question:** What does the page show, given Create First Project ships with EPIC-06 (D-01-01)?
- **Why it matters:** The only Welcome panel is `onboarding-journey.png` panel 1 (heading,
  subtitle, three feature rows, lighthouse illustration, two buttons); story UI also cites
  `sign-in-welcome.png`, which is the sign-in page, not Welcome.
- **Recommended:** Centered card with heading, subtitle and the three feature rows (lucide icons
  in the accent); no illustration (no asset; decorative); **Skip for Now** as the single action,
  `outline` variant as in the mockup, placed where Create First Project will join it. Drop the
  `sign-in-welcome.png` reference.
- **Answer:** "Text + 3 rows, outline Skip (Recommended)"
- **Decision:** C2 — heading, subtitle, three feature rows with accent lucide icons, no
  illustration; Skip for Now is the single `outline` action; the `sign-in-welcome.png` reference is
  dropped.

### Q3 [copy] — `en` / `uk` strings

- **Status:** answered
- **Question:** Wording of heading, subtitle, feature rows and the button.
- **Why it matters:** Every string is externalized in `en` + `uk`.
- **Recommended:** from the mockup (without the 👋 emoji), Ukrainian with D-01-18 terms; table
  under Decisions C3.
- **Answer:** "так"
- **Decision:** C3 — the strings below.

### Q4 [navigation] — Route, layout and access

- **Status:** answered-from-repo
- **Answer:** D-01-13: `/<locale>/welcome`. UI-AC-06 / C11: centered layout without sidebar
  (`AuthLayout`, US-00-03-web). `redirectBySession` sends a request without the session cookie on a
  non-public path to login, and does not redirect signed-in users away from a non-auth path;
  `requireAccount` sends `session_invalid` through `/api/session/clear` (web-patterns §11,
  US-00-04-web).
- **Decision:** `/welcome` is a protected page outside `(auth)` (an `(auth)` path redirects
  signed-in users to Dashboard) and outside `(protected)` (that layout has the sidebar): its own
  route group with the centered layout; the page calls `requireAccount`.

### Q5 [a11y] — Skip for Now is navigation

- **Status:** answered-from-repo
- **Answer:** ONB-AC-06 / ONB-AC-20: Skip only navigates; nothing is created or sent.
- **Decision:** **Skip for Now** is a link to `/<locale>/dashboard` styled as a button (no form,
  no BFF call); keyboard and focus follow web-patterns §9 (`focus-ring`).

### Q6 [states] — Unverified users (AC-3)

- **Status:** answered-from-repo
- **Answer:** ONB-AC-05, ONB-AC-23, ONB-AC-29, EV-AC-02: verification is not a prerequisite and
  is not changed.
- **Decision:** The page reads no verification status and shows no banner (the banner belongs to
  the app shell, US-01-07-web).

## Decisions

- C1 (Q1): Welcome is offered only by the post-registration (US-01-03-web) and Google
  new-account (US-01-11-web) redirects; sign-in opens Dashboard (LOGIN-02); no page, menu or link
  points to `/welcome`; a direct visit still renders it; no onboarding state is stored (no BFF or
  API change).
- C2 (Q2): `onboarding-journey.png` panel 1 without the illustration: heading, subtitle, three
  feature rows (projects, goals, weekly focus) with lucide icons in the accent; **Skip for Now** is
  the only action, `outline`, in the place Create First Project will share (EPIC-06); the
  `sign-in-welcome.png` reference (the sign-in page) is dropped.
- C3 (Q3): strings (en → uk):
  - page title: "Welcome" → «Ласкаво просимо»
  - heading: "Welcome to Archipelago" → «Вітаємо в Archipelago»
  - subtitle: "A simple space to focus on what truly matters, make progress, and keep your
    long-term goals in view." → «Простий простір, щоб зосередитися на справді важливому, рухатися
    вперед і не втрачати з поля зору довгострокові цілі.»
  - row 1: "Turn your priorities into projects" / "Choose what really matters right now." →
    «Перетворіть пріоритети на проєкти» / «Оберіть, що справді важливо зараз.»
  - row 2: "Set meaningful goals" / "Break big ambitions into clear steps." → «Ставте змістовні
    цілі» / «Розбийте великі амбіції на зрозумілі кроки.»
  - row 3: "Keep a weekly focus" / "Stay aligned and make consistent progress." → «Тримайте
    тижневий фокус» / «Залишайтеся узгодженими та рухайтеся стабільно.»
  - button: "Skip for Now" → «Пропустити поки що»
- C4 (Q4–Q6, from the repo): `/<locale>/welcome` in its own route group with the centered layout,
  `requireAccount` on the page; Skip for Now is a link to `/<locale>/dashboard` styled as an
  `outline` button; no verification read, no banner.
- D-01-23 (Q1): C1 recorded in the epic's decisions.md (binds US-01-03-web, US-01-11-web).

## Assumptions

## Out of scope

- Create First Project and the guided steps (EPIC-06, D-01-01); Dashboard content (EPIC-07,
  D-01-02); the registration and Google redirects to Welcome (US-01-03-web, US-01-11-web).

## Needs an ADR

- None.

## Spec checklist

- Route `app/[locale]/(onboarding)/welcome/page.tsx` (group name settled in the spec): centered
  layout without sidebar (reuse `AuthLayout` or its parts), `generateMetadata` with the localized
  title, `requireAccount(locale)` (no session → proxy to login; `session_invalid` →
  `/api/session/clear`); `redirectBySession` must not treat `/welcome` as an auth path.
- Content per C2: heading (`h1`), subtitle, three feature rows (decorative icons `aria-hidden`),
  Skip for Now as a `Link` with button styling (`outline`, `shadow-sm`, `focus-ring`).
- Strings C3 in `en` + `uk` and the parity test; terms per D-01-18.
- AC-2: Skip navigates only (no form, no BFF call); AC-3: no verification read; AC-4: no link to
  `/welcome` anywhere in the app, sign-in still opens Dashboard (existing test).
- 360 px layout; keyboard order heading → Skip; theme per D-01-19…22 (web-patterns §9).
- Tests: page render (en/uk), link target, absence of sidebar, `requireAccount` call, proxy path
  classification.

## Story changes

- AC-4 changed to: Given the user has left Welcome, then no later page, menu or sign-in offers it
  again: only the registration and Google new-account redirects open it, and a direct visit
  creates nothing. _(ONB-07, D11, D-01-23)_
- UI: drop `docs/design/mockups/epic-01-auth/sign-in-welcome.png` (it shows the sign-in page); keep
  `onboarding-journey.png` panel 1 without the illustration; Skip for Now is the single `outline`
  action (C2).
- Notes: add "Decisions: D-01-23, `clarification.md` C1–C4."
