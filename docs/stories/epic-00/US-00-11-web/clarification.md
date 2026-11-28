---
artifact_type: clarification
story: US-00-11-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-28T11:03:40Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
---

# US-00-11-web — Clarification

## Questions

### Q1 [bff] — how `403` reaches the page

- **Status:** answered
- **Question:** (a) `requireProject` calls `forbidden()` and one `(protected)/forbidden.tsx`
  (with its own `.page-column`) renders the Access Denied block, which needs
  `experimental.authInterrupts: true`; or (b) `requireProject` returns a "forbidden" outcome and
  each gate renders the block as a value, with no config change.
- **Why it matters:** web-patterns §6 is rewritten around the choice; later resource pages
  (Goals, Contributions) follow it.
- **Recommended:** (a), with a plan-stage check (`cacheComponents`, `<Suspense>`, status/noindex);
  fall back to (b) if any fails.
- **Answer:** "forbidden() (Recommended)"
- **Decision:** (a): `requireProject` calls `forbidden()` for `403 forbidden`; one `(protected)/forbidden.tsx` with its own `.page-column` renders the Access Denied block; `experimental.authInterrupts: true`. The plan verifies `cacheComponents`, `<Suspense>` and status/`noindex`; on a failure it falls back to (b) and says so.

### Q2 [design] [copy] — mockup 02 as drawn

- **Status:** answered
- **Question:** Confirm mockup 02's PROPOSAL as drawn: lock icon, tone `bg-warning-soft
  text-warning`, code `403`, title "You don't have access to this page" / "У вас немає доступу до
  цієї сторінки", sentence "It belongs to another workspace. Check the link, or go back to your
  Dashboard." / "Вона належить іншому робочому простору. Перевірте посилання або поверніться до
  дашборду.", **Go to Dashboard** primary.
- **Why it matters:** D-02-19 confirmed only mockup 01's shared block and frames.
- **Recommended:** as drawn.
- **Answer:** "As drawn (Recommended)"
- **Decision:** Mockup 02 confirmed as drawn (icon, tone, code, title, sentence, Go to Dashboard primary), en and uk as quoted.

### Q3 [copy] — document title

- **Status:** answered
- **Question:** "Access denied · Archipelago" / "Немає доступу · Archipelago", in a new
  `accessDenied` namespace?
- **Why it matters:** `generateMetadata` titles run before the read; the block sets its own
  `<title>` (PageErrorPage precedent).
- **Recommended:** as above.
- **Answer:** "Yes (Recommended)"
- **Decision:** "Access denied · Archipelago" / "Немає доступу · Archipelago", keys in a new `accessDenied` namespace; the block sets its own `<title>`.

### Q4 [copy] — the Project not-found sentence

- **Status:** answered
- **Question:** Change the built "It may not exist, or you can't open it." / "Можливо, його не
  існує або у вас немає до нього доступу."?
- **Why it matters:** AC-3 says "as built"; Projects cannot be deleted (PRJ-BR-006).
- **Recommended:** "Check the link, or open it from your Projects." / "Перевірте посилання або
  відкрийте його зі списку проєктів.", title and layout unchanged.
- **Answer:** "Change (Recommended)"
- **Decision:** `projects.details.notFound.text` becomes the recommended en/uk sentence; title and layout unchanged.

## Decisions

- C1 (Q1): `403 forbidden` reaches the page through `forbidden()` and one `(protected)/forbidden.tsx`
  (`experimental.authInterrupts: true`); fallback to a gate-rendered outcome only if the plan's
  checks fail. web-patterns §6 is rewritten around it (R10).
- C2 (Q2): mockup 02 confirmed as drawn.
- C3 (Q3): document title "Access denied · Archipelago" / "Немає доступу · Archipelago"
  (`accessDenied` namespace).
- C4 (Q4): Project not-found sentence → "Check the link, or open it from your Projects." /
  "Перевірте посилання або відкрийте його зі списку проєктів."

## Assumptions

- None.

## Out of scope

- Edit Save (`PATCH`) answering `403` (R7): keeps `unexpected`.
- Any api change (R11); rewriting US-02-03-web AC-3 / US-02-05-web AC-6 (DONE; superseded for
  `403` only, R6).

## Needs an ADR

- None.

## Spec checklist

- Route/boundary: `requireProject` split (`forbidden` → `forbidden()`; `project_not_found`,
  `validation_failed` → `notFound()`), `(protected)/forbidden.tsx` with `.page-column`,
  `next.config.ts` flag; the plan-stage verification and its fallback.
- Component: `AccessDeniedPage` on `PageStateBlock` (lock, warning tone, `403`, `h1` `tabIndex={-1}`,
  Go to Dashboard `ButtonLink` reusing `notFound.goToDashboard`), own `<title>`.
- Both pages (Details, Edit, incl. the Archive/Restore re-read) show it; sidebar Projects active.
- Nothing of the Project rendered (AC-2).
- Messages: `accessDenied.*` and the changed `projects.details.notFound.text`, en + uk, parity.
- 360 px, keyboard, visible focus.
- web-patterns §6 update; `require-project.spec.ts` `403` row changes on purpose.

## Story changes

- AC-1: drop "PROPOSAL" from the source note → _(System pages 02, D-02-18, D-02-19; ADR-011;
  PRJ-AC-036)_; the sentence is "It belongs to another workspace. Check the link, or go back to
  your Dashboard."
- AC-3 changed to: Given an ID with no resource or a malformed ID, then the page shows the
  resource's "not found" page as built (US-02-03-web), with the sentence "Check the link, or open
  it from your Projects." _(PRJ-AC-036, C4)_
- AC-4 changed to: … and the document title is "Access denied · Archipelago" (localized).
- UI note: "showing `403` as its own page is a PROPOSAL (D-02-18) the clarification confirms" →
  "decided (D-02-18); mockup 02 confirmed as drawn (C2)". Notes: the not-found-sentence question
  is answered (C4); `403` goes through `forbidden()` (C1).
