import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { RegisterForm } from '@/features/auth/components/register-form';
import RegisterPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/register-form', () => ({ RegisterForm: () => null }));

type Props = { children?: ReactNode; className?: string };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const text = (element?: ReactElement<Props>) => [element?.props.children].flat().join('');
const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe('register page', () => {
  it.each([
    ['en', 'Create your account', 'Start your journey to a focused life'],
    ['uk', 'Створіть обліковий запис', 'Почніть свій шлях до зосередженого життя'],
  ])(
    'renders the h1 and subtitle in %s and the RegisterForm (AC-1)',
    async (locale, heading, subtitle) => {
      const elements = collect(await RegisterPage(params(locale)));

      expect(text(elements.find((element) => element.type === 'h1'))).toBe(heading);
      expect(elements.some((element) => element.type === 'p' && text(element) === subtitle)).toBe(
        true,
      );
      expect(elements.some((element) => element.type === RegisterForm)).toBe(true);
    },
  );

  it('uses the page-title class on the heading, as on Login (AC-1)', async () => {
    const elements = collect(await RegisterPage(params('en')));

    expect(elements.find((element) => element.type === 'h1')?.props.className).toBe('page-title');
  });

  it.each([
    ['en', 'Create Account · Archipelago'],
    ['uk', 'Реєстрація · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(RegisterPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
