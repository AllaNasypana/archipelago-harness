import en from '../messages/en.json';
import uk from '../messages/uk.json';
import { messageKeys } from './messages';

type Tree = {
  common: { duration?: Record<string, string> };
  contributions?: { list?: object };
};
type WithFinalized = { common: { finalized?: string } };
const trees = { en: en as unknown as Tree, uk: uk as unknown as Tree };

const REQUIRED = [
  'pageTitle',
  'heading',
  'subtitle',
  'columns.date',
  'columns.goal',
  'columns.project',
  'columns.duration',
  'columns.note',
  'columns.actions',
  'empty.title',
  'empty.text',
  'loadError.title',
  'loadError.text',
  'loadError.retry',
  'loadMore.failed',
];

describe('contributions.list and common.duration strings (AC-1–AC-5)', () => {
  it('has the same contributions.list keys in en and uk, every required key included', () => {
    const enKeys = messageKeys(trees.en.contributions?.list ?? {});
    const ukKeys = messageKeys(trees.uk.contributions?.list ?? {});

    expect(enKeys).toEqual(expect.arrayContaining(REQUIRED));
    expect([...ukKeys].sort()).toEqual([...enKeys].sort());
  });

  it.each([
    [
      'en',
      { hoursMinutes: '{hours} h {minutes} min', hours: '{hours} h', minutes: '{minutes} min' },
    ],
    [
      'uk',
      { hoursMinutes: '{hours} год {minutes} хв', hours: '{hours} год', minutes: '{minutes} хв' },
    ],
  ] as const)('words the %s duration templates (AC-1)', (locale, duration) => {
    expect(trees[locale].common.duration).toEqual(duration);
  });

  it.each([
    ['en', 'Finalized'],
    ['uk', 'Фіналізовано'],
  ] as const)(
    'has the %s badge text once in common, no longer in contributions.list (US-05-04-web AC-3)',
    (locale, finalized) => {
      expect((trees[locale] as unknown as WithFinalized).common.finalized).toBe(finalized);
      const list = trees[locale].contributions?.list as Record<string, unknown>;
      expect(list).not.toHaveProperty('finalized');
    },
  );

  it.each([
    ['en', 'No contributions this week', "Couldn't load more contributions."],
    ['uk', 'Цього тижня внесків немає', 'Не вдалося завантажити більше внесків.'],
  ] as const)(
    'words the %s empty title and load-more failure (AC-2, AC-3, AC-5)',
    (locale, empty, failed) => {
      const list = trees[locale].contributions?.list as {
        empty: { title: string };
        loadMore: { failed: string };
      };
      expect(list.empty.title).toBe(empty);
      expect(list.loadMore.failed).toBe(failed);
    },
  );

  it.each([
    ['en', 'Add the time you spent on a goal, or change the dates to see earlier weeks.'],
    ['uk', 'Додайте час, витрачений на ціль, або змініть дати, щоб побачити попередні тижні.'],
  ] as const)('keeps the %s mockup empty text (AC-3)', (locale, text) => {
    const list = trees[locale].contributions?.list as { empty: { text: string } };
    expect(list.empty.text).toBe(text);
  });

  it.each([
    ['en', ['Date', 'Goal', 'Project', 'Duration', 'Note', 'Actions']],
    ['uk', ['Дата', 'Ціль', 'Проєкт', 'Тривалість', 'Нотатка', 'Дії']],
  ] as const)('names the %s columns in order (AC-1)', (locale, headers) => {
    const { columns } = trees[locale].contributions?.list as {
      columns: Record<string, string>;
    };
    expect(
      ['date', 'goal', 'project', 'duration', 'note', 'actions'].map((key) => columns[key]),
    ).toEqual(headers);
  });
});
