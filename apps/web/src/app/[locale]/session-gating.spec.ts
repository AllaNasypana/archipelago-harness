// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcRoot = fileURLToPath(new URL('../..', import.meta.url));
const routeRoot = fileURLToPath(new URL('.', import.meta.url));
const INSTANT_ALLOWED = ['(protected)/layout.tsx', '(protected)/[...rest]/page.tsx'];

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function exportsInstant(source: string): boolean {
  const code = stripComments(source);
  return (
    /^\s*export\s+(?:const|let|var)\s+instant\b/m.test(code) ||
    /^\s*export\s*\{[^}]*\binstant\b[^}]*\}/m.test(code)
  );
}

function hasUseCache(source: string): boolean {
  return /^\s*(['"])use cache(?::[^'"]*)?\1/m.test(stripComments(source));
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

const isSpec = (file: string) => /\.(spec|int-spec)\.tsx?$/.test(file);
const rel = (file: string) => relative(routeRoot, file);

const gated = ['(protected)', '(onboarding)']
  .flatMap((group) => walk(join(routeRoot, group)))
  .filter((file) => /\/(page|layout)\.tsx$/.test(file));
const pages = gated.filter((file) => file.endsWith('/page.tsx'));

describe('session gating under (protected) and (onboarding)', () => {
  it('scans at least the four pages and layouts of the two groups (AC-1)', () => {
    expect(gated.length).toBeGreaterThanOrEqual(4);
  });

  it.each(gated.map((file) => [rel(file), file] as const))(
    '%s exports instant only on the allow-listed files (AC-1)',
    (name, file) => {
      expect(exportsInstant(readFileSync(file, 'utf8')) && !INSTANT_ALLOWED.includes(name)).toBe(
        false,
      );
    },
  );

  it.each(INSTANT_ALLOWED)('keeps instant = false on %s (AC-1, AC-4)', (name) => {
    const source = readFileSync(join(routeRoot, name), 'utf8');

    expect(exportsInstant(source)).toBe(true);
  });

  it.each(pages.map((file) => [rel(file), file] as const))(
    '%s does not import requireAccount: a gate reads the session (AC-1)',
    (_name, file) => {
      expect(stripComments(readFileSync(file, 'utf8'))).not.toContain('requireAccount');
    },
  );

  describe('no use cache directive (AC-6)', () => {
    const files = [
      join(srcRoot, 'app/[locale]'),
      join(srcRoot, 'features/auth'),
      join(srcRoot, 'lib/api'),
      join(srcRoot, 'lib/auth'),
    ]
      .flatMap(walk)
      .filter((file) => /\.tsx?$/.test(file) && !isSpec(file));

    it('scans a non-empty list of source files', () => {
      expect(files.length).toBeGreaterThan(10);
    });

    it('finds none', () => {
      expect(files.filter((file) => hasUseCache(readFileSync(file, 'utf8'))).map(rel)).toEqual([]);
    });
  });

  describe('the matchers', () => {
    it.each([
      'export const instant = false;',
      'export let instant = false;',
      "export { instant } from './x';",
      'export { a, instant, b };',
    ])('accept the instant export %j', (source) => {
      expect(exportsInstant(source)).toBe(true);
    });

    it.each([
      '// export const instant = false;',
      'const instant = false;',
      'export const instantly = 1;',
      "export { instantly } from './x';",
    ])('reject %j', (source) => {
      expect(exportsInstant(source)).toBe(false);
    });

    it.each(["'use cache';", '"use cache";', "'use cache: private';", "  'use cache: remote'\n"])(
      'accept the directive %j',
      (source) => {
        expect(hasUseCache(source)).toBe(true);
      },
    );

    it.each(["// 'use cache'", "const x = 'use cache';", "'use client';"])(
      'reject %j',
      (source) => {
        expect(hasUseCache(source)).toBe(false);
      },
    );
  });
});
