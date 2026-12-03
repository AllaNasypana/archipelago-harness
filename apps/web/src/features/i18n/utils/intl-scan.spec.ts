// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// ADR-020 "One place": display formatting lives in `features/i18n` only.
const SRC = join(__dirname, '..', '..', '..');
const FORMATTING_CALL =
  /Intl\.(DateTimeFormat|NumberFormat|PluralRules|RelativeTimeFormat|ListFormat)|toLocale(String|DateString|TimeString)\(/;
const OWN_FOLDER = `features${sep}i18n${sep}`;
// Time-zone detection, not display text (clarification C1).
const EXCEPTION = `features${sep}auth${sep}utils${sep}browser-time-zone.ts`;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.(spec|int-spec)\.tsx?$/.test(entry.name) ? [path] : [];
  });
}
const files = sourceFiles(SRC).map((path) => relative(SRC, path));
const read = (file: string) => readFileSync(join(SRC, file), 'utf8');

describe('ADR-020 formatting scan', () => {
  it('detects each forbidden call (AC-6)', () => {
    for (const call of [
      'new Intl.DateTimeFormat("en")',
      'new Intl.NumberFormat("en")',
      'new Intl.PluralRules("en")',
      'new Intl.RelativeTimeFormat("en")',
      'new Intl.ListFormat("en")',
      'date.toLocaleString()',
      'date.toLocaleDateString("en")',
      'date.toLocaleTimeString()',
    ]) {
      expect(FORMATTING_CALL.test(call), call).toBe(true);
    }
    expect(FORMATTING_CALL.test('formatCalendarDate(locale, iso)')).toBe(false);
  });

  it('scans source files and skips specs (AC-6)', () => {
    expect(files.length).toBeGreaterThan(50);
    expect(files.some((file) => /\.spec\./.test(file))).toBe(false);
  });

  it('finds no formatting call outside features/i18n except the one exception (AC-6)', () => {
    const offenders = files.filter(
      (file) =>
        !file.startsWith(OWN_FOLDER) && file !== EXCEPTION && FORMATTING_CALL.test(read(file)),
    );

    expect(offenders).toEqual([]);
  });

  it('still finds the exception, so it is removed when it no longer matches (AC-6)', () => {
    expect(files).toContain(EXCEPTION);
    expect(FORMATTING_CALL.test(read(EXCEPTION))).toBe(true);
  });

  it('finds the formatters inside features/i18n, so the scan is not blind (AC-6)', () => {
    const own = files.filter(
      (file) => file.startsWith(OWN_FOLDER) && FORMATTING_CALL.test(read(file)),
    );

    expect(own).toEqual(
      expect.arrayContaining([
        `features${sep}i18n${sep}utils${sep}format-date.ts`,
        `features${sep}i18n${sep}utils${sep}format-number.ts`,
      ]),
    );
  });
});
