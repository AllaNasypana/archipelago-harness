import { encodeCursor } from '../../../common/cursor.js';
import type { EligibleGoal } from '../../goals/contracts/index.js';
import {
  formatEligibleGoalCursor,
  parseEligibleGoalCursor,
} from './eligible-goal-cursor.js';

const ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const item = (overrides: Partial<EligibleGoal> = {}): EligibleGoal => ({
  goalId: ID,
  name: "Здоров'я",
  priority: 'P2',
  project: { id: 'p-1', name: 'Health', priority: 'P1' },
  ...overrides,
});
const raw = (tuple: unknown) =>
  Buffer.from(JSON.stringify(tuple)).toString('base64url');

describe('eligible Goal cursor (US-06-03-api AC-4, AC-6, ADR-013, ADR-018)', () => {
  it.each([
    ['P1', 1],
    ['P2', 2],
    ['P3', 3],
  ] as const)('formats %s as %i and parses it back (AC-4)', (priority, n) => {
    const cursor = formatEligibleGoalCursor(item({ priority }));

    expect(cursor).toBe(encodeCursor([n, "Здоров'я", ID]));
    expect(parseEligibleGoalCursor(cursor)).toEqual({
      priority,
      name: "Здоров'я",
      id: ID,
    });
  });

  it.each(["Здоров'я", 'здоров’я', 'Apple', 'Café Plan 😀'])(
    'round-trips the stored name %j unchanged (AC-4)',
    (name) => {
      expect(
        parseEligibleGoalCursor(formatEligibleGoalCursor(item({ name })))?.name,
      ).toBe(name);
    },
  );

  it.each([
    ['arity 2', [1, 'a']],
    ['arity 4', [1, 'a', ID, 'x']],
    ['priority 0', [0, 'a', ID]],
    ['priority 4', [4, 'a', ID]],
    ['priority 1.5', [1.5, 'a', ID]],
    ['priority as a string', ['1', 'a', ID]],
    ['non-string name', [1, 5, ID]],
    ['NUL in the name', [1, 'a\u0000b', ID]],
    ['tab in the name', [1, 'a\tb', ID]],
    ['non-UUID id', [1, 'a', 'goal-1']],
    ['non-string id', [1, 'a', 7]],
    ['not an array', { a: 1 }],
  ])('rejects %s (AC-6)', (_name, tuple) => {
    expect(parseEligibleGoalCursor(raw(tuple))).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['bad base64url', '!!!'],
    ['not JSON', Buffer.from('{').toString('base64url')],
  ])('answers null for %s and never throws (AC-6)', (_name, input) => {
    expect(parseEligibleGoalCursor(input)).toBeNull();
  });
});
