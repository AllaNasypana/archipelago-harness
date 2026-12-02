import type { ProjectView } from '../application/project-repository.js';
import { priorityFromColumn } from '../../../common/priority.js';

export interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  priority: number;
  version: number;
  archivedAt: Date | null;
  createdAt: Date;
}

export function toProjectView(row: ProjectRow): ProjectView {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    priority: priorityFromColumn(row.priority),
    status: row.archivedAt === null ? 'active' : 'archived',
    version: row.version,
    createdAt: row.createdAt,
  };
}
