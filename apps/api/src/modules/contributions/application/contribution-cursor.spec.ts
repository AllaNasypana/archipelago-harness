import { encodeCursor } from '../../../common/cursor.js';
import {
  formatContributionCursor,
  parseContributionCursor,
} from './contribution-cursor.js';

const ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const raw = (tuple: unknown) =>
  Buffer.from(JSON.stringify(tuple)).toString('base64url');

describe('contribution cursor (US-04-05-api AC-1, AC-4, ADR-013)', () => {
  it('formats the sort position [date, id] and parses it back (AC-1)', () => {
    const cursor = formatContributionCursor({ date: '2026-03-10', id: ID });

    expect(cursor).toBe(encodeCursor(['2026-03-10', ID]));
    expect(parseContributionCursor(cursor)).toEqual({
      date: '2026-03-10',
      id: ID,
    });
  });

  it.each(['0001-01-01', '9999-12-31', '2028-02-29'])(
    'round-trips the date %s (AC-1)',
    (date) => {
      expect(
        parseContributionCursor(formatContributionCursor({ date, id: ID })),
      ).toEqual({ date, id: ID });
    },
  );

  it.each([
    ['arity 1', ['2026-03-10']],
    ['arity 3', ['2026-03-10', ID, 'x']],
    ['not a date', ['yesterday', ID]],
    ['impossible date', ['2026-02-30', ID]],
    ['date-time', ['2026-03-10T00:00:00Z', ID]],
    ['non-UUID id', ['2026-03-10', 'contribution-1']],
    ['number instead of the date', [20260310, ID]],
    ['number instead of the id', ['2026-03-10', 7]],
    ['not an array', { date: '2026-03-10', id: ID }],
  ])('rejects %s (AC-4)', (_name, tuple) => {
    expect(parseContributionCursor(raw(tuple))).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['bad base64url', '!!!'],
    [
      'padded',
      `${Buffer.from(`["2026-03-10","${ID}"]`).toString('base64url')}=`,
    ],
    ['not JSON', Buffer.from('{').toString('base64url')],
  ])('answers null for %s and never throws (AC-4)', (_name, input) => {
    expect(parseContributionCursor(input)).toBeNull();
  });
});
