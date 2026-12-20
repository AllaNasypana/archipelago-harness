import { SignedOutListener } from '@/features/auth';

export default function OnboardingLayout({ children }: LayoutProps<'/[locale]'>) {
  return (
    <>
      <SignedOutListener />
      {children}
    </>
  );
}
