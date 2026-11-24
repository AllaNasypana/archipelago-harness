import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { buildOpenApiDocument } from './openapi.js';

const OUTPUT = new URL(
  '../../../packages/api-client/openapi.json',
  import.meta.url,
);

const sortKeys = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value !== null && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
            .map(([key, child]) => [key, sortKeys(child)]),
        )
      : value;

// Preview mode builds the route table without instantiating providers: no database or secret needed.
const app = await NestFactory.create(AppModule, {
  preview: true,
  logger: false,
});
configureApp(app);
writeFileSync(
  OUTPUT,
  `${JSON.stringify(sortKeys(buildOpenApiDocument(app)), null, 2)}\n`,
);
await app.close();
