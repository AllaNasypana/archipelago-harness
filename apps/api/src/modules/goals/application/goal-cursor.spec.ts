import { encodeCursor } from '../../../common/cursor.js';
import type { GoalView } from './goal-repository.js';
import { formatGoalCursor, parseGoalCursor } from './goal-cursor.js';

const ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const view = (overrides: Partial<GoalView> = {}): GoalView => ({
  id: ID,
  projectId: '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11',
  name: "Здоров'я",
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 0,
  deadline: null,
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});
const raw = (tuple: unknown) =>
  Buffer.from(JSON.stringify(tuple)).toString('base64url');

describe('goal cursor (AC-3, AC-6, ADR-013, ADR-018)', () => {
  it.each([
    ['P1', 1],
    ['P2', 2],
    ['P3', 3],
  ] as const)('formats %s as %i and parses it back (AC-3)', (priority, n) => {
    const cursor = formatGoalCursor(view({ priority }));

    expect(cursor).toBe(encodeCursor([n, "Здоров'я", ID]));
    expect(parseGoalCursor(cursor)).toEqual({
      priority,
      name: "Здоров'я",
      id: ID,
    });
  });

  it.each(["Здоров'я", 'здоров’я', 'Apple', 'Café Plan 😀'])(
    'round-trips the stored name %j unchanged (AC-3)',
    (name) => {
      expect(parseGoalCursor(formatGoalCursor(view({ name })))?.name).toBe(
        name,
      );
    },
  );

  it.each([
    ['arity 2', [1, 'a']],
    ['arity 4', [1, 'a', ID, 'x']],
    ['priority 0', [0, 'a', ID]],
    ['priority 4', [4, 'a', ID]],
    ['priority as a string', ['1', 'a', ID]],
    ['priority 1.5', [1.5, 'a', ID]],
    ['non-string name', [1, 5, ID]],
    ['NUL in the name', [1, 'a\u0000b', ID]],
    ['DEL in the name', [1, 'a\u007fb', ID]],
    ['tab in the name', [1, 'a\tb', ID]],
    ['non-UUID id', [1, 'a', 'goal-1']],
    ['non-string id', [1, 'a', 7]],
    ['not an array', { a: 1 }],
  ])('rejects %s (AC-6)', (_name, tuple) => {
    expect(parseGoalCursor(raw(tuple))).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['bad base64url', '!!!'],
    ['padded', `${Buffer.from('[1,"a","x"]').toString('base64url')}=`],
    ['not JSON', Buffer.from('{').toString('base64url')],
  ])('answers null for %s and never throws (AC-6)', (_name, input) => {
    expect(parseGoalCursor(input)).toBeNull();
  });
});
