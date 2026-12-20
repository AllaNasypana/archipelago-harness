import { Suspense } from 'react';
import { CalendarCheck, Target, TrendingUp } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { SessionGate, WelcomeFeature } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';
import { CreateFirstProjectLink } from '@/features/onboarding';

type WelcomePageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: WelcomePageProps) {
  return { title: getMessages(await resolveLocale(params)).auth.welcome.pageTitle };
}

export default async function WelcomePage({ params, searchParams }: WelcomePageProps) {
  const locale = await resolveLocale(params);
  const { welcome } = getMessages(locale).auth;

  return (
    <>
      <div className="text-center">
        <h1 className="page-title">{welcome.heading}</h1>
        <p className="page-subtitle">{welcome.subtitle}</p>
      </div>
      <ul className="mt-8 space-y-6">
        <WelcomeFeature
          icon={Target}
          title={welcome.features.projects.title}
          description={welcome.features.projects.description}
        />
        <WelcomeFeature
          icon={TrendingUp}
          title={welcome.features.goals.title}
          description={welcome.features.goals.description}
        />
        <WelcomeFeature
          icon={CalendarCheck}
          title={welcome.features.focus.title}
          description={welcome.features.focus.description}
        />
      </ul>
      <div className="mt-8 flex flex-col gap-3">
        <Suspense fallback={<span className="skeleton h-10 w-full" />}>
          <CreateFirstProjectLink locale={locale} searchParams={searchParams} />
        </Suspense>
        <ButtonLink href={`/${locale}/dashboard`} variant="outline">
          {welcome.skip}
        </ButtonLink>
      </div>
      <Suspense fallback={null}>
        <SessionGate locale={locale} />
      </Suspense>
    </>
  );
}
