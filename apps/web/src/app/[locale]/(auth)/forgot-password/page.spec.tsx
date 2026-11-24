import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { ForgotPassword } from '@/features/auth/components/forgot-password';
import ForgotPasswordPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/forgot-password', () => ({ ForgotPassword: () => null }));

type Props = { children?: ReactNode };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe('forgot-password page', () => {
  it.each(['en', 'uk'])(
    'renders ForgotPassword and nothing else in %s (AC-1, AC-7)',
    async (locale) => {
      const elements = collect(await ForgotPasswordPage(params(locale)));

      expect(elements).toHaveLength(1);
      expect(elements[0]?.type).toBe(ForgotPassword);
    },
  );

  it.each([
    ['en', 'Forgot Password · Archipelago'],
    ['uk', 'Відновлення пароля · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-7)', async () => {
    await expect(ForgotPasswordPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
