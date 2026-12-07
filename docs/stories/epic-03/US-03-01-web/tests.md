---
artifact_type: test_report
story: US-03-01-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-03T14:00:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-web/spec.md, version: 3 }
  - { path: docs/stories/epic-03/US-03-01-web/plan.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-01-api/spec.md, version: 3 }
feedback:
  - { at: 2026-12-03T13:47:25Z, from: IMPLEMENTATION, key: test_gap }
---

# US-03-01-web — Tests

Paths are under `apps/web/src/`. Vitest + Testing Library; only `fetch`, `next/navigation`, the error toast and `lib/api` seams are mocked. Fixtures use real UUIDs (the form's `z.uuid()` rejects `p-1`). Shared vectors are imported (`storedNameVectors`, `descriptionVectors`, `deadlineVectors`), never copied.

## Tests

| AC | Test file | Covers | Level |
|---|---|---|---|
| AC-1 | `features/goals/components/create-goal-form.spec.tsx` | empty start (en/uk), Project placeholder and API-order options, no Priority, counter, Progress 0%, Cancel href, Tab order, no `.card` | component |
| AC-1 | `features/goals/components/goal-fields.spec.tsx`, `components/ui/select.spec.tsx`, `description-field.spec.tsx`, `priority-field.spec.tsx` (moved) | field order and labels, date input `min-w-0 sm:max-w-56`, Progress not a form field, select surface/chevron, counter | component |
| AC-1, AC-6 | `app/[locale]/(protected)/goals/create/page.spec.tsx` | header props en/uk, header outside `Suspense`, fallback + gate, one `h1` and one back link with fallback and with load error, metadata, `notFound` | page |
| AC-2 | `features/goals/schemas/create-goal-schema.spec.ts` | form and request schema: name, description, deadline vectors, projectId UUID cases (v4, v7, uppercase; `""`, malformed, version 0, variant c), priority `is_in`, `""` deadline rejected only in the request schema, unknown keys stripped | unit |
| AC-2, AC-7 | `utils/is-calendar-date.spec.ts`, `deadline-value.spec.ts`, `goal-resolver.spec.ts` | all `deadlineVectors`, `badInput` → not ok, `calendar_date` merged with the Zod errors of the same submit | unit |
| AC-2 | `features/goals/hooks/use-create-goal-form.spec.tsx` | errors per field (en/uk), nothing sent, values kept, `badInput` stub, edit clears error, focus order | hook |
| AC-2 | `create-goal-form.spec.tsx` | the same through the DOM: first failing field takes focus (Name, Project, Priority, Description, Deadline), over-limit counter, Submit stays enabled | component |
| AC-3 | `use-create-goal-form.spec.tsx`, `create-goal-form.spec.tsx` | 201 → `router.replace` en/uk and no toast; `goal_name_taken` under Name, focus, no toast; 400 without fieldErrors, 403, 404, 409 `project_archived` (own text), 500, unreadable, network, timeout → Name focused **before** one toast, one request; session end redirect | hook, component |
| AC-3 | `requests/post-create-goal.spec.ts`, `utils/to-create-goal-outcome.spec.ts` | created / malformed 201, 401 via `redirectIfEnded`, each code → outcome, rejects never | unit |
| AC-4 | `create-goal-form.spec.tsx`, `use-create-goal-form.spec.tsx` | leave guard: link, logo, language toggle, Log out, browser Back ask; Stay/Discard; Cancel, unchanged, just-saved ask nothing; each field alone arms; `beforeunload`; Enter chain (Name → Project, select keeps Enter, Priority → Description, Description newline, Deadline → Submit); Ctrl/Cmd+Enter; double click and double Ctrl+Enter send one request | component, hook |
| AC-5 | `create-goal-form.spec.tsx`, `use-create-goal-form.spec.tsx` | `onCreated` once with `{ id, projectId, name }` after `leave()`, no `replace`; Activity hidden → shown resets after success, keeps a draft | component, hook |
| AC-6 | `create-goal-fallback.spec.tsx`, `create-goal-load-error.spec.tsx`, `create-goal-gate.spec.tsx`, `utils/require-active-projects.spec.ts` | busy card + `common.loading`, no `h1`/link; load error + Try again; gate list → form in the card, `null` → load error; `{ id, name }[]` in API order, `null`, redirect, one read per render | component, unit |
| AC-7 | `app/api/goals/route.spec.ts` | origin, five-key body, unknown keys never forwarded, `""` deadline → 400, `201 { id, projectId, name }`, 409 codes, session failures, no log or leak | route handler |
| AC-7 | `lib/api/create-goal.spec.ts`, `utils/parse-create-goal-body.spec.ts` | bearer, no store, timeout, no retry, 201 shape check, `fieldErrors.name` added to `goal_name_taken`, `project_archived`, 403/404/5xx → unexpected, no logs | unit |
| R2 | `lib/utils/normalize-name.spec.ts`, `description-length.spec.ts`, `form-fields.spec.ts` | moved specs unchanged except imports; `DESCRIPTION_MAX` is 1000 | unit |
| AC-6 | `features/i18n/utils/messages.spec.ts`, `intl-scan.spec.ts` | existing, green, not new: `en`/`uk` key parity (fails once a key is missing in one file) and no `Intl` outside i18n | unit |
| AC-1, 2, 4, 6 | manual (below) | D-03-19 partial date in three browsers, 320 px, URL entry | manual |

**Not asserted in jsdom:** the Project select's muted look while the placeholder shows (CSS only; step 6 of the manual check). Hook specs register no element for fields they do not attach; the hook must read the Deadline from a registered input and treat a missing one as `{ value: form value, badInput: false }`.

### Manual check — D-03-19 (status: not met)

Steps, in Chrome, Firefox and Safari on `/en/goals/create` (open by URL, R5): (1) type only a month in Deadline, submit: "Enter a complete date." under Deadline, no request in the Network tab; (2) clear it, fill valid fields, submit: Goal created with no Deadline; (3) with only a partial date and nothing else, click a sidebar link: no dialog (accepted limit, FR-050); (4) real Tab order Name, Project, Priority, Description, Deadline, Cancel, Submit; (5) 320 px: no horizontal scroll, date input inside the card; (6) Project select: placeholder in the muted colour, a chosen name in the foreground colour. Evidence: one screenshot per browser (step 1) and one at 320 px.

## Stubs

Filled by IMPLEMENTATION v1 (`implementation.md` → Changes); the old `projects` homes are deleted. No stub this round.

## Red run

v1 (before production code): `pnpm --filter @archipelago/web test` exit 1, 5043 tests, 637 failed (all new, 23 files; 0 existing failed), each from a `not implemented` stub or a `z.never()` / empty-constant stub; a throwaway correct implementation of the pure utils passed 347 of them. Round 3: only the 3 tests above changed (see Feedback addressed); the rest unchanged.

## Feedback addressed

Round after the spec named `.form-card` (spec v3, plan v2); applies the previous round's plan.

| Item | Result |
|---|---|
| gate spec expects literal `card`, `max-w-3xl` | Now asserts the exact token list `['card', 'form-card']` (no substring match) |
| fallback spec selects `.card` with `w-full`, `max-w-3xl` | Now `toHaveClass('form-card')` on the `.card` element |

Red, run alone: `vitest run create-goal-gate.spec.tsx create-goal-fallback.spec.tsx` exit 1, 3 of 11 fail: gate en and uk (`className` is `card w-full max-w-3xl p-6 sm:p-8`, not `card form-card`), fallback size test (no `form-card`). The other 8 are unchanged. `.form-card` in `styles/components.css` (plan 7a) is CSS, not asserted in jsdom; the build and manual step 5 cover it.

## Test file hashes

Re-recorded after round 3; `select`, `create-goal-form`, `goal-fields` specs carry IMPLEMENTATION's technical repairs (`implementation.md` → Test repairs).

| Test file | SHA-256 |
|---|---|
| `app/[locale]/(protected)/goals/create/page.spec.tsx` | `fdcc4333677f5181d268f677075263eeafec31e49e0bf7f71f13f28bf87641a7` |
| `app/api/goals/route.spec.ts` | `2ba8e92ada0b6bda68152d05e60a79e4b891efc12498ab4bb76e2ea13cb04110` |
| `components/ui/description-field.spec.tsx` | `d2f2764f0a46774edb893f1f4aa097c6754d449a0b5898ba1bcf53d6321ee6dd` |
| `components/ui/priority-field.spec.tsx` | `a7da5b74dfd0e0e4a3b2d980d20d568344667bce99e5be9b7d0102dd2152e9d4` |
| `components/ui/select.spec.tsx` | `8447411759716a3f7ef88c91223eec05a89b9f69cb2162cfe3823445defc73ae` |
| `features/goals/components/create-goal-fallback.spec.tsx` | `c9d72163a78d5e6991afb060cd9317b52150dcfc46194deb4e7926782e58f433` |
| `features/goals/components/create-goal-form.spec.tsx` | `dedfc750ccb849563cf3a1f20e5350492d79a2e67acf2a2f0d113ebe0412b271` |
| `features/goals/components/create-goal-gate.spec.tsx` | `d05fc033674e14c00e9919decf9a7f96a3f59d42651117fc3b3fd32d2fd871f5` |
| `features/goals/components/create-goal-load-error.spec.tsx` | `03679fda48d59262c533fb39b456ab62fb9661ba7961d3dd1bdf7b337265bd99` |
| `features/goals/components/goal-fields.spec.tsx` | `a434a915cae1d470690ce2787f1eb59ef56816d4f95b650d4ba1937be905272a` |
| `features/goals/hooks/use-create-goal-form.spec.tsx` | `5b9497c5e37b9f4a29dd591d96ddd0fff15b8706a84e111317f8fe7a278040ab` |
| `features/goals/requests/post-create-goal.spec.ts` | `0de6a7afe1e515f33b2c15d44b0498a44b6786a1e98cd205ae724df8b58e8d43` |
| `features/goals/schemas/create-goal-schema.spec.ts` | `600fc57b7a8854cf50dd9a2e4957a44a8f6a1986f42fa656a4bb6c5fed55be5b` |
| `features/goals/utils/deadline-value.spec.ts` | `39b980215758200123d139d2d137717146fd7291a0923fa0731be147d40578dc` |
| `features/goals/utils/goal-resolver.spec.ts` | `0414e33747ab4d191770752d4b67239313d49bf8b087bb156c3cc33599614553` |
| `features/goals/utils/is-calendar-date.spec.ts` | `a45d83c5c63d45d541cd568ccc613a856eb89f41e2229fcbc5a1b4d0e034b35b` |
| `features/goals/utils/parse-create-goal-body.spec.ts` | `465f4e431b9fb17924d972315b3e4dc36b4ffcd51bffa556741998213d275df0` |
| `features/goals/utils/require-active-projects.spec.ts` | `50e864ebc7b880f8ae9d6c0c4787256f6dff5b99f65f79f7621edae732b45d3b` |
| `features/goals/utils/to-create-goal-outcome.spec.ts` | `83f8c45aae767ccdd601b71d912196a56147e13d292ad8ebf69eb56fd71e4de3` |
| `lib/api/create-goal.spec.ts` | `dc6e5c1de53a02067344552d08aa5ea032dad57bfeeb31f51c1aecb9cc9cd055` |
| `lib/utils/description-length.spec.ts` | `36a3826ea7ed75dd3a01313990e93dde4ca95dd7746a9ab7dc424e33bff173c0` |
| `lib/utils/form-fields.spec.ts` | `dda4d6b864fba77de2540f9063c8f81c51b07ace5863efb5bfca10e097f6f1b9` |
| `lib/utils/normalize-name.spec.ts` | `9dd54ad340a36566ddb5418214c4027cc487bb5d1c9fa1b91ca104d4b49419d0` |
