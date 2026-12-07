import { PageHeader } from '@/components/ui/page-header';
import { CreateProjectForm } from '@/features/projects';
import { getMessages, resolveLocale } from '@/features/i18n';

type CreateProjectPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: CreateProjectPageProps) {
  return { title: getMessages(await resolveLocale(params)).projects.create.pageTitle };
}

export default async function CreateProjectPage({ params }: CreateProjectPageProps) {
  const locale = await resolveLocale(params);
  const messages = getMessages(locale);
  const { create: text } = messages.projects;

  return (
    <>
      <PageHeader
        backHref={`/${locale}/projects`}
        backLabel={messages.appShell.nav.projects}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <div className="card w-full max-w-3xl p-6 sm:p-8">
        <CreateProjectForm />
      </div>
    </>
  );
}
