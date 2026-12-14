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
  'contributions.edit.crossWeek': [
    'This moves the contribution from the week of {from} to the week of {to}. It can be saved while both weeks are open.',
    'Внесок перейде з тижня {from} до тижня {to}. Зберегти його можна, доки обидва тижні відкриті.',
  ],
  'contributions.edit.stale.title': [
    'This contribution was changed somewhere else',
    'Цей внесок змінили в іншому місці',
  ],
  'contributions.edit.stale.text': [
    'The form now shows the latest saved values. Make your changes again and save.',
    'Форма показує останні збережені значення. Внесіть зміни ще раз і збережіть.',
  ],
  'contributions.edit.locked.title': [
    'This contribution can no longer be changed',
    'Цей внесок більше не можна змінити',
  ],
  'contributions.edit.locked.text': [
    'Its week was finalized, or its goal or project was archived. Your changes were not saved.',
    'Його тиждень фіналізовано або його ціль чи проєкт архівовано. Ваші зміни не збережено.',
  ],
  'contributions.edit.locked.completedText': [
    'Its goal was completed. Reopen the goal to change this contribution. Your changes were not saved.',
    'Його ціль виконано. Відкрийте ціль знову, щоб змінити цей внесок. Ваші зміни не збережено.',
  ],
  'errors.contribution_not_found': [
    'This contribution was deleted somewhere else.',
    'Цей внесок видалили в іншому місці.',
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

describe('Edit Contribution strings (US-04-07-web AC-1, AC-2, US-04-13-web AC-1 to AC-4, US-05-17-web AC-2, BR-032)', () => {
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
