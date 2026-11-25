# 2. Configuration and startup

- `ConfigModule.forRoot()` (`@nestjs/config`) in `AppModule` reads `apps/api/.env`.
- Database configuration is validated at startup and the app **fails fast**: `DATABASE_URL`
  missing or invalid, a user other than `app_user`, or a schema other than `app` aborts bootstrap
  (`parseDatabaseConfig`, `DatabaseConfigError`).
- An error message names the failed check only, never the URL, user password or other secret
  (AGENTS.md §7).
- `main.ts` enables shutdown hooks so Prisma disconnects on `SIGTERM` / `SIGINT`.
- The Prisma CLI config is `prisma.config.ts` (CLI default); the app does not read it.
- Application and workflow classes carry no NestJS decorators, so a `*.module.ts` wires each one
  with `provide(Type, [tokens])` (`src/common/provide.ts`): the tokens are listed in constructor
  order. A class whose last constructor argument is a part of the module's configuration uses a
  module-local variant (`provideWithConfig(Type, [tokens], (config) => config.part)` in
  `identity.module.ts`). A hand-written `useFactory` stays only where the factory does more than
  `new Type(...deps)` (parsing configuration, an adapter built from several settings); a port is
  bound to its adapter with `useClass`.

- Emailed links are built in `identity` from `WEB_BASE_URL` (an origin, `https` except `http://localhost`, parsed in `identity-config.ts`) with `new URL('/<locale>/<path>', webBaseUrl)` and `searchParams.set(...)`. The email module stays transport-only (US-01-06-api).
