import { weekView } from '@/test/fixtures/week-view';
import { requireWeekView } from '../../utils/require-week-view';
import { WeekControl } from '../week-control';
import { WeekControlGate } from './index';

vi.mock('../../utils/require-week-view', () => ({ requireWeekView: vi.fn() }));
vi.mock('../week-control', () => ({ WeekControl: () => null }));

const read = vi.mocked(requireWeekView);
const props = (query: Record<string, string | string[] | undefined> = {}) => ({
  params: Promise.resolve({ locale: 'uk' }),
  searchParams: Promise.resolve(query),
});

beforeEach(() => {
  read.mockReset();
});

describe('WeekControlGate (US-06-19-web AC-3, AC-7)', () => {
  it('renders the control with the view and the tab of the URL (AC-3)', async () => {
    read.mockResolvedValue(weekView());

    const element = (await WeekControlGate(props({ week: '2026-11-23', tab: 'history' }))) as {
      type: unknown;
      props: unknown;
    };

    expect(read).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-23', 'history');
    expect(element.type).toBe(WeekControl);
    expect(element.props).toEqual({ view: weekView(), tab: 'history' });
  });

  it('renders nothing when the week could not be read (AC-7)', async () => {
    read.mockResolvedValue(null);

    expect(await WeekControlGate(props())).toBeNull();
  });
});
