import { requireToday } from '@/features/goals';
import { ContributionEditGate } from './contribution-edit-gate';
import { EditContribution } from './edit-contribution';

vi.mock('@/features/goals', () => ({ requireToday: vi.fn() }));
vi.mock('./edit-contribution', () => ({ EditContribution: () => null }));

const read = vi.mocked(requireToday);
const child = <p>The list</p>;
type Element = { type: unknown; props: { today: unknown; children: unknown } };

beforeEach(() => {
  read.mockReset().mockResolvedValue('2026-12-10');
});

describe('ContributionEditGate (US-04-07-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the api today with the %s locale and renders the Edit owner with it around the children (AC-1)',
    async (locale) => {
      const element = (await ContributionEditGate({ locale, children: child })) as Element;

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(element.type).toBe(EditContribution);
      expect(element.props.today).toBe('2026-12-10');
      expect(element.props.children).toBe(child);
    },
  );

  it('still renders the owner and the children, with a null today, when the read failed: no row gets Edit (AC-1)', async () => {
    read.mockResolvedValue(null);

    const element = (await ContributionEditGate({ locale: 'en', children: child })) as Element;

    expect(element.type).toBe(EditContribution);
    expect(element.props.today).toBeNull();
    expect(element.props.children).toBe(child);
  });

  it('lets a session redirect propagate (AC-1)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ContributionEditGate({ locale: 'en', children: child })).rejects.toThrow(
      'NEXT_REDIRECT',
    );
  });
});
