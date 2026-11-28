---
artifact_type: clarification
story: US-00-09-web
layer: web
version: 1
status: APPROVED
interview: done
updated_at: 2026-11-27T15:45:00Z
produced_by: story-clarifier
inputs:
  - { path: docs/stories/epic-00/US-00-09-web/story.md, version: 3 }
---

# US-00-09-web — Clarification

## Questions

### Q1 [navigation] — Active sidebar item on Not Found

- **Status:** answered
- **Question:** AC-1 says "no sidebar item active", but `isActivePath` matches by prefix, so
  `/<locale>/goals` (a sidebar link with no route yet) or `/<locale>/projects/a/b` shows Not Found
  with Goals / Projects highlighted. Keep that item active, or never highlight any item on Not
  Found?
- **Why it matters:** a "not found" override would need state passed from the page into the
  shell; it also sets AC-1's test vectors.
- **Recommended:** the item follows the URL (no change to `isActivePath`); AC-1 reads "no item
  active when the URL is under no sidebar destination".
- **Answer:** "Item follows URL (Recommended)"
- **Decision:** The sidebar item follows the URL; `isActivePath` is unchanged. No item is active only when the URL is under no sidebar destination (e.g. `/<locale>/unknown-page`). D-02-19.

### Q2 [design] — Block and frame as drawn

- **Status:** answered
- **Question:** Confirm the mockup PROPOSALs: (a) in shell — `.card` in the page column, status
  icon (`search-x`, muted), `404`, `h1.page-title`, one sentence, Go to Dashboard (primary), no
  page header above; (b) no locale — `AuthLayout` card with logo, no toggle, same block without
  its own surface, Go to home page to `/en`.
- **Why it matters:** the block and frame are reused by US-00-10-web and US-00-11-web.
- **Recommended:** accept as drawn.
- **Answer:** "Accept as drawn (Recommended)"
- **Decision:** Block and no-shell frame as drawn in mockup 01. D-02-19.

### Q3 [copy] — Strings and document-title separator

- **Status:** answered
- **Question:** Sentence en "The page you are looking for doesn't exist or has been moved." / uk
  "Сторінки, яку ви шукаєте, не існує або її перемістили."; action en "Go to Dashboard" / uk
  "Перейти до дашборду"; document title "Page not found · Archipelago" / "Сторінку не знайдено ·
  Archipelago" (today `global-not-found.tsx` uses " — ").
- **Why it matters:** AC-4 tests both locales and the document title.
- **Recommended:** mockup texts; " · " in both frames.
- **Answer:** "Mockup texts, ' · ' (Recommended)"
- **Decision:** Mockup strings in en/uk; document title "Page not found · Archipelago" / "Сторінку не знайдено · Archipelago" in both frames (the no-locale page changes from " — " to " · ").

### Q4 [design] — Page block: new component or StateBlock variant

- **Status:** answered
- **Question:** Is the page-level block a new `components/ui` component (h1, code, up to two
  actions, strings as props) or a variant of `StateBlock`?
- **Why it matters:** `StateBlock` is section-level (h2, one action); the page block must render
  without `I18nProvider` in `global-not-found.tsx`.
- **Recommended:** a separate component with strings/actions as props; `StateBlock` moves
  unchanged.
- **Answer:** "New component (Recommended)"
- **Decision:** A new page-level block in `components/ui` with strings and actions as props; `StateBlock` moves unchanged. D-02-19.

### Q5 [a11y] — Focus on client navigation

- **Status:** answered
- **Question:** Should focus move to the block's h1 on a client navigation to an unknown URL?
- **Why it matters:** AC-5 keyboard operability and a focus test.
- **Recommended:** `tabIndex={-1}` on the h1 like the Dashboard; no programmatic focus move.
- **Answer:** "tabIndex=-1, no auto-focus (Recommended)"
- **Decision:** h1 has `tabIndex={-1}`; no programmatic focus move. D-02-19.

## Decisions

- D-02-19 (Q1, Q2, Q4, Q5): system-page block, frames, focus and sidebar behavior — recorded in
  the epic's decisions.md.
- C1 (Q3): strings as in the mockup (en/uk) and " · " in the document title of both frames.

## Assumptions

- None.

## Out of scope

- A "not found" override of the sidebar's active item.
- Programmatic focus on the h1.
- Proxy rules and the Project (resource) not-found page, beyond the `StateBlock` import path.

## Needs an ADR

- None.

## Spec checklist

- Route: an in-tree catch-all under `[locale]/(protected)` that calls `notFound()`, and its
  `not-found.tsx` rendering the block in the page column inside the shell; how the localized
  document title is set (catch-all `generateMetadata` or `not-found.tsx`).
- The page-level block in `components/ui`: props (icon, code, title, sentence, ≤ 2 actions), h1
  with `tabIndex={-1}`, actions row full width below `sm`, no `useI18n()` inside.
- The no-shell frame for `global-not-found.tsx`: logo and card without `LocaleToggle`, English,
  no `I18nProvider`; Go to home page → `/en`; title with " · ".
- `StateBlock` move to `components/ui` with its spec; the five `features/projects` importers.
- en/uk keys (pattern 10), reusing `notFound.title` and `notFound.backHome`.
- Sidebar: the active item follows the URL; test vectors for `/<locale>/unknown-page` (none
  active) and `/<locale>/goals` (Goals active).
- Tests per ADR-001 / pattern 12; manual check at 360 px with no horizontal scroll.

## Story changes

- AC-1 changed to: Given I am signed in, when I open a localized URL that matches no route, then
  the app shell stays and the content is the page-level Not Found block (status icon, `404`, title
  "Page not found", one sentence, **Go to Dashboard** (primary) to `/<locale>/dashboard`); the
  sidebar item follows the URL, so no item is active when the URL is under no sidebar destination
  (e.g. `/<locale>/unknown-page`) and the matching item is active under one (e.g.
  `/<locale>/goals`). _(System pages 01 "Unknown page"; FR-045; D-02-19)_
- AC-4 changed to: Given the in-shell page, then its title, sentence and action exist in `en` and
  `uk`, and the document title is "Page not found · Archipelago" / "Сторінку не знайдено ·
  Archipelago"; the no-locale page's title uses " · " too. _(BR-032, FR-044; C1)_
- UI line: the mockup PROPOSALs for states Unknown page and No locale are confirmed (D-02-19); AC-3 cites D-02-19
  instead of "PROPOSAL".
