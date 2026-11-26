import { CreateProjectForm } from '@/features/projects';
import { getMessages, resolveLocale } from '@/features/i18n';

type CreateProjectPageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: CreateProjectPageProps) {
  return { title: getMessages(await resolveLocale(params)).projects.create.pageTitle };
}

export default async function CreateProjectPage({ params }: CreateProjectPageProps) {
  const locale = await resolveLocale(params);
  const { create: text } = getMessages(locale).projects;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h1 className="page-title" tabIndex={-1}>
          {text.heading}
        </h1>
        <p className="page-subtitle">{text.subtitle}</p>
      </div>
      <div className="card p-6 sm:p-8">
        <CreateProjectForm />
      </div>
    </div>
  );
}
