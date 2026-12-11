'use client';

import { X } from 'lucide-react';
import { ClearFiltersLink } from '@/components/ui/clear-filters-link';
import { Label } from '@/components/ui/label';
import { PillLink } from '@/components/ui/pill-link';
import { Select } from '@/components/ui/select';
import { useI18n } from '@/features/i18n';
import { GOAL_PRIORITY_FILTERS, GOAL_STATUS_FILTERS } from '../../constants';
import { useGoalFilters } from '../../hooks/use-goal-filters';
import type { ProjectFilterOption } from '../../types';

type GoalFilterBarProps = { projects: ProjectFilterOption[] };

/**
 * The archive view pills and the Status, Project and Priority selects; every change is a
 * navigation.
 */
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
            data-filter="status"
            options={[
              { value: '', label: list.filters.allStatuses },
              ...GOAL_STATUS_FILTERS.map((status) => ({
                value: status,
                label: statusText[status],
              })),
            ]}
            value={filters.status ?? ''}
            onValueChange={(value) => handleSelect('status', value)}
          />
        </div>
        <div className="sm:w-56">
          <Label htmlFor={ids.projectId} className="sr-only">
            {list.filters.projectLabel}
          </Label>
          <Select
            id={ids.projectId}
            data-filter="projectId"
            searchPlaceholder={list.filters.projectSearch}
            options={[
              { value: '', label: list.filters.allProjects },
              ...projects.map(({ id, name, archived }) => ({
                value: id,
                label: archived ? `${name} ${list.projectArchivedSuffix}` : name,
              })),
            ]}
            value={filters.projectId ?? ''}
            onValueChange={(value) => handleSelect('projectId', value)}
          />
        </div>
        <div className="sm:w-44">
          <Label htmlFor={ids.priority} className="sr-only">
            {list.filters.priorityLabel}
          </Label>
          <Select
            id={ids.priority}
            data-filter="priority"
            options={[
              { value: '', label: list.filters.allPriorities },
              ...GOAL_PRIORITY_FILTERS.map((priority) => ({
                value: priority,
                label: messages.priorityOptions[`P${priority}`].label,
              })),
            ]}
            value={filters.priority ?? ''}
            onValueChange={(value) => handleSelect('priority', value)}
          />
        </div>
        {clearHref ? (
          <ClearFiltersLink
            href={clearHref}
            variant="ghost"
            className="sm:ml-auto"
            focusControl="status"
          >
            <X aria-hidden="true" className="size-4" />
            {list.filters.clear}
          </ClearFiltersLink>
        ) : null}
      </div>
    </div>
  );
}
