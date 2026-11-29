import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button';
import { renderWithI18n } from '@/test/render-with-i18n';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';

const onOpen = vi.fn();
const onLogOut = vi.fn();

type HarnessProps = { withNeighbors?: boolean };

/** Items start with distinct letters so the typeahead is unambiguous: Open, EN, УКР, Log out. */
function Harness({ withNeighbors = true }: HarnessProps) {
  return (
    <>
      {withNeighbors ? <button type="button">before</button> : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button">Actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Workspace</DropdownMenuLabel>
          <DropdownMenuItem onChoose={onOpen}>Open</DropdownMenuItem>
          <DropdownMenuRadioGroup value="en">
            <DropdownMenuRadioItem value="en" lang="en" onChoose={vi.fn()}>
              EN
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="uk" lang="uk" onChoose={vi.fn()}>
              УКР
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="danger" onChoose={onLogOut}>
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {withNeighbors ? <button type="button">after</button> : null}
      <p>outside text</p>
    </>
  );
}

function renderMenu(props: HarnessProps = {}) {
  renderWithI18n(<Harness {...props} />);
  // body has pointer-events: none while the modal menu is open (outside clicks need this).
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    trigger: screen.getByRole('button', { name: 'Actions' }),
  };
}

const allItems = () => [
  ...screen.queryAllByRole('menuitem'),
  ...screen.queryAllByRole('menuitemradio'),
];
const item = (name: string) =>
  screen.queryByRole('menuitem', { name }) ?? screen.getByRole('menuitemradio', { name });
const isOpen = () => screen.queryByRole('menu') !== null;

async function openByClick() {
  const view = renderMenu();
  await view.user.click(view.trigger);
  await waitFor(() => expect(item('Open')).toHaveFocus());
  return view;
}

beforeEach(() => {
  onOpen.mockReset();
  onLogOut.mockReset();
});

describe('DropdownMenu opening (AC-1)', () => {
  it('is a closed menu button: aria-haspopup menu, aria-expanded false, no menu', () => {
    const { trigger } = renderMenu();

    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(isOpen()).toBe(false);
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
    ['ArrowDown', '{ArrowDown}'],
  ])('opens with %s and focuses the first option', async (_name, key) => {
    const { user, trigger } = renderMenu();

    trigger.focus();
    await user.keyboard(key);

    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => expect(item('Open')).toHaveFocus());
  });

  it('opens with a pointer click and focuses the first option, not the panel', async () => {
    const { user, trigger } = renderMenu();

    await user.click(trigger);

    await waitFor(() => expect(item('Open')).toHaveFocus());
  });

  it('lists the options with their roles; the label and the separator are not options', async () => {
    await openByClick();

    expect(item('Open')).toHaveAttribute('role', 'menuitem');
    expect(item('EN')).toHaveAttribute('role', 'menuitemradio');
    expect(item('EN')).toHaveAttribute('aria-checked', 'true');
    expect(item('УКР')).toHaveAttribute('aria-checked', 'false');
    expect(allItems()).toHaveLength(4);
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  it('gives a checked radio option a hidden check mark and an unchecked one none', async () => {
    await openByClick();

    const mark = item('EN').querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(item('УКР').querySelector('svg')).toBeNull();
  });

  it('styles the danger option as destructive and sets the language of a radio option', async () => {
    await openByClick();

    expect(item('Log out')).toHaveClass('text-destructive');
    expect(item('УКР')).toHaveAttribute('lang', 'uk');
  });
});

describe('DropdownMenu navigation (AC-1)', () => {
  it('moves with ArrowDown and ArrowUp and stops at the first and the last option (no wrap)', async () => {
    const { user } = await openByClick();

    await user.keyboard('{ArrowUp}');
    expect(item('Open')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(item('EN')).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(item('Log out')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(item('Log out')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(item('УКР')).toHaveFocus();
  });

  it('goes to the last option with End and to the first with Home', async () => {
    const { user } = await openByClick();

    await user.keyboard('{End}');
    expect(item('Log out')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(item('Open')).toHaveFocus();
  });

  it.each([
    ['e', 'EN'],
    ['l', 'Log out'],
    ['у', 'УКР'],
  ])('goes to the option that starts with the typed "%s"', async (letter, name) => {
    const { user } = await openByClick();

    await user.keyboard(letter);

    expect(item(name)).toHaveFocus();
  });

  it('never focuses the label nor matches it in the typeahead', async () => {
    const { user } = await openByClick();
    const label = screen.getByText('Workspace');

    await user.keyboard('w');

    expect(item('Open')).toHaveFocus();
    expect(label).not.toHaveAttribute('tabindex');
    expect(label).not.toHaveAttribute('role', 'menuitem');
    await user.keyboard('{ArrowUp}');
    expect(item('Open')).toHaveFocus();
  });
});

describe('DropdownMenu choosing (AC-1, AC-4)', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('chooses the focused option with %s and closes the menu', async (_name, key) => {
    const { user } = await openByClick();
    await user.keyboard('{End}');

    await user.keyboard(key);

    await waitFor(() => expect(onLogOut).toHaveBeenCalledTimes(1));
    expect(onOpen).not.toHaveBeenCalled();
    expect(isOpen()).toBe(false);
  });

  it('chooses with a click', async () => {
    const { user } = await openByClick();

    await user.click(item('Open'));

    await waitFor(() => expect(onOpen).toHaveBeenCalledTimes(1));
    expect(isOpen()).toBe(false);
  });

  it('runs the choice after the menu is gone, with the focus already on the button (C3)', async () => {
    let seen: { menuOpen: boolean; focusIsTrigger: boolean } | null = null;
    onLogOut.mockImplementation(() => {
      seen = {
        menuOpen: isOpen(),
        focusIsTrigger: document.activeElement === screen.getByRole('button', { name: 'Actions' }),
      };
    });
    const { user, trigger } = await openByClick();

    await user.click(item('Log out'));

    await waitFor(() => expect(onLogOut).toHaveBeenCalledTimes(1));
    expect(seen).toEqual({ menuOpen: false, focusIsTrigger: true });
    expect(trigger).toHaveFocus();
  });

  it('runs only the last choice once and does not replay it on a later close', async () => {
    const { user, trigger } = await openByClick();
    await user.click(item('Open'));
    await waitFor(() => expect(onOpen).toHaveBeenCalledTimes(1));

    await user.click(trigger);
    await screen.findByRole('menu');
    await user.keyboard('{Escape}');

    await waitFor(() => expect(isOpen()).toBe(false));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
  });
});

describe('DropdownMenu closing (AC-1)', () => {
  it('closes on Escape with the focus on its button and chooses nothing', async () => {
    const { user, trigger } = await openByClick();

    await user.keyboard('{Escape}');

    await waitFor(() => expect(isOpen()).toBe(false));
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('closes on a click outside with the focus on its button', async () => {
    const { user, trigger } = await openByClick();

    await user.click(screen.getByText('outside text'));

    await waitFor(() => expect(isOpen()).toBe(false));
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('is modal: the page outside takes no pointer events while open (rule 3)', async () => {
    const { user } = await openByClick();
    expect(document.body.style.pointerEvents).toBe('none');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(document.body.style.pointerEvents).not.toBe('none'));
  });
});

describe('DropdownMenu Tab (AC-1)', () => {
  it('closes on Tab and focuses the next tabbable after the button', async () => {
    const { user } = await openByClick();

    await user.tab();

    await waitFor(() => expect(isOpen()).toBe(false));
    await waitFor(() => expect(screen.getByRole('button', { name: 'after' })).toHaveFocus());
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('closes on Shift+Tab and focuses the previous tabbable before the button', async () => {
    const { user } = await openByClick();

    await user.tab({ shift: true });

    await waitFor(() => expect(isOpen()).toBe(false));
    await waitFor(() => expect(screen.getByRole('button', { name: 'before' })).toHaveFocus());
  });

  it.each([
    ['Tab', false],
    ['Shift+Tab', true],
  ])(
    'leaves the focus on its button with %s when nothing tabbable is left',
    async (_name, shift) => {
      const { user, trigger } = renderMenu({ withNeighbors: false });
      await user.click(trigger);
      await waitFor(() => expect(item('Open')).toHaveFocus());

      await user.tab({ shift });

      await waitFor(() => expect(isOpen()).toBe(false));
      await waitFor(() => expect(trigger).toHaveFocus());
    },
  );
});
