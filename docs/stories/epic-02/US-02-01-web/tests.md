---
artifact_type: test_report
story: US-02-01-web
layer: web
version: 6
status: APPROVED
updated_at: 2026-11-26T17:15:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-web/plan.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-11-26T16:51:31Z, from: IMPLEMENTATION, key: test_gap }
  - { at: 2026-11-26T16:56:01Z, from: REVIEW, key: stale_input }
  - { at: 2026-11-26T17:08:00Z, from: HUMAN_ACCEPTANCE, comment: 'H2 (spec v4, plan v4): one column, no illustration, .card, max-w-3xl, numeric counter, M1 rewritten' }
---

# US-02-01-web — Test report

Paths under `apps/web/src/`. Test names carry their AC tag. Spec/plan v3 (acceptance comment H1: illustration, 2fr/3fr, `max-w-6xl`) arrived after an implementation: production code exists, so only the v3 rows are new; the others are unchanged and green.

## Tests

- AC 1: `features/projects/components/create-project-form.spec.tsx` — empty start, 3 radios none checked, counter, Cancel href en/uk; **v6 new (H2, C2): form holds no `.card`** (component)
- AC 1: `features/projects/components/priority-field.spec.tsx` — fieldset + legend, `*` hidden, radios by label+hint en/uk, arrows, error `aria-describedby`/`aria-invalid`; **v2: prop `registration={register('priority')}` (B3)** (component)
- AC 1, 2: `features/projects/components/project-fields.spec.tsx` — counter `aria-describedby`, not live, destructive only over limit, errors under fields; **v6 new (H2): counter `numeric text-right text-xs`** (component)
- AC 1: `features/projects/components/create-project-illustration.spec.tsx` — **withdrawn by H2 (plan 25)**: left on disk for IMPLEMENTATION to delete with its component; no hash, not part of the contract (component)
- AC 1: `features/projects/utils/description-length.spec.ts` (unit)
- AC 1, 2: `components/ui/textarea.spec.tsx` — role, ref/props, classes, top-pad, disabled; **v2: wears every `fieldSurface` class (B2)** (component)
- AC 1: `components/ui/input.spec.tsx` — existing cases; **v2 new: every `fieldSurface` class + `h-10` (B2)** (component)
- AC 1, 2: `styles/theme.spec.ts` — six contrast rows (unit)
- AC 2: `features/projects/utils/normalize-name.spec.ts` (unit)
- AC 2, 6: `features/projects/schemas/create-project-schema.spec.ts` — `storedNameVectors`, `descriptionVectors`, codes, request schema (unit, ADR-004)
- AC 2-5: `features/projects/hooks/use-create-project-form.spec.tsx` (hook)
- AC 2-5: `features/projects/components/create-project-form.spec.tsx` — empty/3-error submit, Enter, "Creating…", 409, toast; **v2 new focus cases (B3): Name valid + Priority + Description failing → first radio; Description only → Description; all three → Name** (component)
- AC 3-5: `features/projects/requests/post-create-project.spec.ts` (unit, fetch mock)
- AC 4, 5: `features/projects/utils/to-create-project-outcome.spec.ts` (unit)
- AC 6: `features/projects/utils/parse-create-project-body.spec.ts` (unit)
- AC 6: `lib/api/create-project.spec.ts` — adapter; unchanged: B1 changes only its parameter type (`CreateProjectRequestDto`), which a runtime test cannot see; the boundary grep in plan Checks guards it (unit)
- AC 4-6: `app/api/projects/route.spec.ts` (route handler)
- AC 6: `features/server-entries.spec.ts` (existing)
- AC 7: `lib/utils/{next-macrotask,bff-error-code,internal-return-path,session-expired-path}.spec.ts`, `hooks/use-error-toast.spec.ts`, `hooks/use-session-ended-redirect.spec.tsx`, `features/i18n/utils/error-text.spec.ts`; existing auth specs (regression)
- AC 1-5: existing `features/i18n/utils/messages.spec.ts` (parity)
- AC 1, 2 (manual): **M1** (`not met`), below. The page layout (`max-w-3xl`, page-owned `.card`, `gap-6`, bordered actions) has no jsdom test (no breakpoints, no matrix row); M1 covers it.

**M1 (not met)**, NFR-006, H2 (spec M1 verbatim): open `/en/projects/create` and `/uk/projects/create` in a real browser.

- 360, 768, 1024, 1440 px: one column (heading block above the card), no illustration, Priority cards and buttons stacked below `sm`.
- 360 px, Default and Validation (Name `A`, no Priority, 1001-char Description, submit): no horizontal scroll; `document.documentElement.scrollWidth <= innerWidth` is `true`.
- 1024 and 1440 px: the card is at most 48rem wide and centred.
- Evidence: a screenshot per width and state.

## Stubs

None new. The v4 illustration stub (`create-project-illustration.tsx`) is now implemented code, withdrawn by H2: IMPLEMENTATION deletes it, its spec and its `index.ts` export (plan 25, 27).

## Red run

Re-entry after IMPLEMENTATION (spec/plan v4, H2): production code exists, no row is red.

`pnpm exec vitest run src/features/projects src/components/ui src/styles src/hooks src/lib src/app/api/projects src/features/i18n` in `apps/web`: exit 0, 71 files, 1111 tests passed. `eslint` on the two edited specs: exit 0.

## Green on entry

- `project-fields.spec` "right-aligns the counter with tabular numerals (AC-1, H2)": passes, the counter already wears `numeric text-right text-xs`.
- `create-project-form.spec` "owns no card surface (AC-1, C2, H2)": passes, the form already renders no `.card`.
- All other specs pass on entry; H2 changes no string, schema, hook, request or BFF row.
- Not automated, still red by inspection: page layout (`page.tsx` has `max-w-6xl` grid and the illustration; plan 30), form `gap-5` and actions without `border-t` (plan 26); guarded by M1 and the plan Checks grep `illustration` in `features/projects`.

## Feedback addressed

- **H2**: tests deliberately added only for the rows the matrix gained (form holds no `.card`, counter classes); the illustration spec is withdrawn, not edited. Other hashes unchanged.

## Test file hashes

- `src/app/api/projects/route.spec.ts` 3194d47fca40f44d11fc23155ab1c6d7a3728fb7c3df0daa702accf9c15a655f
- `src/components/ui/input.spec.tsx` 6f624eee1d777f373e2c78089f64fd27c60011a1d507afde1543c9639ca334f6
- `src/components/ui/textarea.spec.tsx` e743e06c43d4604075e66c7378b8f228ddf8a9a9e79407f6ff9107adf1725ec5
- `src/features/i18n/utils/error-text.spec.ts` 104d7bb843bff05d823bc3c7c41122eb1c8698b724c30498627694d723c3c98e
- `src/features/projects/components/create-project-form.spec.tsx` a87c3a84139941555f9a6bfd32c881d5bd8f002b3f29fba5899ee66595892a38
- `src/features/projects/components/priority-field.spec.tsx` c8d1b827bb3e5fa75360a936867fc5fbe81ba1fb9549d948b8f1fa161b8262e7
- `src/features/projects/components/project-fields.spec.tsx` 129674f65bf99a8aa7e454e23308b620a37c7b10021c3a638226021f5016930a
- `src/features/projects/hooks/use-create-project-form.spec.tsx` e4a3cf104b30fcc75cfb5bc19eb4c4eaceb41743a5faf1770c06f8180488f8d0
- `src/features/projects/requests/post-create-project.spec.ts` bf20f84dd9de7f1ea2a22560aa00e37a6573b46805db0905698e449dead3a3eb
- `src/features/projects/schemas/create-project-schema.spec.ts` 5cb1d0b7cb0eef3419491e003f3be546df44425b9d4a06da469ea6801921e5cd
- `src/features/projects/utils/description-length.spec.ts` 2ce69b78c46ba61008613db971671b26f005e7e361ec606853c27ca624fa3e2d
- `src/features/projects/utils/normalize-name.spec.ts` 9dd54ad340a36566ddb5418214c4027cc487bb5d1c9fa1b91ca104d4b49419d0
- `src/features/projects/utils/parse-create-project-body.spec.ts` 500095753603365b49675e9d5b3ef011c2e5344b70547b10ddeafca8c11b5a1b
- `src/features/projects/utils/to-create-project-outcome.spec.ts` cef2f496e5abbc1b20178cc0ea786e4b91243562d69b6a6c26199a31ef1d2bd2
- `src/hooks/use-error-toast.spec.ts` 124336209e0009cfc8d9f85959415388768c4196126af2aa58a6169c3a7cf624
- `src/hooks/use-session-ended-redirect.spec.tsx` 24f4763a5b1fe2869ac5f095c5204efa1c7f8f8112eada2e8e7dbd954ab06533
- `src/lib/api/create-project.spec.ts` 887b00ad780b6783d5fcc38413521ac13d3c75df6565abe7c53b7f4ccdff5208
- `src/lib/utils/bff-error-code.spec.ts` 2776b69a7a06c5f548558b7dab575cf104a570d13e2fee0670875f8ea8811d2c
- `src/lib/utils/internal-return-path.spec.ts` 7c35eb34efe800c8cb3555fcd0ae9443166cdf63153e313bb6b713473474bc7a
- `src/lib/utils/next-macrotask.spec.ts` 53b5bbd8e4e10e4a3b4169adef4692e9d0ebf6201fd45242b975baa474a8b693
- `src/lib/utils/session-expired-path.spec.ts` bdad99b83aed4ac13a9c0370f59b106b737d897f3d8156bb5386314819b71ff9
- `src/styles/theme.spec.ts` 2009e54495df98c9a0ba1f7f998d100a83e1a5675d84639ae34549837cce16be
