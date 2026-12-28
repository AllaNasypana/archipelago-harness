import { goalProgress } from '@/test/fixtures/week-review';
import { toProgressRows } from './progress-rows';

const goal = (goalId: string, start: number, end: number) =>
  goalProgress({ goalId, name: goalId, start, end, change: end - start });
const goals = [
  goal('rise', 20, 35),
  goal('fall', 55, 45),
  goal('zero', 0, 0),
  goal('forty', 40, 40),
  goal('full', 100, 100),
];

describe('toProgressRows row values (AC-1, AC-2)', () => {
  it.each([
    [
      'en',
      ['Start 20%, End 35%', 'Start 55%, End 45%', 'Start 0%, End 0%'],
      ['Start 40%, End 40%', 'Start 100%, End 100%'],
      ['+15 pp', '−10 pp', '0 pp', '0 pp', '0 pp'],
    ],
    [
      'uk',
      ['Початок 20%, кінець 35%', 'Початок 55%, кінець 45%', 'Початок 0%, кінець 0%'],
      ['Початок 40%, кінець 40%', 'Початок 100%, кінець 100%'],
      ['+15 в. п.', '−10 в. п.', '0 в. п.', '0 в. п.', '0 в. п.'],
    ],
  ] as const)(
    'gives the values and texts in %s, in the order given (AC-1, AC-2)',
    (locale, first, second, changes) => {
      const rows = toProgressRows(locale, goals);

      expect(rows.map((row) => row.key)).toEqual(['rise', 'fall', 'zero', 'forty', 'full']);
      expect(rows.map((row) => row.name)).toEqual(['rise', 'fall', 'zero', 'forty', 'full']);
      expect(rows.map((row) => [row.start, row.end])).toEqual([
        [20, 35],
        [55, 45],
        [0, 0],
        [40, 40],
        [100, 100],
      ]);
      expect(rows.map((row) => [row.startText, row.endText])).toEqual([
        ['20%', '35%'],
        ['55%', '45%'],
        ['0%', '0%'],
        ['40%', '40%'],
        ['100%', '100%'],
      ]);
      expect(rows.map((row) => row.progressText)).toEqual([...first, ...second]);
      expect(rows.map((row) => row.changeText)).toEqual(changes);
      expect(rows.map((row) => row.direction)).toEqual(['rise', 'fall', 'same', 'same', 'same']);
    },
  );
});

describe('toProgressRows a repeated name (AC-6)', () => {
  it('gives the Project to Goals whose names differ only in case, not to others (AC-6)', () => {
    const rows = toProgressRows('en', [
      goalProgress({ goalId: 'a', name: 'Read', project: { name: 'Home', archived: false } }),
      goalProgress({ goalId: 'b', name: 'READ', project: { name: 'Work', archived: false } }),
      goalProgress({ goalId: 'c', name: 'Run' }),
    ]);

    expect(rows.map((row) => [row.name, row.project])).toEqual([
      ['Read', 'Home'],
      ['READ', 'Work'],
      ['Run', null],
    ]);
  });
});
