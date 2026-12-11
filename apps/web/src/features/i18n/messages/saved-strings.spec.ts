import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'contributions.list.saved.outsideDates': [
    'Contribution for {date} saved. It is outside the dates shown.',
    'Внесок за {date} збережено. Він поза показаними датами.',
  ],
  'contributions.list.saved.outsideFilters': [
    'Contribution for {date} saved. It is outside the filters shown.',
    'Внесок за {date} збережено. Він поза вибраними фільтрами.',
  ],
  'contributions.list.saved.showWeek': ['Show that week', 'Показати той тиждень'],
  'contributions.form.close': ['Close', 'Закрити'],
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

describe('Saved outside the list strings (US-04-19-web, BR-032)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });

  it('keeps the same key set in en and uk', () => {
    const enKeys = messageKeys(en);

    expect(enKeys).toEqual(expect.arrayContaining(Object.keys(EXPECTED)));
    expect([...messageKeys(uk)].sort()).toEqual([...enKeys].sort());
  });
});
