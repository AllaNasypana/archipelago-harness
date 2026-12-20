import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import { FirstGoalStepGate, WizardFormFallback, WizardProgress } from '@/features/onboarding';

type FirstGoalPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: FirstGoalPageProps) {
  return { title: getMessages(await resolveLocale(params)).onboarding.goal.pageTitle };
}

export default async function FirstGoalPage({ params, searchParams }: FirstGoalPageProps) {
  const locale = await resolveLocale(params);
  const { goal } = getMessages(locale).onboarding;

  return (
    <>
      <WizardProgress step={2} />
      <div>
        <h1 className="page-title">{goal.heading}</h1>
        <p className="page-subtitle">{goal.subtitle}</p>
      </div>
      <Suspense fallback={<WizardFormFallback />}>
        <FirstGoalStepGate locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
