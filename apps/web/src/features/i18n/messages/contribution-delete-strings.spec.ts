import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'contributions.delete.action': [
    'Delete: {duration}, {date}, {goal}',
    'Видалити: {duration}, {date}, {goal}',
  ],
  'contributions.delete.title': ['Delete this contribution?', 'Видалити цей внесок?'],
  'contributions.delete.entry': [
    '{duration} on {date} for “{goal}” will be deleted.',
    'Буде видалено {duration} за {date} для цілі «{goal}».',
  ],
  'contributions.delete.totals': [
    'The time totals of that day and week are recalculated.',
    'Підсумки часу за цей день і тиждень буде перераховано.',
  ],
  'contributions.delete.progress': [
    "The goal's progress and its history do not change.",
    'Прогрес цілі та його історія не змінюються.',
  ],
  'contributions.delete.undo': ['This cannot be undone.', 'Цю дію неможливо скасувати.'],
  'contributions.delete.cancel': ['Cancel', 'Скасувати'],
  'contributions.delete.confirm': ['Delete', 'Видалити'],
  'contributions.delete.failed': [
    "Couldn't delete the contribution. Try again.",
    'Не вдалося видалити внесок. Спробуйте ще раз.',
  ],
  'contributions.delete.locked.title': [
    'This contribution can no longer be deleted',
    'Цей внесок більше не можна видалити',
  ],
  'contributions.delete.locked.text': [
    'Its week was finalized, or its goal or project was archived.',
    'Його тиждень фіналізовано або його ціль чи проєкт архівовано.',
  ],
  'contributions.delete.locked.completedText': [
    'Its goal was completed. Reopen the goal to delete this contribution.',
    'Його ціль виконано. Відкрийте ціль знову, щоб видалити цей внесок.',
  ],
  'contributions.delete.stale.title': [
    'This contribution was changed somewhere else',
    'Цей внесок змінили в іншому місці',
  ],
  'contributions.delete.stale.text': [
    'Check it before you delete it.',
    'Перевірте його, перш ніж видаляти.',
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

describe('Delete Contribution strings (US-04-08-web AC-1 to AC-7, BR-032)', () => {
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
