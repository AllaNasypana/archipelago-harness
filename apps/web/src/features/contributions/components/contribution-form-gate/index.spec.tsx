import { requireContributionForm } from '../../utils/require-contribution-form';
import { AddContributionDialog } from './add-contribution-dialog';
import { ContributionFormGate } from './index';

vi.mock('../../utils/require-contribution-form', () => ({ requireContributionForm: vi.fn() }));
vi.mock('./add-contribution-dialog', () => ({ AddContributionDialog: () => null }));

const read = vi.mocked(requireContributionForm);
const data = {
  today: '2026-12-10',
  goals: [{ id: 'g-1', label: 'Run', projectId: 'p-1' }],
  projects: [{ id: 'p-1', name: 'Health Plan' }],
};

beforeEach(() => {
  read.mockReset().mockResolvedValue(data);
});

describe('ContributionFormGate (US-04-04-web AC-1, AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'reads the data with the %s locale and renders the dialog with it (AC-1)',
    async (locale) => {
      const element = (await ContributionFormGate({ locale })) as {
        type: unknown;
        props: { form: unknown };
      };

      expect(read).toHaveBeenCalledExactlyOnceWith(locale);
      expect(element.type).toBe(AddContributionDialog);
      expect(element.props.form).toEqual(data);
    },
  );

  it('still renders the dialog, with null, when the read failed or Goals are gone (AC-4)', async () => {
    read.mockResolvedValue(null);

    const element = (await ContributionFormGate({ locale: 'en' })) as {
      type: unknown;
      props: { form: unknown };
    };

    expect(element.type).toBe(AddContributionDialog);
    expect(element.props.form).toBeNull();
  });

  it('lets a session redirect propagate (AC-4)', async () => {
    read.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(ContributionFormGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
