---
artifact_type: test_report
story: US-00-11-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-28T11:10:11Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-11-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-11-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-11-web/plan.md, version: 1 }
---

## Tests

Paths under `apps/web/src/`.

| AC   | Test file                                                 | Test name                                                          | Level     |
| ---- | --------------------------------------------------------- | ------------------------------------------------------------------ | --------- |
| AC-1 | `features/projects/utils/require-project.spec.ts`         | calls forbidden(), not notFound(), for 403 forbidden               | unit      |
| AC-1 | same                                                      | checks the session before forbidden()                              | unit      |
| AC-1 | `components/layout/access-denied-page.spec.tsx`           | shows the 403 block with one way back to the Dashboard in en/uk    | component |
| AC-1 | `app/[locale]/(protected)/forbidden.spec.tsx`             | shows the access denied block inside .page-column                  | component |
| AC-2 | `access-denied-page.spec.tsx`, `forbidden.spec.tsx`       | shows no Project data, header, back link or button; no Project data | component |
| AC-3 | `require-project.spec.ts`                                 | calls notFound() for 404/400 (forbidden() not called); code, not status | unit |
| AC-3 | `features/projects/components/project-not-found.spec.tsx` | shows the h1, the h2 title and the text in en/uk (new sentence)    | component |
| AC-4 | `access-denied-page.spec.tsx`                             | sets the document title in en/uk; takes its strings from messages  | component |
| AC-4 | `features/i18n/utils/messages.spec.ts` (existing)         | en/uk parity: unchanged, passes once both files get the keys       | unit      |
| AC-5 | `access-denied-page.spec.tsx`                             | focuses the Dashboard link with Tab                                | component |
| AC-1 | M1 (manual)                                               | `next dev`, foreign Project on Details, Edit, after Archive/Restore refresh: block in shell, Projects active, no page header; note response status. Evidence: screenshot + status. Fail -> fallback (b) | manual: not met |
| AC-4 | M2 (manual)                                               | `document.title` on Details and Edit of a foreign ID, en and uk, is the Access denied title, not "Project · Archipelago". Evidence: console value | manual: not met |
| AC-5 | M3 (manual)                                               | 360 px: no horizontal scroll; Tab shows a visible focus ring on Go to Dashboard, Enter follows it. Evidence: two screenshots | manual: not met |

Existing `require-project.spec.ts` rows and mock were adapted (`forbidden` added to the
`next/navigation` mock; the `[403, 'forbidden']` row left the notFound table).

## Stubs

- `apps/web/src/components/layout/access-denied-page.tsx`: `AccessDeniedPage` throws `not implemented`.
- `apps/web/src/app/[locale]/(protected)/forbidden.tsx`: default `Forbidden` throws `not implemented`.

## Red run

`pnpm exec vitest run` on the 4 files: exit 1, 14 failed, 13 passed (existing, unchanged rows).

- access-denied-page.spec (7 tests, AC-1/2/4 title/5): stub throws `not implemented`.
- access-denied-page.spec "takes its strings from the en/uk messages": `accessDenied` namespace missing.
- forbidden.spec (2): stub throws `not implemented`.
- project-not-found.spec en/uk: new sentence missing.
- require-project.spec "calls forbidden()...": got `NEXT_NOT_FOUND`, `forbidden()` not called.
- "checks the session before forbidden()" passes on entry (session check already precedes the split); it guards ordering.

## Green on entry

None (not a re-entry). Passing by design: the session-ordering test above.

## Test file hashes

| Test file                                                     | SHA-256                                                          |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `apps/web/src/components/layout/access-denied-page.spec.tsx`  | 3cd13e3cc6c1143c9238e269c290e14893dda5900fc19003c68f176586cc570b |
| `apps/web/src/app/[locale]/(protected)/forbidden.spec.tsx`    | a4d76b1c12fa3249a4a25a096ea4ebf0f53a6d2d028b6b96cbbef418090bc239 |
| `apps/web/src/features/projects/utils/require-project.spec.ts` | d96d1d1921b18816fd7c1c162a59ea315a7618cea0fd895ef20409f2f2f9db0b |
| `apps/web/src/features/projects/components/project-not-found.spec.tsx` | ed2328e4a015ab1abb2ccf0b4b525b24fc5de3fc8e18e2303f284124b6ebabb9 |
