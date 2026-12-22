# ADR-021 — Real-browser checks for web stories

- **Status:** Accepted (2026-12-21, project owner, BRD D65) — option A; proposed 2026-12-10
- **Deciders:** project owner
- **Related:** ADR-001 (Decision 3: Playwright "for a few end-to-end journeys… added by the first
  story that delivers such a journey"); BRD NFR-005 (keyboard operation, verified in Chrome,
  Safari and Firefox), NFR-006 (no horizontal page scroll at 320 px); `docs/workflow/stage-contract.md`
  → Manual checks; `docs/runbooks/keyboard-verification.md`

## Context

Web stories are tested with Vitest and Testing Library in `jsdom` (ADR-001). `jsdom` has no
layout and no real focus handling, so a web stage cannot see what a browser does. What only a
browser shows is planned as a manual check, which the owner makes at `HUMAN_ACCEPTANCE`.

The workflow history shows the cost. In EPIC-03 the owner rejected 11 stories at
`HUMAN_ACCEPTANCE`; about 9 of them for something seen only in a browser:

- horizontal scroll at 320 px caused by the app header (US-00-16-web twice, US-03-03-web);
- focus after an action: Load More in Chrome, Safari and Firefox (US-03-16-web, three `REVIEW`
  rounds before it), the languages menu (US-00-18-ops), Enter in a form (US-00-21-web);
- a field that did not show its preselected value (US-03-10-web), the Select's search field and
  long values (US-03-18-web, three rounds).

Each such rejection returns the story to `SPECIFICATION` or `IMPLEMENTATION` and repeats every
later stage and gate. The stages had the rule (NFR-005, NFR-006 are quoted in `context.md`) but
no way to observe the result.

## Options

|       | Option                                                                                  | For                                                                                                          | Against                                                                                                                               |
| ----- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| **A** | Playwright browser checks written at `TEST_FIRST`, run at `IMPLEMENTATION` and `REVIEW` | Chromium, Firefox and WebKit, as NFR-005 names them; ADR-001 already chose Playwright; real layout and focus | A new dev dependency and browser binaries; needs the web app, the api and the database running with a seeded user; slower `REVIEW`    |
| **B** | Vitest browser mode for component tests                                                 | Same runner as today; no running app                                                                         | Components in isolation: the 320 px scroll came from the app shell, the focus defects from routing; a second test environment to keep |
| **C** | Keep manual checks at `HUMAN_ACCEPTANCE`                                                | Nothing to build                                                                                             | The cost above stays, and grows with EPIC-05…08 (Dashboard, Reflection: the screens NFR-006 names)                                    |

## Decision

**Option A.**

1. `apps/web` gets Playwright with three projects: Chromium, Firefox, WebKit. Browser checks are
   `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` against
   the locally started web app, api and database (like `test:int`: local only, not in CI).
2. A web story that adds or changes a page or a dialog has, in its AC → test matrix, one browser
   check row per rule that `jsdom` cannot show:
   - **NFR-006:** at a 320 px viewport, in `en` and `uk`, each UI state the spec lists has
     `document.documentElement.scrollWidth <= clientWidth`;
   - **NFR-005:** the keyboard path the spec's Accessibility row states — where the focus is
     after each step — in all three projects.
3. `TEST_FIRST` writes these checks red, `IMPLEMENTATION` makes them green, `REVIEW` runs
   `test:browser` with the web checks. A browser check replaces the manual check of the same AC;
   what still needs a person (a real provider, a judgement of the look) stays a manual check.
4. Delivered by one foundation story (`US-00-<nn>-ops`: the dependency, the config, the seeded
   sign-in helper _(noted: delivered as `signUp(page)`, a fresh user per test through the register
   page, no seed — US-00-38-ops, web-patterns §12)_, the `REVIEW` check line in `stage-map.yaml`, the topic in
   `apps/web/docs/patterns/12-tests.md`), proposed by the next `BACKLOG_SYNC`. Until it is `DONE`
   the manual checks stay as they are.

## Answers of the owner (2026-12-21, BRD D65)

The three questions asked with the proposal are answered:

- **Browsers:** a WebKit pass replaces the manual check of each story.
  `docs/runbooks/keyboard-verification.md` stays for real Safari, run once per epic, before the
  epic is accepted.
- **Where it runs:** locally only, not in CI.
- **Scope of the first story:** the foundation story delivers the tool and one sample check. Only
  stories started after it write browser checks; delivered pages are not backfilled.

This replaces "automated browser tests are considered at EPIC-11" (BRD D39; EPIC-03 decisions).

## Consequences

- A defect of layout or focus is found by `IMPLEMENTATION` or `REVIEW`, before the owner looks.
- `REVIEW` of a web story takes longer and needs the local stack running.
- ADR-001 Decision 3 is brought forward: the tool arrives for checks of single pages, before the
  first end-to-end journey.
