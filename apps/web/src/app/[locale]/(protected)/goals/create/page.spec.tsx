import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { CreateGoalFallback, CreateGoalGate } from '@/features/goals';
import { requireActiveProjects } from '@/features/goals/utils/require-active-projects';
import { TestProviders } from '@/test/render-with-i18n';
import CreateGoalPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/en/goals/create',
}));
vi.mock('@/features/goals/utils/require-active-projects', () => ({
  requireActiveProjects: vi.fn(),
}));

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

  beforeEach(() => {
    vi.mocked(requireActiveProjects).mockReset().mockResolvedValue([HEALTH, CAREER]);
  });

  it('opens with the Project of the query selected and its name in the back link', async () => {
    render(await pageContent({ projectId: CAREER.id }));

    expect(screen.getByRole('link', { name: /Career/ })).toHaveAttribute(
      'href',
      `/en/projects/${CAREER.id}`,
    );
    expect(projectSelect()).toHaveValue(CAREER.id);
  });

  it('sends the Project of the query selected in the server HTML', async () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(await pageContent({ projectId: CAREER.id }));

    expect(within(container).getByRole('combobox', { name: /^Project/ })).toHaveValue(CAREER.id);
  });

  it('selects the Project when the kept page of /goals/create is reopened with ?projectId= (Activity)', async () => {
    const view = render(await pageContent({}));
    expect(projectSelect()).toHaveValue('');

    view.rerender(await pageContent({ projectId: CAREER.id }));

    expect(screen.getByRole('link', { name: /Career/ })).toBeInTheDocument();
    expect(projectSelect()).toHaveValue(CAREER.id);
  });
});
