import { encodeCursor } from '../../../common/cursor.js';
import type { ProjectView } from './project-repository.js';
import { formatProjectCursor, parseProjectCursor } from './project-cursor.js';

const ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const view = (overrides: Partial<ProjectView> = {}): ProjectView => ({
  id: ID,
  name: "Здоров'я",
  description: null,
  priority: 'P2',
  status: 'active',
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

describe('project cursor (AC-5, AC-6, ADR-013, ADR-018)', () => {
  it.each([
    ['P1', 1],
    ['P2', 2],
    ['P3', 3],
  ] as const)('formats %s as %i and parses it back (AC-5)', (priority, n) => {
    const raw = formatProjectCursor(view({ priority }));

    expect(raw).toBe(encodeCursor([n, "Здоров'я", ID]));
    expect(parseProjectCursor(raw)).toEqual({
      priority,
      name: "Здоров'я",
      id: ID,
    });
  });

  it.each(["Здоров'я", 'здоров’я', 'Apple', 'Café Plan 😀'])(
    'round-trips the stored name %j unchanged (AC-5)',
    (name) => {
      const parsed = parseProjectCursor(formatProjectCursor(view({ name })));

      expect(parsed?.name).toBe(name);
    },
  );

  it.each([
    ['arity 2', [1, 'a']],
    ['arity 4', [1, 'a', ID, 'x']],
    ['priority 0', [0, 'a', ID]],
    ['priority 4', [4, 'a', ID]],
    ['priority as a string', ['1', 'a', ID]],
    ['priority 1.5', [1.5, 'a', ID]],
    ['priority null', [null, 'a', ID]],
    ['non-string name', [1, 5, ID]],
    ['NUL in the name', [1, 'a\u0000b', ID]],
    ['DEL in the name', [1, 'a\u007fb', ID]],
    ['C1 control in the name', [1, 'a\u0085b', ID]],
    ['tab in the name', [1, 'a\tb', ID]],
    ['non-UUID id', [1, 'a', 'project-1']],
    ['non-string id', [1, 'a', 7]],
  ])('rejects %s (AC-6)', (_name, tuple) => {
    expect(
      parseProjectCursor(
        Buffer.from(JSON.stringify(tuple)).toString('base64url'),
      ),
    ).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['bad base64url', '!!!'],
    ['padded', `${Buffer.from('[1,"a","x"]').toString('base64url')}=`],
    ['not JSON', Buffer.from('{').toString('base64url')],
    ['not an array', Buffer.from('{"a":1}').toString('base64url')],
  ])('answers null for %s and never throws (AC-6)', (_name, raw) => {
    expect(parseProjectCursor(raw)).toBeNull();
  });
});
