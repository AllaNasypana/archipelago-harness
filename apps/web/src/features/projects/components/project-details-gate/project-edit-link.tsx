import { Pencil } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';

type ProjectEditLinkProps = { locale: Locale; id: string };

export function ProjectEditLink({ locale, id }: ProjectEditLinkProps) {
  return (
    <ButtonLink href={`/${locale}/projects/${id}/edit`} variant="outline">
      <Pencil aria-hidden="true" className="size-4" />
      {getMessages(locale).projects.details.edit}
    </ButtonLink>
  );
}
