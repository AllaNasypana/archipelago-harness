import { defineConfig } from '@hey-api/openapi-ts';

// Types only: the runtime HTTP client is the first consumer's choice. NodeNext needs `.js` imports.
export default defineConfig({
  input: 'openapi.json',
  output: { path: 'src/generated', importFileExtension: '.js' },
  plugins: ['@hey-api/typescript'],
});
