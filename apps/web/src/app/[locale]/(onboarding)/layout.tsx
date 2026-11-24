import { AuthLayout } from '@/components/layout/auth-layout';
import { SignedOutListener } from '@/features/auth';

// The page reads the session cookie through requireAccount, outside <Suspense>, as in (protected).
export const instant = false;

export default function OnboardingLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <AuthLayout>
      <SignedOutListener />
      {children}
    </AuthLayout>
  );
}
