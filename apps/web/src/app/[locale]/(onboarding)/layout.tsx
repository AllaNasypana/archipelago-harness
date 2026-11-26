import { AuthLayout } from '@/components/layout/auth-layout';
import { SignedOutListener } from '@/features/auth';

export default function OnboardingLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <AuthLayout>
      <SignedOutListener />
      {children}
    </AuthLayout>
  );
}
