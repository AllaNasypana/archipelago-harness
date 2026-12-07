import type { ProjectSummary } from '@/lib/api/get-project';
import { toProjectListItem } from './to-project-list-item';

const project = {
  id: 'p-1',
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P1',
  status: 'archived',
} satisfies ProjectSummary;

describe('toProjectListItem', () => {
  it('keeps only what a row reads plus the Goals count, nothing else (AC-7)', () => {
    expect(toProjectListItem({ ...project, extra: 'x' } as ProjectSummary, 3)).toEqual({
      id: 'p-1',
      name: 'Health Plan',
      priority: 'P1',
      status: 'archived',
      goalCount: 3,
    });
  });

  it('carries a zero count as it is (AC-7)', () => {
    expect(toProjectListItem(project, 0)).toMatchObject({ goalCount: 0 });
  });
});
