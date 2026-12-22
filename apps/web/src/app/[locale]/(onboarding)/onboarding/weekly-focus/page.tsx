import { Suspense } from 'react';
import { getMessages, resolveLocale } from '@/features/i18n';
import {
  WEEKLY_FOCUS_STEP_TITLE_ID,
  WeeklyFocusStepGate,
  WizardFormFallback,
  WizardProgress,
} from '@/features/onboarding';

type WeeklyFocusPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: WeeklyFocusPageProps) {
  return { title: getMessages(await resolveLocale(params)).onboarding.weeklyFocus.pageTitle };
}

export default async function WeeklyFocusPage({ params, searchParams }: WeeklyFocusPageProps) {
  const locale = await resolveLocale(params);
  const { weeklyFocus } = getMessages(locale).onboarding;

  return (
    <>
      <WizardProgress step={3} />
      <div>
        <h1 id={WEEKLY_FOCUS_STEP_TITLE_ID} className="page-title">
          {weeklyFocus.heading}
        </h1>
        <p className="page-subtitle">{weeklyFocus.subtitle}</p>
      </div>
      <Suspense fallback={<WizardFormFallback />}>
        <WeeklyFocusStepGate locale={locale} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
