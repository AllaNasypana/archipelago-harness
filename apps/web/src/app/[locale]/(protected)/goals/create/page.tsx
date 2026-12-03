import { Suspense } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { CreateGoalFallback, CreateGoalGate } from '@/features/goals';
import { getMessages, resolveLocale } from '@/features/i18n';

type CreateGoalPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: CreateGoalPageProps) {
  return { title: getMessages(await resolveLocale(params)).goals.create.pageTitle };
}

export default async function CreateGoalPage({ params }: CreateGoalPageProps) {
  const locale = await resolveLocale(params);
  const messages = getMessages(locale);
  const { create: text } = messages.goals;

  return (
    <>
      <PageHeader
        backHref={`/${locale}/goals`}
        backLabel={messages.appShell.nav.goals}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <Suspense fallback={<CreateGoalFallback />}>
        <CreateGoalGate params={params} />
      </Suspense>
    </>
  );
}
