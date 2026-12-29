import {
  CountingWeekRepository,
  weekReadSetup,
} from '../../../../test/support/week-use-case-fakes.js';
import { encodeCursor } from '../../../common/cursor.js';
import { WeekStatus } from '../../weeks/contracts/index.js';
import { ListPastWeeks } from './list-past-weeks.js';

// The clock is Wednesday 2026-03-18, so the current week starts on 2026-03-16.
const setup = (firstWeek: string) => {
  const reads = weekReadSetup({
    history: [{ timeZone: 'UTC', effectiveFromWeek: firstWeek }],
  });
  const weeks = new CountingWeekRepository();
  return {
    ...reads,
    weeks,
    list: new ListPastWeeks(...reads.collaborators, new WeekStatus(weeks)),
  };
};

const weekStartsOf = (items: { weekStart: string }[]) =>
  items.map((item) => item.weekStart);

describe('ListPastWeeks paging (US-08-01-api AC-1, ADR-013)', () => {
  it('gives every past week once when nextCursor is followed (AC-1)', async () => {
    const { list, userId } = setup('2026-02-09');
    const pages = [
      ['2026-03-09', '2026-03-02'],
      ['2026-02-23', '2026-02-16'],
      ['2026-02-09'],
    ];
    let before: string | null = null;

    for (const [index, expected] of pages.entries()) {
      const page = await list.execute({ userId, limit: 2, before });

      expect(weekStartsOf(page.items)).toEqual(expected);
      const last = expected[expected.length - 1]!;
      const isLast = index === pages.length - 1;
      expect(page.nextCursor).toBe(isLast ? null : encodeCursor([last]));
      before = last;
    }
  });

  it('gives no cursor when exactly limit weeks remain (AC-1)', async () => {
    const { list, userId } = setup('2026-02-16');

    const page = await list.execute({ userId, limit: 4, before: null });

    expect(page.items).toHaveLength(4);
    expect(page.nextCursor).toBeNull();
  });

  it('gives a cursor when one week more than limit remains (AC-1)', async () => {
    const { list, userId } = setup('2026-02-16');

    const page = await list.execute({ userId, limit: 3, before: null });

    expect(weekStartsOf(page.items)).toEqual([
      '2026-03-09',
      '2026-03-02',
      '2026-02-23',
    ]);
    expect(page.nextCursor).toBe(encodeCursor(['2026-02-23']));
  });
});

describe('ListPastWeeks reads (US-08-01-api Persistence, NFR-010)', () => {
  it('reads the Workspace, history, clock and week rows once each for a page of weeks', async () => {
    const { list, userId, lookups, history, clock, weeks } =
      setup('2026-02-09');
    const now = vi.spyOn(clock, 'now');

    const page = await list.execute({ userId, limit: 25, before: null });

    expect(page.items).toHaveLength(5);
    expect(lookups).toHaveLength(1);
    expect(history.listed).toHaveLength(1);
    expect(now).toHaveBeenCalledTimes(1);
    expect(weeks.reads).toHaveLength(1);
  });

  it('reads no week row for an empty page', async () => {
    const { list, userId, lookups, history, clock, weeks } =
      setup('2026-03-16');
    const now = vi.spyOn(clock, 'now');

    const page = await list.execute({ userId, limit: 25, before: null });

    expect(page.items).toEqual([]);
    expect(lookups).toHaveLength(1);
    expect(history.listed).toHaveLength(1);
    expect(now).toHaveBeenCalledTimes(1);
    expect(weeks.reads).toEqual([]);
  });
});
