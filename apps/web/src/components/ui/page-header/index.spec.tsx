import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Link from 'next/link';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { renderWithI18n as render } from '@/test/render-with-i18n';
import { PAGE_TITLE_ID, PageHeader } from './index';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const BACK = { en: 'Projects', uk: 'Проєкти' } as const;

function renderHeader(locale: 'en' | 'uk', subtitle?: string) {
  return render(
    <PageHeader
      backHref={`/${locale}/projects`}
      backLabel={BACK[locale]}
      title="New project"
      subtitle={subtitle}
    >
      <span>badge</span>
    </PageHeader>,
  );
}

describe('PageHeader', () => {
  it.each(['en', 'uk'] as const)(
    'offers a back link named for the Projects list in %s (AC-2)',
    (locale) => {
      renderHeader(locale);

      expect(screen.getByRole('link', { name: BACK[locale] })).toHaveAttribute(
        'href',
        `/${locale}/projects`,
      );
    },
  );

  it('wraps an unbroken back-link label at 320 px (US-00-16 AC-3)', () => {
    const name = 'A'.repeat(100);
    render(<PageHeader backHref="/en/projects/p-1" backLabel={name} title="Edit Project" />);

    expect(screen.getByRole('link', { name })).toHaveClass('wrap-anywhere');
  });

  it('puts the back link before the title in DOM order, so it is first in the tab order (AC-2)', () => {
    renderHeader('en');

    const link = screen.getByRole('link', { name: 'Projects' });
    const title = screen.getByRole('heading', { level: 1 });
    expect(link.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders the subtitle in the same wrapper as the h1, after it (AC-2)', () => {
    renderHeader('en', 'Pick a name');

    const title = screen.getByRole('heading', { level: 1 });
    const subtitle = screen.getByText('Pick a name');
    expect(subtitle.tagName).toBe('P');
    expect(subtitle).toHaveClass('page-subtitle');
    expect(subtitle.parentElement).toBe(title.parentElement);
    expect(title.compareDocumentPosition(subtitle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(title.parentElement).toHaveClass('min-w-0');
  });

  it('renders no paragraph without a subtitle (AC-2)', () => {
    const { container } = renderHeader('en');

    expect(container.querySelector('p')).toBeNull();
  });

  it('renders the subtitle slot as given, after the h1, with no wrapper of its own (AC-1)', () => {
    render(<PageHeader title="Dashboard" subtitleSlot={<span data-testid="slot">week</span>} />);

    const title = screen.getByRole('heading', { level: 1 });
    const slot = screen.getByTestId('slot');
    expect(slot.parentElement).toBe(title.parentElement);
    expect(title.compareDocumentPosition(slot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the children inside the h1 (AC-4)', () => {
    renderHeader('en');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('badge');
  });

  it('renders no back link when backHref and backLabel are omitted (AC-7)', () => {
    render(<PageHeader title="Projects" />);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name: 'Projects' })).toBeVisible();
  });

  it('renders the actions slot after the title block (AC-1, AC-7)', () => {
    render(
      <PageHeader
        title="Projects"
        subtitle="Sub"
        actions={<Link href="/en/projects/create">Create Project</Link>}
      />,
    );

    const title = screen.getByRole('heading', { level: 1 });
    const action = screen.getByRole('link', { name: 'Create Project' });
    expect(title.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('Sub')).toBeVisible();
  });

  it('asks the leave guard before the back link navigates while armed (AC-1)', async () => {
    const guard = fakeLeaveGuard({ isArmed: vi.fn(() => true) });
    const Guard = guardWrapper(guard);
    render(
      <Guard>
        <PageHeader backHref="/en/projects" backLabel="Projects" title="New project" />
      </Guard>,
    );

    await userEvent.setup().click(screen.getByRole('link', { name: 'Projects' }));

    expect(guard.request).toHaveBeenCalledTimes(1);
  });
});

describe('PAGE_TITLE_ID', () => {
  it('is the id of the one h1 of a page, focusable by script (AC-7)', () => {
    renderHeader('en');

    expect(PAGE_TITLE_ID).toBe('page-title');
    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveAttribute('id', PAGE_TITLE_ID);
    expect(title).toHaveAttribute('tabindex', '-1');
  });
});
