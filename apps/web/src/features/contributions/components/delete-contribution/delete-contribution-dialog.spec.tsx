import { createRef } from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithI18n } from '@/test/render-with-i18n';
import { editRow } from '@/test/edit-contribution-harness';
import type { useDeleteContributionState } from '../../hooks/use-delete-contribution-state';
import type { DeleteNotice, EditableContribution } from '../../types';
import { DeleteContributionDialog } from './delete-contribution-dialog';

type State = ReturnType<typeof useDeleteContributionState>;

const confirm = vi.fn<State['confirm']>();
const onOpenChange = vi.fn<State['onOpenChange']>();

function stateOf(overrides: Partial<State> = {}): State {
  return {
    value: { open: vi.fn() },
    row: editRow(1),
    isOpen: true,
    notice: null,
    lockReason: 'other',
    isBusy: false,
    cancelRef: createRef<HTMLButtonElement>(),
    onOpenChange,
    confirm,
    onCloseFocus: vi.fn(),
    ...overrides,
  };
}
const render = (state: State, locale: 'en' | 'uk' = 'en') =>
  renderWithI18n(<DeleteContributionDialog state={state} />, locale);

beforeEach(() => {
  confirm.mockReset().mockResolvedValue(undefined);
  onOpenChange.mockReset();
});

const TITLES = {
  locked: ['This contribution can no longer be deleted', 'Its week was finalized'],
  stale: ['This contribution was changed somewhere else', 'Check it before you delete it.'],
  failed: ["Couldn't delete the contribution. Try again.", null],
} as const;

describe('DeleteContributionDialog (US-04-08-web AC-2, AC-5, AC-6, AC-7)', () => {
  it('renders nothing for a null row (AC-2)', () => {
    render(stateOf({ row: null }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing while closed (AC-2)', () => {
    render(stateOf({ isOpen: false }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('puts a long unbroken Goal name into a description that wraps anywhere (AC-2, NFR-006, BR-032)', () => {
    const name = 'G'.repeat(120);
    const row: EditableContribution = {
      ...editRow(1),
      goal: { id: 'g-1', name, archived: false, completed: false },
    };
    render(stateOf({ row }));

    const dialog = screen.getByRole('dialog', { name: 'Delete this contribution?' });
    const description = document.getElementById(
      dialog.getAttribute('aria-describedby') as string,
    ) as HTMLElement;
    expect(description).toHaveTextContent(name);
    expect(description).toHaveClass('wrap-anywhere');
  });

  it('takes the Goal name as authored, untranslated, in uk (AC-2, BR-032)', () => {
    const row: EditableContribution = {
      ...editRow(1),
      goal: { id: 'g-1', name: 'Delete: 1 h', archived: false, completed: false },
    };
    render(stateOf({ row }), 'uk');

    expect(
      screen.getByRole('dialog', { name: 'Видалити цей внесок?' }),
    ).toHaveAccessibleDescription(/«Delete: 1 h»/);
  });

  it('shows no banner for no notice and no banner of its own (AC-2)', () => {
    render(stateOf());

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: /^Delete(?!:)/ })).toBeVisible();
  });

  it.each(['locked', 'stale', 'failed'] as const)(
    'shows exactly one alert with the %s texts under the consequence list (AC-5, AC-6, AC-7)',
    (notice) => {
      render(stateOf({ notice }));

      const alerts = screen.getAllByRole('alert');
      expect(alerts).toHaveLength(1);
      const [title, text] = TITLES[notice];
      expect(alerts[0]).toHaveTextContent(title);
      if (text) expect(alerts[0]).toHaveTextContent(text);
      const list = screen.getByRole('list');
      expect(list.compareDocumentPosition(alerts[0] as HTMLElement)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    },
  );

  it.each([
    ['locked', false],
    ['stale', true],
    ['failed', true],
    [null, true],
  ] as [DeleteNotice, boolean][])(
    'offers the confirm for the %s notice: %s (AC-5, AC-6, AC-7)',
    (notice, shown) => {
      render(stateOf({ notice }));

      expect(screen.queryByRole('button', { name: /^Delete(?!:)/ }) !== null).toBe(shown);
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeVisible();
    },
  );

  it('hands the Cancel button to cancelRef and puts it ahead of the confirm (AC-2, AC-5)', () => {
    const state = stateOf();
    render(state);

    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(state.cancelRef.current).toBe(cancel);
    const buttons = within(screen.getByRole('dialog')).getAllByRole('button');
    expect(buttons.indexOf(cancel)).toBeLessThan(
      buttons.indexOf(screen.getByRole('button', { name: /^Delete(?!:)/ })),
    );
  });

  it('calls confirm on the confirm button and closes through onOpenChange on Cancel (AC-3)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(stateOf());

    await user.click(screen.getByRole('button', { name: /^Delete(?!:)/ }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows the pending confirm as busy and disables Cancel while busy (AC-3)', () => {
    render(stateOf({ isBusy: true }));

    expect(screen.getByRole('button', { name: /^Delete(?!:)/ })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(cancel.hasAttribute('disabled') || cancel.getAttribute('aria-disabled') === 'true').toBe(
      true,
    );
  });
});
