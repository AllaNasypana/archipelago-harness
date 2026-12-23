# 7. HTTP pipeline and errors

Settled in US-01-01-api. Code: `src/configure-app.ts`,
`src/common/{api-error,api-exception.filter,validation-pipe}.ts`.

- `configureApp(app)` applies the `/api/v1` prefix, the global `ValidationPipe` and the global
  `ApiExceptionFilter`. `main.ts` and every e2e app (`test/support/e2e-app.ts`) call it, so tests
  run the production pipeline.
- Every non-2xx body is `ApiError = { code, fieldErrors? }`, with no `message`, stack or English
  text. A module maps its domain errors to `ApiErrorException(status, code)` in
  `presentation/`, and the filter knows no module.
- Framework and HTTP-stack 4xx keep their status: `400 validation_failed`,
  `404 route_not_found`, `413 payload_too_large`, `415 unsupported_media_type`, any other 4xx
  `request_rejected`. Everything else is `500 internal_error`, logged once with `describeError`.
  4xx are not logged.
- `createValidationPipe()` sets every option explicitly: `whitelist`, `forbidNonWhitelisted`,
  `forbidUnknownValues`, `transform`, `enableImplicitConversion: false`,
  `stopAtFirstError: false`, `validationError: { target: false, value: false }`. `fieldErrors`
  maps a dot-path property to snake_case constraint codes. A body that is not a JSON object is
  `400 validation_failed` without `fieldErrors`.
- A length bound counts UTF-16 units (`string.length`) with `MinUtf16Length` / `MaxUtf16Length` from `src/common/utf16-length.ts` (codes `min_length` / `max_length`; a non-string fails). `class-validator`'s `@MinLength` / `@MaxLength` count code points and are not used for bounds mirrored in Zod (US-01-03-api).
- A query DTO converts explicitly (`enableImplicitConversion: false`). An integer parameter uses `@Transform(digitsToNumber)` (`src/common/digits-to-number.ts`), which turns only `/^\d+$/` strings into a `Number`, so `2.5`, `0x10`, `1e1` and the empty string fail `is_int`. A repeated key arrives as an array and fails the same rule. Unknown keys answer `whitelist_validation` (US-02-02-api).
- A query parameter holding an ordered list of IDs is a repeated key (`?goalId=a&goalId=b`): one property `string[]` with `@Transform` turning a lone string (Express 5 `simple` parser) into a one-item array, then `@IsArray`, `@ArrayMinSize`/`@ArrayMaxSize`, `@ArrayUnique` and `@IsUUID(undefined, { each: true })`; a missing key fails `is_array`. `@ApiProperty` cannot take `explode`; leave it absent (OAS default `true`) (US-06-05-api).
- A calendar-date field (`YYYY-MM-DD`, Gregorian, years 0001–9999) uses `IsCalendarDate({ max? })` from `src/common/calendar-date.validator.ts` (code `calendar_date`; `max` is an inclusive `YYYY-MM-DD` bound reported under the same code). It is never rebuilt per module (D-03-16, US-04-02-api).
- A week path or query parameter (a Monday) uses `IsMonday({ max: LAST_WEEK_START })` from `weeks/contracts` with `IsCalendarDate({ max: LAST_WEEK_START })`; never rebuilt or imported from another module's `presentation/` (ADR-014, US-06-11-api).
- The OpenAPI document comes from the decorators. `pnpm --filter @archipelago/api openapi:generate`
  writes `packages/api-client/openapi.json` and regenerates `src/generated` (types only, never
  edited by hand). `test/openapi.e2e-spec.ts` fails on drift. A contract change commits both.
- A nullable nested object in a response DTO is `@ApiProperty({ type: () => XDto, nullable: true })`, which emits `allOf: [{ $ref }]` beside `nullable: true` (a bare `$ref` would drop the flag under OAS 3.0); `openapi.e2e-spec.ts` asserts the emitted form (US-06-03-api).
- A nullable enum in a response DTO is `@ApiProperty({ type: String, enum: [...VALUES, null], nullable: true })`: the client generator adds `null` to the type only when the enum list holds it; `openapi.e2e-spec.ts` asserts the emitted enum (US-07-01-api).
- A response header that belongs to an error (e.g. `Retry-After` on `429`) is passed as the optional 4th argument of `ApiErrorException(status, code, fieldErrors?, headers?)`; the filter sets it before the body.
