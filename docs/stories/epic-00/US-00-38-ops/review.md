---
artifact_type: review
story: US-00-38-ops
layer: ops
version: 1
status: APPROVED
updated_at: 2026-12-21T22:15:58Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-38-ops/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/context.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/spec.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-38-ops/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-38-ops/implementation.md, version: 1 }
verdict: PASS
---

# US-00-38-ops — Review

## Verdict

PASS — all checks pass (the browser run re-run here: 6 passed in Chromium, Firefox, WebKit), every spec AC is covered, the one test repair is technical and recorded, no blocking finding.

## Checks

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | client generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | client generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 1, then 0 | runs 1-2: `api#test` 1 failed — `expected-attention.spec.ts` "every list of 5 Goals" timed out (5000 ms) under parallel load; file not in the diff, passes alone (24/24, 4.4 s) and in `pnpm --filter @archipelago/api test` (3745/3745). Run 3: 12/12 tasks; web 740 files / 13822 tests, api 3745 tests, build ok. See For the human |
| web lint warnings | — | 3, all in files outside the diff (`priority-field/index.tsx`, `edit-goal.spec.tsx`, `edit-project.spec.tsx`); none in `e2e/` or `playwright.config.ts` |
| `node scripts/pattern-check.mjs 67e1b35` | 0 | nothing found |
| `pnpm --filter @archipelago/web exec playwright test --list` (V2) | 0 | `Total: 6 tests in 1 file`, en/uk x chromium/firefox/webkit |
| `set -o pipefail; pnpm --filter @archipelago/web test:browser 2>&1 \| tee <scratchpad>` (V1) | 0 | `6 passed (3.3s)`; `grep -cE 'Aa1!\|__Host-session'` on the capture = 0; `git status --porcelain` unchanged; no `playwright-report/` |
| `pnpm install --frozen-lockfile --offline` | 0 | lockfile matches `package.json` (CI install) |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `test:browser` (V1), `--list` (V2); vitest includes `src/**` only; `git diff 67e1b35 -- ci.yml turbo.json` empty; format/lint/typecheck | yes (re-run) |
| AC-2 | `e2e/sign-up.ts` `signUp(page)` exercised by both tests, ends on `/en/welcome`; uuid email `@example.test`, runtime password | yes (re-run) |
| AC-3 | config: trace/video/screenshot `'off'`, reporter `list`; no `storageState`; hydration guard before submit; capture grep 0; tree clean (V6, V7) | yes (re-run, config read) |
| AC-4 | `no-horizontal-scroll.browser-spec.ts` en, uk at 320x640, banner region visible before measure | yes (re-run, 6 runs) |
| AC-5 | V8 negative run, `implementation.md` → Green run: exit 1, `Expected: <= 320`, `Received: 1000`; injection reverted (spec hash = `tests.md`) | evidence (not re-run: local one-off by design) |
| AC-6 | README Scripts row + "Browser checks" (install, services, `APP_ORIGIN`, users until `pnpm db:reset`); `git ls-files` has no `ms-playwright` | yes (diff read) |

Test hashes: `no-horizontal-scroll.browser-spec.ts` matches `tests.md`; `sign-up.ts` differs (71c72349…), listed under `implementation.md` → Check repairs: four `getByLabel(x, {exact})` → `getByRole('textbox', {name: x, exact})`, same texts and assertions, a selector the spec does not fix — technical.

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Scope | `pnpm-lock.yaml` | `pnpm add` also re-resolved unrelated peer snapshots (`prisma`/`@prisma/client` drop `@types/react-dom`, one `vitest` snapshot `@types/node` 24 → 20, `eslint-import-resolver-typescript` key shortened). pnpm-written, frozen install and all checks pass | none needed; owner may glance at it at acceptance |
| F2 | non-blocking | Correctness | `spec.md` → Steps → Helper 2 | States the accessible names are the plain label texts for `getByLabel`; Playwright's `getByLabel` exact matches the text including ` *`. The code uses role + name, which is correct | none in this story; the promoted topic (P1) names role + name |
| F3 | non-blocking | Security | `apps/web/playwright.config.ts` | `ignoreHTTPSErrors: true` applies to whatever `APP_ORIGIN` is; spec limits it to the local origin by convention only. Local-only tool, no CI use | none; acceptable per spec C4 |

## Promote

- **P1** — `apps/web/docs/patterns/12-tests.md`, new bullet after "Integration tests":
  > - Browser checks (ADR-021): `apps/web/e2e/*.browser-spec.ts`, run by `pnpm --filter @archipelago/web test:browser` in Chromium, Firefox and WebKit against the started `pnpm db:up` + `pnpm dev` (`APP_ORIGIN`); local only, not in CI or Vitest. A check that needs a user calls `signUp(page)` (`e2e/sign-up.ts`): a fresh user per test through the register page; never `storageState`, a seed or a table write; trace, video and screenshots stay off. Locate by role and accessible name from the `en`/`uk` message files, never copied text. Example: `no-horizontal-scroll.browser-spec.ts` (NFR-006 at 320 px). (US-00-38-ops)
- **P2** — `apps/web/docs/web-patterns.md` row 12, "In one line": append `; browser checks are \`e2e/*.browser-spec.ts\`, run locally by \`test:browser\` with \`signUp(page)\``.
- **P3** — root `AGENTS.md` §6 table, row after "Web integration tests": `| Web browser checks (\`e2e/*.browser-spec.ts\`, needs DB + \`pnpm dev\` + \`playwright install\`) | \`pnpm --filter @archipelago/web test:browser\` |`; and in the ADR-001 bullet of §6, replace "Real-browser checks (Playwright, local only) follow ADR-021 once its foundation story is delivered; until then what only a browser shows stays a manual check." with "Real-browser checks (Playwright, local only) follow ADR-021."

Module map: none (test tooling, no module or feature).

## For the human

- ADR-021 Decision 4 still needs the `REVIEW` check line for web stories in `docs/workflow/stage-map.yaml` (owner or harness; spec Out of scope). Until then `REVIEW` of US-00-37-web and later web stories does not run `test:browser`.
- Flaky pre-existing test outside the diff: `apps/api/src/modules/focus/domain/expected-attention.spec.ts` (US-06-05-api), "every list of 5 Goals", takes ~4.4 s alone against the 5 s Vitest timeout and timed out in 2 of 3 full `turbo` runs here. It will fail CI or a later `REVIEW` at random; a follow-up should raise its timeout or shrink the exhaustive case.
- The TEST_FIRST version of `sign-up.ts` is untracked, so its repair was judged from `implementation.md` and the current file (selectors only; the spec file hash is unchanged).
- This review's browser run added 6 local test users (with 12 from IMPLEMENTATION); they stay until `pnpm db:reset`. Browsers must be installed once per machine (README).
