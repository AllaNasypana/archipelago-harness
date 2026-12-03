'use client';

import { X } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { Label } from '@/components/ui/label';
import { PillLink } from '@/components/ui/pill-link';
import { Select } from '@/components/ui/select';
import { useI18n } from '@/features/i18n';
import { GOAL_PRIORITY_FILTERS, GOAL_STATUS_FILTERS } from '../constants';
import { useGoalFilters } from '../hooks/use-goal-filters';
import type { ProjectFilterOption } from '../types';

type GoalFilterBarProps = { projects: ProjectFilterOption[] };

/** The archive view pills and the Status, Project and Priority selects; every change is a navigation. */
export function GoalFilterBar({ projects }: GoalFilterBarProps) {
  const { messages } = useI18n();
  const { list } = messages.goals;
  const { filters, pills, ids, rootRef, clearHref, handleSelect, handlePillNavigate } =
    useGoalFilters(projects);
  const statusText = { active: list.filters.statusActive, completed: list.filters.statusCompleted };

  return (
    <div ref={rootRef} className="flex flex-col gap-3">
      <nav aria-label={list.filterLabel} className="flex flex-wrap gap-2">
        {pills.map(({ value, href, selected }) => (
          <PillLink
            key={value}
            href={href}
            selected={selected}
            data-filter="view"
            onNavigate={() => handlePillNavigate(href)}
          >
            {list.views[value]}
          </PillLink>
        ))}
      </nav>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-44">
          <Label htmlFor={ids.status} className="sr-only">
            {list.filters.statusLabel}
          </Label>
          <Select
            id={ids.status}
            name="status"
            data-filter="status"
            plainEmpty
            value={filters.status ?? ''}
            onChange={(event) => handleSelect('status', event.target.value)}
          >
            <option value="">{list.filters.allStatuses}</option>
            {GOAL_STATUS_FILTERS.map((status) => (
              <option key={status} value={status}>
                {statusText[status]}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:w-56">
          <Label htmlFor={ids.projectId} className="sr-only">
            {list.filters.projectLabel}
          </Label>
          <Select
            id={ids.projectId}
            name="projectId"
            data-filter="projectId"
            plainEmpty
            value={filters.projectId ?? ''}
            onChange={(event) => handleSelect('projectId', event.target.value)}
          >
            <option value="">{list.filters.allProjects}</option>
            {projects.map(({ id, name, archived }) => (
              <option key={id} value={id}>
                {archived ? `${name} ${list.projectArchivedSuffix}` : name}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:w-44">
          <Label htmlFor={ids.priority} className="sr-only">
            {list.filters.priorityLabel}
          </Label>
          <Select
            id={ids.priority}
            name="priority"
            data-filter="priority"
            plainEmpty
            value={filters.priority ?? ''}
            onChange={(event) => handleSelect('priority', event.target.value)}
          >
            <option value="">{list.filters.allPriorities}</option>
            {GOAL_PRIORITY_FILTERS.map((priority) => (
              <option key={priority} value={priority}>
                {messages.priorityOptions[`P${priority}`].label}
              </option>
            ))}
          </Select>
        </div>
        {clearHref ? (
          <ButtonLink href={clearHref} variant="ghost" className="sm:ml-auto">
            <X aria-hidden="true" className="size-4" />
            {list.filters.clear}
          </ButtonLink>
        ) : null}
      </div>
    </div>
  );
}
