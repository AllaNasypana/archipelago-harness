import en from './en.json';
import uk from './uk.json';

const EXPECTED = {
  'focus.plan.editForm.badge': ['Editing v{version}', 'Редагування v{version}'],
  'focus.plan.editForm.line': [
    'Saving a change of goals or numbers creates version {next}; version {version} and the Original Plan stay as they are. A new order alone is saved without a new version.',
    'Збереження зміни цілей або чисел створить версію {next}; версія {version} і початковий план залишаться без змін. Сам лише новий порядок зберігається без нової версії.',
  ],
  'focus.plan.editForm.save': ['Save Changes', 'Зберегти зміни'],
  'focus.plan.editForm.unchanged': ['Nothing has changed yet.', 'Ще нічого не змінено.'],
  'focus.plan.editForm.orderOnly': [
    'Only the order changed. Saving it does not create a new version.',
    'Змінено лише порядок. Його збереження не створює нової версії.',
  ],
  'focus.plan.editForm.retainedGoal': [
    'No longer active. It can stay in the plan because it was already confirmed.',
    'Більше не активна. Може залишитися в плані, бо вже була підтверджена.',
  ],
  'focus.plan.editForm.refusedGoal': [
    'No longer active. Remove it or replace it to save the plan.',
    'Більше не активна. Вилучіть або замініть її, щоб зберегти план.',
  ],
  'focus.plan.editForm.status.over': [
    'The total is {percent}. Reduce it to {max} or less to save the plan.',
    'Разом {percent}. Зменште до {max} або менше, щоб зберегти план.',
  ],
  'focus.plan.editForm.status.refused.one': [
    '{count} goal can no longer be planned. Remove or replace it to save the plan.',
    '{count} ціль більше не можна планувати. Вилучіть або замініть, щоб зберегти план.',
  ],
  'focus.plan.editForm.status.refused.other': [
    '{count} goals can no longer be planned. Remove or replace them to save the plan.',
    '{count} цілі більше не можна планувати. Вилучіть або замініть, щоб зберегти план.',
  ],
  'focus.plan.editForm.status.needsReview': [
    '{percent} of your attention is not allocated. You can save the plan; it will be marked Needs Review.',
    '{percent} уваги не розподілено. План можна зберегти; він матиме позначку «Потребує перегляду».',
  ],
  'focus.plan.editForm.conflict': [
    'This plan was changed somewhere else and now has a newer version. Your changes were not saved.',
    'Цей план змінено в іншому місці, і він має новішу версію. Ваші зміни не збережено.',
  ],
  'focus.plan.editForm.reload': ['Reload Current Plan', 'Завантажити поточний план'],
} as const;

const UK_ONLY = {
  'focus.plan.editForm.status.refused.few':
    '{count} цілі більше не можна планувати. Вилучіть або замініть, щоб зберегти план.',
  'focus.plan.editForm.status.refused.many':
    '{count} цілей більше не можна планувати. Вилучіть або замініть, щоб зберегти план.',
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

describe('Edit Plan strings (US-06-07-web AC-1 to AC-6)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });

  it.each(Object.entries(UK_ONLY))('has the uk plural form %s', (path, ukrainian) => {
    expect(read(uk, path)).toBe(ukrainian);
  });
});
