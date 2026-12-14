import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ContributionListItem, RestoreContributionValue, RestoreTarget } from '../../types';
import { ContributionRestoreAction } from './contribution-restore-action';
import { RestoreContributionContext } from '../restore-contribution-context';

const row: ContributionListItem = {
  id: 'c-1',
  date: '2026-11-23',
  durationMinutes: 150,
  note: null,
  goal: { id: 'g-1', name: 'Run', archived: true, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: true },
  version: 4,
  weekFinalized: false,
};
const restore = vi.fn<RestoreContributionValue['restore']>();

function render(
  target: RestoreTarget,
  pending: RestoreContributionValue['pending'] = null,
  locale: 'en' | 'uk' = 'en',
) {
  return renderWithI18n(
    <RestoreContributionContext value={{ restore, pending }}>
      <ContributionRestoreAction row={row} target={target} />
    </RestoreContributionContext>,
    locale,
  );
}
beforeEach(() => {
  restore.mockReset();
});

describe('ContributionRestoreAction (US-04-14-web AC-1, AC-2, AC-3)', () => {
  it.each([
    ['en', 'goal', 'Restore Goal', 'Restore Goal “Run”'],
    ['en', 'project', 'Restore Project', 'Restore Project “Health Plan”'],
    ['uk', 'goal', 'Відновити ціль', 'Відновити ціль «Run»'],
    ['uk', 'project', 'Відновити проєкт', 'Відновити проєкт «Health Plan»'],
  ] as const)(
    'shows %s %s as a button whose name starts with its visible label (AC-1, AC-2, NFR-005)',
    (locale, target, label, name) => {
      render(target, null, locale);

      const button = screen.getByRole('button', { name });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveTextContent(label);
      expect(name.startsWith(label)).toBe(true);
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toHaveAttribute('aria-disabled');
    },
  );

  it('hands the row, the target and the click event to the owner at once, no dialog (AC-3)', async () => {
    const user = userEvent.setup();
    let clicked: HTMLElement | null = null;
    restore.mockImplementation((_row, _target, event) => {
      clicked = event.currentTarget;
    });
    render('project');

    await user.click(screen.getByRole('button', { name: 'Restore Project “Health Plan”' }));

    expect(restore).toHaveBeenCalledTimes(1);
    expect(restore.mock.calls[0]?.[0]).toMatchObject({ id: 'c-1' });
    expect(restore.mock.calls[0]?.[1]).toBe('project');
    expect(clicked).toBe(screen.getByRole('button', { name: 'Restore Project “Health Plan”' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a spinner, aria-busy and the kept label only when rowId and target both match (AC-3)', () => {
    render('goal', { rowId: 'c-1', target: 'goal' });

    const button = screen.getByRole('button', { name: /^Restore Goal/ });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveTextContent('Restore Goal');
    expect(button.querySelector('svg.animate-spin')).not.toBeNull();
    expect(button).toHaveTextContent('Loading');
  });

  it.each([
    ['another row', { rowId: 'c-2', target: 'goal' }],
    ['the same row, the other target', { rowId: 'c-1', target: 'project' }],
  ] as const)(
    'is aria-disabled without a spinner while %s restores, and ignores a click (AC-3)',
    async (_name, pending) => {
      const user = userEvent.setup();
      render('goal', pending);

      const button = screen.getByRole('button', { name: /^Restore Goal/ });
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toBeDisabled();
      expect(button.querySelector('svg.animate-spin')).toBeNull();
      await user.click(button);

      expect(restore).not.toHaveBeenCalled();
    },
  );

  it('shows a user-authored name as authored in the label (BR-032)', () => {
    renderWithI18n(
      <RestoreContributionContext value={{ restore, pending: null }}>
        <ContributionRestoreAction
          row={{ ...row, goal: { ...row.goal, name: 'Restore Goal “x”' } }}
          target="goal"
        />
      </RestoreContributionContext>,
      'uk',
    );

    expect(screen.getByRole('button', { name: 'Відновити ціль «Restore Goal “x”»' })).toBeVisible();
  });
});
