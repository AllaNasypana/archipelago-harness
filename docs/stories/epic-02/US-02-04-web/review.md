---
artifact_type: review
story: US-02-04-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-11-27T19:25:12Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-02/US-02-04-web/story.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-web/context.md, version: 1 }
  - { path: docs/stories/epic-02/US-02-04-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-04-web/plan.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-web/tests.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-04-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-02/US-02-04-api/spec.md, version: 1 }
verdict: PASS
---

# US-02-04-web — Review

Paths under `apps/web/src/`; `F/` = `features/projects/`. Base commit `9364152`; round 3, after the HUMAN_ACCEPTANCE comment (500 on rename; return to where Edit was started). Version 2 had no open blocking finding.

## Verdict

PASS. All checks are green. Every AC, AC-7 included, has a passing test. The return-target delta matches spec v4 and D-02-20. The manual checks M0–M5 have no evidence yet and are for the human.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | PostgreSQL + Mailpit up |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | "All matched files use Prettier code style!" |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks; api 80 files / 1493 tests; web 237 files / 3588 tests; web lint 0 errors, 2 warnings (F5, existing `priority-field.tsx`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 12 files / 257 tests; `route.int-spec.ts` 5/5 against NestJS at `localhost:3001` (re-run verbose) |
| extra: `curl -X PATCH localhost:3000/api/projects/<uuid>` (no cookie, own Origin) on the `next dev` restarted 19:07Z | n/a | `401 {"code":"session_missing"}`, not `500`: partial evidence for M0, no data touched |

**Test repairs:** all 24 SHA-256 hashes in `tests.md` match the files. `implementation.md` lists no repairs, and none are needed.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `edit-project-gate.spec.tsx` (form, archived `replace` also with `from=list`, load error, `notFound`), `project-details.spec.tsx`, `project-table.spec.tsx`, `project-edit-link.spec.tsx`, `edit-project-fallback.spec.tsx`, `edit/page.spec.tsx`, Activity cases in form/hook/`edit-project` specs, `get-project.spec.ts` | yes; M4 not made |
| AC-2 | `update-project-schema.spec.ts` (imports `storedNameVectors`, `descriptionVectors`), `parse-update-project-body.spec.ts`, `to-update-project-outcome.spec.ts`, hook `field_errors` | yes |
| AC-3 | `edit-return-schema.spec.ts`, `edit-return-target.spec.ts` (tampered, `//evil.example`, `https://…`, arrays → Details), `project-table.spec.tsx` (query per filter), `project-list-gate.spec.tsx`, `edit-project.spec.tsx` (back label/href, Cancel, target kept through re-read), hook `updated` → toast then `replace(returnHref)` | yes; M5 not made |
| AC-4 | hook `stale`, `use-edit-project.spec.tsx`, `edit-project.spec.tsx` (banner, remount, focus, same version), `banner.spec.tsx` | yes; M1, M3 not made |
| AC-5 | hook, form and `edit-project` specs: `archived` → warning toast, `replace` Details even with a list target | yes; M2 not made |
| AC-6 | hook (double submit sends once; 5xx/network/timeout keep values and `version`, no refresh; `session_*`), `patch-update-project.spec.ts`, `update-project.spec.ts`, `route.spec.ts` | yes |
| AC-7 | `app/api/projects/[id]/route.int-spec.ts` (real NestJS: rename `200 { id }` + `version`+1; `"F"` → `400`; taken → `409` + `fieldErrors.name`; old `version` → `409 stale_write`, nothing stored; no `500`) | yes; M0 not made |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F5 | minor (still open) | Readability | `F/components/edit-project.spec.tsx:34` | Lint warning: `_project` is unused (TEST_FIRST file). | Fix at the next change of this test. |
| F8 | minor | Context | `context.md` | D-02-20 binds AC-3/AC-5 but is not quoted in the packet (it postdates context v1). The build follows it: verified against `decisions.md` § D-02-20. Not a `context_gap`, because the story was not built without it. | Next CONTEXT run of an epic-02 story quotes it (US-02-05-web is bound by it). |
| F9 | minor | Readability (DRY) | `F/components/project-table.tsx:24` | `editQuery` hard-codes `?from=list` / `&status=all`, while `edit-return-schema.ts` parses the same format in another file. The two sides can drift. | Optional: a `utils/edit-project-href.ts` next to `editReturnTarget`, tested with it. |
| F10 | minor | Tests | `app/api/projects/[id]/route.int-spec.ts:48-72` | Each run registers a user (`edit-int-<run>@example.com`) and leaves two Projects in the dev `app` database, via NestJS HTTP only (AGENTS.md §3.4 kept). The cases share `version` in order. `test:int` now needs NestJS running. | For the human: accept the test level or ask for a cleanup path (see below). |
| F6 | info | Correctness | `lib/api/get-project.ts:11-16` | `ProjectSummary` keeps `version` out of the list (plan Impact). Justified. | None. |
| F11 | info | Manual | `tests.md` M0–M5 | No evidence. Automated tests cover the same ACs, so this is not blocking (stage-contract → Manual checks). | Before accepting, below. |

Re-checked on the delta, no finding:

- **Security.** The return target is one of two fixed paths built from `locale` and `id`. No query value becomes a path, so there is no open redirect. `PATCH` stays in `withSameOrigin`, with the body rebuilt from four keys. The adapter is `server-only`, `no-store`, 5 s timeout, logs nothing, and returns `{ id }` only.
- **Pattern §4.** The query is parsed by a Zod schema with `.catch(undefined)`. The gate reads `searchParams` inside `Suspense`, and the page does not await it (§6).
- **Pattern §8.** Each component makes one hook call, and the gate is a server component. Types are in `types.ts` (`EditReturnTarget`), and the util is pure.
- **Framework.** `page.md` (`searchParams` promise), `redirect.md` (`RedirectType.replace`), `use-router.md`, `staleTimes.md`, `preserving-ui-state.md` and `not-found.md` exist. None marks the used API deprecated.
- **Scope.** Web only, with no api, OpenAPI, `packages/api-client` or `next.config.ts` change.

## Promote

- **P1** → `apps/web/docs/patterns/07-bff-errors.md`, a new bullet after "Forms:" (ADR-012 Consequences requires it with this story):
  > - A `409 stale_write` on an edit never retries. The hook invalidates the feature prefix and re-reads: `router.refresh()` in a transition for a gate read, the query for a TanStack read. Save stays locked until the re-read ends. The form is keyed by the resource `version`, so it remounts with the reloaded values and focuses its first field. The conflict `Banner` lives above the key and clears at the next submit. If the re-read returns the same `version`, show `errors.unexpected` and keep the input. A timeout or `5xx` keeps the input and its `version` and does not re-read (ADR-016 §6). (US-02-04-web)
- **P2** → `apps/web/docs/patterns/10a-form-primitives.md`, appended to the Activity paragraph:
  > An edit form bound to a resource `version` resets on **every** hide, with no "succeeded" guard. An outcome that resolves while hidden is dropped, and the invalidation still runs. (US-02-04-web)
- **P3** → `apps/web/docs/patterns/09-styles.md`, replacing the Banner sentence of the US-02-03-web line:
  > A lasting notice uses `Banner` (`components/ui/banner.tsx`): `tone="info"` (default, `role="status"`) or `tone="warning"` (`role="alert"`, `TriangleAlert`, e.g. a conflict). (US-02-03-web, US-02-04-web)
- **P4** → `apps/web/docs/patterns/04-url-filters.md`, a new last bullet (later edit pages, e.g. Goals, return the same way):
  > - A page that must return to where it was opened (an edit page) gets its origin as a query (`from=list` plus the list filter), parsed by a Zod schema with `.catch(undefined)` into one of a few fixed destinations. Unknown or tampered values fall back to the default page, and no query value becomes a path. (US-02-04-web, D-02-20)

## For the human

**Before accepting.** Make these checks of `tests.md`; none has evidence yet.

1. **M0 (AC-7).** Restart `pnpm dev` if it predates this source. The dev server running now was started 19:07Z and already answers a cookieless `PATCH` with `401`, not `500`. Rename a Project through the page. Expect it to save, with no 500 and the new name shown.
2. **M5 (AC-3).** Choose Edit on a list row with the All filter, then Save. Expect the All list and the "Changes saved" toast. Repeat with Cancel and with the back link ("Projects"). Then repeat from Details: you land on Details, and the back link names the Project.
3. **M1 + M3 (AC-4).** Open Edit in two tabs. Save a rename in tab A. In tab B, change the Description and Save. Expect the warning banner, the reloaded values, focus in Name, Save busy until the reload, and nothing overwritten on Details. Do it once from a list row: the return target is kept.
4. **M2 (AC-5).** Open Edit from a list row and archive the Project elsewhere (no archive UI yet, US-02-05). Save. Expect Details (Archived) and the warning toast. Skip this if you cannot archive yet: the mocked tests cover it.
5. **M4 (AC-1, NFR-006).** At 360 px, check the Projects list (Active row Edit icon visible) and the edit page: no horizontal scroll.

**Decide:**

- AC-7 brings a new test level: a web `*.int-spec.ts` against a running NestJS, which writes to the dev `app` database through HTTP (F10). Spec Open points leaves its promotion to you. If kept, add it to `12-tests.md`.
- D-02-20 also binds US-02-05-web and the epic review (F8).

**Look at:**

- `F/hooks/use-edit-project.ts`, the same-version edge effect.
- `F/hooks/use-edit-project-form.ts:71-79`, the unguarded hide-reset. This is a deliberate difference from Create (P2).

**Residual risk:**

- Browser Back may restore older props. A save from them takes the AC-4 path, so nothing is overwritten.
- Repeated `test:int` runs may hit the register rate limit of the local NestJS.
