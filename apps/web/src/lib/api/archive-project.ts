import 'server-only';
import type { ArchiveProjectData } from '@archipelago/api-client';
import { callProjectTransition } from './call-project-transition';
import type { Result } from './types';

const PATH = '/api/v1/projects/{id}/archive' satisfies ArchiveProjectData['url'];

export function archiveProject(id: string): Promise<Result<{ id: string }>> {
  return callProjectTransition(id, PATH);
}
