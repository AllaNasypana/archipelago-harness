import { Suspense } from 'react';
import { SessionGate } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';
import {
  FirstProjectStepGate,
  firstProjectTitle,
  WizardFormFallback,
  WizardProgress,
} from '@/features/onboarding';

type FirstProjectPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: FirstProjectPageProps) {
  const locale = await resolveLocale(params);
  return { title: firstProjectTitle(getMessages(locale), await searchParams) };
}

export default async function FirstProjectPage({ params, searchParams }: FirstProjectPageProps) {
  const locale = await resolveLocale(params);

  return (
    <>
      <WizardProgress step={1} />
      <Suspense fallback={<WizardFormFallback />}>
        <FirstProjectStepGate locale={locale} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <SessionGate locale={locale} />
      </Suspense>
    </>
  );
}
