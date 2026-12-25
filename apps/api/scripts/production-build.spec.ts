import { join, relative } from 'node:path';
import ts from 'typescript';

const ROOT = join(import.meta.dirname, '..');

describe('production build (US-00-41-api)', () => {
  it('holds src/main.ts and nothing from scripts/, imports followed (AC-4)', () => {
    const config = ts.readConfigFile(
      join(ROOT, 'tsconfig.build.json'),
      (path) => ts.sys.readFile(path),
    );
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, ROOT);
    const files = ts
      .createProgram(parsed.fileNames, parsed.options)
      .getSourceFiles()
      .map((source) => relative(ROOT, source.fileName));

    expect(files).toContain('src/main.ts');
    expect(files.filter((file) => file.startsWith('scripts/'))).toEqual([]);
  }, 60_000);
});
