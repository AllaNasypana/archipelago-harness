import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'contributions.edit.title': ['Edit Contribution', 'Редагувати внесок'],
  'contributions.edit.submit': ['Save Changes', 'Зберегти зміни'],
  'contributions.edit.goalHint': [
    "A contribution's goal can't be changed.",
    'Ціль внеску змінити не можна.',
  ],
  'contributions.edit.action': [
    'Edit: {duration}, {date}, {goal}',
    'Редагувати: {duration}, {date}, {goal}',
  ],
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

describe('Edit Contribution strings (US-04-07-web AC-1, AC-2, BR-032)', () => {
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
