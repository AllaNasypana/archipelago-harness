import { screen } from '@testing-library/react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { CreateGoalFallback, CreateGoalGate } from '@/features/goals';
import { renderWithI18n } from '@/test/render-with-i18n';
import CreateGoalPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

type Props = { children?: ReactNode; fallback?: ReactNode } & Record<string, unknown>;

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });
const children = (page: ReactElement<Props>) =>
  [page.props.children].flat().filter(isValidElement) as ReactElement<Props>[];

describe('create goal page (AC-1, AC-6)', () => {
  it.each([
    ['en', 'Goals', 'Create Goal', 'Add a concrete outcome to one of your projects.'],
    ['uk', 'Цілі', 'Створити ціль', 'Додайте конкретний результат до одного зі своїх проєктів.'],
  ])(
    'renders one header with the back link to Goals in %s (AC-1, AC-6)',
    async (locale, back, title, subtitle) => {
      const [header] = children((await CreateGoalPage(params(locale))) as ReactElement<Props>);

      expect(header?.type).toBe(PageHeader);
      expect(header?.props).toMatchObject({
        backHref: `/${locale}/goals`,
        backLabel: back,
        title,
        subtitle,
      });
    },
  );

  it('puts the header outside Suspense and the gate with the fallback inside it (AC-6, R1, C2)', async () => {
    const page = params('en');
    const nodes = children((await CreateGoalPage(page)) as ReactElement<Props>);

    expect(nodes.map((node) => node.type)).toEqual([PageHeader, Suspense]);
    const suspense = nodes[1] as ReactElement<{
      fallback: ReactElement;
      children: ReactElement<{ params: unknown }>;
    }>;
    expect(suspense.props.fallback.type).toBe(CreateGoalFallback);
    expect(suspense.props.children.type).toBe(CreateGoalGate);
    expect(suspense.props.children.props.params).toBe(page.params);
  });

  it('has no inline h1 or back link: the header owns the title (AC-6)', async () => {
    const nodes = children((await CreateGoalPage(params('en'))) as ReactElement<Props>);

    expect(nodes.some((node) => node.type === 'h1' || node.type === 'a')).toBe(false);
  });

  it('shows exactly one h1 and one back link with the fallback under the header (AC-6)', async () => {
    const [header] = children((await CreateGoalPage(params('en'))) as ReactElement<Props>);

    renderWithI18n(
      <>
        {header}
        <CreateGoalFallback />
      </>,
    );

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Goals' })).toHaveAttribute('href', '/en/goals');
  });

  it.each([
    ['en', 'Create Goal · Archipelago'],
    ['uk', 'Створити ціль · Archipelago'],
  ])('sets the %s tab title (AC-6)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-6)', async () => {
    await expect(CreateGoalPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
