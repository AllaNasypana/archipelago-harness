import en from '../messages/en.json';
import uk from '../messages/uk.json';
import { messageKeys } from './messages';

type Tree = {
  common: { finalized?: string };
  goals: { details: { history?: object } };
};
const trees = { en: en as unknown as Tree, uk: uk as unknown as Tree };

const COPY = {
  en: {
    title: 'Progress History',
    'columns.dateTime': 'Date and time',
    'columns.progress': 'Progress',
    'columns.change': 'Change',
    'columns.note': 'Note',
    from: 'from',
    to: 'to',
    changeLabel: 'Change:',
    count: 'Showing {shown} of {total}',
    'empty.title': 'No progress updates yet',
    'empty.text': 'Each time you update the progress of this goal, the change is recorded here.',
    'loadError.title': "Couldn't load the progress history",
    'loadError.text': 'Check your connection and try again.',
    'loadError.retry': 'Try again',
    'loadMore.failed': "Couldn't load more progress updates.",
  },
  uk: {
    title: 'Історія прогресу',
    'columns.dateTime': 'Дата й час',
    'columns.progress': 'Прогрес',
    'columns.change': 'Зміна',
    'columns.note': 'Нотатка',
    from: 'з',
    to: 'до',
    changeLabel: 'Зміна:',
    count: 'Показано {shown} з {total}',
    'empty.title': 'Оновлень прогресу ще немає',
    'empty.text': 'Щоразу, коли ви оновлюєте прогрес цієї цілі, зміна записується тут.',
    'loadError.title': 'Не вдалося завантажити історію прогресу',
    'loadError.text': 'Перевірте зʼєднання та спробуйте ще раз.',
    'loadError.retry': 'Спробувати ще раз',
    'loadMore.failed': 'Не вдалося завантажити більше оновлень прогресу.',
  },
} as const;

const valueAt = (tree: object, path: string) =>
  path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], tree);

describe('goals.details.history and common.finalized strings (US-05-04-web AC-1–AC-4, AC-6)', () => {
  it('has the same history keys in en and uk, every key of the spec included', () => {
    const enKeys = messageKeys(trees.en.goals.details.history ?? {});
    const ukKeys = messageKeys(trees.uk.goals.details.history ?? {});

    expect(enKeys).toEqual(expect.arrayContaining(Object.keys(COPY.en)));
    expect([...ukKeys].sort()).toEqual([...enKeys].sort());
  });

  it.each(['en', 'uk'] as const)(
    'words every %s history string as the spec says (AC-6)',
    (locale) => {
      const history = trees[locale].goals.details.history ?? {};
      const words = Object.fromEntries(
        Object.keys(COPY[locale]).map((k) => [k, valueAt(history, k)]),
      );

      expect(words).toEqual(COPY[locale]);
    },
  );

  it.each([
    ['en', 'Finalized'],
    ['uk', 'Фіналізовано'],
  ] as const)('has the %s common.finalized text (AC-3)', (locale, text) => {
    expect(trees[locale].common.finalized).toBe(text);
  });
});
