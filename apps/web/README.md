# @archipelago/web

Next.js App Router UI plus a **thin BFF** (backend-for-frontend) for Archipelago.
Business rules, authentication and authorization live in [`apps/api`](../api/README.md);
this app renders pages and proxies browser calls to NestJS.

Read first: root [`AGENTS.md`](../../AGENTS.md) §3–5, then the local [`AGENTS.md`](AGENTS.md)
(structure, web rules, code principles, styling) and [`docs/web-patterns.md`](docs/web-patterns.md).
This file is an overview for people; where it and `AGENTS.md` disagree, `AGENTS.md` wins.

## Boundaries

- The browser talks only to same-origin BFF Route Handlers in `src/app/api/`, never to NestJS directly.
- The browser gets only an opaque HttpOnly session cookie. Access/refresh tokens stay server-side
  in the BFF session store (PostgreSQL schema `bff`, role `bff_user`).
- `src/lib/api`, `src/lib/auth`, `src/lib/db` are **server-only**. `lib/db` never reads schema `app`.
- NestJS DTO source is never imported here. The generated client comes from `@archipelago/api-client`.
- TanStack Query holds server state; Zustand only for UI state; React Hook Form + Zod for forms
  (mirrors the API validation rules, the API stays authoritative).

## Layout

```text
src/
├── app/
│   ├── [locale]/       # every page lives under the locale segment (en, uk)
│   │   ├── (public)/       # public pages
│   │   ├── (auth)/         # signed-out pages; centered layout, no sidebar
│   │   ├── (onboarding)/   # signed-in pages without the app shell
│   │   └── (protected)/    # signed-in pages inside the app shell
│   └── api/            # BFF Route Handlers: browser → Next.js → NestJS (not localized)
├── features/<feature>/ # one product area each (module map: docs/architecture/module-map.md)
├── components/ui/      # shadcn/ui primitives
├── components/layout/  # app shell: header, sidebar, profile menu
├── lib/{api,auth,db,utils}
├── styles/             # theme.css (tokens), utilities.css (@utility), components.css (shared classes)
├── providers/          # client providers, one folder each (`<name>/index.tsx`); contexts flat
└── types/              # UI-only types (not copies of API DTOs)
```

Route groups are just folders: they do **not** protect anything by themselves.

Patterns for routing, URL state, streaming and errors: [`docs/web-patterns.md`](docs/web-patterns.md).

Code principles (feature-based structure, file roles, UI/logic separation, hooks, composition
patterns, naming, App Router practices, accessibility) are in the local [`AGENTS.md`](AGENTS.md),
"Web code principles" — read them before writing web code.

## Styles

- `src/styles/theme.css` — the only place for colors, radii and fonts. Token names follow
  shadcn/ui (`primary`, `muted-foreground`, `border`, …) plus `success`/`warning`/`info` and their
  `-soft` backgrounds. Use them through Tailwind utilities (`bg-primary`, `text-muted-foreground`);
  never hard-code hex values in components.
- `src/styles/components.css` — a few shared classes for patterns that repeat on many screens:
  `page-title`, `page-subtitle`, `card`, `section-title`, `badge` + `badge-*`, `numeric`.
  Buttons, inputs, dialogs and tabs are React components in `src/components/ui`. Where each kind
  of style lives and when one moves there: [`AGENTS.md`](AGENTS.md) "Styling".
- Light theme only; fonts are Geist Sans/Mono with Latin and Cyrillic subsets.

## UI references

- App shell (header, sidebar, profile menu with Log out): only
  [`docs/design/mockups/general/`](../../docs/design/README.md#app-shell--the-only-correct-layout).
- Page content per epic: [`docs/design/README.md`](../../docs/design/README.md). When a mockup and an
  epic disagree, the epic wins.
- Light theme only; English (`en`, default) and Ukrainian (`uk`) are both required for the MVP —
  keep all UI strings externalized.

## Commands

Run from the repo root (`pnpm dev` starts web and api together) or here:

| Command                                          | What it does                            |
| ------------------------------------------------ | --------------------------------------- |
| `pnpm --filter @archipelago/web dev`             | Dev server on https://localhost:3000    |
| `pnpm --filter @archipelago/web build`           | Production build                        |
| `pnpm --filter @archipelago/web start`           | Serve the production build              |
| `pnpm --filter @archipelago/web lint`            | ESLint                                  |
| `pnpm --filter @archipelago/web typecheck`       | `next typegen` + `tsc --noEmit`         |
| `pnpm --filter @archipelago/web test`            | Vitest: logic, hook and component tests |
| `pnpm --filter @archipelago/web test:watch`      | Vitest in watch mode                    |
| `pnpm --filter @archipelago/web test:int`        | Integration tests (needs `pnpm db:up`)  |
| `pnpm --filter @archipelago/web prisma:generate` | Generate the `bff` Prisma client        |

Tests: `*.spec.ts(x)` next to the code, Vitest + Testing Library (`render`, `renderHook`, `user-event`,
jest-dom matchers). What to test is in [ADR-001](../../docs/adr/ADR-001-web-testing.md).

Setup of the database, env files and Docker is in the [root README](../../README.md#getting-started).
