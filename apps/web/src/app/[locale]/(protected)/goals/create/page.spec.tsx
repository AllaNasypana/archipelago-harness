import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { CreateGoalFallback, CreateGoalGate } from '@/features/goals';
import { requireActiveProjects } from '@/features/goals/utils/require-active-projects';
import { requireToday } from '@/features/goals/utils/require-today';
import { TestProviders } from '@/test/render-with-i18n';
import CreateGoalPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/en/goals/create',
}));
vi.mock('@/features/goals/utils/require-active-projects', () => ({
  requireActiveProjects: vi.fn(),
}));
vi.mock('@/features/goals/utils/require-today', () => ({ requireToday: vi.fn() }));

type PageParams = { locale: string };
const props = (locale: string) => ({
  params: Promise.resolve<PageParams>({ locale }),
  searchParams: Promise.resolve({ projectId: 'p-1' }),
});

describe('create goal page', () => {
  it.each([
    ['en', 'Create Goal · Archipelago'],
    ['uk', 'Створити ціль · Archipelago'],
  ])('sets the %s tab title (AC-6)', async (locale, title) => {
    expect(await generateMetadata(props(locale) as never)).toEqual({ title });
  });

  it('is not async and returns only the gate inside Suspense with the fallback, no header of its own (AC-1, AC-6, pattern 06)', () => {
    const page = props('en');
    const element = CreateGoalPage(page as never) as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown; searchParams: unknown }>;
    }>;

    expect(isValidElement(element)).toBe(true);
    expect(element.type).toBe(Suspense);
    expect(element.props.fallback.type).toBe(CreateGoalFallback);
    expect(element.props.children.type).toBe(CreateGoalGate);
    expect(element.props.children.props.params).toBe(page.params);
    expect(element.props.children.props.searchParams).toBe(page.searchParams);
  });
});

describe('create goal page /goals/create?projectId=… (AC-1, HUMAN_ACCEPTANCE)', () => {
  const HEALTH = { id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f', name: 'Health Plan' };
  const CAREER = { id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60', name: 'Career' };
  const client = new QueryClient();
  const wrap = (children: ReactNode) => (
    <TestProviders>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </TestProviders>
  );

  /** What the page streams for the query: its Suspense child, the gate, rendered as the server does. */
  async function pageContent(query: Record<string, string>) {
    const page = CreateGoalPage({
      params: Promise.resolve({ locale: 'en' }),
      searchParams: Promise.resolve(query),
    } as never) as ReactElement<{ children: ReactElement<Parameters<typeof CreateGoalGate>[0]> }>;
    return wrap(await CreateGoalGate(page.props.children.props));
  }
  const projectSelect = () => screen.getByRole('combobox', { name: /^Project/ });
  const lockedProject = () => screen.getByRole('group', { name: 'Project' });
  const HINT = "A goal's project can't be changed.";

  beforeEach(() => {
    vi.mocked(requireActiveProjects).mockReset().mockResolvedValue([HEALTH, CAREER]);
    vi.mocked(requireToday).mockReset().mockResolvedValue('2026-06-10');
  });

  it('opens with the Project of the query locked as text and its name in the back link (US-03-14 AC-1, D-03-36)', async () => {
    render(await pageContent({ projectId: CAREER.id }));

    expect(screen.getByRole('link', { name: /Career/ })).toHaveAttribute(
      'href',
      `/en/projects/${CAREER.id}`,
    );
    expect(lockedProject()).toHaveTextContent(CAREER.name);
    expect(lockedProject()).toHaveAccessibleDescription(HINT);
    expect(screen.queryByRole('combobox', { name: /^Project/ })).toBeNull();
  });

  it('sends the Project of the query locked as text in the server HTML (US-03-14 AC-1, D-03-36)', async () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(await pageContent({ projectId: CAREER.id }));
    document.body.append(container); // aria-labelledby resolves ids in the document

    const locked = within(container).getByRole('group', { name: 'Project' });
    expect(locked).toHaveTextContent(CAREER.name);
    expect(locked).toHaveTextContent(HINT);
    expect(within(container).queryByRole('combobox', { name: /^Project/ })).toBeNull();
    container.remove();
  });

  it('sends the Project select with its muted placeholder in the server HTML and keeps it after hydration (AC-6, D-03-46)', async () => {
    const tree = await pageContent({});
    const container = document.createElement('div');
    container.innerHTML = renderToString(tree);
    document.body.append(container);
    const shown = () => within(container).getByRole('combobox', { name: /^Project/ });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: Root | undefined;
    try {
      expect(shown().textContent).toBe('Select a project');
      expect(shown()).toHaveAttribute('data-placeholder');

      await act(async () => {
        root = hydrateRoot(container, tree);
      });

      expect(shown().textContent).toBe('Select a project');
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
      act(() => root?.unmount());
      container.remove();
    }
  });

  it('locks the Project when the kept page of /goals/create is reopened with ?projectId= (Activity) (US-03-14 AC-1, D-03-36)', async () => {
    const view = render(await pageContent({}));
    expect(projectSelect()).toHaveAttribute('data-placeholder');

    view.rerender(await pageContent({ projectId: CAREER.id }));

    expect(screen.getByRole('link', { name: /Career/ })).toBeInTheDocument();
    expect(lockedProject()).toHaveTextContent(CAREER.name);
    expect(screen.queryByRole('combobox', { name: /^Project/ })).toBeNull();
  });
});
