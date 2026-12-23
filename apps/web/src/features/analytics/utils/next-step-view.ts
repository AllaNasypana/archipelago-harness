import { Compass, Layers, Target } from 'lucide-react';
import { weeklyFocusHref } from '@/features/focus';
import { goalListHref } from '@/features/goals';
import { formatMessage, formatPlural, getMessages, type Locale } from '@/features/i18n';
import { createGoalHref, projectListHref } from '@/features/projects';
import type { NextStep, NextStepView } from '../types';

/** The icon, texts and link of a next step; the only place that knows the five kinds. */
export function nextStepView(locale: Locale, step: NextStep, weekStart: string): NextStepView {
  const { dashboard, contributions, focus, auth } = getMessages(locale);
  const text = dashboard.empty;

  switch (step.kind) {
    case 'plan':
      return {
        icon: Compass,
        ...text.ready,
        link: {
          href: weeklyFocusHref(locale, { week: weekStart, tab: 'plan' }),
          label: focus.plan.empty.create,
          isCreate: true,
        },
      };
    case 'first_project':
      return {
        icon: Layers,
        ...text.noProject,
        link: {
          href: `/${locale}/projects/create`,
          label: auth.welcome.createFirstProject,
          isCreate: true,
        },
      };
    case 'first_goal': {
      const [first, ...others] = step.projects;
      const only = others.length === 0 ? first : undefined;
      return {
        icon: Target,
        title: only
          ? formatMessage(text.oneProject.title, { project: only.name })
          : formatPlural(locale, text.severalProjects.title, step.projects.length),
        text: only ? text.oneProject.text : text.severalProjects.text,
        link: {
          href: only ? createGoalHref(locale, only.id) : `/${locale}/goals/create`,
          label: text.createFirstGoal,
          isCreate: true,
        },
      };
    }
    case 'goals':
      return {
        icon: Target,
        ...text.noActiveGoals,
        link: {
          href: goalListHref(locale, { view: 'all' }),
          label: contributions.list.noGoal.action,
          isCreate: false,
        },
      };
    case 'projects':
      return {
        icon: Layers,
        ...text.noActiveProjects,
        link: {
          href: projectListHref(locale, 'all'),
          label: text.goToProjects,
          isCreate: false,
        },
      };
  }
}
