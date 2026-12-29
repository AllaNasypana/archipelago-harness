// @vitest-environment node
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Roots, relative to `src/`, where every component lives in its own folder (D-04-35):
// `components/ui`, `features/contributions/components`, `components/layout`,
// `features/i18n/components`, `providers`, `features/auth/components` and
// `features/projects/components` and `features/goals/components`. Later stories append their
// roots.
const GUARDED_ROOTS = [
  'components/ui',
  'features/contributions/components',
  'components/layout',
  'features/i18n/components',
  'providers',
  'features/auth/components',
  'features/projects/components',
  'features/goals/components',
  'features/focus/components',
  'features/analytics/components',
  'features/reflections/components',
];

const srcRoot = fileURLToPath(new URL('..', import.meta.url));

function flatComponentFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.tsx'))
    .map((entry) => entry.name)
    .sort();
}

function flatFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

describe('component folders (US-00-27-web, US-04-22-web, US-00-32-web, US-00-29-web, US-00-30-web, US-00-31-web AC-1, AC-2, US-00-33-web AC-3)', () => {
  const temps: string[] = [];

  function tempRoot(files: string[]): string {
    const root = mkdtempSync(join(tmpdir(), 'component-folders-'));
    temps.push(root);
    for (const file of files) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, '');
    }
    return root;
  }

  afterEach(() => {
    for (const root of temps.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  it.each(GUARDED_ROOTS)('src/%s has no flat .tsx file (AC-1, AC-2)', (guarded) => {
    const flat = flatComponentFiles(join(srcRoot, guarded));

    expect(flat.map((name) => `${guarded}/${name}`)).toEqual([]);
  });

  it('names a flat file by its path relative to src (AC-2)', () => {
    const root = tempRoot(['features/contributions/components/x.tsx']);
    const guarded = 'features/contributions/components';

    expect(flatComponentFiles(join(root, guarded)).map((name) => `${guarded}/${name}`)).toEqual([
      'features/contributions/components/x.tsx',
    ]);
  });

  it('names a flat provider by its path relative to src (AC-2)', () => {
    const root = tempRoot(['providers/x.tsx', 'providers/ctx.ts']);
    const guarded = 'providers';

    expect(flatComponentFiles(join(root, guarded)).map((name) => `${guarded}/${name}`)).toEqual([
      'providers/x.tsx',
    ]);
  });

  it('reports a flat component and a flat spec by name, not a flat .ts (AC-2)', () => {
    const root = tempRoot(['a.tsx', 'a.spec.tsx', 'shared.ts']);

    expect(flatComponentFiles(root)).toEqual(['a.spec.tsx', 'a.tsx']);
  });

  it('reports nothing for flat .ts and files in subfolders (AC-2)', () => {
    const root = tempRoot(['shared.ts', 'x/index.tsx', 'x/index.spec.tsx']);

    expect(flatComponentFiles(root)).toEqual([]);
  });

  it('does not descend into subfolders (AC-2)', () => {
    const root = tempRoot(['x/deep/inner.tsx', 'x/part.tsx']);

    expect(flatComponentFiles(root)).toEqual([]);
  });

  it('leaves only the toast context flat in components/ui (US-00-33-web AC-3)', () => {
    expect(flatFiles(join(srcRoot, 'components/ui'))).toEqual(['toast-pause-context.ts']);
  });
});
