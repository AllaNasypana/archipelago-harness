import { act, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { Activity } from 'react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import type { Locale } from '@/features/i18n';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { answers, answersBff, failure, type Answers } from '@/test/answers-bff';
import { resetOnline } from '@/test/offline';
import { TestProviders } from '@/test/render-with-i18n';
import {
  field,
  heading,
  querySection,
  renderReflection,
  reviewOf,
  saveStatus,
  section,
  tick,
  useManualClock,
  WEEK,
  type PageProps,
} from '@/test/your-reflection-harness';
import { YourReflection } from './your-reflection';

const replace = vi.fn<(url: string) => void>();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

const original = window.location;
let bff: ReturnType<typeof answersBff>;
let user: ReturnType<typeof useManualClock>;

function serve(initial?: Answers) {
  bff = answersBff(initial);
  vi.stubGlobal('fetch', bff.fetch);
  return bff;
}

async function open(props: PageProps = {}) {
  const page = renderReflection(props);
  await tick();
  return page;
}

beforeEach(() => {
  user = useManualClock();
  replace.mockReset();
  refresh.mockReset();
  serve();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: {
      pathname: '/en/reflection',
      search: `?week=${WEEK}`,
      origin: original.origin,
      href: original.href,
      replace,
    },
  });
});
afterEach(async () => {
  bff.releaseAll();
  await tick(10_000);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetOnline();
  Reflect.deleteProperty(document, 'visibilityState');
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

const reread = async () => {
  act(() => void window.dispatchEvent(new Event('focus')));
  await tick();
};

describe('Your Reflection count and limit (AC-1)', () => {
  const LIMIT = 'The limit is reached.';

  it('shows each count against 2,000 in the description of its field (AC-1)', async () => {
    serve(answers('a'.repeat(1204)));
    await open();

    expect(field()).toHaveAccessibleDescription(/1,204 \/ 2,000/);
    expect(field("What didn't go as planned?")).toHaveAccessibleDescription(/^0 \/ 2,000/);
    expect(field()).not.toBeRequired();
    expect(screen.queryByText(LIMIT, { exact: false })).toBeNull();
  });

  it('says in a status region that the limit is reached, and takes no more (AC-1)', async () => {
    serve(answers('a'.repeat(1999)));
    await open();
    expect(screen.queryByText(LIMIT, { exact: false })).toBeNull();

    await user.type(field(), 'b');

    const limit = within(section()).getByText(LIMIT, { exact: false });
    expect(limit.closest('[role="status"]')).not.toBeNull();
    await user.type(field(), 'c');
    expect(field().value).toBe(`${'a'.repeat(1999)}b`);
    await user.type(field(), '{Backspace}');
    expect(screen.queryByText(LIMIT, { exact: false })).toBeNull();
  });

  it('counts spaces and line breaks (AC-1)', async () => {
    await open();

    await user.type(field(), ' {Enter} ');

    expect(field()).toHaveAccessibleDescription(/3 \/ 2,000/);
  });
});

describe('Your Reflection entry (AC-1, Form)', () => {
  it('drops refused control characters and keeps the caret after the text (AC-1)', async () => {
    serve(answers('AB'));
    await open();
    await user.click(field());
    field().setSelectionRange(1, 1);

    await user.paste('x\x00\x7f\ty\nz');

    expect(field().value).toBe('Ax\ty\nzB');
    expect(field().selectionStart).toBe(6);
  });

  it('starts no save for a stored CR + LF that nobody changed (Form)', async () => {
    serve(answers('a\r\nb'));
    await open();
    expect(field().value).toBe('a\nb');

    await user.click(field());
    await user.tab();
    await tick(2000);

    expect(bff.puts()).toEqual([]);
    expect(saveStatus()).toBeNull();
  });
});

describe('Your Reflection opened again (AC-4)', () => {
  it('shows the loading state, then the answers of a new read (AC-4)', async () => {
    serve(answers('first'));
    const page = await open();
    expect(field().value).toBe('first');
    page.update({ isHidden: true });
    await tick();
    bff.store(answers('later', 7));
    const release = bff.hold('GET');

    page.update({});
    await tick();

    expect(within(section()).getByText('Loading…').closest('[role="status"]')).not.toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    release();
    await tick();
    expect(field().value).toBe('later');
  });

  it('shows no failed text and no failed state of the earlier opening (AC-4)', async () => {
    serve(answers('stored'));
    bff.reply('PUT', failure(500, 'unexpected'));
    const page = await open();
    await user.type(field(), ' lost');
    await tick(1000);
    expect(saveStatus()).toBe('Save Failed');

    page.update({ isHidden: true });
    await tick();
    page.update({});
    await tick();

    expect(field().value).toBe('stored');
    expect(saveStatus()).toBeNull();
  });

  it.each([
    ['has ended', 0],
    ['never ends, at 5 s', 5000],
  ])('reads only when the save sent on leaving %s (AC-4)', async (name, limit) => {
    const page = await open();
    const release = bff.hold('PUT');
    await user.type(field(), 'on leaving');
    page.update({ isHidden: true });
    await tick();

    page.update({});
    await tick(limit ? limit - 1 : 100);

    expect(bff.gets()).toHaveLength(1);
    if (limit) await tick(1);
    else {
      release();
      await tick();
    }
    expect(bff.gets()).toHaveLength(2);
    expect(field().value).toBe(limit ? '' : 'on leaving');
  });

  it('reads anew in a hidden language page of the same week (AC-4)', async () => {
    serve(answers('first'));
    const client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
    const pages = (shown: Locale, mounted: Locale[]) => (
      <QueryClientProvider client={client}>
        {mounted.map((locale) => (
          <Activity key={locale} mode={locale === shown ? 'visible' : 'hidden'}>
            <TestProviders locale={locale}>
              <YourReflection week={WEEK} review={reviewOf('pending')} />
            </TestProviders>
          </Activity>
        ))}
      </QueryClientProvider>
    );
    const view = render(pages('en', ['en']));
    await tick();
    view.rerender(pages('uk', ['en', 'uk']));
    await tick();
    expect(screen.getByRole('textbox', { name: 'Що вдалося?' })).toHaveValue('first');
    bff.store(answers('later', 7));
    const release = bff.hold('GET');

    view.rerender(pages('en', ['en', 'uk']));
    await tick();

    expect(screen.queryByRole('textbox', { name: 'What went well?' })).toBeNull();
    release();
    await tick();
    expect(field().value).toBe('later');
  });
});

describe('Your Reflection load error (AC-4)', () => {
  it('has a title, a text and Try again, no fields, and recovers to the page title (AC-4)', async () => {
    serve(answers('stored'));
    bff.reply('GET', failure(500, 'unexpected'));
    await open();
    expect(heading()).toBeInTheDocument();
    expect(screen.getByText("Couldn't load your answers")).toBeInTheDocument();
    expect(screen.getByText('Check your connection and try again.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
    const release = bff.hold('GET');
    const retry = screen.getByRole('button', { name: /Try again/ });

    await user.click(retry);
    await tick();

    expect(retry).toHaveAttribute('aria-busy', 'true');
    release();
    await tick();
    expect(field().value).toBe('stored');
    expect(document.getElementById(PAGE_TITLE_ID)).toHaveFocus();
  });
});

describe('Your Reflection page re-reads (AC-5)', () => {
  it('shows newer answers in place with the focus kept, never older ones (AC-5)', async () => {
    serve(answers('mine', 3));
    await open();
    await user.click(field());
    const textbox = field();

    bff.store(answers('newer', 4));
    await reread();

    expect(field()).toBe(textbox);
    expect(textbox).toHaveValue('newer');
    expect(textbox).toHaveFocus();
    bff.store(answers('older', 2));
    await reread();
    expect(bff.gets()).toHaveLength(3);
    expect(textbox).toHaveValue('newer');
  });

  it('keeps the fields and the text when the re-read of the answers fails (AC-5)', async () => {
    serve(answers('mine'));
    await open();
    await user.type(field(), ' typed');
    bff.reply('GET', failure(500, 'unexpected'));

    await reread();

    expect(field().value).toBe('mine typed');
    expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
  });

  it('keeps the text over a re-read begun before the typing (AC-5)', async () => {
    serve(answers('mine', 3));
    await open();
    const release = bff.hold('GET');
    await reread();
    expect(bff.gets()).toHaveLength(2);

    await user.type(field(), ' typed');
    bff.store(answers('newer', 4));
    release();
    await tick();

    expect(field().value).toBe('mine typed');
  });
});

describe('Your Reflection session of the read', () => {
  it.each(['session_expired', 'session_missing'])(
    'leaves through the clear route on %s, with no load error (Session)',
    async (code) => {
      bff.reply('GET', failure(401, code));

      await open();

      expect(replace).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('/api/session/clear?locale=en&returnTo='),
      );
      expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
      expect(querySection()).not.toBeNull();
    },
  );
});
