import { ArrowRight } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { GuardedLink } from '@/components/ui/guarded-link';
import { formatMessage, getMessages, type Locale } from '@/features/i18n';
import type { GoalRead } from '@/lib/api/get-goal';
import { GOAL_BANNER_ID } from '../../constants';
import { bannerKind } from '../../utils/goal-view-state';

type GoalBannerProps = {
  locale: Locale;
  goal: Pick<GoalRead, 'archived' | 'archivedWithProject' | 'project'>;
};

export function GoalBanner({ locale, goal }: GoalBannerProps) {
  const kind = bannerKind(goal);
  if (kind === null) return null;

  const text = getMessages(locale).goals.details;
  const values = { project: goal.project.name };

  if (kind === 'archived') {
    return <Banner title={text.archivedTitle} description={text.archivedText} />;
  }

  const projectLink = (
    <GuardedLink href={`/${locale}/projects/${goal.project.id}`} className="icon-link">
      {text.goToProject}
      <ArrowRight aria-hidden="true" className="size-4" />
    </GuardedLink>
  );

  if (kind === 'archived-with-project') {
    return (
      <Banner
        tone="warning"
        title={formatMessage(text.projectArchivedTitle, values)}
        description={text.archivedWithProjectText}
        action={projectLink}
      />
    );
  }

  return kind === 'both-archived' ? (
    <Banner
      id={GOAL_BANNER_ID}
      tone="warning"
      title={text.bothArchivedTitle}
      description={formatMessage(text.bothArchivedText, values)}
      action={projectLink}
    />
  ) : (
    <Banner
      tone="warning"
      title={formatMessage(text.projectArchivedTitle, values)}
      description={text.projectArchivedText}
      action={projectLink}
    />
  );
}
