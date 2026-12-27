import { act, screen, within } from '@testing-library/react';
import { getMessages, type Locale } from '@/features/i18n';
import { answers, failure, networkError } from '@/test/answers-bff';
import { goOffline, goOnline } from '@/test/offline';
import {
  bff,
  field,
  focusWindow,
  heading,
  open,
  querySection,
  queryRetry,
  retryButton,
  saveStatus,
  setUpReflectionPage,
  tick,
  typeAndSave,
  user,
  type PageProps,
} from '@/test/your-reflection-harness';

const replace = vi.fn<(url: string) => void>();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

setUpReflectionPage(replace, refresh);

const THEIRS = answers('theirs', 5, {
  didNotGoAsPlanned: 'their plan',
  willChangeNextWeek: 'their next',
});
const stringsOf = (locale: Locale = 'en') => getMessages(locale).reflections.week.answers;
const text = stringsOf();
const finalized = getMessages('en').focus.page.finalizedBanner.title;

const loadButton = (locale: Locale = 'en') =>
  screen.getByRole('button', { name: new RegExp(`^${stringsOf(locale).conflict.load}`) });
const queryLoad = () =>
  screen.queryByRole('button', { name: new RegExp(`^${text.conflict.load}`) });
const queryBanner = () => screen.queryByText(text.conflict.title);
/** The toast shown; a dismissed one stays in the document while it animates out. */
const toast = () => document.querySelector('[data-sonner-toast]:not([data-removed="true"])');
const press = async (element: HTMLElement) => {
  await user.click(element);
  await tick();
};

/** The answers are changed elsewhere, then "mine" is typed here and its save is refused. */
async function conflict(props: PageProps = {}) {
  const page = await open(props);
  bff.store(THEIRS);
  const box = screen.getByRole('textbox', { name: stringsOf(props.locale).wentWell });
  await user.type(box, 'mine');
  await tick(1000);
  expect(screen.getByText(stringsOf(props.locale).conflict.title)).toBeInTheDocument();
  return page;
}

/** Presses Load while its read is held; the returned function answers it. */
async function pressLoad() {
  const release = bff.hold('GET');
  const button = loadButton();
  await press(button);
  return { button, release };
}

function expectKeptText() {
  expect(field().value).toBe('mine');
  expect(field()).toHaveAttribute('readonly');
}

function expectTheirs() {
  expect(field().value).toBe('theirs');
  expect(field(text.didNotGoAsPlanned).value).toBe('their plan');
  expect(field(text.willChangeNextWeek).value).toBe('their next');
  for (const each of screen.getAllByRole('textbox')) expect(each).not.toHaveAttribute('readonly');
}

describe('Your Reflection conflict (US-08-07-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the banner in %s over the kept, read-only text and sends nothing more (AC-1)',
    async (locale) => {
      const strings = stringsOf(locale);
      await conflict({ locale });

      const alert = screen
        .getByText(strings.conflict.title)
        .closest<HTMLElement>('[role="alert"]')!;
      expect(within(alert).getByText(strings.conflict.description)).toBeInTheDocument();
      expect(within(alert).getByRole('button', { name: strings.conflict.load })).toBeEnabled();
      expect(screen.getByText(strings.description)).toBeInTheDocument();
      const boxes = screen.getAllByRole('textbox');
      expect(boxes).toHaveLength(3);
      for (const each of boxes) {
        expect(each).toHaveAttribute('readonly');
        expect(each).toBeEnabled();
      }
      expect(screen.getByRole('textbox', { name: strings.wentWell })).toHaveValue('mine');
      for (const state of [strings.saving, strings.saved, strings.saveFailed]) {
        expect(screen.queryByText(state, { exact: true })).toBeNull();
      }
      expect(screen.queryByRole('button', { name: new RegExp(`^${strings.retry}`) })).toBeNull();
      expect(toast()).toBeNull();

      await tick(2000);
      act(() => screen.getByRole('textbox', { name: strings.wentWell }).focus());
      await user.tab();
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
      act(() => void document.dispatchEvent(new Event('visibilitychange')));
      await tick();
      expect(bff.puts()).toHaveLength(1);
      expect(bff.stored()).toEqual(THEIRS);
    },
  );

  it('leaves the focus in the field the user is in (AC-1)', async () => {
    await conflict();

    expect(field()).toHaveFocus();
    expectKeptText();
  });

  it('reads Save Failed when the read fails, and the banner comes with Retry (AC-1, C1)', async () => {
    await open();
    bff.store(THEIRS);
    bff.reply('GET', failure(500, 'unexpected'));

    await typeAndSave('mine');

    expect(saveStatus()).toBe('Save Failed');
    expect(queryBanner()).toBeNull();
    await press(retryButton());

    expect(queryBanner()).toBeInTheDocument();
    expect(queryRetry()).toBeNull();
    expect(heading()).toHaveFocus();
  });
});

describe('Your Reflection Load the latest answers (US-08-07-web AC-2)', () => {
  it('is busy while it reads, then shows the answers, which save with their version (AC-2)', async () => {
    await conflict();
    const reads = bff.gets().length;
    const { button, release } = await pressLoad();

    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveFocus();
    expect(queryBanner()).toBeInTheDocument();
    expectKeptText();
    await press(button);
    expect(bff.gets()).toHaveLength(reads + 1);
    release();
    await tick();

    expectTheirs();
    expect(queryBanner()).toBeNull();
    expect(queryLoad()).toBeNull();
    expect(saveStatus()).toBeNull();
    await typeAndSave(' more');
    expect(bff.puts()[1]!.body).toEqual({ ...THEIRS, wentWell: 'theirs more' });
    expect(saveStatus()).toBe('Saved');
  });

  it('reads anew after a page re-read, during which it is not busy (AC-2)', async () => {
    await conflict();
    const release = bff.hold('GET');
    await focusWindow();
    expect(loadButton()).not.toHaveAttribute('aria-busy');
    release();
    await tick();
    expectKeptText();
    const reads = bff.gets().length;

    await press(loadButton());

    expect(bff.gets()).toHaveLength(reads + 1);
    expectTheirs();
  });

  it('brings the banner back when the answers changed once more (AC-2)', async () => {
    await conflict();
    await press(loadButton());
    bff.store(answers('again', 9));

    await typeAndSave(' too');

    expect(queryBanner()).toBeInTheDocument();
    expect(field().value).toBe('theirs too');
    expect(field()).toHaveAttribute('readonly');
  });

  it('moves a focus on the button to the section heading (AC-2, C4)', async () => {
    await conflict();

    await press(loadButton());

    expect(queryLoad()).toBeNull();
    expect(heading()).toHaveFocus();
  });

  it('leaves a focus that is elsewhere (AC-2, C4)', async () => {
    await conflict();
    const { release } = await pressLoad();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());

    release();
    await tick();

    expect(queryLoad()).toBeNull();
    expect(elsewhere).toHaveFocus();
  });
});

describe('Your Reflection failed Load (US-08-07-web AC-4)', () => {
  it.each([
    ['a 500', 'en', failure(500, 'unexpected'), false],
    ['a network error', 'uk', networkError, false],
    ['being offline', 'en', networkError, true],
  ] as const)(
    'after %s keeps the conflict under a toast in %s, and can be pressed again (AC-4)',
    async (_name, locale, reply, isOffline) => {
      const strings = stringsOf(locale);
      await conflict({ locale });
      bff.reply('GET', reply);
      if (isOffline) goOffline();

      await press(loadButton(locale));

      expect(toast()).toHaveTextContent(strings.conflict.loadFailed);
      expect(screen.getByText(strings.conflict.title)).toBeInTheDocument();
      const box = screen.getByRole('textbox', { name: strings.wentWell });
      expect(box).toHaveValue('mine');
      expect(box).toHaveAttribute('readonly');
      expect(loadButton(locale)).not.toHaveAttribute('aria-busy');
      expect(loadButton(locale)).toHaveFocus();

      if (isOffline) goOnline();
      await tick();
      const release = bff.hold('GET');
      await press(loadButton(locale));
      await tick(500);

      // While the read runs: the banner, whose unmount would dismiss the toast, is still shown.
      expect(loadButton(locale)).toHaveAttribute('aria-busy', 'true');
      expect(toast()).toBeNull();
      release();
      await tick();

      expect(box).toHaveValue('theirs');
      expect(box).not.toHaveAttribute('readonly');
    },
  );

  it('shows nothing when it fails after the page was left (AC-4)', async () => {
    const page = await conflict();
    const { release } = await pressLoad();
    page.update({ isHidden: true });
    await tick();

    release(failure(500, 'unexpected'));
    await tick();

    expect(toast()).toBeNull();
    page.update({});
    await tick();
    expectTheirs();
    expect(queryBanner()).toBeNull();
  });

  it.each([
    ['while the conflict is shown', {}],
    ['after the week turned finalized', { status: 'finalized' }],
    ['after the page was left', { isHidden: true }],
  ] as const)('leaves once on session_expired %s (Session)', async (_name, props) => {
    const page = await conflict();
    const { release } = await pressLoad();
    page.update(props);
    await tick();

    release(failure(401, 'session_expired'));
    await tick();

    expect(replace).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('/api/session/clear?'));
    expect(toast()).toBeNull();
  });
});

describe('Your Reflection conflict and finalization (US-08-07-web AC-5)', () => {
  it('runs a refresh held by the save once, and one more on a return to the tab (AC-5)', async () => {
    await open();
    bff.store(THEIRS);
    await user.type(field(), 'mine');
    await focusWindow();
    expect(refresh).not.toHaveBeenCalled();

    await tick(1000);

    expect(queryBanner()).toBeInTheDocument();
    expect(refresh).toHaveBeenCalledTimes(1);
    await focusWindow();
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('gives way to the finalized banner, with its toast and Load gone (AC-5)', async () => {
    const page = await conflict();
    bff.reply('GET', failure(500, 'unexpected'));
    await press(loadButton());
    expect(toast()).not.toBeNull();
    expect(loadButton()).toHaveFocus();

    page.update({ status: 'finalized' });
    await tick(500);

    expect(screen.getByText(finalized)).toBeInTheDocument();
    expect(screen.getByText(text.finalizedDescription)).toBeInTheDocument();
    expect(queryBanner()).toBeNull();
    expect(queryLoad()).toBeNull();
    expect(querySection()).not.toBeNull();
    expectKeptText();
    expect(heading()).toHaveFocus();
    expect(toast()).toBeNull();
  });

  it('stays when the review fails (AC-5)', async () => {
    const page = await conflict();

    page.update({ status: null });
    await tick();

    expect(queryBanner()).toBeInTheDocument();
    expect(queryLoad()).not.toBeNull();
    expectKeptText();
  });

  it.each([
    ['with answers', undefined],
    ['with a 500', failure(500, 'unexpected')],
  ])('ignores a running Load that ends %s (AC-5)', async (_name, reply) => {
    const page = await conflict();
    const { release } = await pressLoad();
    page.update({ status: 'finalized' });
    await tick();

    release(reply);
    await tick();

    expect(screen.getByText(finalized)).toBeInTheDocument();
    expectKeptText();
    expect(toast()).toBeNull();
  });
});
