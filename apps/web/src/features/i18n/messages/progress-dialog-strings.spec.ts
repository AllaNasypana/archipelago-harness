import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'goals.details.updateProgress': ['Update Progress', 'Оновити прогрес'],
  'goals.details.progressDialog.goal': ['Goal', 'Ціль'],
  'goals.details.progressDialog.current': ['Current progress:', 'Поточний прогрес:'],
  'goals.details.progressDialog.newProgress': ['New progress', 'Новий прогрес'],
  'goals.details.progressDialog.percentLabel': ['New progress, percent', 'Новий прогрес, відсотки'],
  'goals.details.progressDialog.note': ['Note (optional)', "Нотатка (необов'язково)"],
  'goals.details.progressDialog.notePlaceholder': ['What changed?', 'Що змінилося?'],
  'goals.details.progressDialog.cancel': ['Cancel', 'Скасувати'],
  'goals.details.progressDialog.close': ['Close', 'Закрити'],
  'goals.details.progressDialog.save': ['Save Progress', 'Зберегти прогрес'],
  'goals.details.progressDialog.saveFailed': [
    "Couldn't save the progress. Try again.",
    'Не вдалося зберегти прогрес. Спробуйте ще раз.',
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

describe('Update Progress strings (US-05-02-web AC-1 to AC-4)', () => {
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
