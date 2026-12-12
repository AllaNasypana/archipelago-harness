import { encodeCursor } from '../../../common/cursor.js';
import {
  formatProgressEventCursor,
  parseProgressEventCursor,
} from './progress-event-cursor.js';

const ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const AT = new Date('2026-03-10T08:09:10.123Z');
const raw = (tuple: unknown) =>
  Buffer.from(JSON.stringify(tuple)).toString('base64url');

describe('progress event cursor (US-05-04-api AC-1, AC-4, ADR-013)', () => {
  it('formats the sort position [occurredAt ISO, id] and parses it back (AC-1)', () => {
    const cursor = formatProgressEventCursor({ occurredAt: AT, id: ID });

    expect(cursor).toBe(encodeCursor(['2026-03-10T08:09:10.123Z', ID]));
    expect(parseProgressEventCursor(cursor)).toEqual({
      occurredAt: AT,
      id: ID,
    });
  });

  it.each([
    '2026-03-10T00:00:00.000Z',
    '2028-02-29T23:59:59.999Z',
    '1970-01-01T00:00:00.001Z',
  ])('round-trips the instant %s to the millisecond (AC-1)', (iso) => {
    const occurredAt = new Date(iso);

    expect(
      parseProgressEventCursor(
        formatProgressEventCursor({ occurredAt, id: ID }),
      ),
    ).toEqual({ occurredAt, id: ID });
  });

  it.each([
    ['arity 1', ['2026-03-10T08:09:10.123Z']],
    ['arity 3', ['2026-03-10T08:09:10.123Z', ID, 'x']],
    ['not a date', ['yesterday', ID]],
    ['date only', ['2026-03-10', ID]],
    ['no Z', ['2026-03-10T08:09:10.123', ID]],
    ['offset +02:00', ['2026-03-10T10:09:10.123+02:00', ID]],
    ['impossible date', ['2026-02-30T00:00:00.000Z', ID]],
    ['no milliseconds', ['2026-03-10T08:09:10Z', ID]],
    ['number instead of the instant', [1773130150123, ID]],
    ['number instead of the id', ['2026-03-10T08:09:10.123Z', 7]],
    ['non-UUID id', ['2026-03-10T08:09:10.123Z', 'event-1']],
    ['not an array', { occurredAt: '2026-03-10T08:09:10.123Z', id: ID }],
  ])('rejects %s (AC-4)', (_name, tuple) => {
    expect(parseProgressEventCursor(raw(tuple))).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['bad base64url', '!!!'],
    [
      'padded',
      `${Buffer.from(`["2026-03-10T08:09:10.123Z","${ID}"]`).toString('base64url')}=`,
    ],
    ['not JSON', Buffer.from('{').toString('base64url')],
  ])('answers null for %s and never throws (AC-4)', (_name, input) => {
    expect(parseProgressEventCursor(input)).toBeNull();
  });
});
