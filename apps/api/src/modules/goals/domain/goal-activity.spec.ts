import { wasEligibleDuring, type Transition } from './goal-activity.js';

const at = (iso: string) => new Date(iso);
const CREATED = at('2026-03-01T00:00:00.000Z');
const FROM = at('2026-03-10T00:00:00.000Z');
const TO = at('2026-03-11T00:00:00.000Z');
const tr = (kind: Transition['kind'], iso: string): Transition => ({
  kind,
  occurredAt: at(iso),
});

describe('wasEligibleDuring (US-04-03-api AC-2, AC-3, BR-014 D23)', () => {
  it('is true for a Goal with no history: Active and not archived since creation (AC-2)', () => {
    expect(wasEligibleDuring(CREATED, [], FROM, TO)).toBe(true);
  });

  it.each<[string, Transition[], boolean]>([
    [
      'archived before the day and never restored',
      [tr('archived', '2026-03-05T00:00:00Z')],
      false,
    ],
    [
      'archived before the day and restored mid-day',
      [
        tr('archived', '2026-03-05T00:00:00Z'),
        tr('restored', '2026-03-10T12:00:00Z'),
      ],
      true,
    ],
    [
      'archived before the day and restored exactly at the day end (belongs to the next day)',
      [
        tr('archived', '2026-03-05T00:00:00Z'),
        tr('restored', '2026-03-11T00:00:00Z'),
      ],
      false,
    ],
    [
      'archived before the day and restored one millisecond before the day end',
      [
        tr('archived', '2026-03-05T00:00:00Z'),
        tr('restored', '2026-03-10T23:59:59.999Z'),
      ],
      true,
    ],
    [
      'archived exactly at the day start',
      [tr('archived', '2026-03-10T00:00:00Z')],
      false,
    ],
    [
      'archived one millisecond after the day start',
      [tr('archived', '2026-03-10T00:00:00.001Z')],
      true,
    ],
    [
      'archived late in the day',
      [tr('archived', '2026-03-10T23:00:00Z')],
      true,
    ],
    [
      'archived exactly at the day end',
      [tr('archived', '2026-03-11T00:00:00Z')],
      true,
    ],
    [
      'Completed before the day and never reopened',
      [tr('completed', '2026-03-05T00:00:00Z')],
      false,
    ],
    [
      'Completed before the day and reopened mid-day',
      [
        tr('completed', '2026-03-05T00:00:00Z'),
        tr('reopened', '2026-03-10T09:00:00Z'),
      ],
      true,
    ],
    [
      'Completed and Reopened inside the day',
      [
        tr('completed', '2026-03-10T08:00:00Z'),
        tr('reopened', '2026-03-10T09:00:00Z'),
      ],
      true,
    ],
    [
      'Completed exactly at the day end',
      [tr('completed', '2026-03-11T00:00:00Z')],
      true,
    ],
    [
      'archived and Completed, then only restored: still Completed',
      [
        tr('archived', '2026-03-05T00:00:00Z'),
        tr('completed', '2026-03-06T00:00:00Z'),
        tr('restored', '2026-03-10T12:00:00Z'),
      ],
      false,
    ],
    [
      'archived and Completed, restored and then Reopened mid-day',
      [
        tr('archived', '2026-03-05T00:00:00Z'),
        tr('completed', '2026-03-06T00:00:00Z'),
        tr('restored', '2026-03-09T12:00:00Z'),
        tr('reopened', '2026-03-10T12:00:00Z'),
      ],
      true,
    ],
    [
      'archived, restored and archived again at one instant: the only Active segment has no length',
      [
        tr('archived', '2026-03-05T00:00:00Z'),
        tr('restored', '2026-03-10T12:00:00Z'),
        tr('archived', '2026-03-10T12:00:00Z'),
      ],
      false,
    ],
    [
      'Active before the day, then an archive and restore at one instant inside it',
      [
        tr('archived', '2026-03-10T12:00:00Z'),
        tr('restored', '2026-03-10T12:00:00Z'),
      ],
      true,
    ],
  ])('%s (AC-2)', (_label, transitions, expected) => {
    expect(wasEligibleDuring(CREATED, transitions, FROM, TO)).toBe(expected);
  });

  it('applies a transition older than the window as the starting state, in the given order (AC-2)', () => {
    const history = [
      tr('completed', '2026-02-01T00:00:00Z'),
      tr('reopened', '2026-02-02T00:00:00Z'),
    ];
    expect(
      wasEligibleDuring(at('2026-01-01T00:00:00Z'), history, FROM, TO),
    ).toBe(true);
  });

  describe('a Goal created inside the day (AC-2, AC-3)', () => {
    const created = at('2026-03-10T12:00:00.000Z');

    it('clamps the window start to created_at: Active since creation is enough (AC-2)', () => {
      expect(wasEligibleDuring(created, [], FROM, TO)).toBe(true);
    });

    it('is false when archived at the very instant of creation: the Active segment has no length (AC-2)', () => {
      expect(
        wasEligibleDuring(
          created,
          [tr('archived', '2026-03-10T12:00:00Z')],
          FROM,
          TO,
        ),
      ).toBe(false);
    });

    it('is false when created exactly at the day end: nothing of the day is after creation (AC-3)', () => {
      expect(wasEligibleDuring(TO, [], FROM, TO)).toBe(false);
    });

    it('applies a transition one millisecond before created_at as the starting state (Clock vs database now) (AC-2)', () => {
      const createdAt = at('2026-03-10T12:00:00.100Z');
      expect(
        wasEligibleDuring(
          createdAt,
          [tr('archived', '2026-03-10T12:00:00.050Z')],
          FROM,
          TO,
        ),
      ).toBe(false);
      expect(
        wasEligibleDuring(
          createdAt,
          [
            tr('archived', '2026-03-10T12:00:00.050Z'),
            tr('restored', '2026-03-10T18:00:00Z'),
          ],
          FROM,
          TO,
        ),
      ).toBe(true);
    });
  });

  it('does not change its input (AC-2)', () => {
    const history = [
      tr('archived', '2026-03-05T00:00:00Z'),
      tr('restored', '2026-03-10T12:00:00Z'),
    ];
    const copy = history.map((row) => ({ ...row }));
    wasEligibleDuring(CREATED, history, FROM, TO);
    expect(history).toEqual(copy);
  });
});
