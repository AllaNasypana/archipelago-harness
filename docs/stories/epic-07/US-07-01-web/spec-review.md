---
artifact_type: specification_review
story: US-07-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-23T12:16:34Z
produced_by: spec-reviewer
verdict: PASS
inputs:
  - { path: docs/stories/epic-07/US-07-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-web/context.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-07/US-07-01-web/spec.md, version: 2 }
  - { path: docs/stories/epic-07/US-07-01-api/spec.md, version: 2 }
---

# US-07-01-web — Specification review

## Verdict

PASS — the three blocking findings of version 1 are resolved in spec v2, and the changes broke nothing
next to them. Three non-blocking notes remain.

## Earlier blocking findings

| # | State | Evidence in spec v2 |
| --- | --- | --- |
| F1 | resolved | Tests, row "AC-1, AC-4, Accessibility: keyboard path": browser, Unverified account, the focus after each step from the banner link to Previous Week, with the page's own `h1` after Dismiss. The order agrees with the code: in `unverified-banner.tsx` the link stands before Dismiss, and in `AppShell` `main` follows the header and the sidebar |
| F2 | resolved | Row "AC-5: `PeriodBoundary`" now also asserts that the old content stays when a missing, an invalid and a `current` period replace one another |
| F3 | resolved | AC-5, Route and UI states say the same: skeleton pills on a first load until the URL is read, the real pills after a change of the period. Row "AC-5: frame first" names the pill fallback and the badge's `null` fallback |

## Findings

| # | Severity | Area | Spec location | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F4 | non-blocking | Context | `context.md` → Sources | `backlog.md` gives EPIC-01 ONB-AC-27 and UI-18 ("saved records only") also to this story; the packet quotes only D-01-02, which names ONB-AC-27. Nothing is lost: AD-AC-05 states the same rule and AC-2 cites it | None needed; optionally cite ONB-AC-27 beside AD-AC-05 in AC-2 |
| F5 | non-blocking | Tests | Open points → Deferred row | R14 named Try again as a browser check; the spec defers 320 px and the keyboard on the Load error to the epic's manual pass, because the read runs between two servers. The logic has component tests, so the contract allows it; the owner should know that no browser check covers this state | Accept, or ask for a way to make the read fail in a browser check |
| F6 | non-blocking | Tests | Route → "Why the banner is in the layout" | New note on unchanged text; version 1 did not raise it. The banner moves into a layout, while `verify-email/route.ts` still revalidates the `'page'`. That a later visit shows no banner after the email is verified rests on the `no-store` account read and on the observation in the separate app; `revalidatePath.md` says that `'page'` covers the page file and is silent on a layout read without a cache. An open Dashboard is covered by `useEmailVerifiedRefresh`. No Tests row covers the later visit | Optional: a browser or deferred manual row (open the Dashboard, verify the email, return by a link: no banner) |

## Checked

| Area | Result |
| --- | --- |
| Coverage | OK: AC-1…5 of the story (split into AC-1…7), C1…C4, D-07-06, D-07-07 and every Spec-checklist item are present |
| Testability | OK: F3 resolved |
| Tests | OK: F1 and F2 resolved; F5 and F6 are notes. The two existing tests named exist and assert what the rows say; the browser row covers what the banner spec cannot |
| Context | F4. Read again at the source for this version: BR-024, BR-025, BR-026, FR-034, FR-035, EPIC-07 §3, §5 and §11, ADR-021, D-01-02, D-01-31, D-07-06, D-07-07, README → EPIC-07; the quotes agree. The script comparison of every quote was made for version 1; `context.md` has not changed since |
| Faithfulness | OK: departures from the mockup (banner look, Try again `outline`, no range, no section skeletons) each rest on a decision or an R item; the skeleton pills of the first load, which mockup 01 draws real, rest on pattern 06 (`useSearchParams` inside `<Suspense>`) |
| Boundaries | OK: read in a server gate through `lib/api` (ADR-019), no week or share computed in the web (ADR-014), file roles of §8 |
| Security | OK: token server-side only, `no-store`, session codes go through `redirectIfSessionEnded`; no new cookie or mutation |
| Contract | OK: every field and code exists in US-07-01-api and in `DashboardResponseDto` of the generated client; no mirrored form field, so no vector set |
| Design (web) | OK: panels of mockups 01 and 05, corrections, all UI states, `en` and `uk` for every key |
| Ops | Not applicable |
| Conventions | OK: the keyed boundary stays in the feature; its difference from pattern 06 is listed for Promote |
| Size and quality | OK: one page, one read; the shared changes are small and each has a user here |
| Risk | OK: `normal`; one web feature, no session or contract change |

Not verified here: the observations in the separate Next.js app (kept content of an unkeyed
`<Suspense>`, the layout read again on each visit, skeletons without JavaScript). The installed docs
(`layout.md`, `template.md`, `redirect.md`) agree with the statements that cite them. The keyed
boundary has a component row; the browser rows check the page after a change of the period, not the
skeleton during it; the layout read again on a visit has no row (F6).
