import { WEEK_FOCUS_KINDS } from '../constants';
import type { WeekFocusMark } from '../types';
import { markWeekFocus, takeWeekFocus } from './pending-week-focus';

const ALL: readonly WeekFocusMark[] = [...WEEK_FOCUS_KINDS, 'tab'];

beforeEach(() => {
  takeWeekFocus(ALL);
});

describe('pending week focus (US-06-19-web AC-7)', () => {
  it('returns the mark once, then null (AC-7)', () => {
    markWeekFocus('next');

    expect(takeWeekFocus(WEEK_FOCUS_KINDS)).toBe('next');
    expect(takeWeekFocus(WEEK_FOCUS_KINDS)).toBeNull();
  });

  it('returns null when nothing was marked (AC-7)', () => {
    expect(takeWeekFocus(ALL)).toBeNull();
  });

  it('replaces the mark with the newer one (AC-7)', () => {
    markWeekFocus('previous');
    markWeekFocus('range');

    expect(takeWeekFocus(ALL)).toBe('range');
    expect(takeWeekFocus(ALL)).toBeNull();
  });

  it.each(['previous', 'next', 'range', 'current'] as const)(
    'leaves a %s mark to the tabs, which take only their own (AC-7)',
    (mark) => {
      markWeekFocus(mark);

      expect(takeWeekFocus(['tab'])).toBeNull();
      expect(takeWeekFocus(WEEK_FOCUS_KINDS)).toBe(mark);
    },
  );

  it('leaves a tab mark to the tabs, which the week control does not take (AC-7)', () => {
    markWeekFocus('tab');

    expect(takeWeekFocus(WEEK_FOCUS_KINDS)).toBeNull();
    expect(takeWeekFocus(['tab'])).toBe('tab');
    expect(takeWeekFocus(['tab'])).toBeNull();
  });
});
