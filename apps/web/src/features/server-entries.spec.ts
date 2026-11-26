// @vitest-environment node
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcRoot = fileURLToPath(new URL('..', import.meta.url));
const fixtureRoot = join(srcRoot, 'test/fixtures/server-entry');

type Reached = { file: string; chain: string[] };

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function importSpecifiers(source: string): string[] {
  const code = stripComments(source);
  const fromForm = /(?:^|\n)\s*(?:import|export)\b[^'";]*?\bfrom\s*['"]([^'"]+)['"]/g;
  const sideEffect = /(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
  return [...code.matchAll(fromForm), ...code.matchAll(sideEffect)].map((match) => match[1]);
}

function isFile(path: string): boolean {
  return existsSync(path) && !existsSync(`${path}/`);
}

function resolveSpecifier(root: string, fromFile: string, specifier: string): string | null {
  const isAlias = specifier.startsWith('@/');
  if (!isAlias && !specifier.startsWith('.')) return null;
  const base = isAlias ? join(root, specifier.slice(2)) : resolve(dirname(fromFile), specifier);
  if (isFile(base)) return /\.tsx?$/.test(base) ? base : null;
  const found = ['.ts', '.tsx', '/index.ts', '/index.tsx']
    .map((suffix) => `${base}${suffix}`)
    .find(isFile);
  if (!found) throw new Error(`Cannot resolve '${specifier}' from ${fromFile}`);
  return found;
}

function isClientFile(file: string): boolean {
  if (/\/features\/[^/]+\/(components|hooks)\//.test(file)) return true;
  const first = stripComments(readFileSync(file, 'utf8'))
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '');
  return /^(['"])use client\1;?$/.test(first ?? '');
}

function clientFilesReachedFrom(root: string, entry: string): Reached[] {
  const entryPath = join(root, entry);
  const seen = new Set<string>([entryPath]);
  const found: Reached[] = [];
  const queue: string[][] = [[entryPath]];
  while (queue.length > 0) {
    const chain = queue.shift() as string[];
    const file = chain[chain.length - 1];
    for (const specifier of importSpecifiers(readFileSync(file, 'utf8'))) {
      const next = resolveSpecifier(root, file, specifier);
      if (next === null || seen.has(next)) continue;
      seen.add(next);
      const nextChain = [...chain, next];
      if (isClientFile(next)) {
        found.push({
          file: relative(root, next),
          chain: nextChain.map((path) => relative(root, path)),
        });
      }
      queue.push(nextChain);
    }
  }
  return found;
}

function discoverEntries(): string[] {
  const features = join(srcRoot, 'features');
  return readdirSync(features, { withFileTypes: true })
    .filter((dir) => dir.isDirectory() && existsSync(join(features, dir.name, 'server.ts')))
    .map((dir) => `features/${dir.name}/server.ts`);
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

const serverEntrySpecifier = /^@\/features\/[^/]+\/server$/;

function featureSpecifiers(file: string): string[] {
  return importSpecifiers(readFileSync(file, 'utf8')).filter((s) => s.startsWith('@/features/'));
}

function tempRoot(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'server-entry-'));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), content);
  }
  return root;
}

describe('features server entries', () => {
  const entries = discoverEntries();

  it('discovers the auth and i18n entries (AC-3)', () => {
    expect(entries).toEqual(
      expect.arrayContaining(['features/auth/server.ts', 'features/i18n/server.ts']),
    );
  });

  describe.each(entries)('%s', (entry) => {
    it('reaches no client file (AC-3)', () => {
      expect(clientFilesReachedFrom(srcRoot, entry)).toEqual([]);
    });
  });

  describe('proxy and route handlers import features through server.ts', () => {
    const files = [
      join(srcRoot, 'proxy.ts'),
      ...walk(join(srcRoot, 'app/api')).filter((file) => file.endsWith('/route.ts')),
    ];

    it('scans proxy.ts and a non-empty list of route handlers (AC-2)', () => {
      expect(files.length).toBeGreaterThan(1);
    });

    it.each(files.map((file) => [relative(srcRoot, file), file] as const))(
      '%s (AC-2)',
      (_name, file) => {
        expect(featureSpecifiers(file).filter((s) => !serverEntrySpecifier.test(s))).toEqual([]);
      },
    );

    it.each(['@/features/auth', '@/features/auth/utils/redirect-by-session', '@/features/i18n'])(
      'the matcher rejects %s (AC-2)',
      (specifier) => {
        expect(serverEntrySpecifier.test(specifier)).toBe(false);
      },
    );

    it.each(['@/features/auth/server', '@/features/i18n/server'])(
      'the matcher accepts %s (AC-2)',
      (specifier) => {
        expect(serverEntrySpecifier.test(specifier)).toBe(true);
      },
    );
  });

  describe('the scanner', () => {
    it('reports a use client file, a components file and a hooks file with their chains (AC-4)', () => {
      const reached = clientFilesReachedFrom(fixtureRoot, 'features/demo/server.ts');
      expect(reached.map((r) => r.file).sort()).toEqual([
        'features/demo/components/panel.tsx',
        'features/demo/hooks/use-panel.ts',
        'features/demo/utils/widget.ts',
      ]);
      for (const { file, chain } of reached) {
        expect(chain).toEqual(['features/demo/server.ts', file]);
      }
    });

    it('detects a client file reached through an intermediate file (AC-4)', () => {
      const root = tempRoot({
        'features/x/server.ts': "export { a } from './utils/a';\n",
        'features/x/utils/a.ts': "import { b } from '@/features/x/utils/b';\nexport const a = b;\n",
        'features/x/utils/b.ts': '// note\n"use client";\nexport const b = 1;\n',
      });
      expect(clientFilesReachedFrom(root, 'features/x/server.ts')).toEqual([
        {
          file: 'features/x/utils/b.ts',
          chain: ['features/x/server.ts', 'features/x/utils/a.ts', 'features/x/utils/b.ts'],
        },
      ]);
    });

    it('follows type-only, side-effect and multi-line statements (AC-3)', () => {
      const root = tempRoot({
        'features/x/server.ts': [
          "import type { T } from './t';",
          "import './side';",
          'export {',
          '  c,',
          "} from './multi';",
        ].join('\n'),
        'features/x/t.ts': "'use client';\nexport type T = string;\n",
        'features/x/side.ts': "'use client';\n",
        'features/x/multi.ts': "'use client';\nexport const c = 1;\n",
      });
      expect(
        clientFilesReachedFrom(root, 'features/x/server.ts')
          .map((r) => r.file)
          .sort(),
      ).toEqual(['features/x/multi.ts', 'features/x/side.ts', 'features/x/t.ts']);
    });

    it('treats bare packages and non-TypeScript files as leaves (AC-3)', () => {
      const root = tempRoot({
        'features/x/server.ts':
          "import { z } from 'zod';\nimport en from './en.json';\nexport { z, en };\n",
        'features/x/en.json': '{}',
      });
      expect(clientFilesReachedFrom(root, 'features/x/server.ts')).toEqual([]);
    });

    it('throws on an unresolvable specifier (AC-3)', () => {
      const root = tempRoot({ 'features/x/server.ts': "export { a } from './missing';\n" });
      expect(() => clientFilesReachedFrom(root, 'features/x/server.ts')).toThrow();
    });
  });
});
