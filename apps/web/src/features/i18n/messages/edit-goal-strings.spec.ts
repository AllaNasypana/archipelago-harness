import en from './en.json';
import uk from './uk.json';

const EXPECTED = {
  'goals.edit.pageTitle': ['Edit Goal · Archipelago', 'Редагувати ціль · Archipelago'],
  'goals.edit.heading': ['Edit Goal', 'Редагувати ціль'],
  'goals.edit.subtitle': [
    'Change the name, priority, description or deadline.',
    'Змініть назву, пріоритет, опис або дедлайн.',
  ],
  'goals.edit.projectHint': ["A goal's project can't be changed.", 'Проєкт цілі змінити не можна.'],
  'goals.edit.submit': ['Save Changes', 'Зберегти зміни'],
  'goals.edit.submitting': ['Saving…', 'Збереження…'],
  'goals.edit.goalArchivedNotSaved': [
    "This goal was archived, so your changes weren't saved.",
    'Цю ціль заархівували, тому зміни не збережено.',
  ],
  'goals.edit.projectArchivedNotSaved': [
    "This goal's project was archived, so your changes weren't saved.",
    'Проєкт цієї цілі заархівували, тому зміни не збережено.',
  ],
  'goals.edit.stale.title': [
    'This goal was changed somewhere else',
    'Цю ціль змінили в іншому місці',
  ],
  'goals.edit.stale.text': [
    'The form now shows the latest saved values. Make your changes again and save.',
    'Форма показує останні збережені значення. Внесіть зміни ще раз і збережіть.',
  ],
  'goals.details.edit': ['Edit', 'Редагувати'],
  'goals.list.edit': ['Edit {name}', 'Редагувати {name}'],
  'errors.calendar_date': ['Choose a valid date.', 'Оберіть коректну дату.'],
  'errors.goal_deadline_before_today': [
    "The deadline can't be earlier than today.",
    'Дедлайн не може бути раніше за сьогодні.',
  ],
  'fields.datePicker.placeholder': ['Select a date', 'Оберіть дату'],
  'fields.datePicker.panel': ['Choose a date', 'Вибір дати'],
  'fields.datePicker.previousMonth': ['Previous month', 'Попередній місяць'],
  'fields.datePicker.nextMonth': ['Next month', 'Наступний місяць'],
  'fields.datePicker.month': ['Month', 'Місяць'],
  'fields.datePicker.year': ['Year', 'Рік'],
  'fields.datePicker.clear': ['Clear', 'Очистити'],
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

describe('Edit Goal strings (AC-6)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });

  it('reuses errors.calendar_date and adds no goals.form error keys, once the new keys exist', () => {
    expect(read(en, 'goals.edit.heading')).toBe('Edit Goal');
    expect(read(en, 'errors.calendar_date')).toBe('Choose a valid date.');
    expect(read(en, 'goals.form.calendar_date')).toBeUndefined();
    expect(read(en, 'goals.form.goal_name_taken')).toBeUndefined();
  });
});
