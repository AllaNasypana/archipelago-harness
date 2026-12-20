import { Suspense } from 'react';
import { SessionGate } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';
import { FirstProjectStep, WizardProgress } from '@/features/onboarding';

type FirstProjectPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: FirstProjectPageProps) {
  return { title: getMessages(await resolveLocale(params)).onboarding.project.pageTitle };
}

export default async function FirstProjectPage({ params }: FirstProjectPageProps) {
  const locale = await resolveLocale(params);
  const { project } = getMessages(locale).onboarding;

  return (
    <>
      <WizardProgress step={1} />
      <div>
        <h1 className="page-title">{project.heading}</h1>
        <p className="page-subtitle">{project.subtitle}</p>
      </div>
      <FirstProjectStep />
      <Suspense fallback={null}>
        <SessionGate locale={locale} />
      </Suspense>
    </>
  );
}
