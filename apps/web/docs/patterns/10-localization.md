# 10. Localization

Settled in EPIC-01 (D-01-10, US-00-01-web). Code: `src/features/i18n`, imported through its
`index.ts`.

**Locale in the URL.** Every UI route lives under `app/[locale]/` (`/en/...`, `/uk/...`). Links,
redirects and `returnTo` keep the current prefix. BFF route handlers under `app/api` are not
localized.

| Situation                   | Behavior                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| URL without a locale prefix | `proxy.ts` redirects (307) to the same path under the `locale` cookie's locale, else `/en`; this runs before any session redirect (§2)                                                           |
| First visit                 | `en`; no browser-language detection (a per-account preference is EPIC-09)                                                                                                                        |
| Unknown `[locale]` segment  | `resolveLocale(params)` calls `notFound()`; the 404 is `app/global-not-found.tsx` (`experimental.globalNotFound`: `dynamicParams` is not available with `cacheComponents`), rendered in `en`     |
| EN / УКР toggle             | `LocaleToggle` → `useLocaleToggle`: the Server Function `setLocaleCookie` writes the cookie (1 year, `sameSite: lax`), then a client navigation swaps the prefix; typed form values are not kept |
| `<html lang>` and metadata  | From the route locale: `[locale]/layout.tsx` and `getLocaleMetadata`                                                                                                                             |

**Messages.** No i18n library: hand-written JSON dictionaries `messages/en.json` and
`messages/uk.json`, nested by namespace (`common`, `home`, `localeToggle`, `notFound`, …).

- `en` is the source of the type: `Messages = typeof en`; `uk` is `DeepPartial<Messages>` and
  falls back to `en` per key at runtime (`getMessages(locale)`).
- A strict parity test fails when a key exists in one file only, so the fallback never ships.
- A new UI string adds the key to **both** files in the same change, with real `uk` text.
- Server Components call `getMessages(locale)`; Client Components read `useI18n()` from the one
  i18n Provider in `[locale]/layout.tsx` (§5).
- API error codes map to `errors.<code>` keys (§7).
- Placeholders `{name}` are filled with `formatMessage(template, values)` from `@/features/i18n` (`String(value)`, no `Intl`). A text that depends on a count is a plural object under its usual key, with the CLDR categories as keys (`en` `one`/`other`; `uk` `one`/`few`/`many`/`other`), rendered with `formatPlural(locale, message, count)` (D-03-31; `{count}` via `formatInteger`). `getMessages` keeps `uk`'s extra categories. `messages.spec.ts` treats a plural object as one key and checks that each locale has exactly its categories, whose texts either all hold `{count}` or none does (a text filled with another placeholder, such as a joined list `{weeks}`, US-06-21-web). An older text that avoids a plural ("{seconds} с") changes only when its copy changes. (US-01-01-web, US-03-09-web)
- Locale-aware date, number and plural formatting follows
  [ADR-020](../../../../docs/adr/ADR-020-locale-aware-formatting.md): the built-in `Intl` behind
  functions of `features/i18n`, with the key structure kept. Dates and numbers are formatted with `formatCalendarDate(locale, 'YYYY-MM-DD')` (`medium`, read as UTC), a range with `formatCalendarRange(locale, from, to)` (`medium`, UTC); both return every whitespace as a plain space, because ICU versions differ and server text must match the browser's for hydration, and a new style rendered on the server does the same (US-04-06-web), `formatPercent(locale, 0-100)` and `formatInteger(locale, value)` from `@/features/i18n`; a share of recorded time with `formatShare(locale, 0-100)` (one decimal, plain spaces; a value above 0 and below 0.05 reads "<0.1%" / "<0,1%"; never adjusted to reach 100.0%, BR-026) (US-06-11-web); a signed difference of two percentages with `formatPercentagePoints(locale, value)` (one decimal, "+15.0 pp" / "+15,0 в. п.", U+2212 as the minus, plain spaces; a value that rounds to zero has no sign) (US-07-02-web); one of two whole percentages with `formatWholePercentagePoints(locale, value)` ("+15 pp" / "+15 в. п.", 0 → "0 pp") (US-08-03-web); a whole-minute duration with `formatDuration(locale, totalMinutes)` ("2 h 30 min" / "2 год 30 хв", a zero part left out, 0 → "0 min"; texts `common.duration.*`) (US-04-05-web); a list of items joined as a sentence with `formatList(locale, items)` (`Intl.ListFormat` conjunction, long, plain spaces: "A, B, and C" / "A, B і C") (US-06-21-web); `LOCALE_TAGS` maps `en` → `en-US`, `uk` → `uk-UA`. A new style is a new function there, with its `en` / `uk` expectation in its spec. `features/i18n/utils/intl-scan.spec.ts` fails on an `Intl.*` or `toLocale*String(` call in non-spec `src` files outside `features/i18n`; its one exception is `features/auth/utils/browser-time-zone.ts` (time-zone detection). (US-03-02-web)

**Proxy matcher.** `['/((?!api|_next|.*\\..*).*)']`: page routes only, no BFF, Next internals or
files with an extension.
