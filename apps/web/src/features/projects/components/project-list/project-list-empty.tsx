import { Archive, Layers, Plus } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';
import type { ProjectStatusFilter } from '../../types';
import { StateBlock } from '@/components/ui/state-block';

type ProjectListEmptyProps = { locale: Locale; status: ProjectStatusFilter };

export function ProjectListEmpty({ locale, status }: ProjectListEmptyProps) {
  const { list: text } = getMessages(locale).projects;

  if (status === 'archived') {
    return (
      <StateBlock
        icon={Archive}
        tone="bg-muted text-muted-foreground"
        title={text.emptyArchived.title}
        text={text.emptyArchived.text}
      />
    );
  }
  return (
    <StateBlock
      icon={Layers}
      tone="bg-primary-soft text-primary"
      title={text.empty.title}
      text={text.empty.text}
      action={
        <ButtonLink href={`/${locale}/projects/create`}>
          <Plus aria-hidden="true" className="size-4" />
          {text.create}
        </ButtonLink>
      }
    />
  );
}
