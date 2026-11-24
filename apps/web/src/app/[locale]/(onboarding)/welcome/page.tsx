import { CalendarCheck, Target, TrendingUp } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { requireAccount, WelcomeFeature } from '@/features/auth';
import { getMessages, resolveLocale } from '@/features/i18n';

// The page awaits the `requireAccount` verdict before any markup (web-patterns §6), so a navigation
// into it blocks on the session by design; this opts it out of instant-navigation validation.
export const instant = false;

type WelcomePageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: WelcomePageProps) {
  return { title: getMessages(await resolveLocale(params)).auth.welcome.pageTitle };
}

export default async function WelcomePage({ params }: WelcomePageProps) {
  const locale = await resolveLocale(params);
  await requireAccount(locale);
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
      <div className="mt-8 flex justify-center">
        <ButtonLink href={`/${locale}/dashboard`} variant="outline">
          {welcome.skip}
        </ButtonLink>
      </div>
    </>
  );
}
