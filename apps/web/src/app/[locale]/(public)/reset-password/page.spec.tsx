import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { ResetPassword } from '@/features/auth/components/reset-password';
import ResetPasswordPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/reset-password', () => ({ ResetPassword: () => null }));

type Props = {
  children?: ReactNode;
  className?: string;
  fallback?: ReactNode;
  query?: unknown;
  role?: string;
};

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

type Query = Promise<Record<string, string | string[] | undefined>>;
const params = (locale: string, searchParams: Query = Promise.resolve({})) => ({
  params: Promise.resolve({ locale }),
  searchParams,
});

describe('reset-password page (US-01-10-web AC-5)', () => {
  it.each([
    ['en', 'Reset Password · Archipelago'],
    ['uk', 'Скидання пароля · Archipelago'],
  ])('sets the tab title in %s (AC-5)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-5)', async () => {
    await expect(ResetPasswordPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it.each([
    ['en', 'Loading…'],
    ['uk', 'Завантаження…'],
  ])(
    'wraps ResetPassword in Suspense with a status paragraph fallback in %s (AC-5)',
    async (locale, loading) => {
      const elements = collect(await ResetPasswordPage(params(locale)));

      const suspense = elements.find((element) => element.type === Suspense);
      const fallback = suspense?.props.fallback as ReactElement<Props>;
      expect(isValidElement(fallback)).toBe(true);
      expect(fallback.type).toBe('p');
      expect(fallback.props.role).toBe('status');
      expect(fallback.props.className).toContain('page-subtitle');
      expect(fallback.props.children).toBe(loading);
      const component = elements.find((element) => element.type === ResetPassword);
      expect([suspense?.props.children].flat()).toContain(component);
    },
  );

  it('passes the same unawaited searchParams promise to ResetPassword (AC-5)', async () => {
    const query: Query = new Promise(() => {});

    const elements = collect(await ResetPasswordPage(params('en', query)));

    const component = elements.find((element) => element.type === ResetPassword);
    expect(component?.props.query).toBe(query);
  });
});
