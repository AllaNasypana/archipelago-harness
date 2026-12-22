# ADR-020 — Locale-aware dates, numbers and plurals in the web app

- **Status:** Accepted (2026-11-28, project owner) — the direction (built-in `Intl`, no new
  dependency, message keys unchanged) was chosen by the owner; the details marked _(detail)_ were
  added while writing and can be vetoed
- **Deciders:** project owner
- **Related:** AGENTS.md §1, §5; `apps/web/docs/patterns/10-localization.md`; BRD BR-032, FR-009,
  FR-044; ADR-006 (wire formats, "`apps/web` formats instants for display"), ADR-014 (the web
  never computes a week or "today"), ADR-017 ("formats dates for display with the built-in
  `Intl` through the i18n layer"). First needed by EPIC-03 (Goal Deadline, FR-021)

## Context

The web app has hand-written message dictionaries (`messages/en.json`, `messages/uk.json`) and
`formatMessage(template, values)`, which only replaces `{name}` with `String(value)`. Nothing
formats a date or a number by locale, and Ukrainian texts avoid plural forms ("{seconds} с",
"Цілі: {count}"). That was enough for EPIC-01 and EPIC-02.

EPIC-03 shows a Goal Deadline; EPIC-04…08 show Contribution dates, week ranges, durations,
percentages and counts. Ukrainian has four plural categories (`one`, `few`, `many`, `other`), so
"3 goals" cannot stay a single string. ADR-006 and ADR-017 already say the web formats for
display with `Intl`, but not how: which locale tag, which timezone, where the code lives, how a
plural message is written. Without that each story would choose its own.

## Options

|       | Option                                                            | For                                                                               | Against                                                                                                                      |
| ----- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **A** | Built-in `Intl` behind a few functions of `features/i18n`         | No dependency; the dictionaries, their types and the parity test stay as they are | Plural messages need a small convention of our own; output depends on the ICU data of the runtime                            |
| **B** | `next-intl`                                                       | ICU message syntax, formatting and plural rules in one library                    | Replaces the dictionaries, the Provider and the locale routing delivered in EPIC-01 and EPIC-02; a migration with no feature |
| **C** | `intl-messageformat` (FormatJS) for messages, `Intl` for the rest | ICU plural syntax inside one string                                               | A dependency and a second message syntax for a need that `Intl.PluralRules` covers                                           |
| **D** | A date library with locales (`date-fns`) for dates only           | Familiar format strings                                                           | A dependency for dates only; numbers and plurals still need `Intl`; ADR-017 keeps its date library out of `apps/web`         |

## Decision

**Option A.**

- **One place.** `features/i18n` exports the formatting functions; components, hooks and route
  handlers never call `Intl.*`, `toLocaleString` or `toLocaleDateString` themselves. A spec scans
  `src/` for those calls outside `features/i18n`. _(detail)_ _(Noted: one exception,
  `features/auth/utils/browser-time-zone.ts`, time-zone detection — web-patterns §10.)_
- **Locale tags.** The route locale maps to a fixed BCP 47 tag: `en` → `en-US`, `uk` → `uk-UA`.
  The formatters always receive that tag, never the default locale of the runtime or the browser.
  _(detail: `en-US` matches the dates drawn in the mockups, "Nov 23, 2026")_
- **Calendar dates** (`YYYY-MM-DD`, ADR-006: a Deadline, a Contribution date, a week's Monday)
  are formatted as that day, with no timezone conversion: the string is parsed as a UTC date and
  formatted with `timeZone: 'UTC'`. They are never passed through `new Date(string)` in local
  time.
- **Instants** (ISO 8601 UTC: created, updated, a Progress Event) are formatted in an IANA
  timezone that comes from the server with the data — the timezone of the week or of the account
  (BR-018, FR-008) — never in the timezone of the browser or of the Node process. An instant
  without a timezone from the server is a contract gap, not a reason to guess. _(detail)_
- **Named styles, not free options.** The functions offer a closed set of styles, so the same
  kind of value looks the same on every page: a date (`medium`: "Nov 23, 2026" / "23 лист. 2026
  р."), a date range, a date with time, an integer, a percentage. A story that needs a new style
  adds it there with its `en` and `uk` expectation in the spec. _(detail)_
- **Numbers.** Integers and percentages go through `Intl.NumberFormat` with the locale tag. A
  duration ("2 h 30 min") is a message with two numbers, not a number format.
- **Plurals.** A message that depends on a count is an object under its usual key, with the CLDR
  categories as keys: `en` has `one` and `other`; `uk` has `one`, `few`, `many` and `other`.
  `formatPlural(locale, message, count)` _(argument order corrected 2026-12-21 to the delivered
  function, web-patterns §10)_ picks the category with `Intl.PluralRules` and fills
  `{count}` with the formatted number. The key structure and `formatMessage` stay; a plural
  message is the one place where `en` and `uk` differ in shape, and the parity test checks that
  each locale has exactly the categories its rules produce. _(detail)_
- **Existing strings stay.** Texts that avoid a plural on purpose ("Goals: {count}", "{seconds}
  с") are not rewritten by this ADR; a story changes one only when its copy changes.
- **Server and client.** A value is formatted where it is rendered. Because the locale tag and
  the timezone are always explicit, the server and the browser are given the same input; a
  Client Component that renders a date during hydration uses the same function. Where the two
  runtimes could still differ (the ICU data of an old browser), the value is formatted in a
  Server Component and passed down as text. _(detail)_
- **What the web still does not do.** It computes no week boundary, no "today" and no Overdue
  state: those come from the api (ADR-014). Formatting is display only.
- **Not covered now.** Relative time ("2 days ago"), lists, currencies and units have no use case
  yet. The first story that needs one adds it to `features/i18n` on the same rules, without a new
  ADR, unless it needs a dependency.

## Consequences

- AGENTS.md §5 and `10-localization.md` drop "not decided yet" and point here once this ADR is
  `Accepted`; the story that first implements it adds the rule to web-patterns §10.
- The first EPIC-03 web story that shows a Deadline adds the functions, their spec (fixed `en`
  and `uk` expectations; the output of `Intl` may contain no-break spaces, so the spec compares
  normalized whitespace) and the scan. It is a normal-risk web story.
- The expectations depend on the ICU data of the pinned Node version (`.nvmrc`). A Node upgrade
  that changes a formatted string fails the spec and is reviewed there, not found in production.
- The EPIC-03 mockups write their dates, counts and percentages in these styles, in both
  languages.
- Moving to a message library later (Option B or C) stays possible: the call sites use our
  functions, so only `features/i18n` and the dictionaries would change.
