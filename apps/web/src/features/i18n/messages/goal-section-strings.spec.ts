import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'contributions.goalSection.totalTime': ['Total time:', 'Усього часу:'],
  'contributions.goalSection.viewAll': ['View all in Contributions', 'Переглянути всі у Внесках'],
} as const;
const COUNT = {
  en: { one: '{count} contribution', other: '{count} contributions' },
  uk: {
    one: '{count} внесок',
    few: '{count} внески',
    many: '{count} внесків',
    other: '{count} внеску',
  },
} as const;

function read(messages: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) =>
        typeof node === 'object' && node !== null
          ? (node as Record<string, unknown>)[key]
          : undefined,
      messages,
    );
}

describe('Goal Details Contributions strings (US-04-11-web, BR-032, ADR-020)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });

  it('has the count as a plural message: en one/other, uk one/few/many/other', () => {
    expect(read(en, 'contributions.goalSection.count')).toEqual(COUNT.en);
    expect(read(uk, 'contributions.goalSection.count')).toEqual(COUNT.uk);
  });

  it('keeps the same key set in en and uk', () => {
    const enKeys = messageKeys(en);

    expect(enKeys).toEqual(expect.arrayContaining(['contributions.goalSection.viewAll']));
    expect([...messageKeys(uk)].sort()).toEqual([...enKeys].sort());
  });
});
