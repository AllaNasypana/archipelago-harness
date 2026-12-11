import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const EXPECTED = {
  'contributions.list.filters.from': ['From', 'Від'],
  'contributions.list.filters.to': ['To', 'До'],
  'contributions.list.filters.project': ['Project', 'Проєкт'],
  'contributions.list.filters.goal': ['Goal', 'Ціль'],
  'contributions.list.filters.allProjects': ['All projects', 'Усі проєкти'],
  'contributions.list.filters.allGoals': ['All goals', 'Усі цілі'],
  'contributions.list.filters.projectArchived': ['(archived)', '(архівний)'],
  'contributions.list.filters.goalArchived': ['(archived)', '(архівна)'],
  'contributions.list.filters.unknownProject': ['Unknown project', 'Невідомий проєкт'],
  'contributions.list.filters.unknownGoal': ['Unknown goal', 'Невідома ціль'],
  'contributions.list.filters.clear': ['Clear filters', 'Скинути фільтри'],
  'errors.date_range_order': [
    "From can't be later than To.",
    '«Від» не може бути пізніше за «До».',
  ],
  'contributions.list.emptyFiltered.title': [
    'No contributions match these filters',
    'Немає внесків за цими фільтрами',
  ],
  'contributions.list.emptyFiltered.text': [
    'Change or clear the filters to see more contributions.',
    'Змініть або скиньте фільтри, щоб побачити більше внесків.',
  ],
  'contributions.list.invalidRange.title': [
    'Choose a valid date range',
    'Виберіть правильний діапазон дат',
  ],
  'contributions.list.invalidRange.text': [
    'Change one of the dates, or clear the filters.',
    'Змініть одну з дат або скиньте фільтри.',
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

describe('Contributions List filter strings (US-04-09-web, BR-032)', () => {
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
