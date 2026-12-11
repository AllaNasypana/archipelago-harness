import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'contributions.add.action': ['Add Contribution', 'Додати внесок'],
  'contributions.form.close': ['Close', 'Закрити'],
  'contributions.form.cancel': ['Cancel', 'Скасувати'],
  'contributions.form.project': ['Project', 'Проєкт'],
  'contributions.form.projectPlaceholder': ['Select a project', 'Оберіть проєкт'],
  'contributions.form.goal': ['Goal', 'Ціль'],
  'contributions.form.goalPlaceholder': ['Select a goal', 'Оберіть ціль'],
  'contributions.form.goalOption': ['{goal} — {project}', '{goal} — {project}'],
  'contributions.form.date': ['Date', 'Дата'],
  'contributions.form.duration': ['Duration', 'Тривалість'],
  'contributions.form.hours': ['Hours', 'Години'],
  'contributions.form.minutes': ['Minutes', 'Хвилини'],
  'contributions.form.durationHint': ['From 1 minute to 24 hours.', 'Від 1 хвилини до 24 годин.'],
  'contributions.form.note': ['Note (optional)', "Нотатка (необов'язково)"],
  'contributions.form.notePlaceholder': ['What did you work on?', 'Над чим ви працювали?'],
  'contributions.form.saveFailed': [
    "Couldn't save the contribution. Try again.",
    'Не вдалося зберегти внесок. Спробуйте ще раз.',
  ],
  'contributions.form.goalUnavailable': [
    'This goal can no longer receive contributions. Choose another goal.',
    'До цієї цілі більше не можна додавати внески. Оберіть іншу ціль.',
  ],
  'contributions.list.noGoal.title': [
    'No active goal to add time to',
    'Немає активної цілі, до якої можна додати час',
  ],
  'contributions.list.noGoal.text': [
    'A contribution belongs to an active goal of an active project. Create a goal, or reopen or restore one.',
    'Внесок належить до активної цілі активного проєкту. Створіть ціль або відкрийте чи відновіть наявну.',
  ],
  'contributions.list.noGoal.action': ['Go to Goals', 'Перейти до цілей'],
  'errors.goal_required': ['Select a goal.', 'Оберіть ціль.'],
  'errors.duration_range': [
    'Enter a duration from 1 minute to 24 hours.',
    'Вкажіть тривалість від 1 хвилини до 24 годин.',
  ],
  'errors.minutes_range': ['Minutes must be from 0 to 59.', 'Хвилини мають бути від 0 до 59.'],
  'errors.date_in_future': ['Future dates are not allowed.', 'Дати в майбутньому не дозволені.'],
  'errors.week_finalized': [
    'The week of this date is finalized. Choose a date in an open week.',
    'Тиждень цієї дати фіналізовано. Оберіть дату у відкритому тижні.',
  ],
  'errors.goal_not_active_on_date': [
    'The goal was not active on this date.',
    'Ціль не була активною цієї дати.',
  ],
  'unsavedChanges.dialogDescription': [
    'You have changes that are not saved. If you close this form, they will be lost.',
    'Ви маєте незбережені зміни. Якщо ви закриєте цю форму, їх буде втрачено.',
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

describe('Add Contribution strings (US-04-04-web, BR-032)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });

  it('keeps the same key set in en and uk, a plural object counting as one key', () => {
    const enKeys = messageKeys(en);

    expect(enKeys).toEqual(expect.arrayContaining(Object.keys(EXPECTED)));
    expect([...messageKeys(uk)].sort()).toEqual([...enKeys].sort());
  });
});
