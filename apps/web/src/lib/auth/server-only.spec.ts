// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const roots = ['.', '../db', '../api'].map((dir) => fileURLToPath(new URL(dir, import.meta.url)));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() && /\.tsx?$/.test(entry.name) && !/\.(int-)?spec\.tsx?$/.test(entry.name),
    )
    .map((entry) => `${dir}/${entry.name}`);
}

function firstStatement(file: string): string {
  const code = readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '' && !line.startsWith('//'));
  return code ?? '';
}

describe('server-only modules', () => {
  const files = roots.flatMap(sourceFiles);

  it('scans a non-empty list of lib/auth, lib/db and lib/api files (AC-2)', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((file) => [file.split('/src/')[1], file] as const))(
    '%s starts with import "server-only" (AC-2)',
    (_name, file) => {
      expect(firstStatement(file)).toBe("import 'server-only';");
    },
  );
});
