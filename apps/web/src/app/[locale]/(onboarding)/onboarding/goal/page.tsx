import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import {
  FirstGoalStepGate,
  firstGoalTitle,
  WizardFormFallback,
  WizardProgress,
} from '@/features/onboarding';

type FirstGoalPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: FirstGoalPageProps) {
  const locale = await resolveLocale(params);
  return { title: firstGoalTitle(getMessages(locale), await searchParams) };
}

export default async function FirstGoalPage({ params, searchParams }: FirstGoalPageProps) {
  const locale = await resolveLocale(params);

  return (
    <>
      <WizardProgress step={2} />
      <Suspense fallback={<WizardFormFallback />}>
        <FirstGoalStepGate locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
