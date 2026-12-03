---
artifact_type: test_report
story: US-03-06-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-03T19:25:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-03/US-03-06-web/story.md, version: 2 }
  - { path: docs/stories/epic-03/US-03-06-web/spec.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-web/plan.md, version: 1 }
  - { path: docs/stories/epic-03/US-03-06-api/spec.md, version: 1 }
---

# US-03-06-web — Tests

Paths under `apps/web/src/`; `F/` = `features/goals/`. New twins of the `projects` specs were adapted, then checked once against a throwaway real implementation (all unit tests and the route int tests were green), which was reverted to the stubs below before the red run.

## Tests

| AC | Test file | Test name (subject) | Level |
| --- | --- | --- | --- |
| 1 | `F/utils/goal-view-state.spec.ts` | `isGoalEditable`: 7 cases | unit |
| 1 | `F/utils/edit-goal-href.spec.ts` | defaults, each filter, keys as `goalListHref` | unit |
| 1 | `F/components/goal-edit-link.spec.tsx` | outline link, href per locale, no origin | component |
| 1 | `F/components/goal-details.spec.tsx` | Edit for Active/Completed; none for archived, project archived, both; old "two links" test now three | component |
| 1 | `F/components/goal-table.spec.tsx` | ghost icon Edit per editable row, filtered href, not hidden, none on archived/archived project, Tab order; `filters` prop | component |
| 1 | `F/components/goal-list-gate.spec.tsx` | filters reach the table | component |
| 1 | `F/components/goal-project-text.spec.tsx` | group named Project, hint described, wraps, no control | component |
| 1, 2 | `F/components/goal-fields.spec.tsx` | `project` prop: `text` (no select, Progress, projectId), `select` unchanged, DOM and registration order; existing cases move to the new prop | component |
| 1, 2, 4, 5 | `F/components/edit-goal-form.spec.tsx` | filled fields, Project text, no Progress, Tab order, partly typed Deadline, Enter / Ctrl+Cmd+Enter, Cancel, Activity, Unsaved Changes dialog, archived toasts | component |
| 2 | `F/schemas/update-goal-schema.spec.ts` | the three shared vector sets for form and request schema; unknown keys stripped; absent/null; `""` deadline; version bounds | unit |
| 2 | `F/utils/goal-resolver.spec.ts` | `goalResolver(schema, readDeadline)` for Create and Edit schemas, `badInput` | unit |
| 2 | `F/utils/parse-update-goal-body.spec.ts` | valid, unknown path, bad version, field errors | unit |
| 2-4 | `F/utils/to-update-goal-outcome.spec.ts` | validation, name taken, stale, archived + cause, unknown | unit |
| 2 | `F/utils/edit-goal-return-target.spec.ts`, `F/schemas/edit-goal-return-schema.spec.ts` | list + filters, junk, array, other `from` | unit |
| 2-4 | `F/requests/patch-update-goal.spec.ts` | 200, codes, 401, never rejects | unit |
| 2-4 | `lib/api/update-goal.spec.ts` | 200 `{ id }`, expected codes, name taken, malformed, timeout, one call, no log | unit |
| 3 | `lib/api/get-goal.spec.ts`, `lib/api/list-goals.spec.ts` | `version` carried; missing, 0, fraction, string → unexpected | unit |
| 2-4 | `app/api/goals/[id]/route.spec.ts` | origin, five keys, 400, 200 `{ id }`, 409 codes, session, privacy | route |
| 2-4 | `app/api/goals/[id]/route.int-spec.ts` | seeded session, stubbed `fetch`: Bearer, 400, name taken, stale, 401 ends the session (row gone, cookie cleared), archived 409s keep it, no token in answers | integration |
| 2-5 | `F/hooks/use-edit-goal-form.spec.tsx` | submit, Deadline, errors, toast for 500/403/404/timeout with values kept and one call, archived by cause, stale, guard wiring | hook |
| 3 | `hooks/use-stale-edit.spec.tsx` | moved from `use-edit-project.spec.tsx`, same cases | hook |
| 3-5 | `F/components/edit-goal.spec.tsx` | banner, remount by version, Save locked until the re-read ends, same-version re-read, Back during re-read, D-02-25 dialog cases | component |
| 4, 6 | `F/components/edit-goal-gate.spec.tsx` | non-editable → `redirect(Details, replace)`; load error; not found / forbidden / session propagate; return target | component |
| 6 | `F/components/edit-goal-fallback.spec.tsx`, `app/[locale]/(protected)/goals/[id]/edit/page.spec.tsx`, `features/i18n/messages/edit-goal-strings.spec.ts` | skeleton, non-async page + Suspense + title, new `en`/`uk` keys | component |
| 2, 5, 6 | manual (below) | partly typed Deadline, Enter keys, 320 px | manual |

### Manual check (not met)

| Check | Steps | Evidence | Status |
| --- | --- | --- | --- |
| M1 | In a real browser on `/goals/[id]/edit`: (1) on a Goal with no Deadline type only a day in the date field, Save: `calendar_date` under Deadline, nothing sent, and leaving by the back link asks nothing; (2) Enter in Name/Priority/Description/Deadline and Ctrl/Cmd+Enter submit; (3) 320 px: no horizontal scroll on the form and on the Goals List row actions | Screenshots at 320 px and of the error, short notes | not met |

## Stubs

Throw `not implemented` (IMPLEMENTATION fills them): `lib/api/update-goal.ts`, `app/api/goals/[id]/route.ts`, `app/[locale]/(protected)/goals/[id]/edit/page.tsx`, `hooks/use-stale-edit.ts`, and under `F/`: `requests/patch-update-goal.ts`, `hooks/use-edit-goal-form.ts`, `utils/{edit-goal-return-target,edit-goal-href,parse-update-goal-body,to-update-goal-outcome}.ts`, `components/{goal-project-text,goal-edit-link,edit-goal-fallback,edit-goal-gate,edit-goal,edit-goal-form}.tsx`.
Shape-only schemas whose parsing throws: `schemas/update-goal-schema.ts`, `schemas/edit-goal-return-schema.ts`.
Edited existing: `constants.ts` (`UPDATE_GOAL_FIELDS`, `GOAL_VERSION_MAX` are final), `types.ts` (final), `index.ts` (exports of the two stubs), `utils/goal-view-state.ts` (`isGoalEditable` throws), `utils/goal-resolver.ts` (`goalResolver` throws; `createGoalResolver` kept until the rename).

Left for IMPLEMENTATION (plan "Impact"): `Goal.version` in `get-goal.ts`/`list-goals.ts`; `GoalFields`, `GoalTable`, `GoalDetails`, `GoalListGate` changes; i18n keys; `server.ts` export; `useStaleEdit` move (delete `features/projects/hooks/use-edit-project.ts` and its spec, import in `edit-project.tsx`); `version` in the fixtures of `require-goal(s)`, `require-has-any-goal`, `goal-progress`, `goal-banner` specs (typecheck only). Until then typecheck of the new specs fails.

## Red run

`pnpm --filter @archipelago/web test`: exit 1, 618 failed / 6069 (27 files); the rest are the unchanged baseline. Failing files, reason:

- Stub throws `not implemented`: `update-goal`, `update-goal-schema`, `edit-goal-return-schema`, `patch-update-goal`, `use-edit-goal-form`, `use-stale-edit`, `edit-goal`, `edit-goal-form`, `edit-goal-fallback`, `goal-edit-link`, `goal-project-text`, `edit-goal-href`, `edit-goal-return-target`, `goal-resolver`, `parse-update-goal-body`, `to-update-goal-outcome`, `edit-goal-gate`, `route.spec`, `page.spec`; `goal-view-state` (7 `isGoalEditable`).
- `get-goal` (12), `list-goals` (6): `version` not carried or not validated.
- `goal-fields` (all, 19+): reads `projects`; the new `project` prop is missing.
- `goal-table` (9), `goal-details` (4), `goal-list-gate` (3): no Edit link, no `filters` prop.
- `edit-goal-strings`: new keys missing.

`pnpm --filter @archipelago/web test:int`: exit 1, 15 failed in `route.int-spec.ts` (stub throws); 12 other files pass (260 tests).

## Green on entry

Not a re-entry.

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `features/goals/components/goal-details.spec.tsx` | `fa63797651e8c580f8eabdb06667878f7c9b5854941de7c2c209851adf0651b9` |
| `features/goals/components/goal-fields.spec.tsx` | `5cfe7399a354ec1485c661af9f63cd05f3c5ae812ec57f7d539e0d2df1276403` |
| `features/goals/components/goal-list-gate.spec.tsx` | `254b0697ae039f76d83bd7fddab1aa441106f9826191b47f76e78da5c78295f3` |
| `features/goals/components/goal-table.spec.tsx` | `32366d26267b6118d36a581e92211f559867645a491d5c1bc91ace2fdc5a2964` |
| `features/goals/utils/goal-resolver.spec.ts` | `1ecaaa22070557206b5d82451c086dde114c95db2fc03f0897934f943fe12dff` |
| `features/goals/utils/goal-view-state.spec.ts` | `56dd39b48499f76db40b811fccce6749e01445001125e4eb3155789d7fa6d2e3` |
| `lib/api/get-goal.spec.ts` | `51b670fbab20d12f108c1adf11ccbe503c3cbb22228844d4e651fbad0d019c9c` |
| `lib/api/list-goals.spec.ts` | `1cd52c41cc1ac9dd47fb65ae4c75dca6f8a95fbb3cef94aa0ab948e538ec736b` |
| `app/[locale]/(protected)/goals/[id]/edit/page.spec.tsx` | `229d93fd9a76681a24fbe2193ee5b943bfc6596cc8021ab906aa731938f2a309` |
| `app/api/goals/[id]/route.int-spec.ts` | `5129e588a002b7e505f4b239a078ed19391f5dd9361bfababb109886ba59622d` |
| `app/api/goals/[id]/route.spec.ts` | `182aec43987141ab689326f97060f7d0650ff6754d6672daadb8188628508099` |
| `features/goals/components/edit-goal-fallback.spec.tsx` | `402a618b1e0b6ff25f568c0248eacb6d35c0cd4fb4dce15b9de62ef028ef7b83` |
| `features/goals/components/edit-goal-form.spec.tsx` | `6b7e7045b02bb1687666a836504a62018e550bf16b91d73759042dfe5cd25456` |
| `features/goals/components/edit-goal-gate.spec.tsx` | `4421fede19943a5719071c296a0961d761b8401f6d595b4dc748db8fb43e8c4e` |
| `features/goals/components/edit-goal.spec.tsx` | `c008c25f9717bd02621b169011b86c642a9735c6355408dfa3efd03411808bb9` |
| `features/goals/components/goal-edit-link.spec.tsx` | `9d9fc0a5e990cfa51a4f067c1947cf507b52ef91f0b99f5c46617e1d680d68bf` |
| `features/goals/components/goal-project-text.spec.tsx` | `ac20d490598748da8615f0394f9d37a01840146bcd96f0736b0bfb512d131f80` |
| `features/goals/hooks/use-edit-goal-form.spec.tsx` | `a6a0e8682a6569ea43b56625b4f9b39d0af7e9da94594129748268cff8b6107c` |
| `features/goals/requests/patch-update-goal.spec.ts` | `c5cdb05bb3221ab8b0bd7203e90106d61fc0d56c22621f21c739da942aaf4723` |
| `features/goals/schemas/edit-goal-return-schema.spec.ts` | `f2e3f78041e53e56e7b614c641bcc40ef03de7af3ed11f4969e4a33bde7c78cb` |
| `features/goals/schemas/update-goal-schema.spec.ts` | `3bcb89d907246c75bbeade0881fd361c20b85259da2457dc89d11942a2b0d80f` |
| `features/goals/utils/edit-goal-href.spec.ts` | `1259dcd07f70efc9b92ef79543a2212f7e7a4ccd37bcadb972bef660d2e85fbb` |
| `features/goals/utils/edit-goal-return-target.spec.ts` | `ea1e133b81aa345789ab781c57aa49d37e0a8aa231d21c881f9081586645d2f3` |
| `features/goals/utils/parse-update-goal-body.spec.ts` | `36655d7cf6ff2ad5b2a231ee80fef2baeedd032a229a1101f5ae3b6571944cd9` |
| `features/goals/utils/to-update-goal-outcome.spec.ts` | `e1be415e3035ad8ff9944915246a07bc0547391ec1f7721a5ca41a59ba629630` |
| `features/i18n/messages/edit-goal-strings.spec.ts` | `b1c3f2212dbfae167b7d7e014d37554df4cac2a2ddafafed000989c1ea59cffa` |
| `hooks/use-stale-edit.spec.tsx` | `c4e7a9e9c34facb5de39f7e4fbcd4f43f0160470075131ffa95d3090c4a35098` |
| `lib/api/update-goal.spec.ts` | `e6892e30241066f071d616ee035851fb94eec42af61538a5455772e19a16c980` |
